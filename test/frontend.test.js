'use strict';

/**
 * اختبار واجهة طيف بدون متصفح:
 * DOM وWebSocket وهميان، ونتأكد من اللغتين والثيم والملف والردود والأصدقاء ورسالة النت.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const rxEmojis = [...html.matchAll(/class="rx-opt" data-emoji="([^"]+)"/g)].map((m) => m[1]);

const EXPECTED_REACTIONS = ['❤️', '😍', '😔', '😂', '🙂', '🫣', '🥲', '🙈', '🤍', '👍', '👌'];
const NET_BAD_AR = 'النت مش حلو عند الطرف الاخر برجاء الانتظار ...';
const NET_BAD_EN = "The other person's internet isn't great right now. Please wait ...";
const AVATAR_DATA = 'data:image/jpeg;base64,AAAA';
const VOICE_DATA = 'data:audio/webm;codecs=opus;base64,AAAA';

const allEls = [];
class FakeEl {
  constructor(id, hidden = false) {
    this.id = id;
    this.hidden = hidden;
    this.textContent = '';
    this._innerHTML = '';
    this.className = '';
    this.value = '';
    this.placeholder = '';
    this.attributes = {};
    this.dataset = {};
    this.children = [];
    this.listeners = {};
    this.parentElement = null;
    this.style = {};
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.focused = false;
    const classes = new Set();
    this.classList = {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        const on = force === undefined ? !classes.has(c) : Boolean(force);
        if (on) classes.add(c); else classes.delete(c);
        return on;
      },
      contains: (c) => classes.has(c),
    };
    allEls.push(this);
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(value) {
    this._innerHTML = value;
    if (value === '') this.children = [];
  }
  getAttribute(k) { return this.attributes[k] !== undefined ? this.attributes[k] : null; }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'data-i18n') this.datasetI18n = String(v);
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event = {}) {
    event.preventDefault ||= () => {};
    event.stopPropagation ||= () => {};
    event.target ||= this;
    for (const fn of this.listeners[type] || []) fn(event);
  }
  appendChild(child) { this.children.push(child); child.parentElement = this; return child; }
  focus() { this.focused = true; }
  scrollIntoView() {}
  querySelector(selector) {
    if (selector.includes('reason')) return { value: 'إزعاج' };
    if (selector === '.rx-bar') return this.children.find((c) => c.className === 'rx-bar') || null;
    if (selector.startsWith('.rx-')) {
      const cls = selector.slice(1);
      return this.children.find((c) => c.className.split(' ').includes(cls)) || null;
    }
    return null;
  }
  remove() {
    if (!this.parentElement) return;
    const i = this.parentElement.children.indexOf(this);
    if (i !== -1) this.parentElement.children.splice(i, 1);
    this.parentElement = null;
  }
  getContext() {
    return { drawImage() {} };
  }
  toDataURL() {
    return AVATAR_DATA;
  }
}

const initiallyHidden = new Set([
  'ageGate', 'ageDenied', 'profileGate', 'chatScreen', 'searchRing', 'typingRow',
  'chatForm', 'chatBody', 'cancelSearchBtn', 'reportModal', 'rxPicker',
  'friendReqModal', 'friendCodeModal', 'friendsModal', 'toast', 'notifModal', 'historyModal', 'recUi',
  'blockModal', 'blockedBar', 'replyPreview', 'deletedGate', 'accountModal', 'profileAccountRow', 'endedBar', 'emojiPanel', 'avatarModal',
  'peerUser', 'peerGov', 'dmBadge', 'userResult', 'blocksModal', 'requestTag', 'govLockHint', 'avatarBio', 'themeMenu', 'peerBio', 'profileExtra', 'dmBadgeHome',
]);
const els = {};
for (const id of htmlIds) els[id] = new FakeEl(id, initiallyHidden.has(id));

// انسخ وسم data-i18n / data-i18n-ph من HTML للعناصر الوهمية
for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) {
  // نربطها بأول عنصر له id داخل نفس الوسم تقريبًا: يكفي لاختبار الترجمة العامة
}
for (const [id, el] of Object.entries(els)) {
  if (id === 'netBannerText') el.setAttribute('data-i18n', 'netBad');
  if (id === 'msgInput') el.setAttribute('data-i18n-ph', 'msgPlaceholder');
}

// أزرار الردود من ملف HTML
for (const emoji of rxEmojis) {
  const el = new FakeEl('rx-opt');
  el.className = 'rx-opt';
  el.setAttribute('data-emoji', emoji);
}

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
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  emit(type, event = {}) { for (const fn of this.listeners[type] || []) fn(event); }
  open() { this.readyState = 1; this.emit('open'); }
  send(data) { this.sent.push(JSON.parse(data)); }
  server(obj) { this.emit('message', { data: JSON.stringify(obj) }); }
  last(type) { return [...this.sent].reverse().find((m) => m.type === type); }
}

const metaEl = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } };
const document = {
  title: '',
  body: new FakeEl('body'),
  documentElement: { lang: 'ar', dir: 'rtl', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } },
  getElementById(id) {
    if (!els[id]) throw new Error('missing element id: ' + id);
    return els[id];
  },
  createElement() { return new FakeEl('created'); },
  querySelector(selector) {
    if (selector === 'meta[name="theme-color"]') return metaEl;
    return null;
  },
  querySelectorAll(selector) {
    if (selector === '.rx-opt') return allEls.filter((el) => el.className === 'rx-opt');
    if (selector === '[data-i18n]') return allEls.filter((el) => el.getAttribute('data-i18n'));
    if (selector === '[data-i18n-ph]') return allEls.filter((el) => el.getAttribute('data-i18n-ph'));
    return [];
  },
  addEventListener() {},
};

const sandbox = {
  document,
  window: { scrollTo() {} },
  location: { protocol: 'http:', host: 'example.test' },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  },
  WebSocket: FakeWebSocket,
  URL: { createObjectURL: () => 'blob:fake', revokeObjectURL() {} },
  Image: class {
    constructor() { this.naturalWidth = 400; this.naturalHeight = 300; }
    set src(value) {
      this._src = value;
      Promise.resolve().then(() => { if (this.onload) this.onload(); });
    }
    get src() { return this._src; }
  },
  setTimeout: () => 1,
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  console,
};

const tick = () => new Promise((r) => setImmediate(r));

(async () => {
  // 0)reaction set كما هو مطلوب بالترتيب
  assert.deepEqual(rxEmojis, EXPECTED_REACTIONS);

  vm.runInNewContext(appJs, sandbox, { filename: 'app.js' });
  await tick();

  // 1) بوابة السن والاتصال الخفيف عدّاد فقط
  assert.equal(els.ageGate.hidden, false);
  assert.equal(created.length, 1);
  const ws = created[0];
  assert.equal(ws.url, 'ws://example.test/ws');
  ws.open();
  assert.equal(ws.last('join'), undefined);
  assert.ok(ws.last('ping'), 'قياس النت يبدأ مع الاتصال');
  assert.deepEqual(ws.last('friend_sync'), { type: 'friend_sync', deviceId: store['tayf:device'], secret: store['tayf:secret'] });
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');

  // 2) عدّاد المتصلين
  ws.server({ type: 'online', count: 12 });
  assert.equal(els.onlineCount.textContent, '١٢');
  assert.equal(els.chatOnlineCount.textContent, '١٢');

  // 3) رفض السن ثم تأكيده
  els.ageNo.dispatch('click');
  assert.equal(els.ageDenied.hidden, false);
  els.ageBack.dispatch('click');
  assert.equal(els.ageGate.hidden, false);
  els.ageYes.dispatch('click');
  assert.equal(store['tayf:age'], 'yes');
  assert.equal(els.profileGate.hidden, false);
  assert.equal(els.profileExtra.hidden, true, 'أول تسجيل: الاسم واليوزر والتاريخ والجنس فقط');

  // 4) الملف: اسم + جنس + تاريخ ميلاد (ورفض القاصر)
  els.nameInput.value = 'نور';
  els.genderGirl.dispatch('click');
  els.birthInput.value = '2015-01-01';
  els.profileSave.dispatch('click');
  assert.equal(els.profileGate.hidden, false, 'قاصر لا يكمل');
  assert.match(els.profileError.textContent, /١٨/);
  els.birthInput.value = '1990-05-05';
  els.nameInput.value = 'admin';
  els.profileSave.dispatch('click');
  assert.equal(els.profileGate.hidden, false, 'اسم غير مقبول لا يكمل');
  assert.match(els.profileError.textContent, /اسم/);
  els.nameInput.value = 'نور';
  els.usernameInput.value = 'noor_1';
  els.profilePassword.value = 'strong-pass';
  els.showGovInput.checked = true;
  els.showAgeInput.checked = true;
  els.profileSave.dispatch('click');
  await tick();
  assert.deepEqual(ws.last('check_username'), { type: 'check_username', username: 'noor_1', deviceId: store['tayf:device'] });
  assert.equal(els.profileGate.hidden, false, 'بانتظار التحقق من اسم المستخدم');
  ws.server({ type: 'username_ok', username: 'noor_1' });
  assert.equal(els.profileGate.hidden, true);
  await tick();
  assert.equal(ws.last('set_password').password, 'strong-pass');
  assert.deepEqual(JSON.parse(store['tayf:profile']), { name: 'نور', username: 'noor_1', gender: 'girl', birth: '1990-05-05', gov: '', bio: '', bioPrivacy: 'all', showGov: true, showAge: true });
  assert.ok(els.myAvatar.innerHTML.includes('<svg'), 'أفاتار بالجنس');
  assert.ok(els.myAvatar.classList.contains('avatar--girl'));
  assert.equal(els.myName.textContent, 'نور');
  // كود الحساب بيظهر أول مرة وبعدها يتقفل
  assert.equal(els.accountModal.hidden, false);
  assert.ok(els.accountCode.textContent.startsWith('TAYF.'));
  els.closeAccount.dispatch('click');
  assert.equal(els.accountModal.hidden, true);

  // 5) الثيمات في قائمة اختيار
  els.themeBtn.dispatch('click');
  assert.equal(els.themeMenu.hidden, false);
  els.themeOptLight.dispatch('click');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(store['tayf:theme'], 'light');
  assert.equal(els.themeMenu.hidden, true);
  els.themeBtn.dispatch('click');
  els.themeOptNight.dispatch('click');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'night');
  els.themeBtn.dispatch('click');
  els.themeOptSand.dispatch('click');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'sand');
  els.themeBtn.dispatch('click');
  els.themeOptDark.dispatch('click');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
  assert.ok(els.themeBtn.innerHTML.includes('<svg'), 'أيقونة الثيم SVG');

  // 6) بدء الدردشة يملأ الشاشة ويرسل الملف + تأكيد الميلاد
  els.startBtn.dispatch('click');
  await tick();
  assert.equal(els.chatScreen.hidden, false);
  assert.equal(els.landing.hidden, true);
  const join = ws.last('join');
  assert.equal(join.name, 'نور');
  assert.equal(join.username, 'noor_1');
  assert.equal(join.gender, 'girl');
  assert.equal(join.ageOk, true);
  assert.equal(join.birthOk, true);
  assert.ok(join.deviceId);
  assert.equal(els.chatForm.hidden, true);

  // 7) المطابقة: اسم + علم + جنس
  ws.server({ type: 'matched', partner: { name: 'سامي', gender: 'boy', country: 'EG', deviceId: 'dev-s', age: 25, username: 'samy', gov: 'cairo' } });
  assert.equal(els.chatOverlay.hidden, true);
  assert.equal(els.chatForm.hidden, false);
  assert.equal(els.peerName.textContent, 'سامي');
  assert.equal(els.peerFlag.textContent, '🇪🇬');
  assert.equal(els.peerFlag.hidden, false);
  assert.equal(els.peerGender.textContent, 'ذكر · ٢٥ سنة');
  assert.equal(els.peerUser.textContent, '@samy');
  assert.equal(els.peerGov.textContent, 'القاهرة');
  assert.equal(els.chatBody.children.length, 1);
  assert.ok(els.chatBody.children[0].className.includes('msg-row--system'));

  // 7أ) سجل الدردشات: آخر ٢٤ ساعة + إضافة صديق من السجل
  const hist = JSON.parse(store['tayf:history']);
  assert.equal(hist[0].name, 'سامي');
  assert.equal(hist[0].peerId, 'dev-s');
  els.historyBtn.dispatch('click');
  assert.equal(els.historyModal.hidden, false);
  assert.equal(els.historyList.children[0].className, 'history-section');
  assert.equal(els.historyList.children[1].className, 'history-row');
  els.historyList.children[1].children[2].dispatch('click');
  assert.deepEqual(ws.last('friend_request'), { type: 'friend_request', toDeviceId: 'dev-s' });
  els.closeHistory.dispatch('click');
  assert.equal(els.historyModal.hidden, true);

  // 7ب) طلب صداقة من شخص مش في المحادثة → إشعار فقط، ومن الطرف الحالي → بوب
  ws.server({ type: 'friend_request', from: { name: 'لمى', gender: 'girl', deviceId: 'dev-l' } });
  assert.equal(els.friendReqModal.hidden, true);
  assert.equal(els.notifBadge.hidden, false);
  assert.equal(els.notifBadge.textContent, '١');
  els.notifBtn.dispatch('click');
  assert.equal(els.notifModal.hidden, false);
  assert.equal(els.notifList.children.length, 1);
  els.notifList.children[0].children[2].children[0].dispatch('click');
  assert.deepEqual(ws.last('friend_response'), { type: 'friend_response', accept: true });
  assert.equal(els.notifBadge.hidden, true);
  els.closeNotif.dispatch('click');
  assert.equal(els.notifModal.hidden, true);

  ws.server({ type: 'friend_request', from: { name: 'سامي', gender: 'boy', deviceId: 'dev-s' } });
  assert.equal(els.friendReqModal.hidden, false);
  els.declineFriend.dispatch('click');
  assert.deepEqual(ws.last('friend_response'), { type: 'friend_response', accept: false });

  // 7ج) تعديل الملف أثناء الدردشة: الاسم والصورة يتغيران، الجنس وتاريخ الميلاد ثابتان
  els.profileBtn.dispatch('click');
  assert.equal(els.profileGate.hidden, false);
  assert.equal(els.profileCancel.hidden, false);
  assert.equal(els.profileTitle.textContent, 'ملفك الشخصي');
  assert.equal(els.profileSave.textContent, 'حفظ التعديلات');
  assert.equal(els.genderBoy.disabled, true);
  assert.equal(els.genderGirl.disabled, true);
  assert.equal(els.birthInput.disabled, true);
  assert.equal(els.genderLockHint.hidden, false);
  assert.equal(els.birthLockHint.hidden, false);
  assert.equal(els.profileExtra.hidden, false, 'التعديل: المحافظة والبايو والخصوصية');
  els.profileCancel.dispatch('click');
  assert.equal(els.profileGate.hidden, true);

  els.chatProfileBtn.dispatch('click');
  assert.equal(els.profileGate.hidden, false);
  els.genderBoy.dispatch('click'); // لا يغيّر الجنس
  els.birthInput.value = '1980-01-01'; // قيمة مزروعة لا تغيّر التاريخ المحفوظ
  els.nameInput.value = 'نور الهدى';
  els.govInput.value = 'giza';
  els.profileSave.dispatch('click');
  assert.equal(els.profileGate.hidden, true);
  assert.deepEqual(JSON.parse(store['tayf:profile']), {
    name: 'نور الهدى', username: 'noor_1', gender: 'girl', birth: '1990-05-05', gov: 'giza',
    bio: '', bioPrivacy: 'all', showGov: true, showAge: true,
  });
  assert.deepEqual(ws.last('profile_update'), { type: 'profile_update', name: 'نور الهدى', username: 'noor_1', gov: 'giza', bio: '', bioPrivacy: 'all', showGov: true, showAge: true });
  assert.equal(els.myName.textContent, 'نور الهدى');

  // بروفايل الطرف الآخر: أفاتار بالجنس وبايو
  ws.server({ type: 'peer_profile', profile: { name: 'سامي', gender: 'boy', country: 'EG', bio: 'أهلًا بيك' } });
  assert.ok(els.peerAvatar.innerHTML.includes('<svg'));
  assert.ok(els.peerAvatar.classList.contains('avatar--boy'));
  els.peerAvatar.dispatch('click');
  assert.equal(els.avatarModal.hidden, false);
  assert.equal(els.avatarModalName.textContent, 'سامي');
  assert.equal(els.avatarBio.textContent, 'أهلًا بيك');
  assert.equal(els.avatarBio.hidden, false);
  els.closeAvatar.dispatch('click');
  assert.equal(els.avatarModal.hidden, true);

  // 8) إرسال رسالة بمعرّف
  els.emojiBtn.dispatch('click');
  assert.equal(els.emojiPanel.hidden, false);
  assert.ok(els.emojiPanel.children.length > 5, 'أقسام الإيموجي');
  const firstEmoji = allEls.find((el) => el.className === 'emoji-opt');
  assert.ok(firstEmoji, 'فيه إيموجي في اللوحة');
  firstEmoji.dispatch('click');
  assert.ok(els.msgInput.value.length > 0);
  els.emojiBtn.dispatch('click');
  assert.equal(els.emojiPanel.hidden, true);

  els.msgInput.value = 'مرحبًا';
  els.chatForm.dispatch('submit');
  const sentMsg = ws.last('message');
  assert.equal(sentMsg.text, 'مرحبًا');
  assert.ok(sentMsg.id);
  const mine = els.chatBody.children[els.chatBody.children.length - 1];
  assert.ok(mine.className.includes('msg-row--mine'));
  assert.equal(mine.children[0].textContent, 'مرحبًا');

  // حالة الإرسال: معلّقة -> وصلت للسيرفر -> استلمها الطرف الآخر
  const mineStatus = mine.children[3];
  assert.ok(mineStatus.className.includes('msg-status--pending'));
  assert.match(mineStatus.children[1].textContent, /الإرسال/);
  ws.server({ type: 'ack', id: sentMsg.id, state: 'sent' });
  assert.ok(mineStatus.className.includes('msg-status--sent'));
  ws.server({ type: 'ack', id: sentMsg.id, state: 'delivered' });
  assert.ok(mineStatus.className.includes('msg-status--delivered'));

  // 9) رسالة الطرف الآخر + ردود
  ws.server({ type: 'typing' });
  assert.equal(els.typingRow.hidden, false);
  ws.server({ type: 'message', id: 'm1', text: '<script>alert(1)</script>' });
  const theirs = els.chatBody.children[els.chatBody.children.length - 1];
  assert.equal(theirs.children[0].textContent, '<script>alert(1)</script>', 'النص يُعرض كنص لا كـ HTML');
  assert.ok(theirs.className.includes('msg-row--theirs'));

  const heart = allEls.find((el) => el.className === 'rx-opt' && el.getAttribute('data-emoji') === '😂');
  heart.dispatch('click'); // بدون اختيار رسالة لا يرسل شيء
  assert.equal(ws.last('reaction'), undefined);
  theirs.children[1].children[1].dispatch('click'); // زر الرد داخل الرسالة
  assert.equal(els.rxPicker.hidden, false);
  heart.dispatch('click');
  assert.deepEqual(ws.last('reaction'), { type: 'reaction', msgId: 'm1', emoji: '😂' });
  assert.equal(els.rxPicker.hidden, true);
  assert.ok(theirs.children[2].children[0].innerHTML.includes('😂'), 'الرد يظهر كستيكر على الرسالة');

  // نفس الرد من الطرف الآخر يجمع العدد، وإعادة الاختيار تلغي ردّي
  ws.server({ type: 'reaction', msgId: 'm1', emoji: '😂' });
  assert.match(theirs.children[2].children[0].innerHTML, /rx-count/);
  theirs.children[1].children[1].dispatch('click');
  heart.dispatch('click');
  assert.deepEqual(ws.last('reaction'), { type: 'reaction', msgId: 'm1', emoji: '😂', remove: true });
  assert.ok(!theirs.children[2].children[0].innerHTML.includes('rx-count'));
  ws.server({ type: 'reaction', msgId: 'm1', remove: true });
  assert.equal(theirs.children[2].hidden, true);

  // رد على رسالة: المعاينة تظهر فوق مربع الكتابة والرسالة تخرج مع replyTo
  theirs.children[1].children[0].dispatch('click');
  assert.equal(els.replyPreview.hidden, false);
  assert.equal(els.replyPreviewName.textContent, 'سامي');
  assert.equal(els.replyPreviewText.textContent, '<script>alert(1)</script>');
  els.msgInput.value = 'تم';
  els.chatForm.dispatch('submit');
  const replyMsg = ws.last('message');
  assert.equal(replyMsg.text, 'تم');
  assert.deepEqual(replyMsg.replyTo, { id: 'm1', name: 'سامي', text: '<script>alert(1)</script>' });
  assert.equal(els.replyPreview.hidden, true);
  const replyBubble = els.chatBody.children[els.chatBody.children.length - 1];
  assert.match(replyBubble.children[0].children[0].textContent, /سامي:/);

  // المحادثة بتتحفظ محليًا في السجل (٢٤ ساعة) وتظهر عند فتحها
  const savedHistory = JSON.parse(store['tayf:history'])[0];
  assert.ok(savedHistory.messages.some((m) => m.side === 'mine' && m.text === 'تم'));
  assert.ok(savedHistory.messages.some((m) => m.side === 'theirs'));

  // الرد يظهر عند الطرف المستلم أيضًا
  ws.server({ type: 'message', id: 'm9', text: 'إيه ده', replyTo: { id: 'm1', name: 'نور الهدى', text: 'تم' } });
  const incomingReply = els.chatBody.children[els.chatBody.children.length - 1];
  assert.match(incomingReply.children[0].children[0].textContent, /نور الهدى: تم/);
  assert.equal(incomingReply.children[0].children[1].textContent, 'إيه ده');

  // 9ب) رسالة صوتية واردة، والصوت غير الصالح يُتجاهل
  ws.server({ type: 'message', id: 'v1', kind: 'voice', audio: VOICE_DATA, duration: 4 });
  const voiceRow = els.chatBody.children[els.chatBody.children.length - 1];
  assert.ok(voiceRow.className.includes('msg-row--theirs'));
  const voiceBox = voiceRow.children[0].children[0];
  assert.equal(voiceBox.className, 'voice-player');
  assert.equal(voiceBox.children[0].className, 'voice-play');
  assert.equal(voiceBox.children[3].src, VOICE_DATA);
  assert.equal(ws.last('delivered').id, 'v1');
  assert.equal(voiceBox.children[4].hidden, false);
  voiceBox.children[0].dispatch('click');
  assert.equal(ws.last('heard').id, 'v1');
  assert.equal(voiceBox.children[4].hidden, true);
  const countBeforeBadVoice = els.chatBody.children.length;
  ws.server({ type: 'message', id: 'v2', kind: 'voice', audio: 'data:text/html;base64,AAAA' });
  assert.equal(els.chatBody.children.length, countBeforeBadVoice);

  // 10) رسالة النت بالحرف (لا انقلاب للشاشة)
  ws.server({ type: 'peer_net', status: 'bad' });
  assert.equal(els.netBanner.hidden, false);
  assert.equal(els.netBannerText.textContent, NET_BAD_AR);
  assert.equal(els.chatScreen.hidden, false);
  assert.equal(els.chatForm.hidden, false);
  ws.server({ type: 'peer_net', status: 'ok' });
  assert.equal(els.netBanner.hidden, true);

  // جودة نت الطرف الآخر: من قياس RTT ومن إشارة السيرفر
  ws.server({ type: 'pong', at: Date.now() - 40 });
  assert.ok(ws.last('net_rtt'), 'الـ RTT يُرسل للطرف الآخر');
  ws.server({ type: 'net_rtt', rtt: 900, netType: 'wifi' });
  assert.ok(els.peerNet.className.includes('net-ind--bad'));
  assert.ok(els.peerNet.className.includes('net-type--wifi'));
  ws.server({ type: 'net_rtt', rtt: 60, netType: 'cellular' });
  assert.ok(els.peerNet.className.includes('net-type--data'));
  ws.server({ type: 'peer_net', status: 'bad' });
  assert.ok(els.peerNet.className.includes('net-ind--weak'));
  ws.server({ type: 'peer_net', status: 'ok' });

  // 11) الإبلاغ
  els.reportBtn.dispatch('click');
  assert.equal(els.reportModal.hidden, false);
  els.confirmReport.dispatch('click');
  assert.deepEqual(ws.last('report'), { type: 'report', reason: 'إزعاج' });

  // 12) طلب صداقة -> قبول -> كود
  ws.server({ type: 'matched', partner: { name: 'ليلى', gender: 'girl', country: 'MA', deviceId: 'dev-l' } });
  const reqCountBefore = ws.sent.filter((m) => m.type === 'friend_request').length;
  els.addFriendBtn.dispatch('click');
  assert.deepEqual(ws.last('friend_request'), { type: 'friend_request' });
  assert.equal(els.addFriendBtn.disabled, true);
  els.addFriendBtn.dispatch('click');
  assert.equal(ws.sent.filter((m) => m.type === 'friend_request').length, reqCountBefore + 1, 'طلب صداقة واحد فقط');
  ws.server({ type: 'friend_request', from: { name: 'ليلى', gender: 'girl', country: 'MA' } });
  assert.equal(els.friendReqModal.hidden, false);
  els.acceptFriend.dispatch('click');
  assert.deepEqual(ws.last('friend_response'), { type: 'friend_response', accept: true });
  ws.server({ type: 'friend_added', friendId: 'friend-1', friend: { name: 'ليلى', gender: 'girl', country: 'MA', deviceId: 'dev-l' } });
  assert.equal(els.addFriendBtn.hidden, true, 'زر الإضافة يختفي بعد الصداقة');
  assert.equal(els.friendTag.hidden, false, 'تظهر كلمة صديق');
  assert.equal(els.friendCodeModal.hidden, false);
  assert.equal(els.friendCodeValue.textContent, 'friend-1');
  assert.ok(JSON.parse(store['tayf:friends']).some((f) => f.friendId === 'friend-1'));
  els.closeFriendCode.dispatch('click');

  // 13) قائمة الأصدقاء والدردشة الخاصة
  els.friendsBtn.dispatch('click');
  assert.equal(els.friendsModal.hidden, false);
  assert.equal(els.friendsList.children.length, 1);
  assert.deepEqual(ws.last('presence'), { type: 'presence', deviceIds: ['dev-l'] });
  ws.server({ type: 'presence', online: ['dev-l'], lastSeen: {} });
  assert.match(els.friendsList.children[0].children[1].children[1].textContent, /متصل/);
  ws.server({ type: 'presence', online: [], lastSeen: { 'dev-l': Date.now() - 3600000 } });
  assert.match(els.friendsList.children[0].children[1].children[1].textContent, /آخر ظهور/);
  assert.equal(els.friendsList.children[0].children[2].textContent, 'دردشة');
  els.friendsList.children[0].dispatch('click');
  await tick();
  const friendJoin = ws.last('friend_join');
  assert.equal(friendJoin.type, 'friend_join');
  assert.equal(friendJoin.friendId, 'friend-1');
  assert.equal(friendJoin.deviceId, store['tayf:device']);
  ws.server({
    type: 'friend_history',
    friendId: 'friend-1',
    messages: [
      { id: 'h1', from: store['tayf:device'], text: 'رسالتي القديمة', at: Date.now() - 60000 },
      { id: 'h2', from: 'dev-l', text: 'رد ليلى', at: Date.now() - 30000 },
    ],
    online: true,
    lastSeen: 0,
    peer: { deviceId: 'dev-l', name: 'ليلى', gender: 'girl', country: 'MA', age: 24 },
  });
  assert.equal(els.chatForm.hidden, false, 'الشات الخاص بيفتح بالسجل حتى لو الطرف مش ليف');
  assert.equal(els.chatOverlay.hidden, true);
  assert.equal(els.chatBody.children.length, 2);
  assert.equal(els.chatBody.children[0].children[0].textContent, 'رسالتي القديمة');
  assert.equal(els.chatBody.children[1].children[0].textContent, 'رد ليلى');
  assert.equal(els.peerName.textContent, 'ليلى');
  assert.match(els.peerGender.textContent, /٢٤/);
  assert.equal(els.askChatBtn.hidden, false);
  els.askChatBtn.dispatch('click');
  assert.deepEqual(ws.last('friend_ask'), { type: 'friend_ask', friendId: 'friend-1' });

  // 14) تبديل اللغة + رسالة النت الإنجليزية
  els.langBtn.dispatch('click');
  assert.equal(document.documentElement.dir, 'ltr');
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(store['tayf:lang'], 'en');
  assert.equal(document.title, 'Tayf — a whisper between strangers');
  assert.equal(els.peerName.textContent, 'ليلى');
  ws.server({ type: 'peer_net', status: 'bad' });
  assert.equal(els.netBannerText.textContent, NET_BAD_EN);
  ws.server({ type: 'peer_net', status: 'ok' });
  els.chatLangBtn.dispatch('click');
  assert.equal(document.documentElement.dir, 'rtl');
  assert.equal(store['tayf:lang'], 'ar');
  assert.ok(document.title.startsWith('طيف'));

  // 15) إعادة الاتصال بنفس المحادثة لا يمسح الرسائل
  const before = els.chatBody.children.length;
  ws.server({ type: 'matched', partner: { name: 'ليلى', gender: 'girl', country: 'MA' }, resumed: true });
  assert.equal(els.chatBody.children.length, before + 1, 'يُضاف تنبيه الرجوع فقط');
  assert.match(els.chatBody.children[els.chatBody.children.length - 1].children[0].textContent, /رجعنا/);

  // 16) الغريب خرج: الشات يفضل ظاهر
  ws.server({ type: 'partner_left', reason: 'skip' });
  assert.equal(els.endedBar.hidden, false, 'الشات يفضل ظاهر بعد خروج الطرف الآخر');
  assert.match(els.endedText.textContent, /الطرف الآخر/);
  assert.ok(els.chatBody.children.length > 0);
  els.newChatBtn.dispatch('click');
  await tick();
  assert.equal(els.endedBar.hidden, true);
  ws.server({ type: 'matched', partner: { name: 'عادل', gender: 'boy', country: 'EG' } });
  els.skipBtn.dispatch('click');
  assert.deepEqual(ws.last('skip'), { type: 'skip' });
  els.exitChatBtn.dispatch('click');
  assert.deepEqual(ws.last('leave'), { type: 'leave' });
  assert.equal(els.chatScreen.hidden, true);
  assert.equal(els.landing.hidden, false);

  // 17) الحظر: تأكيد، إخفاء الشات والإدخال، ثم Unblock
  els.startBtn.dispatch('click');
  await tick();
  ws.server({ type: 'matched', partner: { name: 'كريم', gender: 'boy', country: 'SA', deviceId: 'dev-k' } });
  els.blockBtn.dispatch('click');
  assert.equal(els.blockModal.hidden, false);
  els.confirmBlock.dispatch('click');
  assert.deepEqual(ws.last('block'), { type: 'block' });
  ws.server({ type: 'block_ack', peerId: 'dev-k' });
  assert.equal(els.blockModal.hidden, true);
  assert.equal(els.blockedBar.hidden, false);
  assert.equal(els.chatForm.hidden, true);
  assert.match(els.chatBody.children[els.chatBody.children.length - 1].children[0].textContent, /حظرت/);
  els.unblockBtn.dispatch('click');
  assert.deepEqual(ws.last('unblock'), { type: 'unblock', toDeviceId: 'dev-k' });
  ws.server({ type: 'unblocked' });
  assert.equal(els.blockedBar.hidden, true);
  // إشعار الطرف المحظور
  ws.server({ type: 'blocked' });
  assert.match(els.overlayTitle.textContent, /تم حظرك/);
  els.exitChatBtn.dispatch('click');

  // 17ب) فتح سجل المحادثة يعرض النص المحفوظ
  els.historyBtn.dispatch('click');
  assert.equal(els.historyModal.hidden, false);
  const firstHistoryRow = [...els.historyList.children].find((c) => c.className === 'history-row' && c.dataset.kind === 'stranger');
  assert.ok(firstHistoryRow, 'فيه عناصر في السجل');
  firstHistoryRow.dispatch('click');
  assert.equal(els.historyModal.hidden, true);
  assert.equal(els.endedBar.hidden, false);
  assert.equal(els.chatForm.hidden, true);
  assert.ok(els.chatBody.children.length >= 1);
  els.exitChatBtn.dispatch('click');

  // 18) الحساب: مزامنة الأصدقاء، كود الاسترجاع، والحذف المجدول
  ws.server({ type: 'friend_list', friends: [{ friendId: 'friend-9', name: 'وائل', gender: 'boy', peerId: 'dev-w' }] });
  assert.ok(JSON.parse(store['tayf:friends']).some((f) => f.friendId === 'friend-9'));

  const deviceBeforeDelete = store['tayf:device'];
  els.chatProfileBtn.dispatch('click');
  assert.equal(els.profileGate.hidden, false);
  assert.equal(els.profileAccountRow.hidden, false);
  els.accountBtn.dispatch('click');
  assert.equal(els.accountModal.hidden, false);
  assert.ok(els.accountCode.textContent.startsWith('TAYF.'));
  els.restoreInput.value = 'not-a-code';
  els.restoreBtn.dispatch('click');
  assert.match(els.restoreError.textContent, /مش صح/);

  els.deleteAccountBtn.dispatch('click');
  assert.equal(els.deleteAccountBtn.textContent, 'اضغط تاني للتأكيد');
  els.deleteAccountBtn.dispatch('click');
  await tick();
  assert.equal(ws.last('delete_account').deviceId, deviceBeforeDelete);
  assert.equal(store['tayf:profile'], undefined);
  assert.ok(store['tayf:deletedAt']);
  assert.equal(els.deletedGate.hidden, false);
  assert.equal(els.accountModal.hidden, true);

  els.undeleteBtn.dispatch('click');
  await tick();
  assert.equal(ws.last('account_check').deviceId, store['tayf:device']);
  ws.server({ type: 'account_restored' });
  assert.equal(els.deletedGate.hidden, true);
  assert.equal(store['tayf:deletedAt'], undefined);

  // تسجيل الدخول باليوزر والكود على جهاز تاني
  const savedDevice = store['tayf:device'];
  const savedSecret = store['tayf:secret'];
  els.accountBtn.dispatch('click');
  els.loginUsername.value = 'noor_1';
  els.restoreInput.value = 'TAYF.' + savedDevice + '.' + savedSecret;
  els.restoreBtn.dispatch('click');
  await tick();
  assert.deepEqual(ws.last('account_login'), {
    type: 'account_login', deviceId: savedDevice, secret: savedSecret, username: 'noor_1',
  });
  ws.server({ type: 'login_failed' });
  assert.match(els.restoreError.textContent, /مش صح/);
  els.restoreBtn.dispatch('click');
  await tick();
  ws.server({ type: 'login_ok', deviceId: savedDevice });
  assert.equal(els.accountModal.hidden, true);
  assert.equal(store['tayf:device'], savedDevice);
  assert.equal(store['tayf:secret'], savedSecret);

  // تسجيل الدخول باسم المستخدم وكلمة السر
  els.accountBtn.dispatch('click');
  els.loginUsername.value = 'noor_1';
  els.loginPassword.value = 'strong-pass';
  els.passwordLoginBtn.dispatch('click');
  await tick();
  assert.deepEqual(ws.last('password_login'), { type: 'password_login', username: 'noor_1', password: 'strong-pass' });
  ws.server({ type: 'login_ok', deviceId: 'dev-z', secret: 'sec-z' });
  assert.equal(store['tayf:device'], 'dev-z');
  assert.equal(store['tayf:secret'], 'sec-z');
  assert.equal(els.accountModal.hidden, true);

  console.log('✓ اختبار الواجهة نجح');
  process.exit(0);
})().catch((err) => {
  console.error('✗ فشل اختبار الواجهة:', err.message);
  process.exit(1);
});
