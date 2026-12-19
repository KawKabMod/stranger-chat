(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  let ws = null;
  let role = null;
  let watchKey = null;
  let chats = [];
  let reconnectTimer = null;

  const send = (obj) => {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
  };

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(proto + '//' + location.host + '/ws');
    ws.addEventListener('message', (e) => handle(e.data));
    ws.addEventListener('close', () => {
      role = null;
      watchKey = null;
      showLogin();
      $('adminErr').textContent = 'انقطع الاتصال… بنحاول نرجع.';
      if (!reconnectTimer) {
        reconnectTimer = setTimeout(() => { reconnectTimer = null; connect(); }, 2000);
      }
    });
  }

  function showLogin() {
    $('adminDash').hidden = true;
    $('adminLogin').hidden = false;
  }
  function showDash() {
    $('adminLogin').hidden = true;
    $('adminDash').hidden = false;
    $('adminWho').textContent = '@' + (window.adminName || '') + ' · ' + (role === 'owner' ? 'أونر' : 'مشرف');
    $('paneBans').querySelector('.admin-col').hidden = role !== 'owner';
  }

  function handle(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;
    switch (msg.type) {
      case 'admin_ok':
        role = msg.role;
        window.adminName = msg.username;
        $('adminErr').textContent = '';
        showDash();
        send({ type: 'admin_chats' });
        if (role === 'owner') { send({ type: 'admin_list' }); send({ type: 'admin_ban_list' }); }
        break;
      case 'admin_failed':
        $('adminErr').textContent = 'اسم المستخدم أو كلمة السر غلط.';
        break;
      case 'admin_out':
        role = null;
        showLogin();
        break;
      case 'admin_chats':
        renderChats(Array.isArray(msg.chats) ? msg.chats : []);
        break;
      case 'admin_message':
        appendWatch(msg);
        break;
      case 'admin_action': {
        const labels = { warn: 'تحذير', end: 'إنهاء المحادثة' };
        appendSystem((labels[msg.action] || msg.action) + ' بواسطة ' + (msg.by || 'الإدارة') + (msg.text ? ': ' + msg.text : ''));
        break;
      }
      case 'admin_chat_ended':
        if (msg.key && msg.key === watchKey) {
          watchKey = null;
          appendSystem('انتهت المحادثة.');
        }
        send({ type: 'admin_chats' });
        break;
      case 'admin_watching':
        watchKey = msg.key || null;
        if (watchKey) {
          $('watchBox').innerHTML = '';
          appendSystem('بدأت المتابعة…');
        }
        break;
      case 'admin_list':
        renderAdmins(Array.isArray(msg.admins) ? msg.admins : []);
        break;
      case 'admin_ban_list':
        renderBans(Array.isArray(msg.banned) ? msg.banned : []);
        break;
      case 'admin_granted':
        $('grantMsg').textContent = 'اتمنح الوصول لـ @' + msg.username + ' (' + msg.role + ').';
        $('grantUser').value = '';
        $('grantPass').value = '';
        send({ type: 'admin_list' });
        break;
      case 'error':
        if (msg.code === 'weak_password') $('grantMsg').textContent = 'كلمة السر لازم ٨ حروف على الأقل.';
        break;
      default:
        break;
    }
  }

  function muted(text) {
    const p = document.createElement('p');
    p.className = 'admin-muted';
    p.textContent = text;
    return p;
  }

  function renderChats(list) {
    chats = list;
    $('chatsCount').textContent = arNum(list.length);
    const box = $('chatList');
    box.innerHTML = '';
    if (!list.length) { box.appendChild(muted('مفيش محادثات نشطة دلوقتي.')); return; }
    list.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'admin-item';
      const title = document.createElement('b');
      title.textContent = (c.a.name || 'غريب') + ' ↔ ' + (c.b.name || 'غريب');
      const meta = document.createElement('small');
      const bits = [];
      if (c.a.username) bits.push('@' + c.a.username);
      if (c.b.username) bits.push('@' + c.b.username);
      bits.push((c.a.country || 'XX') + (c.a.gov ? ' · ' + c.a.gov : '') + ' / ' + (c.b.country || 'XX') + (c.b.gov ? ' · ' + c.b.gov : ''));
      meta.textContent = bits.join(' · ');
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';
      const watch = document.createElement('button');
      watch.type = 'button';
      watch.className = 'btn btn-soft';
      watch.textContent = watchKey === c.key ? 'تتم المتابعة' : 'متابعة';
      watch.addEventListener('click', () => send({ type: 'admin_watch', key: c.key }));
      actions.appendChild(watch);
      if (role === 'owner') {
        const banA = document.createElement('button');
        banA.type = 'button';
        banA.className = 'btn btn-soft btn-report';
        banA.textContent = 'حظر ' + (c.a.name || 'أ');
        banA.addEventListener('click', () => { if (c.a.deviceId) send({ type: 'admin_ban', deviceId: c.a.deviceId }); });
        const banB = document.createElement('button');
        banB.type = 'button';
        banB.className = 'btn btn-soft btn-report';
        banB.textContent = 'حظر ' + (c.b.name || 'ب');
        banB.addEventListener('click', () => { if (c.b.deviceId) send({ type: 'admin_ban', deviceId: c.b.deviceId }); });
        actions.appendChild(banA);
        actions.appendChild(banB);
      }
      item.appendChild(title);
      item.appendChild(meta);
      item.appendChild(actions);
      box.appendChild(item);
    });
  }

  function appendWatch(msg) {
    const box = $('watchBox');
    const el = document.createElement('div');
    el.className = 'admin-msg admin-msg--mine';
    const head = document.createElement('small');
    head.textContent = (msg.from && (msg.from.name || msg.from.username)) || 'مستخدم';
    const body = document.createElement('span');
    body.textContent = msg.kind === 'voice' ? '🎙 رسالة صوتية' : (msg.text || '');
    el.appendChild(head);
    el.appendChild(body);
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
  }

  function appendSystem(text) {
    const box = $('watchBox');
    const el = document.createElement('div');
    el.className = 'admin-msg admin-msg--system';
    el.textContent = text;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
  }

  function renderAdmins(list) {
    const box = $('adminList');
    box.innerHTML = '';
    if (!list.length) { box.appendChild(muted('مفيش مشرفين غير الأونر الافتراضي.')); return; }
    list.forEach((a) => {
      const item = document.createElement('div');
      item.className = 'admin-item';
      const b = document.createElement('b');
      b.textContent = a.username;
      const small = document.createElement('small');
      small.textContent = a.role === 'owner' ? 'أونر' : 'مشرف';
      item.appendChild(b);
      item.appendChild(small);
      box.appendChild(item);
    });
  }

  function renderBans(list) {
    const box = $('banList');
    box.innerHTML = '';
    if (!list.length) { box.appendChild(muted('مفيش أجهزة محظورة.')); return; }
    list.forEach((id) => {
      const item = document.createElement('div');
      item.className = 'admin-item';
      const b = document.createElement('b');
      b.textContent = id;
      const actions = document.createElement('div');
      actions.className = 'admin-item-actions';
      const unban = document.createElement('button');
      unban.type = 'button';
      unban.className = 'btn btn-soft';
      unban.textContent = 'فك الحظر';
      unban.addEventListener('click', () => send({ type: 'admin_unban', deviceId: id }));
      actions.appendChild(unban);
      item.appendChild(b);
      item.appendChild(actions);
      box.appendChild(item);
    });
  }

  /* الأحداث */
  $('adminLoginBtn').addEventListener('click', () => {
    const username = $('adminUser').value.trim();
    const password = $('adminPass').value;
    if (!username || !password) { $('adminErr').textContent = 'اكتب اليوزر والباسورد.'; return; }
    send({ type: 'admin_login', username, password });
  });
  $('adminPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('adminLoginBtn').click(); });
  $('adminOut').addEventListener('click', () => send({ type: 'admin_logout' }));
  $('warnBtn').addEventListener('click', () => {
    const text = $('warnText').value.trim();
    if (!watchKey || !text) return;
    send({ type: 'admin_warn', key: watchKey, text });
    $('warnText').value = '';
  });
  $('endBtn').addEventListener('click', () => {
    if (watchKey) send({ type: 'admin_end', key: watchKey });
  });
  $('grantBtn').addEventListener('click', () => {
    const username = $('grantUser').value.trim();
    const password = $('grantPass').value;
    if (!username || password.length < 8) { $('grantMsg').textContent = 'اكتب يوزر وكلمة سر ٨ حروف على الأقل.'; return; }
    send({ type: 'admin_grant', username, password, role: $('grantRole').value });
  });
  $('banBtn').addEventListener('click', () => {
    const deviceId = $('banDevice').value.trim();
    if (deviceId) send({ type: 'admin_ban', deviceId });
  });
  [...document.querySelectorAll('.admin-tab')].forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      const tab = btn.getAttribute('data-tab');
      $('paneChats').hidden = tab !== 'chats';
      $('paneAdmins').hidden = tab !== 'admins';
      $('paneBans').hidden = tab !== 'bans';
    });
  });

  setInterval(() => { if (role) send({ type: 'admin_chats' }); }, 4000);

  connect();
})();
