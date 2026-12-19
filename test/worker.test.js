'use strict';

/**
 * اختبار منطق نسخة Cloudflare Workers (Durable Object) بدون نشر:
 * مقابس WebSocket وهمية، ونفس سيناريوهات المطابقة والتخطي والإبلاغ.
 * التشغيل: node test/worker.test.js
 */

const assert = require('assert');

class FakeSocket {
  constructor() {
    this.readyState = 1;
    this.listeners = {};
    this.inbox = [];
  }
  accept() {}
  send(data) {
    if (this.readyState !== 1) return;
    this.inbox.push(JSON.parse(data));
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  emit(type, event) {
    for (const fn of this.listeners[type] || []) fn(event);
  }
  json(obj) {
    this.emit('message', { data: JSON.stringify(obj) });
  }
  close() {
    this.readyState = 3;
    this.emit('close', {});
  }
  take(type) {
    const i = this.inbox.findIndex((m) => m.type === type);
    return i === -1 ? null : this.inbox.splice(i, 1)[0];
  }
  has(type) {
    return this.inbox.some((m) => m.type === type);
  }
  clear() {
    this.inbox.length = 0;
  }
}

global.WebSocketPair = class {
  constructor() {
    this[0] = new FakeSocket(); // client
    this[1] = new FakeSocket(); // server
  }
};

const tick = () => new Promise((r) => setImmediate(r));
const assertNext = async (c, type) => {
  await tick();
  const m = c.take(type);
  assert.ok(m, `expected "${type}", inbox=${JSON.stringify(c.inbox)}`);
  return m;
};
const assertNone = async (c, type) => {
  await tick();
  assert.equal(c.has(type), false, `unexpected "${type}" in ${JSON.stringify(c.inbox)}`);
};

const waitNext = async (c, type, ms = 3000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const m = c.take(type);
    if (m) return m;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`${c.name ? c.name + ': ' : ''}timeout waiting for "${type}"`);
};

