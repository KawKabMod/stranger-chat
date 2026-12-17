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
  await assertNone(A, 'waiting');

  // 2) مطابقة A مع B
  A.json({ type: 'join', ageOk: true });
  await assertNext(A, 'waiting');
  B.json({ type: 'join', ageOk: true });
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
  C.json({ type: 'join', ageOk: true });
  await assertNext(B, 'matched');
  await assertNext(C, 'matched');
  [A, B, C].forEach((c) => c.clear());

  // 7) B يبلّغ عن C: C يُفصل، B يُبلَّغ ويُعاد للبحث
  B.json({ type: 'report', reason: 'إزعاج' });
  assert.equal((await assertNext(C, 'partner_left')).reason, 'ended');
  await assertNext(B, 'reported');
  await assertNext(B, 'waiting');

  // 8) A ينضم: يتطابق مع B، وC لا يتطابق مع B مرة أخرى
  A.json({ type: 'join', ageOk: true });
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
  A.json({ type: 'join', ageOk: true });
  await assertNext(A, 'waiting');
  C.json({ type: 'join', ageOk: true });
  await assertNext(A, 'matched');
  await assertNext(C, 'matched');

  // 11) إلغاء البحث يفصل الطرفين
  A.json({ type: 'cancel' });
  await assertNext(A, 'idle');
  assert.equal((await assertNext(C, 'partner_left')).reason, 'skip');

  // 12) إغلاق كل الاتصالات
  A.close();
  C.close();
  await tick();

  console.log('✓ كل الاختبارات نجحت');
  server.close();
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل الاختبار:', err.message);
  process.exit(1);
});
