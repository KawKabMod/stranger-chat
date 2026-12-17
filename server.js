'use strict';

/**
 * غريبين — سيرفر الدردشة
 * - صفحات ثابتة من مجلد public
 * - WebSocket على المسار /ws لمطابقة زائرين عشوائيين (شخصين في كل غرفة)
 * - الرسائل تُمرَّر فقط بين الطرفين ولا تُخزَّن أو تُسجَّل في أي مكان
 * - البلاغات وبيانات المطابقة تعيش في الذاكرة فقط وتضيع عند إعادة تشغيل السيرفر
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_MESSAGE_LENGTH = 1000;
const MAX_REPORTS_KEPT = 50000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self' ws: wss:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

/* ------------------------------- الملفات الثابتة ------------------------------- */

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>غير موجود</title><body style="font-family:sans-serif;text-align:center;padding:60px"><h1>الصفحة غير موجودة</h1><p><a href="/">العودة للرئيسية</a></p></body></html>');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const headers = { ...SECURITY_HEADERS, 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
    if (ext === '.html') headers['Cache-Control'] = 'no-cache';
    else headers['Cache-Control'] = 'public, max-age=3600';
    res.writeHead(200, headers);
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, online: clients.size, waiting: queue.length }));
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/terms') pathname = '/terms.html';
  if (pathname === '/privacy') pathname = '/privacy.html';
  if (pathname === '/support') pathname = '/support.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  sendFile(res, filePath);
});

/* --------------------------------- الدردشة --------------------------------- */

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

/** كل عميل متصل: ws -> { ipHash, partner: ws|null, queued: boolean, msgTimes: number[], warned: boolean } */
const clients = new Map();
/** طابور الانتظار */
const queue = [];
/**
 * البلاغات: ipHash للمُبلِّغ -> Set من ipHash للأشخاص المُبلَّغ عنهم.
 * تُستخدم فقط لعدم إعادة مطابقة الشخصين معًا.
 */
const reports = new Map();
/** عدد الاتصالات النشطة/المتاحة للإحصاء */
let onlineCount = 0;

function hashIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(ip + '|stranger-chat').digest('hex').slice(0, 32);
}

function isBlocked(a, b) {
  const aReports = reports.get(a.ipHash);
  const bReports = reports.get(b.ipHash);
  return Boolean((aReports && aReports.has(b.ipHash)) || (bReports && bReports.has(a.ipHash)));
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === ws.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      /* تجاهل */
    }
  }
}

function broadcastOnline() {
  const payload = JSON.stringify({ type: 'online', count: onlineCount });
  for (const ws of clients.keys()) {
    if (ws.readyState === ws.OPEN) {
      try {
        ws.send(payload);
      } catch {
        /* تجاهل */
      }
    }
  }
}

function cleanQueue() {
  for (let i = queue.length - 1; i >= 0; i--) {
    const ws = queue[i];
    const state = clients.get(ws);
    if (!state || ws.readyState !== ws.OPEN || !state.queued) queue.splice(i, 1);
  }
}

/** إزالة العميل من الطابور إن كان موجودًا */
function dequeue(ws) {
  const state = clients.get(ws);
  if (state) state.queued = false;
  const idx = queue.indexOf(ws);
  if (idx !== -1) queue.splice(idx, 1);
}

/** فك ارتباط الطرفين وإرجاعهما لحالة الخمول */
function unpair(ws, notifyReason) {
  const state = clients.get(ws);
  if (!state || !state.partner) return false;
  const partner = state.partner;
  const partnerState = clients.get(partner);
  state.partner = null;
  if (partnerState) partnerState.partner = null;
  if (notifyReason) {
    safeSend(partner, { type: 'partner_left', reason: notifyReason });
  }
  return true;
}

function pair(a, b) {
  const sa = clients.get(a);
  const sb = clients.get(b);
  if (!sa || !sb) return;
  dequeue(a);
  dequeue(b);
  sa.partner = b;
  sb.partner = a;
  safeSend(a, { type: 'matched' });
  safeSend(b, { type: 'matched' });
}

function tryMatch() {
  cleanQueue();
  let guard = queue.length * 2 + 4;
  while (queue.length >= 2 && guard-- > 0) {
    const a = queue[0];
    let partnerIndex = -1;
    for (let i = 1; i < queue.length; i++) {
      const sa = clients.get(a);
      const sb = clients.get(queue[i]);
      if (sa && sb && !isBlocked(sa, sb)) {
        partnerIndex = i;
        break;
      }
    }
    if (partnerIndex === -1) {
      // لا يوجد من يمكن مطابقته مع أول الطابور حاليًا؛ نؤجله ونستمر مع الباقي
      queue.push(queue.shift());
      continue;
    }
    const b = queue.splice(partnerIndex, 1)[0];
    dequeue(a);
    pair(a, b);
  }
}