(async () => {
  const { Lobby } = await import('../worker/chat-worker.js');
  const storageData = new Map();
  const storage = {
    get: async (k) => storageData.get(k),
    put: async (k, v) => { storageData.set(k, v); },
    delete: async (k) => { storageData.delete(k); },
    list: async ({ prefix } = {}) => new Map([...storageData].filter(([k]) => !prefix || k.startsWith(prefix))),
  };
  const lobby = new Lobby({ storage, waitUntil: (p) => p }, {});
  const connectTo = async (target, ip) => {
    const pair = new WebSocketPair();
    await target.acceptSocket(pair[1], new Request('http://x/ws', { headers: { 'cf-connecting-ip': ip } }));
    pair[1].clear();
    return pair[1];
  };
  const connect = (ip) => connectTo(lobby, ip);

  const A = await connect('10.0.0.1');
  const B = await connect('10.0.0.2');
  const C = await connect('10.0.0.3');
  [A, B, C].forEach((c) => c.clear());

  // 1) تأكيد السن إجباري
  A.json({ type: 'join' });
  assert.equal((await assertNext(A, 'error')).code, 'age_required');
  A.json({ type: 'join', ageOk: true });
  assert.equal((await assertNext(A, 'error')).code, 'birth_required');

  // 2) مطابقة A + B
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'waiting');
  B.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(B, 'matched');
  A.clear();
  B.clear();

  // 3) تمرير الرسائل
  A.json({ type: 'typing' });
  await assertNext(B, 'typing');
  A.json({ type: 'message', text: 'أهلًا' });
  assert.equal((await assertNext(B, 'message')).text, 'أهلًا');
  await assertNone(A, 'message');

  // 4) حدود الطول والسرعة
  A.json({ type: 'message', text: 'x'.repeat(1001) });
  assert.equal((await assertNext(A, 'error')).code, 'too_long');
  for (let i = 0; i < 6; i++) A.json({ type: 'message', text: 'س' + i });
  for (let i = 0; i < 5; i++) await assertNext(B, 'message');
  assert.equal((await assertNext(A, 'error')).code, 'slow_down');
  await assertNone(B, 'message');

  // 5) B يتخطى → A يُخطَر، C يدخل يتطابق مع B
  B.clear();
  B.json({ type: 'skip' });
  assert.equal((await assertNext(A, 'partner_left')).reason, 'skip');
  await assertNext(B, 'waiting');
  C.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(B, 'matched');
  await assertNext(C, 'matched');
  [A, B, C].forEach((c) => c.clear());

  // 6) B يبلّغ عن C → لا إعادة مطابقة بينهما
  B.json({ type: 'report', reason: 'إزعاج' });
  assert.equal((await assertNext(C, 'partner_left')).reason, 'ended');
  await assertNext(B, 'reported');
  await assertNext(B, 'waiting');
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(B, 'matched');
  await assertNone(C, 'matched');

  // 7) خروج B → A يُخطَر
  B.close();
  assert.equal((await assertNext(A, 'partner_left')).reason, 'disconnect');

  // 8) A وC يتطابقان بعد البحث
  A.clear();
  C.clear();
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'waiting');
  C.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(C, 'matched');

  // 9) إلغاء البحث
  A.json({ type: 'cancel' });
  await assertNext(A, 'idle');
  assert.equal((await assertNext(C, 'partner_left')).reason, 'skip');

  // 10) اسم وجنس وعلم، ردود، وأصدقاء في Durable Object
  const X = await connect('10.0.1.1');
  const Y = await connect('10.0.1.2');
  [X, Y].forEach((c) => c.clear());
  X.json({ type: 'join', ageOk: true, birthOk: true, name: 'سارة', gender: 'girl', deviceId: 'dev-x', country: 'EG' });
  Y.json({ type: 'join', ageOk: true, birthOk: true, name: 'عمر', gender: 'boy', deviceId: 'dev-y' });
  const mX = await assertNext(X, 'matched');
  const mY = await assertNext(Y, 'matched');
  assert.equal(mX.partner.name, 'عمر');
  assert.equal(mX.partner.gender, 'boy');
  assert.equal(mY.partner.name, 'سارة');
  assert.equal(mY.partner.gender, 'girl');
  [X, Y].forEach((c) => c.clear());

  // رد مسموح ورد غير مسموح
  X.json({ type: 'message', id: 'z1', text: 'أهلًا' });
  assert.equal((await assertNext(Y, 'message')).id, 'z1');
  Y.json({ type: 'reaction', msgId: 'z1', emoji: '🔥' });
  await assertNone(X, 'reaction');
  Y.json({ type: 'reaction', msgId: 'z1', emoji: '❤️' });
  assert.equal((await assertNext(X, 'reaction')).emoji, '❤️');
  Y.json({ type: 'reaction', msgId: 'z1', remove: true });
  assert.equal((await assertNext(X, 'reaction')).remove, true);
  [X, Y].forEach((c) => c.clear());

  // طلب صداقة -> قبول -> حفظ في storage
  X.json({ type: 'friend_request' });
  assert.equal((await assertNext(Y, 'friend_request')).from.name, 'سارة');
  Y.json({ type: 'friend_response', accept: true });
  const aX = await assertNext(X, 'friend_added');
  const aY = await assertNext(Y, 'friend_added');
  assert.equal(aX.friendId, aY.friendId);
  const record = storageData.get('friend:' + aX.friendId);
  assert.deepEqual(record.members.map((m) => m.deviceId).sort(), ['dev-x', 'dev-y']);
  assert.ok(record.members.every((m) => m.avatar === undefined), 'الصورة لا تُحفظ مع الصداقة');
  [X, Y].forEach((c) => c.clear());

  // الدردشة الخاصة مع صديق: معرّف جهاز خاطئ مرفوض، والسجل يفتح حتى لو الطرف مش متصل
  Y.json({ type: 'friend_join', friendId: aY.friendId, deviceId: 'wrong' });
  assert.equal((await assertNext(Y, 'error')).code, 'friend_not_found');
  Y.json({ type: 'friend_join', friendId: aY.friendId, deviceId: 'dev-y' });
  const yHist = await assertNext(Y, 'friend_history');
  assert.equal(yHist.friendId, aY.friendId);
  assert.equal(yHist.peer.name, 'سارة');
  assert.equal(yHist.online, true);
  X.json({ type: 'friend_join', friendId: aX.friendId, deviceId: 'dev-x', avatar: 'data:image/png;base64,CCCC' });
  const xHist = await assertNext(X, 'friend_history');
  assert.equal(xHist.peer.name, 'عمر');
  assert.equal(xHist.peer.deviceId, 'dev-y');
  assert.equal((await assertNext(Y, 'friend_presence')).online, true);

  // تحديث الملف أثناء الدردشة الخاصة يصل للطرف الآخر
  [X, Y].forEach((c) => c.clear());
  X.json({ type: 'profile_update', name: 'سارة٢', avatar: 'data:image/jpeg;base64,AAAA' });
  const pp1 = await assertNext(Y, 'peer_profile');
  assert.equal(pp1.profile.name, 'سارة٢');
  assert.equal(pp1.profile.avatar, 'data:image/jpeg;base64,AAAA');
  X.json({ type: 'profile_update', name: 'سارة٣', avatar: 'data:text/html;base64,AAAA' });
  const pp2 = await assertNext(Y, 'peer_profile');
  assert.equal(pp2.profile.name, 'سارة٣');
  assert.equal(pp2.profile.avatar, '');

  // 10ب) رسالة صوتية تُمرَّر في الخاص، والصوت غير الصالح يُرفض
  const VOICE = 'data:audio/webm;codecs=opus;base64,AAAA';
  X.json({ type: 'message', kind: 'voice', audio: VOICE, duration: 6, id: 'v1' });
  const voiceMsg = await assertNext(Y, 'message');
  assert.equal(voiceMsg.kind, 'voice');
  assert.equal(voiceMsg.audio, VOICE);
  assert.equal(voiceMsg.duration, 6);
  assert.equal(voiceMsg.text, undefined);
  X.json({ type: 'message', kind: 'voice', audio: 'data:text/html;base64,AAAA' });
  await assertNone(Y, 'message');

  // اسم المستخدم: تسجيل، تحقق من التكرار، والبحث
  X.json({ type: 'profile_update', username: 'sara_1', gov: 'giza' });
  const upd = await assertNext(Y, 'peer_profile');
  assert.equal(upd.profile.username, 'sara_1');
  assert.equal(upd.profile.gov, 'giza');
  Y.json({ type: 'check_username', username: 'sara_1', deviceId: 'dev-y' });
  assert.equal((await assertNext(Y, 'username_taken')).username, 'sara_1');
  Y.json({ type: 'check_username', username: 'sara_1', deviceId: 'dev-x' });
  assert.equal((await assertNext(Y, 'username_ok')).username, 'sara_1');
  Y.json({ type: 'search_user', username: 'sara_1' });
  const found = await assertNext(Y, 'user_found');
  assert.equal(found.user.deviceId, 'dev-x');
  assert.equal(found.user.gov, 'giza');
  assert.equal(found.user.username, 'sara_1');
  Y.json({ type: 'search_user', username: 'nobody_zzz' });
  assert.equal((await assertNext(Y, 'user_not_found')).username, 'nobody_zzz');
  X.json({ type: 'account_login', deviceId: 'dev-x', secret: 'sec-x', username: 'sara_1' });
  assert.equal((await assertNext(X, 'login_ok')).deviceId, 'dev-x');
  X.json({ type: 'account_login', deviceId: 'dev-x', secret: 'wrong', username: 'sara_1' });
  await assertNext(X, 'login_failed');
  X.json({ type: 'account_login', deviceId: 'dev-x', secret: 'sec-x', username: 'other_1' });
  await assertNext(X, 'login_failed');
  X.json({ type: 'set_password', deviceId: 'dev-x', secret: 'sec-x', password: 'strong-pass-1' });
  await waitNext(X, 'password_set');
  X.json({ type: 'password_login', username: 'sara_1', password: 'strong-pass-1' });
  const pwOk = await waitNext(X, 'login_ok');
  assert.equal(pwOk.deviceId, 'dev-x');
  assert.equal(pwOk.secret, 'sec-x');
  X.json({ type: 'password_login', username: 'sara_1', password: 'wrong-pass' });
  await waitNext(X, 'login_failed');
  X.json({ type: 'set_password', deviceId: 'dev-x', secret: 'sec-x', password: 'short' });
  assert.equal((await assertNext(X, 'error')).code, 'weak_password');

  // 10ج) طلب صداقة مكرر لنفس الصديق مرفوض
  [X, Y].forEach((c) => c.clear());
  X.json({ type: 'friend_request', toDeviceId: 'dev-y' });
  assert.equal((await assertNext(X, 'error')).code, 'already_friends');
  [X, Y].forEach((c) => c.clear());

  // 10د) الرسائل تتحفظ: Y يقفل الشات، X يبعت، وتظهر لما Y يرجع
  Y.json({ type: 'leave' });
  await assertNext(Y, 'idle');
  X.json({ type: 'message', text: 'أوفلاين', id: 'dm2' });
  assert.equal((await assertNext(X, 'ack')).state, 'delivered');
  X.json({ type: 'friend_ask', friendId: aX.friendId });
  await assertNext(X, 'friend_ask_sent');
  Y.json({ type: 'friend_join', friendId: aY.friendId, deviceId: 'dev-y' });
  const yBack = await assertNext(Y, 'friend_history');
  assert.ok(yBack.messages.some((m) => m.id === 'dm2' && m.text === 'أوفلاين'));
  const queuedAsk = await assertNext(Y, 'friend_ask');
  assert.equal(queuedAsk.from.deviceId, 'dev-x');

  // 10هـ) طلب دردشة من صديق وقبوله
  X.json({ type: 'friend_ask', friendId: aX.friendId });
  const ask = await assertNext(Y, 'friend_ask');
  assert.equal(ask.from.deviceId, 'dev-x');
  Y.json({ type: 'friend_ask_response', accept: true });
  await assertNext(X, 'friend_ask_ok');
  await assertNext(Y, 'friend_ask_ok');
  [X, Y].forEach((c) => c.clear());

  // 10و) الحظر يمنع إعادة المطابقة، وإلغاء الحظر يرجعها
  const P = await connect('10.0.3.1');
  const Q = await connect('10.0.3.2');
  [P, Q].forEach((c) => c.clear());
  P.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-p' });
  Q.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-q', age: 30, gov: 'cairo', showAge: false, showGov: false });
  const pMatched = await assertNext(P, 'matched');
  await assertNext(Q, 'matched');
  assert.equal(pMatched.partner.age, 0, 'السن المخفي لا يُرسل');
  assert.equal(pMatched.partner.gov, '', 'المحافظة المخفية لا تُرسل');
  [P, Q].forEach((c) => c.clear());
  P.json({ type: 'block' });
  await assertNext(Q, 'blocked');
  assert.equal((await assertNext(P, 'block_ack')).peerId, 'dev-q');
  P.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-p' });
  Q.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-q' });
  await assertNone(P, 'matched');
  await assertNone(Q, 'matched');
  P.json({ type: 'get_blocks', deviceId: 'dev-p', secret: 'sec-p' });
  const blockList = await assertNext(P, 'block_list');
  assert.equal(blockList.blocks[0].id, 'dev-q');
  P.json({ type: 'unblock', toDeviceId: 'dev-q' });
  assert.equal((await assertNext(P, 'unblocked')).peerId, 'dev-q');
  await assertNext(P, 'matched');
  await assertNext(Q, 'matched');
  [P, Q].forEach((c) => c.clear());

  // 11) انقطاع النت: رسالة انتظار ثم رجوع لنفس المحادثة
  const M = await connect('10.0.2.1');
  const N = await connect('10.0.2.2');
  [M, N].forEach((c) => c.clear());
  M.json({ type: 'join', ageOk: true, birthOk: true, name: 'مريم', gender: 'girl', deviceId: 'dev-m', country: 'EG' });
  N.json({ type: 'join', ageOk: true, birthOk: true, name: 'زيد', gender: 'boy', deviceId: 'dev-n', country: 'MA' });
  await assertNext(M, 'matched');
  await assertNext(N, 'matched');
  [M, N].forEach((c) => c.clear());
  M.json({ type: 'message', text: 'هل وصلت؟', id: 'dlv1' });
  await assertNext(N, 'message');
  assert.equal((await assertNext(M, 'ack')).state, 'sent');
  N.json({ type: 'delivered', id: 'dlv1' });
  assert.equal((await assertNext(M, 'ack')).state, 'delivered');
  M.json({ type: 'presence', deviceIds: ['dev-n', 'dev-ghost'] });
  const presOnline = await assertNext(M, 'presence');
  assert.deepEqual(presOnline.online, ['dev-n']);
  N.close();
  assert.equal((await assertNext(M, 'peer_net')).status, 'bad');
  await assertNone(M, 'partner_left', 'لازم ينتظر قبل إغلاق المحادثة');
  M.json({ type: 'presence', deviceIds: ['dev-n'] });
  const presOffline = await assertNext(M, 'presence');
  assert.deepEqual(presOffline.online, []);
  assert.ok(presOffline.lastSeen['dev-n'] > 0);

  // رسالة أثناء انقطاع الطرف الآخر: تتأجل وتوصل لما يرجع
  M.json({ type: 'message', text: 'أنا هنا', id: 'dlv2' });
  assert.equal((await assertNext(M, 'ack')).state, 'sent');

  const N2 = await connect('10.0.2.2');
  N2.clear();
  N2.json({ type: 'join', ageOk: true, birthOk: true, name: 'زيد', gender: 'boy', deviceId: 'dev-n', country: 'MA', age: 31, avatar: 'data:image/png;base64,BBBB' });
  const m2 = await assertNext(M, 'matched');
  const n2 = await assertNext(N2, 'matched');
  assert.equal(m2.resumed, true);
  assert.equal(n2.resumed, true);
  assert.equal((await assertNext(M, 'peer_net')).status, 'ok');
  assert.equal(m2.partner.name, 'زيد');
  assert.equal(n2.partner.name, 'مريم');
  assert.equal(m2.partner.deviceId, 'dev-n');
  assert.equal(m2.partner.age, 31);
  assert.equal(m2.partner.avatar, 'data:image/png;base64,BBBB');
  const queued = await assertNext(N2, 'message');
  assert.equal(queued.id, 'dlv2');
  N2.json({ type: 'delivered', id: 'dlv2' });
  assert.equal((await assertNext(M, 'ack')).state, 'delivered');

  // طلب صداقة موجّه لجهاز معيّن (من سجل الدردشات) وقبوله
  [M, N2].forEach((c) => c.clear());
  M.json({ type: 'friend_request', toDeviceId: 'dev-n' });
  const targetedReq = await assertNext(N2, 'friend_request');
  assert.equal(targetedReq.from.deviceId, 'dev-m');
  N2.json({ type: 'friend_response', accept: true });
  const addedM = await assertNext(M, 'friend_added');
  const addedN = await assertNext(N2, 'friend_added');
  assert.equal(addedM.friendId, addedN.friendId);
  M.json({ type: 'friend_request', toDeviceId: 'dev-n' });
  assert.equal((await assertNext(M, 'error')).code, 'already_friends');
  M.json({ type: 'friend_request', toDeviceId: 'dev-none' });
  assert.equal((await assertNext(M, 'error')).code, 'peer_offline');

  // 11ب) الحساب: مزامنة الأصدقاء، استرجاع، وحذف نهائي بعد ٣٠ يوم
  X.json({ type: 'friend_sync', deviceId: 'dev-x', secret: 'sec-x' });
  const synced = await assertNext(X, 'friend_list');
  assert.ok(synced.friends.length >= 1);
  X.json({ type: 'delete_account', deviceId: 'dev-x', secret: 'sec-x' });
  await assertNext(X, 'account_purged');
  const leftover = [...storageData.entries()].filter(
    ([k, rec]) => k.startsWith('friend:') && rec && Array.isArray(rec.members) && rec.members.some((m) => m.deviceId === 'dev-x')
  );
  assert.equal(leftover.length, 0, 'لا تبقى سجلات صداقة بعد الحذف النهائي');

  // لوحة الإدارة: دخول، منح وصول، وحظر جهاز
  const Adm = await connect('10.0.6.1');
  Adm.clear();
  Adm.json({ type: 'admin_login', username: 'Owner', password: 'admin123' });
  assert.equal((await waitNext(Adm, 'admin_ok')).role, 'owner');
  Adm.json({ type: 'admin_grant', username: 'mod_1', password: 'mod-pass-1', role: 'admin' });
  await waitNext(Adm, 'admin_granted');
  Adm.json({ type: 'admin_list' });
  assert.ok((await waitNext(Adm, 'admin_list')).admins.some((a) => a.username === 'mod_1'));
  Adm.json({ type: 'admin_ban', deviceId: 'dev-q' });
  await waitNext(Adm, 'admin_ban_list');
  await waitNext(Q, 'banned_notice');
  const Q2 = await connect('10.0.6.2');
  Q2.clear();
  Q2.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-q' });
  assert.equal((await assertNext(Q2, 'error')).code, 'banned');
  Q2.close();
  Adm.close();

  console.log('✓ اختبار منطق Cloudflare Workers نجح');
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل الاختبار:', err.message);
  process.exit(1);
});
