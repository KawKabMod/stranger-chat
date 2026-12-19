'use strict';

/**
 * اختبار منطق المطابقة والدردشة بدون شبكة:
 * نستدعي handleConnection مباشرةً بمقابس وهمية.
 * التشغيل: npm test  (أو node test/chat.test.js)
 */

const assert = require('assert');
const { EventEmitter } = require('events');

process.env.PORT = '0';
const { handleConnection, server } = require('../server.js');

class FakeSocket extends EventEmitter {
  constructor(name, ip) {
    super();
    this.name = name;
    this.OPEN = 1;
    this.readyState = 1;
    this.inbox = [];
    this.req = { headers: { 'x-forwarded-for': ip }, socket: { remoteAddress: ip } };
    handleConnection(this, this.req);
  }
  send(data) {
    if (this.readyState !== this.OPEN) return;
    this.inbox.push(JSON.parse(data));
  }
  ping() {}
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.emit('close');
  }
  terminate() {
    this.close();
  }
  json(obj) {
    this.emit('message', Buffer.from(JSON.stringify(obj)));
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

const tick = () => new Promise((r) => setImmediate(r));
const assertNext = async (c, type) => {
  await tick();
  const m = c.take(type);
  assert.ok(m, `${c.name}: expected "${type}", inbox=${JSON.stringify(c.inbox)}`);
  return m;
};
const assertNone = async (c, type) => {
  await tick();
  assert.equal(c.has(type), false, `${c.name}: unexpected "${type}" in ${JSON.stringify(c.inbox)}`);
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
  const A = new FakeSocket('A', '10.0.0.1');
  const B = new FakeSocket('B', '10.0.0.2');
  const C = new FakeSocket('C', '10.0.0.3');
  await tick();
  // إشعارات الاتصال الأولية
  [A, B, C].forEach((c) => c.clear());

  // 1) لا يمكن الدخول بدون تأكيد السن
  A.json({ type: 'join' });
  assert.equal((await assertNext(A, 'error')).code, 'age_required');
  A.json({ type: 'join', ageOk: true });
  assert.equal((await assertNext(A, 'error')).code, 'birth_required');
  await assertNone(A, 'waiting');

  // 2) مطابقة A مع B
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'waiting');
  B.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(B, 'matched');
  A.clear();
  B.clear();

  // 3) تمرير الرسائل ومؤشر الكتابة
  A.json({ type: 'typing' });
  await assertNext(B, 'typing');
  A.json({ type: 'message', text: 'أهلًا' });
  assert.equal((await assertNext(B, 'message')).text, 'أهلًا');
  await assertNone(A, 'message'); // لا يُرسل المرسل لنفسه ولا يُحفظ

  // 4) رسالة فارغة أو طويلة جدًا
  A.json({ type: 'message', text: '   ' });
  await assertNone(B, 'message');
  A.json({ type: 'message', text: 'x'.repeat(1001) });
  assert.equal((await assertNext(A, 'error')).code, 'too_long');
  await assertNone(B, 'message');

  // 5) الإرسال السريع جدًا يُرفض (رسالة "أهلًا" السابقة محسوبة ضمن النافذة)
  for (let i = 0; i < 6; i++) A.json({ type: 'message', text: 'س' + i });
  for (let i = 0; i < 5; i++) await assertNext(B, 'message');
  assert.equal((await assertNext(A, 'error')).code, 'slow_down');
  await assertNone(B, 'message');

  // 6) B يتخطى: A يُخطَر، B ينتظر، C يدخل فيتطابق مع B
  B.clear();
  B.json({ type: 'skip' });
  assert.equal((await assertNext(A, 'partner_left')).reason, 'skip');
  await assertNext(B, 'waiting');
  C.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(B, 'matched');
  await assertNext(C, 'matched');
  [A, B, C].forEach((c) => c.clear());

  // 7) B يبلّغ عن C: C يُفصل، B يُبلَّغ ويُعاد للبحث
  B.json({ type: 'report', reason: 'إزعاج' });
  assert.equal((await assertNext(C, 'partner_left')).reason, 'ended');
  await assertNext(B, 'reported');
  await assertNext(B, 'waiting');

  // 8) A ينضم: يتطابق مع B، وC لا يتطابق مع B مرة أخرى
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(B, 'matched');
  await assertNone(C, 'matched');
  await assertNone(C, 'waiting'); // C عاد للخمول بعد أن أبلغ عنه B

  // 9) خروج B: A يُخطَر بانقطاع الاتصال
  B.close();
  assert.equal((await assertNext(A, 'partner_left')).reason, 'disconnect');

  // 10) A وC يبدآن بحثًا جديدًا فيتطابقان (لا بلاغ بينهما)
  A.clear();
  C.clear();
  A.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'waiting');
  C.json({ type: 'join', ageOk: true, birthOk: true });
  await assertNext(A, 'matched');
  await assertNext(C, 'matched');

  // 11) إلغاء البحث يفصل الطرفين
  A.json({ type: 'cancel' });
  await assertNext(A, 'idle');
  assert.equal((await assertNext(C, 'partner_left')).reason, 'skip');

  // 12) انقطاع النت ثم رجوع لنفس المحادثة بنفس معرّف الجهاز
  const M = new FakeSocket('M', '10.0.0.7');
  const N = new FakeSocket('N', '10.0.0.8');
  await tick();
  M.clear(); N.clear();
  M.json({ type: 'join', ageOk: true, birthOk: true, name: 'مريم', gender: 'girl', deviceId: 'dev-m' });
  N.json({ type: 'join', ageOk: true, birthOk: true, name: 'زيد', gender: 'boy', deviceId: 'dev-n' });
  await assertNext(M, 'matched');
  await assertNext(N, 'matched');
  M.clear(); N.clear();
  M.json({ type: 'message', text: 'هل وصلت؟', id: 'dlv1' });
  await assertNext(N, 'message');
  assert.equal((await assertNext(M, 'ack')).state, 'sent');
  N.json({ type: 'delivered', id: 'dlv1' });
  assert.equal((await assertNext(M, 'ack')).state, 'delivered');
  N.json({ type: 'heard', id: 'dlv1' });
  assert.equal((await assertNext(M, 'ack')).state, 'heard');

  M.json({ type: 'presence', deviceIds: ['dev-n', 'dev-ghost'] });
  const presOnline = await assertNext(M, 'presence');
  assert.deepEqual(presOnline.online, ['dev-n']);
  N.close();
  assert.equal((await assertNext(M, 'peer_net')).status, 'bad');
  await assertNone(M, 'partner_left');
  M.json({ type: 'presence', deviceIds: ['dev-n'] });
  const presOffline = await assertNext(M, 'presence');
  assert.deepEqual(presOffline.online, []);
  assert.ok(presOffline.lastSeen['dev-n'] > 0);

  // رسالة أثناء انقطاع الطرف الآخر: تتأجل وتوصل لما يرجع
  M.json({ type: 'message', text: 'أنا هنا', id: 'dlv2' });
  assert.equal((await assertNext(M, 'ack')).state, 'sent');

  const N2 = new FakeSocket('N2', '10.0.0.8');
  await tick();
  N2.clear();
  N2.json({ type: 'join', ageOk: true, birthOk: true, name: 'زيد', gender: 'boy', deviceId: 'dev-n', age: 30, avatar: 'data:image/png;base64,BBBB' });
  const m2 = await assertNext(M, 'matched');
  const n2 = await assertNext(N2, 'matched');
  assert.equal(m2.resumed, true);
  assert.equal(n2.resumed, true);
  assert.equal(m2.partner.deviceId, 'dev-n');
  assert.equal(m2.partner.age, 30);
  assert.equal((await assertNext(M, 'peer_net')).status, 'ok');
  const queued = await assertNext(N2, 'message');
  assert.equal(queued.id, 'dlv2');
  N2.json({ type: 'delivered', id: 'dlv2' });
  assert.equal((await assertNext(M, 'ack')).state, 'delivered');
  assert.equal(m2.partner.avatar, 'data:image/png;base64,BBBB');

  // 12ب) تحديث الملف: الاسم والصورة يصلان للطرف الآخر، والصورة غير الصالحة تُتجاهل
  M.clear(); N2.clear();
  M.json({ type: 'profile_update', name: 'مريم٢', avatar: 'data:image/jpeg;base64,AAAA' });
  const peerProfile = await assertNext(N2, 'peer_profile');
  assert.equal(peerProfile.profile.name, 'مريم٢');
  assert.equal(peerProfile.profile.gender, 'girl');
  assert.equal(peerProfile.profile.avatar, 'data:image/jpeg;base64,AAAA');
  M.json({ type: 'profile_update', name: 'مريم٣', avatar: 'data:text/html;base64,AAAA' });
  const peerProfile2 = await assertNext(N2, 'peer_profile');
  assert.equal(peerProfile2.profile.name, 'مريم٣');
  assert.equal(peerProfile2.profile.avatar, '');

  // 12ج) الرسالة الصوتية مسموحة في الشات الخاص فقط
  M.clear(); N2.clear();
  M.json({ type: 'message', kind: 'voice', audio: 'data:audio/webm;codecs=opus;base64,AAAA', duration: 5, id: 'v1' });
  assert.equal((await assertNext(M, 'error')).code, 'voice_private_only');
  await assertNone(N2, 'message');

  // 12د) طلب صداقة موجّه لجهاز معيّن (من سجل الدردشات) وقبوله
  M.clear(); N2.clear();
  M.json({ type: 'friend_request', toDeviceId: 'dev-n' });
  const targetedReq = await assertNext(N2, 'friend_request');
  assert.equal(targetedReq.from.deviceId, 'dev-m');
  assert.equal(targetedReq.from.name, 'مريم٣');
  N2.json({ type: 'friend_response', accept: true });
  const addedM = await assertNext(M, 'friend_added');
  const addedN = await assertNext(N2, 'friend_added');
  assert.equal(addedM.friendId, addedN.friendId);
  M.json({ type: 'friend_request', toDeviceId: 'dev-n' });
  assert.equal((await assertNext(M, 'error')).code, 'already_friends');
  M.json({ type: 'friend_request', toDeviceId: 'dev-none' });
  assert.equal((await assertNext(M, 'error')).code, 'peer_offline');

  // 12هـ) الحظر يمنع إعادة المطابقة، وإلغاء الحظر يرجعها
  const P = new FakeSocket('P', '10.0.1.9');
  const Q = new FakeSocket('Q', '10.0.1.10');
  await tick();
  P.clear(); Q.clear();
  P.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-p' });
  Q.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-q', age: 30, gov: 'cairo', showAge: false, showGov: false });
  const pMatched = await assertNext(P, 'matched');
  await assertNext(Q, 'matched');
  assert.equal(pMatched.partner.age, 0, 'السن المخفي لا يُرسل');
  assert.equal(pMatched.partner.gov, '', 'المحافظة المخفية لا تُرسل');
  P.clear(); Q.clear();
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
  P.close(); Q.close();

  // 12و) الحساب: مزامنة الأصدقاء، استرجاع، وحذف نهائي بعد ٣٠ يوم
  const U = new FakeSocket('U', '10.0.2.9');
  const V = new FakeSocket('V', '10.0.2.10');
  await tick();
  U.clear(); V.clear();
  U.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-u' });
  V.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-v' });
  await assertNext(U, 'matched');
  await assertNext(V, 'matched');
  U.clear(); V.clear();
  U.json({ type: 'friend_request' });
  await assertNext(V, 'friend_request');
  V.json({ type: 'friend_response', accept: true });
  const addedU = await assertNext(U, 'friend_added');
  await assertNext(V, 'friend_added');

  U.json({ type: 'friend_sync', deviceId: 'dev-u', secret: 'sec-u' });
  const synced = await assertNext(U, 'friend_list');
  assert.ok(synced.friends.some((f) => f.friendId === addedU.friendId && f.peerId === 'dev-v'));

  U.json({ type: 'message', text: 'رد على رسالة', id: 'rep1', replyTo: { id: 'm1', name: '<b>ف</b>', text: 'اقتباس <script>' } });
  const repMsg = await assertNext(V, 'message');
  assert.deepEqual(repMsg.replyTo, { id: 'm1', name: 'bف/b', text: 'اقتباس script' });

  // 12ز) اسم المستخدم: تسجيل، تحقق من التكرار، والبحث
  U.json({ type: 'profile_update', username: 'mariam_1', gov: 'cairo' });
  const upd = await assertNext(V, 'peer_profile');
  assert.equal(upd.profile.username, 'mariam_1');
  assert.equal(upd.profile.gov, 'cairo');
  V.json({ type: 'check_username', username: 'mariam_1', deviceId: 'dev-v' });
  assert.equal((await assertNext(V, 'username_taken')).username, 'mariam_1');
  V.json({ type: 'check_username', username: 'mariam_1', deviceId: 'dev-u' });
  assert.equal((await assertNext(V, 'username_ok')).username, 'mariam_1');
  V.json({ type: 'search_user', username: 'mariam_1' });
  const found = await assertNext(V, 'user_found');
  assert.equal(found.user.deviceId, 'dev-u');
  assert.equal(found.user.gov, 'cairo');
  assert.equal(found.user.username, 'mariam_1');
  V.json({ type: 'search_user', username: 'nobody_zzz' });
  assert.equal((await assertNext(V, 'user_not_found')).username, 'nobody_zzz');
  U.json({ type: 'account_login', deviceId: 'dev-u', secret: 'sec-u', username: 'mariam_1' });
  assert.equal((await assertNext(U, 'login_ok')).deviceId, 'dev-u');
  U.json({ type: 'account_login', deviceId: 'dev-u', secret: 'wrong', username: 'mariam_1' });
  await assertNext(U, 'login_failed');
  U.json({ type: 'account_login', deviceId: 'dev-u', secret: 'sec-u', username: 'other_1' });
  await assertNext(U, 'login_failed');
  U.json({ type: 'set_password', deviceId: 'dev-u', secret: 'sec-u', password: 'strong-pass-1' });
  await waitNext(U, 'password_set');
  U.json({ type: 'password_login', username: 'mariam_1', password: 'strong-pass-1' });
  const pwOk = await waitNext(U, 'login_ok');
  assert.equal(pwOk.deviceId, 'dev-u');
  assert.equal(pwOk.secret, 'sec-u');
  U.json({ type: 'password_login', username: 'mariam_1', password: 'wrong-pass' });
  await waitNext(U, 'login_failed');
  U.json({ type: 'set_password', deviceId: 'dev-u', secret: 'sec-u', password: 'short' });
  assert.equal((await assertNext(U, 'error')).code, 'weak_password');

  // لوحة الإدارة: دخول، متابعة، تحذير، إنهاء، ومنح وصول
  const Adm = new FakeSocket('Adm', '10.0.5.1');
  await tick();
  Adm.clear();
  Adm.json({ type: 'admin_login', username: 'Owner', password: 'admin123' });
  assert.equal((await waitNext(Adm, 'admin_ok')).role, 'owner');
  Adm.json({ type: 'admin_chats' });
  const chatsMsg = await waitNext(Adm, 'admin_chats');
  const target = chatsMsg.chats.find((c) => [c.a.deviceId, c.b.deviceId].includes('dev-u'));
  assert.ok(target, 'المحادثة النشطة ظاهرة للأدمن');
  Adm.json({ type: 'admin_watch', key: target.key });
  await waitNext(Adm, 'admin_watching');
  U.json({ type: 'message', text: 'رسالة متابعة', id: 'mon1' });
  const mirror = await waitNext(Adm, 'admin_message');
  assert.equal(mirror.text, 'رسالة متابعة');
  Adm.json({ type: 'admin_warn', key: target.key, text: 'التزم بالشروط' });
  assert.equal((await waitNext(U, 'admin_warning')).text, 'التزم بالشروط');
  assert.equal((await waitNext(V, 'admin_warning')).text, 'التزم بالشروط');
  Adm.json({ type: 'admin_end', key: target.key });
  await waitNext(U, 'admin_ended');
  await waitNext(V, 'admin_ended');

  U.json({ type: 'delete_account', deviceId: 'dev-u', secret: 'sec-u' });
  await assertNext(U, 'account_purged');

  V.json({ type: 'friend_join', friendId: addedU.friendId, deviceId: 'dev-v' });
  assert.equal((await assertNext(V, 'error')).code, 'friend_not_found');

  // حظر من اللوحة: الطرف الحالي بيتطرد وأي دخول جديد بيترفض
  Adm.json({ type: 'admin_ban', deviceId: 'dev-v' });
  await waitNext(Adm, 'admin_ban_list');
  await waitNext(V, 'banned_notice');
  const V2 = new FakeSocket('V2', '10.0.5.9');
  await tick();
  V2.clear();
  V2.json({ type: 'join', ageOk: true, birthOk: true, deviceId: 'dev-v' });
  assert.equal((await assertNext(V2, 'error')).code, 'banned');
  V2.close();
  U.close(); V.close(); Adm.close();

  // 13) إغلاق كل الاتصالات
  A.close();
  C.close();
  M.close();
  N2.close();
  await tick();

  console.log('✓ كل الاختبارات نجحت');
  server.close();
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل الاختبار:', err.message);
  process.exit(1);
});
