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

(async () => {
  const { Lobby } = await import('../worker/chat-worker.js');
  const lobby = new Lobby({}, {});
  const connect = async (ip) => {
    const pair = new WebSocketPair();
    await lobby.acceptSocket(pair[1], new Request('http://x/ws', { headers: { 'cf-connecting-ip': ip } }));
    pair[1].clear();
    return pair[1];
  };

  const A = await connect('10.0.0.1');
  const B = await connect('10.0.0.2');
  const C = await connect('10.0.0.3');
  [A, B, C].forEach((c) => c.clear());

  // 1) تأكيد السن إجباري
  A.json({ type: 'join' });
  assert.equal((await assertNext(A, 'error')).code, 'age_required');

  // 2) مطابقة A + B
  A.json({ type: 'join', ageOk: true });
  await assertNext(A, 'waiting');
  B.json({ type: 'join', ageOk: true });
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
  C.json({ type: 'join', ageOk: true });
  await assertNext(B, 'matched');
  await assertNext(C, 'matched');
  [A, B, C].forEach((c) => c.clear());

  // 6) B يبلّغ عن C → لا إعادة مطابقة بينهما
  B.json({ type: 'report', reason: 'إزعاج' });
  assert.equal((await assertNext(C, 'partner_left')).reason, 'ended');
  await assertNext(B, 'reported');
  await assertNext(B, 'waiting');
  A.json({ type: 'join', ageOk: true });
  await assertNext(A, 'matched');
  await assertNext(B, 'matched');
  await assertNone(C, 'matched');

  // 7) خروج B → A يُخطَر
  B.close();
  assert.equal((await assertNext(A, 'partner_left')).reason, 'disconnect');

  // 8) A وC يتطابقان بعد البحث
  A.clear();
  C.clear();
  A.json({ type: 'join', ageOk: true });
  await assertNext(A, 'waiting');
  C.json({ type: 'join', ageOk: true });
  await assertNext(A, 'matched');
  await assertNext(C, 'matched');

  // 9) إلغاء البحث
  A.json({ type: 'cancel' });
  await assertNext(A, 'idle');
  assert.equal((await assertNext(C, 'partner_left')).reason, 'skip');

  console.log('✓ اختبار منطق Cloudflare Workers نجح');
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل الاختبار:', err.message);
  process.exit(1);
});
