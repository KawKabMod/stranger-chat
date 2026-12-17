'use strict';

(function () {
  /* ------------------------------ عناصر الصفحة ------------------------------ */
  const $ = (id) => document.getElementById(id);

  const ageGate = $('ageGate');
  const ageDenied = $('ageDenied');
  const ageYes = $('ageYes');
  const ageNo = $('ageNo');
  const ageBack = $('ageBack');

  const hero = $('hero');
  const startBtn = $('startBtn');
  const onlineCount = $('onlineCount');
  const yearEl = $('year');

  const chatSection = $('chatSection');
  const chatBody = $('chatBody');
  const chatForm = $('chatForm');
  const msgInput = $('msgInput');
  const sendBtn = $('sendBtn');
  const skipBtn = $('skipBtn');
  const reportBtn = $('reportBtn');
  const headActions = reportBtn.parentElement;
  const typingRow = $('typingRow');

  const chatOverlay = $('chatOverlay');
  const searchRing = $('searchRing');
  const overlayTitle = $('overlayTitle');
  const overlayText = $('overlayText');
  const overlayAction = $('overlayAction');
  const cancelSearchBtn = $('cancelSearchBtn');

  const peerAvatar = $('peerAvatar');
  const peerName = $('peerName');
  const peerStatus = $('peerStatus');

  const reportModal = $('reportModal');
  const confirmReport = $('confirmReport');
  const cancelReport = $('cancelReport');

  const toastEl = $('toast');

  /* ------------------------------ أدوات مساعدة ------------------------------ */
  const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) {
    return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
  }

  let toastTimer = null;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  const AGE_KEY = 'strangerchat:age';

  /* ------------------------------ حالة التطبيق ------------------------------ */
  let ws = null;
  let state = 'idle'; // idle | waiting | chatting
  let typingTimer = null;
  let lastTypingSent = 0;

  /* ------------------------------ بوابة السن ------------------------------ */
  function ageConfirmed() {
    try {
      return localStorage.getItem(AGE_KEY) === 'yes';
    } catch {
      return false;
    }
  }

  function checkAge() {
    if (ageConfirmed()) return true;
    ageGate.hidden = false;
    return false;
  }

  ageYes.addEventListener('click', () => {
    try {
      localStorage.setItem(AGE_KEY, 'yes');
    } catch {
      /* التخزين غير متاح */
    }
    ageGate.hidden = true;
    ageDenied.hidden = true;
  });

  ageNo.addEventListener('click', () => {
    ageGate.hidden = true;
    ageDenied.hidden = false;
  });

  ageBack.addEventListener('click', () => {
    ageDenied.hidden = true;
    ageGate.hidden = false;
  });

  /* ------------------------------ WebSocket ------------------------------ */
  function wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return proto + '//' + location.host + '/ws';
  }

  function ensureSocket() {
    return new Promise((resolve, reject) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        resolve(ws);
        return;
      }
      if (ws && ws.readyState === WebSocket.CONNECTING) {
        ws.addEventListener('open', () => resolve(ws), { once: true });
        ws.addEventListener('error', () => reject(new Error('connect')), { once: true });
        return;
      }
      try {
        const socket = new WebSocket(wsUrl());
        ws = socket;
        socket.addEventListener('open', () => resolve(socket), { once: true });
        socket.addEventListener('error', () => reject(new Error('connect')), { once: true });
        socket.addEventListener('message', (event) => handleServerMessage(event.data));
        socket.addEventListener('close', () => {
          if (ws === socket) ws = null;
          if (state !== 'idle') {
            setOverlayState('idle', {
              title: 'انقطع الاتصال بالسيرفر',
              text: 'اضغط لإعادة المحاولة والبحث عن شخص جديد.',
              action: 'إعادة المحاولة',
            });
            clearChat();
            state = 'idle';
            setPeer('idle');
            updateHeadForState();
          }
          // إعادة الاتصال بصمت لتحديث عدّاد المتصلين
          setTimeout(() => {
            if (!ws) ensureSocket().catch(() => {});
          }, 5000);
        });
      } catch {
        reject(new Error('connect'));
      }
    });
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  /* ------------------------------ واجهة الدردشة ------------------------------ */
  function clearChat() {
    chatBody.innerHTML = '';
    typingRow.hidden = true;
    clearTimeout(typingTimer);
  }

  function addBubble(kind, text) {
    const el = document.createElement('div');
    el.className = 'msg msg--' + kind;
    el.textContent = text; // textContent يمنع أي HTML/سكربت من الطرف الآخر
    chatBody.appendChild(el);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function setPeer(kind) {
    // kind: idle | waiting | chatting
    peerAvatar.className = 'avatar' + (kind === 'waiting' ? ' avatar--waiting' : kind === 'chatting' ? ' avatar--chatting' : '');
    if (kind === 'chatting') {
      peerAvatar.textContent = '؟';
      peerName.textContent = 'غريب';
      peerStatus.innerHTML = '<span class="dot"></span> متصل الآن';
    } else if (kind === 'waiting') {
      peerAvatar.textContent = '…';
      peerName.textContent = 'جاري البحث';
      peerStatus.innerHTML = '<span class="dot dot--waiting"></span> نبحث لك عن شخص';
    } else {
      peerAvatar.textContent = '؟';
      peerName.textContent = 'غريب';
      peerStatus.innerHTML = '<span class="dot dot--idle"></span> غير متصل';
    }
  }

  function updateHeadForState() {
    const chatting = state === 'chatting';
    headActions.hidden = !chatting;
    chatForm.hidden = !chatting;
    chatBody.hidden = !chatting;
    typingRow.hidden = !chatting || typingRow.hidden;
  }

  function setOverlayState(mode, opts) {
    // mode: idle | waiting | chatting
    if (mode === 'chatting') {
      chatOverlay.hidden = true;
      return;
    }
    chatOverlay.hidden = false;
    if (mode === 'waiting') {
      searchRing.hidden = false;
      overlayTitle.textContent = (opts && opts.title) || 'جاري البحث عن شخص جديد…';
      overlayText.textContent = (opts && opts.text) || 'استنى لحظة… هنوصلك بأول شخص متاح.';
      overlayAction.hidden = true;
      cancelSearchBtn.hidden = false;
    } else {
      searchRing.hidden = true;
      overlayTitle.textContent = (opts && opts.title) || 'جاهز للدردشة؟';
      overlayText.textContent = (opts && opts.text) || 'اضغط الزر وهنطابقك مع شخص جديد خلال ثوانٍ.';
      overlayAction.textContent = (opts && opts.action) || 'ابدأ الدردشة';
      overlayAction.hidden = false;
      cancelSearchBtn.hidden = true;
    }
  }

  function goIdle(opts) {
    state = 'idle';
    clearChat();
    setOverlayState('idle', opts);
    setPeer('idle');
    updateHeadForState();
  }

  function goWaiting() {
    state = 'waiting';
    clearChat();
    setOverlayState('waiting');
    setPeer('waiting');
    updateHeadForState();
  }

  function goChatting() {
    state = 'chatting';
    clearChat();
    setOverlayState('chatting');
    setPeer('chatting');
    updateHeadForState();
    typingRow.hidden = true;
    addBubble('system', 'اتطابقت مع غريب جديد. ابدأ الكلام بأهلًا 👋');
    setTimeout(() => {
      if (state === 'chatting') msgInput.focus();
    }, 60);
  }

  /* ------------------------------ بدء الدردشة ------------------------------ */
  async function openChatAndJoin() {
    if (!checkAge()) return;
    chatSection.hidden = false;
    chatSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      await ensureSocket();
      goWaiting();
      send({ type: 'join', ageOk: true });
    } catch {
      goIdle({
        title: 'تعذّر الاتصال بالسيرفر',
        text: 'اتأكد من اتصالك بالإنترنت وجرّب تاني.',
        action: 'إعادة المحاولة',
      });
    }
  }

  startBtn.addEventListener('click', openChatAndJoin);

  overlayAction.addEventListener('click', () => {
    if (state === 'idle') openChatAndJoin();
  });

  cancelSearchBtn.addEventListener('click', () => {
    send({ type: 'cancel' });
    goIdle({ title: 'تم إلغاء البحث', text: 'اضغط الزر لما تحب تبدأ من جديد.' });
  });

  /* ------------------------------ الرسائل ------------------------------ */
  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = msgInput.value.trim();
    if (!text || state !== 'chatting') return;
    send({ type: 'message', text });
    addBubble('mine', text);
    msgInput.value = '';
    msgInput.focus();
  });

  msgInput.addEventListener('input', () => {
    if (state !== 'chatting' || !msgInput.value.trim()) return;
    const now = Date.now();
    if (now - lastTypingSent > 1500) {
      lastTypingSent = now;
      send({ type: 'typing' });
    }
  });

  /* ------------------------------ تخطي ------------------------------ */
  skipBtn.addEventListener('click', () => {
    if (state !== 'chatting') return;
    send({ type: 'skip' });
    goWaiting();
  });

  /* ------------------------------ إبلاغ ------------------------------ */
  reportBtn.addEventListener('click', () => {
    if (state !== 'chatting') return;
    reportModal.hidden = false;
  });

  cancelReport.addEventListener('click', () => {
    reportModal.hidden = true;
  });

  reportModal.addEventListener('click', (event) => {
    if (event.target === reportModal) reportModal.hidden = true;
  });

  confirmReport.addEventListener('click', () => {
    const selected = reportModal.querySelector('input[name="reason"]:checked');
    const reason = selected ? selected.value : 'سبب آخر';
    reportModal.hidden = true;
    if (state === 'chatting') send({ type: 'report', reason });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !reportModal.hidden) reportModal.hidden = true;
  });

  /* ------------------------------ رسائل السيرفر ------------------------------ */
  function handleServerMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'online':
        if (typeof msg.count === 'number') onlineCount.textContent = ar(Math.max(0, msg.count));
        break;

      case 'waiting':
        goWaiting();
        break;

      case 'matched':
        goChatting();
        break;

      case 'message':
        if (state === 'chatting' && typeof msg.text === 'string') {
          addBubble('theirs', msg.text);
          typingRow.hidden = true;
          clearTimeout(typingTimer);
        }
        break;

      case 'typing':
        if (state === 'chatting') {
          typingRow.hidden = false;
          clearTimeout(typingTimer);
          typingTimer = setTimeout(() => {
            typingRow.hidden = true;
          }, 2600);
        }
        break;

      case 'partner_left': {
        const reason = msg.reason;
        if (reason === 'skip') {
          goIdle({ title: 'الطرف الآخر انتقل لمحادثة أخرى', text: 'اضغط للبحث عن شخص جديد.' });
        } else if (reason === 'disconnect') {
          goIdle({ title: 'الطرف الآخر غادر المحادثة', text: 'اضغط للبحث عن شخص جديد.' });
        } else {
          goIdle({ title: 'انتهت المحادثة', text: 'اضغط لبدء محادثة جديدة مع شخص آخر.' });
        }
        break;
      }

      case 'reported':
        toast('تم إرسال البلاغ، مش هتتطابق مع الشخص ده تاني.');
        break;

      case 'idle':
        goIdle();
        break;

      case 'error':
        if (msg.code === 'age_required') {
          try {
            localStorage.removeItem(AGE_KEY);
          } catch {
            /* تجاهل */
          }
          ageGate.hidden = false;
        } else if (msg.code === 'slow_down') {
          toast('على مهلك! استنى لحظة بين الرسائل.');
        } else if (msg.code === 'too_long') {
          toast('الرسالة طويلة جدًا.');
        }
        break;

      default:
        break;
    }
  }

  /* ------------------------------ التهيئة ------------------------------ */
  yearEl.textContent = ar(new Date().getFullYear());
  ageGate.hidden = ageConfirmed();

  // اتصال خفيف في الخلفية فقط لتحديث عدّاد «متصل الآن» في الصفحة الرئيسية
  ensureSocket().catch(() => {
    /* لو فشل، هنعيد المحاولة عند الضغط على «ابدأ الدردشة» */
  });
})();