function addToQueue(ws) {
  const state = clients.get(ws);
  if (!state) return;
  dequeue(ws);
  if (state.partner) unpair(ws, 'skip');
  state.queued = true;
  queue.push(ws);
  safeSend(ws, { type: 'waiting' });
  tryMatch();
}

function addReport(reporterHash, reportedHash) {
  if (!reporterHash || !reportedHash || reporterHash === reportedHash) return;
  let set = reports.get(reporterHash);
  if (!set) {
    if (reports.size >= MAX_REPORTS_KEPT) {
      // حد بسيط للذاكرة: إزالة أقدم بلاغ
      const oldest = reports.keys().next().value;
      reports.delete(oldest);
    }
    set = new Set();
    reports.set(reporterHash, set);
  }
  set.add(reportedHash);
}

function handleConnection(ws, req) {
  const state = {
    ipHash: hashIp(req),
    partner: null,
    queued: false,
    msgTimes: [],
    warned: false,
    ageOk: false,
  };
  clients.set(ws, state);
  onlineCount = clients.size;
  broadcastOnline();

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'join': {
        // يجب تأكيد السن (18+) قبل الدخول
        if (msg.ageOk !== true) {
          safeSend(ws, { type: 'error', code: 'age_required' });
          return;
        }
        state.ageOk = true;
        addToQueue(ws);
        break;
      }

      case 'cancel': {
        dequeue(ws);
        if (state.partner) unpair(ws, 'skip');
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'skip': {
        if (!state.partner && !state.queued) {
          safeSend(ws, { type: 'idle' });
          return;
        }
        addToQueue(ws);
        break;
      }

      case 'leave': {
        dequeue(ws);
        unpair(ws, 'skip');
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'message': {
        if (!state.partner) return;
        const text = typeof msg.text === 'string' ? msg.text.replace(/\r\n/g, '\n').trim() : '';
        if (!text) return;
        if (text.length > MAX_MESSAGE_LENGTH) {
          safeSend(ws, { type: 'error', code: 'too_long' });
          return;
        }
        // حد بسيط للإزعاج: 6 رسائل خلال 1.5 ثانية
        const now = Date.now();
        state.msgTimes = state.msgTimes.filter((t) => now - t < 1500);
        if (state.msgTimes.length >= 6) {
          if (!state.warned) {
            state.warned = true;
            safeSend(ws, { type: 'error', code: 'slow_down' });
            setTimeout(() => {
              state.warned = false;
            }, 4000);
          }
          return;
        }
        state.msgTimes.push(now);
        // الرسالة تُمرَّر فقط ولا تُخزَّن
        safeSend(state.partner, { type: 'message', text });
        break;
      }

      case 'typing': {
        if (state.partner) safeSend(state.partner, { type: 'typing' });
        break;
      }

      case 'report': {
        const partner = state.partner;
        if (!partner) return;
        const partnerState = clients.get(partner);
        addReport(state.ipHash, partnerState && partnerState.ipHash);
        state.partner = null;
        if (partnerState) partnerState.partner = null;
        safeSend(partner, { type: 'partner_left', reason: 'ended' });
        safeSend(ws, { type: 'reported' });
        // بعد الإبلاغ نبحث للمُبلِّغ عن شخص جديد مباشرة (بدون إعادة مطابقة المُبلَّغ عنه)
        dequeue(ws);
        state.queued = true;
        queue.push(ws);
        safeSend(ws, { type: 'waiting', afterReport: true });
        tryMatch();
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    dequeue(ws);
    unpair(ws, 'disconnect');
    clients.delete(ws);
    onlineCount = clients.size;
    tryMatch();
    broadcastOnline();
  });

  ws.on('error', () => {
    try {
      ws.terminate();
    } catch {
      /* تجاهل */
    }
  });

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });
}

wss.on('connection', handleConnection);

/* نبضات للتخلص من الاتصالات الميتة */
const heartbeat = setInterval(() => {
  for (const ws of clients.keys()) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      /* تجاهل */
    }
  }
}, 30000);

wss.on('close', () => clearInterval(heartbeat));
heartbeat.unref();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`غريبين شغال على ${HOST}:${PORT}`);
  });
}

module.exports = { server, wss, handleConnection };
