'use strict';

/**
 * اختبار واجهة الصفحة الرئيسية بدون متصفح:
 * نشغّل public/js/app.js داخل DOM وWebSocket وهميين ونتأكد من انتقالات الحالة.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));

class FakeEl {
  constructor(id, hidden = false) {
    this.id = id;
    this.hidden = hidden;
    this.textContent = '';
    this._innerHTML = '';
    this.className = '';
    this.value = '';
    this.children = [];
    this.listeners = {};
    this.parentElement = null;
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.focused = false;
  }
  get innerHTML() {
    return this._innerHTML;
  }
  set innerHTML(value) {
    this._innerHTML = value;
    if (value === '') this.children = [];
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  dispatch(type, event = {}) {
    event.preventDefault ||= () => {};
    event.target ||= this;
    for (const fn of this.listeners[type] || []) fn(event);
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
  focus() {
    this.focused = true;
  }
  scrollIntoView() {}
  querySelector() {
    return { value: 'إزعاج' };
  }
}

const initiallyHidden = new Set(['ageGate', 'ageDenied', 'chatSection', 'searchRing', 'typingRow', 'chatForm', 'cancelSearchBtn', 'reportModal', 'toast']);
const els = {};
for (const id of htmlIds) els[id] = new FakeEl(id, initiallyHidden.has(id));
els.reportBtn.parentElement = els.skipBtn.parentElement = els.headActions = new FakeEl('headActions');

const created = [];
const store = {};

class FakeWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    this.listeners = {};
    created.push(this);
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  emit(type, event = {}) {
    for (const fn of this.listeners[type] || []) fn(event);
  }
  open() {
    this.readyState = 1;
    this.emit('open');
  }
  send(data) {
    this.sent.push(JSON.parse(data));
  }
  server(obj) {
    this.emit('message', { data: JSON.stringify(obj) });
  }
  last(type) {
    return [...this.sent].reverse().find((m) => m.type === type);
  }
}

const document = {
  getElementById(id) {
    if (!els[id]) throw new Error('missing element id: ' + id);
    return els[id];
  },
  createElement() {
    return new FakeEl('created');
  },
  addEventListener() {},
};

const sandbox = {
  document,
  window: {},
  location: { protocol: 'http:', host: 'example.test' },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => (store[k] = String(v)),
    removeItem: (k) => delete store[k],
  },
  WebSocket: FakeWebSocket,
  setTimeout: (fn) => 1,
  clearTimeout: () => {},
  console,
};

const tick = () => new Promise((r) => setImmediate(r));

(async () => {
  vm.runInNewContext(appJs, sandbox, { filename: 'app.js' });
  await tick();

  // 1) بوابة السن ظاهرة لأول زيارة
  assert.equal(els.ageGate.hidden, false);
  assert.equal(created.length, 1, 'يفتح اتصالًا خفيفًا لعدّاد المتصلين');
  const ws = created[0];
  assert.equal(ws.url, 'ws://example.test/ws');
  ws.open();
  assert.equal(ws.last('join'), undefined, 'لا ينضم تلقائيًا قبل الضغط');

  // 2) عدّاد المتصلين
  ws.server({ type: 'online', count: 12 });
  assert.equal(els.onlineCount.textContent, '١٢');

  // 3) رفض السن
  els.ageNo.dispatch('click');
  assert.equal(els.ageDenied.hidden, false);
  els.ageBack.dispatch('click');
  assert.equal(els.ageGate.hidden, false);
  els.ageYes.dispatch('click');
  assert.equal(els.ageGate.hidden, true);
  assert.equal(store['strangerchat:age'], 'yes');

  // 4) بدء الدردشة
  els.startBtn.dispatch('click');
  await tick();
  assert.equal(els.chatSection.hidden, false);
  assert.deepEqual(ws.last('join'), { type: 'join', ageOk: true });
  assert.equal(els.overlayTitle.textContent, 'جاري البحث عن شخص جديد…');
  assert.equal(els.chatForm.hidden, true);
  assert.equal(els.headActions.hidden, true);

  // 5) المطابقة
  ws.server({ type: 'matched' });
  assert.equal(els.chatOverlay.hidden, true);
  assert.equal(els.chatForm.hidden, false);
  assert.equal(els.chatBody.hidden, false);
  assert.equal(els.headActions.hidden, false);
  assert.equal(els.peerName.textContent, 'غريب');
  assert.equal(els.chatBody.children.length, 1);
  assert.equal(els.chatBody.children[0].className, 'msg msg--system');

  // 6) إرسال رسالة
  els.msgInput.value = 'مرحبًا';
  els.chatForm.dispatch('submit');
  assert.deepEqual(ws.last('message'), { type: 'message', text: 'مرحبًا' });
  assert.equal(els.chatBody.children[1].textContent, 'مرحبًا');
  assert.equal(els.chatBody.children[1].className, 'msg msg--mine');
  assert.equal(els.msgInput.value, '');

  // 7) استقبال رسالة + مؤشر كتابة
  ws.server({ type: 'typing' });
  assert.equal(els.typingRow.hidden, false);
  ws.server({ type: 'message', text: '<script>alert(1)</script>' });
  const lastBubble = els.chatBody.children[els.chatBody.children.length - 1];
  assert.equal(lastBubble.textContent, '<script>alert(1)</script>');
  assert.equal(lastBubble.innerHTML, '', 'الرسالة تُعرض كنص فقط');
  assert.equal(lastBubble.className, 'msg msg--theirs');
  assert.equal(els.typingRow.hidden, true);

  // 8) التخطي
  els.skipBtn.dispatch('click');
  assert.deepEqual(ws.last('skip'), { type: 'skip' });
  assert.equal(els.chatForm.hidden, true);
  assert.equal(els.chatOverlay.hidden, false);
  ws.server({ type: 'matched' });
  ws.server({ type: 'partner_left', reason: 'skip' });
  assert.equal(els.overlayTitle.textContent, 'الطرف الآخر انتقل لمحادثة أخرى');
  assert.equal(els.chatBody.children.length, 0);

  // 9) الإبلاغ
  ws.server({ type: 'matched' });
  els.reportBtn.dispatch('click');
  assert.equal(els.reportModal.hidden, false);
  els.confirmReport.dispatch('click');
  assert.deepEqual(ws.last('report'), { type: 'report', reason: 'إزعاج' });
  assert.equal(els.reportModal.hidden, true);
  ws.server({ type: 'reported' });
  assert.equal(els.toast.hidden, false);
  ws.server({ type: 'waiting' });
  assert.equal(els.overlayTitle.textContent, 'جاري البحث عن شخص جديد…');

  // 10) إلغاء البحث
  els.cancelSearchBtn.dispatch('click');
  assert.deepEqual(ws.last('cancel'), { type: 'cancel' });
  ws.server({ type: 'idle' });
  assert.equal(els.overlayTitle.textContent, 'جاهز للدردشة؟');

  // 11) انقطاع الاتصال أثناء الدردشة
  ws.server({ type: 'matched' });
  ws.readyState = 3;
  ws.emit('close');
  assert.equal(els.overlayTitle.textContent, 'انقطع الاتصال بالسيرفر');
  assert.equal(els.chatForm.hidden, true);

  console.log('✓ اختبار الواجهة نجح');
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل اختبار الواجهة:', err.message);
  process.exit(1);
});
