'use strict';

/**
 * طيف — سيرفر الدردشة
 * - صفحات ثابتة من مجلد public
 * - WebSocket على المسار /ws لمطابقة زائرين عشوائيين (شخصين في كل غرفة)
 * - الرسائل تُمرَّر فقط بين الطرفين ولا تُخزَّن أو تُسجَّل في أي مكان
 * - الاسم والجنس يُرسلان مع الطرف الآخر، والردود والأصدقاء مدعومون
 * - كل البيانات (بما فيها الصداقات) تعيش في الذاكرة وتضيع عند إعادة التشغيل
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
const MAX_VOICE_CHARS = 850000;
const MAX_REPORTS_KEPT = 50000;
const MAX_NAME_LENGTH = 24;
const MAX_ID_LENGTH = 64;
const ALLOWED_REACTIONS = ['❤️', '😍', '😔', '😂', '🙂', '🫣', '🥲', '🙈', '🤍', '👍', '👌'];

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
  if (pathname === '/admin') pathname = '/admin.html';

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
/** الحظر: deviceId لحاظر -> Set(deviceId) لمحظورين */
const blocks = new Map();
/** deviceId -> آخر وقت ظهور (ms) */
const lastSeen = new Map();
/** deviceId -> وقت الحذف النهائي (ms) */
const pendingDeletes = new Map();
/** deviceId -> السر المحلي (لمنع انتحال الجهاز بمعرّفه العلني) */
const deviceSecrets = new Map();
/** deviceId -> بيانات الحساب */
const accounts = new Map();
/** username (lowercase) -> deviceId */
const usernames = new Map();

function rememberSecret(deviceId, secret) {
  if (!deviceId || !secret) return false;
  const cur = deviceSecrets.get(deviceId);
  if (!cur) { deviceSecrets.set(deviceId, secret); return true; }
  return cur === secret;
}

/** deviceId -> { salt, hash, iterations } */
const passwordStore = new Map();
const PBKDF2_ITERATIONS = 120000;
const webcrypto = globalThis.crypto || crypto.webcrypto;

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  webcrypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function pbkdf2Hex(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const salt = Uint8Array.from((saltHex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)));
  const key = await webcrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await webcrypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** adminUsername(lower) -> { username, salt, hash, iterations, role } */
const adminAccounts = new Map();
/** pairKey -> Set(admin ws) */
const adminWatch = new Map();
/** deviceId محظورين من الموقع */
const banned = new Set();

async function verifyAdmin(username, password, ownerPassword) {
  const lower = String(username || '').toLowerCase();
  if (!lower || !password) return null;
  const acc = adminAccounts.get(lower);
  if (!acc) {
    if (lower === 'owner' && password === (ownerPassword || 'admin123')) return { username: 'Owner', role: 'owner' };
    return null;
  }
  const hash = await pbkdf2Hex(password, acc.salt, acc.iterations);
  return hash === acc.hash ? { username: acc.username, role: acc.role } : null;
}

function mirrorToAdmins(key, payload) {
  const set = key && adminWatch.get(key);
  if (!set) return;
  for (const aws of set) safeSend(aws, payload);
}

function endAdminWatch(key) {
  const set = key && adminWatch.get(key);
  if (!set) return;
  for (const aws of set) safeSend(aws, { type: 'admin_chat_ended', key });
  adminWatch.delete(key);
}
/** عدد الاتصالات النشطة/المتاحة للإحصاء */
let onlineCount = 0;
/** friendId -> { friendId, members, createdAt } — في الذاكرة فقط */
const friends = new Map();
/** friendId -> ws منتظر صديقه */
const friendWait = new Map();
/** friendId -> [رسائل المحادثة الخاصة] */
const dmChats = new Map();
/** friendId -> Map(deviceId -> ws المفتوح على المحادثة) */
const dmOpen = new Map();
/** deviceId -> { fromWs, friendId } طلبات دردشة معلقة */
const dmAsks = new Map();
/** deviceId -> { from, friendId, at } طلبات دردشة للطرف المش أوفلاين */
const dmAskQueue = new Map();
const DM_MAX_MESSAGES = 200;
/** deviceId -> { partnerWs, timer } — نافذة إعادة اتصال قصيرة عند انقطاع النت */
const pending = new Map();

function hashIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(ip + '|tayf').digest('hex').slice(0, 32);
}

function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}
function cleanBio(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
}
function cleanId(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_ID_LENGTH);
}
const BAD_NAME_WORDS = ['fuck', 'shit', 'bitch', 'cunt', 'pussy', 'whore', 'slut', 'nazi', 'hitler', 'rape', 'شرموط', 'قحبة', 'قحبه', 'عاهرة', 'عاهره', 'كسم', 'طيز', 'زانية', 'زانيه', 'منيوك', 'متناك', 'خول'];
function safeDisplayName(raw) {
  const s = String(raw || '').toLowerCase().replace(/[\s'\-_]/g, '');
  if (BAD_NAME_WORDS.some((w) => s.includes(w))) return '';
  return cleanName(raw);
}
function cleanAge(raw) {
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n >= 18 && n <= 120 ? n : 0;
}
function cleanAvatar(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (s.length > 120000) return '';
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return '';
  return s;
}
function cleanAudio(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (s.length > MAX_VOICE_CHARS) return '';
  if (!/^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*;base64,[A-Za-z0-9+/=]+$/i.test(s)) return '';
  return s;
}
function cleanReply(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = cleanId(raw.id);
  const text = typeof raw.text === 'string'
    ? raw.text.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 140)
    : '';
  if (!id || !text) return null;
  return { id, name: cleanName(raw.name), text };
}
function profileOf(state) {
  return {
    deviceId: state.deviceId || '',
    username: state.username || '',
    gov: state.showGov === false ? '' : (state.gov || ''),
    bio: state.bioPrivacy === 'all' ? (state.bio || '') : '',
    name: state.name || 'غريب',
    gender: state.gender === 'girl' ? 'girl' : 'boy',
    age: state.showAge === false ? 0 : (state.age || 0),
    country: state.country || 'XX',
    avatar: state.avatar || '',
  };
}

function friendProfileOf(state) {
  const p = profileOf(state);
  if (state.bioPrivacy !== 'none') p.bio = state.bio || '';
  return p;
}
// بيانات الصديق المحفوظة: بدون الصورة (الصورة لا تُخزَّن على السيرفر)
function storedMemberOf(state) {
  const p = profileOf(state);
  delete p.avatar;
  return { deviceId: state.deviceId, ...p };
}

function purgeDevice(deviceId) {
  if (!deviceId) return;
  for (const [id, rec] of friends) {
    if (rec && Array.isArray(rec.members) && rec.members.some((m) => m.deviceId === deviceId)) friends.delete(id);
  }
  blocks.delete(deviceId);
  for (const set of blocks.values()) set.delete(deviceId);
  lastSeen.delete(deviceId);
  pendingDeletes.delete(deviceId);
  deviceSecrets.delete(deviceId);
  passwordStore.delete(deviceId);
  const acc = accounts.get(deviceId);
  if (acc && acc.username) usernames.delete(acc.username.toLowerCase());
  accounts.delete(deviceId);
}

function purgeExpiredDeletes() {
  const now = Date.now();
  for (const [id, at] of pendingDeletes) {
    if (now >= at) purgeDevice(id);
  }
}

function historySlice(messages, maxCount = 200, maxChars = 600000) {
  const out = [];
  let chars = 0;
  for (let i = messages.length - 1; i >= 0 && out.length < maxCount; i--) {
    const m = messages[i] || {};
    const audioLen = typeof m.audio === 'string' ? m.audio.length : 0;
    if (audioLen) {
      if (chars + audioLen > maxChars) continue;
      chars += audioLen;
    }
    out.unshift(m);
  }
  return out;
}

function deviceOnline(deviceId) {
  if (!deviceId) return false;
  for (const st of clients.values()) if (st.deviceId === deviceId) return true;
  return false;
}

function dmOpenMap(friendId) {
  let m = dmOpen.get(friendId);
  if (!m) { m = new Map(); dmOpen.set(friendId, m); }
  return m;
}

function leaveDm(ws) {
  const state = clients.get(ws);
  if (!state || !state.dmFriendId) return;
  const friendId = state.dmFriendId;
  const peerId = state.dmPeerId;
  state.dmFriendId = null;
  state.dmPeerId = null;
  const opens = dmOpen.get(friendId);
  if (!opens) return;
  if (opens.get(state.deviceId) === ws) opens.delete(state.deviceId);
  if (opens.size === 0) dmOpen.delete(friendId);
  const peerWs = peerId && opens.get(peerId);
  if (peerWs) safeSend(peerWs, { type: 'friend_presence', online: deviceOnline(peerId), lastSeen: lastSeen.get(peerId) || 0 });
}

function findWsByDevice(deviceId, exclude) {
  if (!deviceId) return null;
  for (const [candidate, st] of clients) {
    if (candidate !== exclude && st.deviceId === deviceId && candidate.readyState === 1) return candidate;
  }
  return null;
}

const RESERVED_USERNAMES = new Set(['admin', 'administrator', 'owner', 'root', 'system', 'tayf', 'support', 'moderator', 'mod', 'staff', 'official', 'help', 'security', 'user', 'test', 'guest', 'anonymous', 'stranger', 'null', 'undefined']);
function cleanUsername(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20);
}

function registerAccount(state) {
  if (!state.deviceId || !state.username) return { ok: true };
  const lower = state.username.toLowerCase();
  if (RESERVED_USERNAMES.has(lower)) return { ok: false };
  const owner = usernames.get(lower);
  if (owner && owner !== state.deviceId) return { ok: false };
  const prev = accounts.get(state.deviceId);
  if (prev && prev.username && prev.username.toLowerCase() !== lower) usernames.delete(prev.username.toLowerCase());
  usernames.set(lower, state.deviceId);
  accounts.set(state.deviceId, {
    deviceId: state.deviceId,
    username: state.username,
    name: state.name || '',
    gender: state.gender === 'girl' ? 'girl' : 'boy',
    age: state.age || 0,
    country: state.country || 'XX',
    gov: state.gov || '',
    bio: state.bio || '',
    bioPrivacy: state.bioPrivacy || 'all',
    showGov: state.showGov !== false,
    showAge: state.showAge !== false,
    createdAt: prev ? prev.createdAt : Date.now(),
    updatedAt: Date.now(),
  });
  return { ok: true };
}

function areFriends(a, b) {
  if (!a.deviceId || !b.deviceId) return false;
  for (const rec of friends.values()) {
    const ids = rec.members.map((m) => m.deviceId);
    if (ids.includes(a.deviceId) && ids.includes(b.deviceId)) return true;
  }
  return false;
}

function isBlocked(a, b) {
  const aReports = reports.get(a.ipHash);
  const bReports = reports.get(b.ipHash);
  if ((aReports && aReports.has(b.ipHash)) || (bReports && bReports.has(a.ipHash))) return true;
  if (!a.deviceId || !b.deviceId) return false;
  const ab = blocks.get(a.deviceId);
  const ba = blocks.get(b.deviceId);
  return Boolean((ab && ab.has(b.deviceId)) || (ba && ba.has(a.deviceId)));
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === ws.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
      return true;
    } catch {
      /* تجاهل */
    }
  }
  return false;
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

/** إلغاء أي طلبات صداقة معلّقة للطرف */
function clearFriendRequests(state) {
  if (state.friendRequestTo) {
    const other = clients.get(state.friendRequestTo);
    if (other) other.friendRequestFrom = null;
    state.friendRequestTo = null;
  }
  if (state.friendRequestFrom) {
    const other = clients.get(state.friendRequestFrom);
    if (other) other.friendRequestTo = null;
    state.friendRequestFrom = null;
  }
}

/** فك ارتباط الطرفين وإرجاعهما لحالة الخمول */
function unpair(ws, notifyReason) {
  const state = clients.get(ws);
  if (!state || !state.partner) return false;
  const partner = state.partner;
  const partnerState = clients.get(partner);
  const pairKey = state.pairKey;
  state.partner = null;
  state.privateFriend = null;
  state.pairKey = null;
  clearFriendRequests(state);
  if (partnerState) partnerState.pairKey = null;
  if (pairKey) endAdminWatch(pairKey);
  if (partnerState) {
    partnerState.partner = null;
    partnerState.privateFriend = null;
    clearFriendRequests(partnerState);
  }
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
  sa.privateFriend = null;
  sb.privateFriend = null;
  const key = crypto.randomUUID();
  sa.pairKey = sb.pairKey = key;
  sa.pairStartedAt = sb.pairStartedAt = Date.now();
  adminWatch.set(key, new Set());
  safeSend(a, { type: 'matched', partner: profileOf(sb) });
  safeSend(b, { type: 'matched', partner: profileOf(sa) });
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
      if (sa && sb && !isBlocked(sa, sb) && !areFriends(sa, sb)) {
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
  state.privateFriend = null;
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
    country: String(req.headers['x-country'] || 'XX'),
    name: '',
    gender: 'boy',
    deviceId: '',
    partner: null,
    queued: false,
    msgTimes: [],
    warned: false,
    ageOk: false,
    friendRequestTo: null,
    friendRequestFrom: null,
    friendWaitId: null,
    privateFriend: null,
    parkedFor: null,
  };
  clients.set(ws, state);
  onlineCount = clients.size;
  broadcastOnline();

  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'join': {
        purgeExpiredDeletes();
        // يجب تأكيد السن (18+) قبل الدخول
        if (msg.ageOk !== true) {
          safeSend(ws, { type: 'error', code: 'age_required' });
          return;
        }
        if (msg.birthOk !== true) {
          safeSend(ws, { type: 'error', code: 'birth_required' });
          return;
        }
        state.ageOk = true;
        state.name = safeDisplayName(msg.name);
        state.gender = msg.gender === 'girl' ? 'girl' : 'boy';
        state.age = cleanAge(msg.age);
        state.deviceId = cleanId(msg.deviceId);
        if (banned.has(state.deviceId)) { safeSend(ws, { type: 'error', code: 'banned' }); return; }
        state.avatar = cleanAvatar(msg.avatar);
        state.birthOk = true;
        rememberSecret(state.deviceId, cleanId(msg.secret));
        state.username = cleanUsername(msg.username);
        state.gov = cleanName(msg.gov).slice(0, 24);
        state.bio = cleanBio(msg.bio);
        state.bioPrivacy = ['all', 'friends', 'none'].includes(msg.bioPrivacy) ? msg.bioPrivacy : 'all';
        state.showGov = msg.showGov !== false;
        state.showAge = msg.showAge !== false;
        if (!registerAccount(state).ok) {
          safeSend(ws, { type: 'error', code: 'username_taken' });
          return;
        }
        if (msg.takeover === true) {
          const prevWs = findWsByDevice(state.deviceId, ws);
          if (prevWs) {
            safeSend(prevWs, { type: 'session_kicked' });
            try { prevWs.close(); } catch { /* تجاهل */ }
          }
        }

        // إعادة الاتصال بعد انقطاع النت: لمّ الشمل مع الطرف الذي كان ينتظر
        const waiting = state.deviceId ? pending.get(state.deviceId) : null;
        if (waiting) {
          clearTimeout(waiting.timer);
          pending.delete(state.deviceId);
          const partnerWs = waiting.partnerWs;
          const partnerState = clients.get(partnerWs);
          if (partnerState && partnerState.parkedFor === state.deviceId && partnerWs.readyState === partnerWs.OPEN) {
            partnerState.parkedFor = null;
            partnerState.partner = ws;
            state.partner = partnerWs;
            state.privateFriend = partnerState.privateFriend || null;
            safeSend(ws, { type: 'matched', partner: profileOf(partnerState), resumed: true });
            safeSend(partnerWs, { type: 'matched', partner: profileOf(state), resumed: true });
            safeSend(partnerWs, { type: 'peer_net', status: 'ok' });
            (waiting.msgs || []).forEach((item) => safeSend(ws, item.payload));
            break;
          }
        }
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
        if (state.privateFriend) {
          unpair(ws, 'skip');
          safeSend(ws, { type: 'idle' });
          return;
        }
        if (!state.partner && !state.queued) {
          safeSend(ws, { type: 'idle' });
          return;
        }
        addToQueue(ws);
        break;
      }

      case 'leave': {
        dequeue(ws);
        leaveDm(ws);
        if (state.friendWaitId) {
          if (friendWait.get(state.friendWaitId) === ws) friendWait.delete(state.friendWaitId);
          state.friendWaitId = null;
        }
        unpair(ws, 'skip');
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'message': {
        if (!state.partner && !state.dmFriendId && !(state.parkedFor && pending.has(state.parkedFor))) return;
        const isVoice = msg.kind === 'voice';
        const audio = isVoice ? cleanAudio(msg.audio) : '';
        const text = isVoice ? '' : (typeof msg.text === 'string' ? msg.text.replace(/\r\n/g, '\n').trim() : '');
        if (isVoice ? !audio : !text) return;
        if (isVoice && !state.dmFriendId) { safeSend(ws, { type: 'error', code: 'voice_private_only' }); return; }
        const replyTo = cleanReply(msg.replyTo);
        if (!isVoice && text.length > MAX_MESSAGE_LENGTH) {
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
        const id = cleanId(msg.id) || crypto.randomUUID();
        let payload;
        if (isVoice) {
          const duration = Math.min(60, Math.max(0, Math.round(Number(msg.duration) || 0)));
          payload = { type: 'message', id, kind: 'voice', audio, duration, ...(replyTo ? { replyTo } : {}) };
        } else {
          payload = { type: 'message', id, text, ...(replyTo ? { replyTo } : {}) };
        }
        if (state.dmFriendId) {
          const entry = {
            id, from: state.deviceId, at: Date.now(),
            ...(isVoice
              ? { kind: 'voice', audio, duration: Math.min(60, Math.max(0, Math.round(Number(msg.duration) || 0))) }
              : { text }),
            ...(replyTo ? { replyTo } : {}),
          };
          const list = dmChats.get(state.dmFriendId) || [];
          list.push(entry);
          if (list.length > DM_MAX_MESSAGES) list.splice(0, list.length - DM_MAX_MESSAGES);
          dmChats.set(state.dmFriendId, list);
          const peerWs = dmOpen.get(state.dmFriendId) && dmOpen.get(state.dmFriendId).get(state.dmPeerId);
          if (peerWs) safeSend(peerWs, payload);
          else {
            const peerAny = findWsByDevice(state.dmPeerId);
            if (peerAny) safeSend(peerAny, { type: 'dm_new', friendId: state.dmFriendId, from: profileOf(state), kind: isVoice ? 'voice' : 'text', preview: isVoice ? '' : text.slice(0, 80), at: Date.now() });
          }
          safeSend(ws, { type: 'ack', id, state: 'delivered' });
          break;
        }
        if (state.partner && safeSend(state.partner, payload)) {
          mirrorToAdmins(state.pairKey, { type: 'admin_message', key: state.pairKey, from: profileOf(state), kind: isVoice ? 'voice' : 'text', text: isVoice ? '' : text, at: Date.now() });
          safeSend(ws, { type: 'ack', id, state: 'sent' });
        } else if (state.parkedFor && pending.has(state.parkedFor)) {
          pending.get(state.parkedFor).msgs.push({ id, payload });
          safeSend(ws, { type: 'ack', id, state: 'sent' });
        } else {
          safeSend(ws, { type: 'ack', id, state: 'failed' });
        }
        break;
      }

      case 'reaction': {
        const target = state.partner || (state.dmFriendId && dmOpen.get(state.dmFriendId) && dmOpen.get(state.dmFriendId).get(state.dmPeerId));
        if (!target) return;
        const emoji = typeof msg.emoji === 'string' ? msg.emoji : '';
        const msgId = cleanId(msg.msgId);
        if (!msgId) return;
        if (msg.remove === true) {
          safeSend(target, { type: 'reaction', msgId, remove: true });
        } else if (ALLOWED_REACTIONS.includes(emoji)) {
          safeSend(target, { type: 'reaction', msgId, emoji });
        }
        break;
      }

      case 'typing': {
        if (state.partner) safeSend(state.partner, { type: 'typing' });
        else if (state.dmFriendId) {
          const peerWs = dmOpen.get(state.dmFriendId) && dmOpen.get(state.dmFriendId).get(state.dmPeerId);
          if (peerWs) safeSend(peerWs, { type: 'typing' });
        }
        break;
      }

      case 'report': {
        const partner = state.partner;
        if (!partner) return;
        const partnerState = clients.get(partner);
        addReport(state.ipHash, partnerState && partnerState.ipHash);
        unpair(ws, 'ended');
        safeSend(ws, { type: 'reported' });
        // بعد الإبلاغ نبحث للمُبلِّغ عن شخص جديد مباشرة (بدون إعادة مطابقة المُبلَّغ عنه)
        dequeue(ws);
        state.queued = true;
        queue.push(ws);
        safeSend(ws, { type: 'waiting', afterReport: true });
        tryMatch();
        break;
      }

      case 'block': {
        leaveDm(ws);
        const partner = state.partner;
        const partnerState = partner && clients.get(partner);
        const targetId = partnerState && partnerState.deviceId;
        if (!targetId || !state.deviceId) return;
        let set = blocks.get(state.deviceId);
        if (!set) { set = new Map(); blocks.set(state.deviceId, set); }
        set.set(targetId, { id: targetId, name: partnerState.name || '', username: partnerState.username || '' });
        let removedFriendId = '';
        for (const [fid, rec] of friends) {
          if (rec.members.some((m) => m.deviceId === state.deviceId) && rec.members.some((m) => m.deviceId === targetId)) { friends.delete(fid); removedFriendId = fid; }
        }
        unpair(ws, null);
        state.blockedPeer = targetId;
        safeSend(partner, { type: 'blocked', peerId: state.deviceId, friendId: removedFriendId });
        safeSend(ws, { type: 'block_ack', peerId: targetId, friendId: removedFriendId });
        break;
      }

      case 'unblock': {
        const targetId = cleanId(msg.toDeviceId) || state.blockedPeer;
        if (!targetId) return;
        const set = blocks.get(state.deviceId);
        if (set) set.delete(targetId);
        state.blockedPeer = null;
        safeSend(ws, { type: 'unblocked', peerId: targetId });
        tryMatch();
        break;
      }

      case 'get_blocks': {
        const deviceId = cleanId(msg.deviceId);
        if (!rememberSecret(deviceId, cleanId(msg.secret))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        const list = [];
        const set = blocks.get(deviceId);
        if (set) for (const info of set.values()) list.push(info);
        safeSend(ws, { type: 'block_list', blocks: list });
        break;
      }

      case 'ping':
        safeSend(ws, { type: 'pong', at: Number(msg.at) || 0 });
        break;

      case 'net_rtt':
        if (state.partner) {
          const rtt = Math.min(60000, Math.max(0, Number(msg.rtt) || 0));
          const netType = msg.netType === 'wifi' ? 'wifi' : msg.netType === 'cellular' ? 'cellular' : 'unknown';
          safeSend(state.partner, { type: 'net_rtt', rtt, netType });
        }
        break;

      case 'delivered':
      case 'heard': {
        const id = cleanId(msg.id);
        const target = state.partner || (state.dmFriendId && dmOpen.get(state.dmFriendId) && dmOpen.get(state.dmFriendId).get(state.dmPeerId));
        if (!id || !target) return;
        safeSend(target, { type: 'ack', id, state: msg.type === 'heard' ? 'heard' : 'delivered' });
        break;
      }

      case 'admin_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'admin_failed' }); break; }
        const username = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const who = await verifyAdmin(username, password, process.env.OWNER_PASSWORD);
        if (!who) { safeSend(ws, { type: 'admin_failed' }); break; }
        state.loginTries = 0;
        state.adminUser = who.username;
        state.adminRole = who.role;
        safeSend(ws, { type: 'admin_ok', username: who.username, role: who.role });
        break;
      }

      case 'admin_logout':
        state.adminUser = null;
        state.adminRole = null;
        state.watchKey = null;
        safeSend(ws, { type: 'admin_out' });
        break;

      case 'admin_chats': {
        if (!state.adminRole) return;
        const chats = [];
        const seen = new Set();
        for (const st of clients.values()) {
          if (!st.pairKey || seen.has(st.pairKey) || !st.partner) continue;
          const pst = clients.get(st.partner);
          if (!pst) continue;
          seen.add(st.pairKey);
          chats.push({ key: st.pairKey, startedAt: st.pairStartedAt || 0, a: profileOf(st), b: profileOf(pst) });
        }
        safeSend(ws, { type: 'admin_chats', chats });
        break;
      }

      case 'admin_watch': {
        if (!state.adminRole) return;
        const key = cleanId(msg.key);
        if (!key || !adminWatch.has(key)) { safeSend(ws, { type: 'admin_chat_ended', key }); break; }
        if (state.watchKey && adminWatch.get(state.watchKey)) adminWatch.get(state.watchKey).delete(ws);
        state.watchKey = key;
        adminWatch.get(key).add(ws);
        safeSend(ws, { type: 'admin_watching', key });
        break;
      }

      case 'admin_unwatch':
        if (state.watchKey && adminWatch.get(state.watchKey)) adminWatch.get(state.watchKey).delete(ws);
        state.watchKey = null;
        safeSend(ws, { type: 'admin_watching', key: '' });
        break;

      case 'admin_warn': {
        if (!state.adminRole) return;
        const key = cleanId(msg.key);
        const text = cleanName(msg.text).slice(0, 200);
        if (!key || !text) return;
        const targets = new Set();
        for (const [cws, st] of clients) {
          if (st.pairKey !== key) continue;
          targets.add(cws);
          if (st.partner) targets.add(st.partner);
        }
        if (!targets.size) { safeSend(ws, { type: 'admin_chat_ended', key }); break; }
        for (const tws of targets) safeSend(tws, { type: 'admin_warning', text });
        mirrorToAdmins(key, { type: 'admin_action', key, action: 'warn', text, by: state.adminUser });
        break;
      }

      case 'admin_end': {
        if (!state.adminRole) return;
        const key = cleanId(msg.key);
        let done = false;
        for (const [cws, st] of clients) {
          if (st.pairKey === key && st.partner) {
            safeSend(cws, { type: 'admin_ended' });
            safeSend(st.partner, { type: 'admin_ended' });
            unpair(cws, null);
            done = true;
            break;
          }
        }
        if (done) mirrorToAdmins(key, { type: 'admin_action', key, action: 'end', by: state.adminUser });
        break;
      }

      case 'admin_ban': {
        if (state.adminRole !== 'owner') return;
        const deviceId = cleanId(msg.deviceId);
        if (!deviceId) return;
        banned.add(deviceId);
        const targetWs = findWsByDevice(deviceId);
        if (targetWs) { safeSend(targetWs, { type: 'banned_notice' }); try { targetWs.close(); } catch { /* تجاهل */ } }
        safeSend(ws, { type: 'admin_ban_list', banned: [...banned] });
        break;
      }

      case 'admin_unban': {
        if (state.adminRole !== 'owner') return;
        banned.delete(cleanId(msg.deviceId));
        safeSend(ws, { type: 'admin_ban_list', banned: [...banned] });
        break;
      }

      case 'admin_ban_list':
        if (state.adminRole !== 'owner') return;
        safeSend(ws, { type: 'admin_ban_list', banned: [...banned] });
        break;

      case 'admin_grant': {
        if (state.adminRole !== 'owner') return;
        const username = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const role = msg.role === 'owner' ? 'owner' : 'admin';
        if (!username || password.length < 8) { safeSend(ws, { type: 'error', code: 'weak_password' }); break; }
        const salt = randomHex(16);
        adminAccounts.set(username.toLowerCase(), { username, salt, hash: await pbkdf2Hex(password, salt), iterations: PBKDF2_ITERATIONS, role });
        safeSend(ws, { type: 'admin_granted', username, role });
        break;
      }

      case 'admin_list':
        if (state.adminRole !== 'owner') return;
        safeSend(ws, { type: 'admin_list', admins: [...adminAccounts.values()].map((a) => ({ username: a.username, role: a.role })) });
        break;

      case 'admin_revoke': {
        if (state.adminRole !== 'owner') return;
        adminAccounts.delete(cleanUsername(msg.username).toLowerCase());
        safeSend(ws, { type: 'admin_list', admins: [...adminAccounts.values()].map((a) => ({ username: a.username, role: a.role })) });
        break;
      }

      case 'presence': {
        const ids = Array.isArray(msg.deviceIds)
          ? [...new Set(msg.deviceIds.map(cleanId).filter(Boolean))].slice(0, 50)
          : [];
        const connected = new Set();
        for (const st of clients.values()) if (st.deviceId) connected.add(st.deviceId);
        const online = ids.filter((id) => connected.has(id));
        const seen = {};
        for (const id of ids) {
          if (!connected.has(id) && lastSeen.has(id)) seen[id] = lastSeen.get(id);
        }
        safeSend(ws, { type: 'presence', online, lastSeen: seen });
        break;
      }

      case 'check_username': {
        const uname = cleanUsername(msg.username);
        const deviceId = cleanId(msg.deviceId);
        if (!uname) { safeSend(ws, { type: 'username_taken', username: '' }); break; }
        const owner = usernames.get(uname.toLowerCase());
        if (owner && owner !== deviceId) safeSend(ws, { type: 'username_taken', username: uname });
        else safeSend(ws, { type: 'username_ok', username: uname });
        break;
      }

      case 'search_user': {
        const uname = cleanUsername(msg.username);
        const searcherId = cleanId(msg.deviceId);
        const owner = uname && usernames.get(uname.toLowerCase());
        const acc = owner && accounts.get(owner);
        if (!acc) { safeSend(ws, { type: 'user_not_found', username: uname }); break; }
        const myBlocks = searcherId && blocks.get(searcherId);
        const theirBlocks = blocks.get(acc.deviceId);
        if ((myBlocks && myBlocks.has(acc.deviceId)) || (theirBlocks && theirBlocks.has(searcherId))) {
          safeSend(ws, { type: 'user_not_found', username: uname });
          break;
        }
        safeSend(ws, {
          type: 'user_found',
          user: {
            deviceId: acc.deviceId, username: acc.username, name: acc.name,
            gender: acc.gender,
            age: acc.showAge === false ? 0 : acc.age,
            country: acc.country,
            gov: acc.showGov === false ? '' : acc.gov,
            bio: acc.bioPrivacy === 'all' ? (acc.bio || '') : '',
            online: Boolean(findWsByDevice(acc.deviceId)),
          },
        });
        break;
      }

      case 'friend_sync': {
        const deviceId = cleanId(msg.deviceId);
        if (!rememberSecret(deviceId, cleanId(msg.secret))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        const out = [];
        for (const [friendId, rec] of friends) {
          const me = rec.members.find((m) => m.deviceId === deviceId);
          if (!me) continue;
          const other = rec.members.find((m) => m.deviceId !== deviceId) || me;
          const chat = dmChats.get(friendId) || [];
          const lastMsg = chat[chat.length - 1];
          out.push({
            friendId,
            peerId: other.deviceId || '',
            name: other.name || '',
            gender: other.gender === 'girl' ? 'girl' : 'boy',
            country: other.country || 'XX',
            last: lastMsg
              ? { kind: lastMsg.kind || 'text', text: lastMsg.kind === 'voice' ? '' : (lastMsg.text || ''), at: lastMsg.at || 0, from: lastMsg.from || '' }
              : null,
          });
        }
        safeSend(ws, { type: 'friend_list', friends: out });
        break;
      }

      case 'delete_account': {
        const deviceId = cleanId(msg.deviceId);
        if (!deviceId) return;
        if (!rememberSecret(deviceId, cleanId(msg.secret))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        leaveDm(ws);
        leaveDm(ws);
        unpair(ws, 'ended');
        dequeue(ws);
        purgeDevice(deviceId);
        safeSend(ws, { type: 'account_purged' });
        break;
      }

      case 'account_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'login_failed' }); break; }
        const deviceId = cleanId(msg.deviceId);
        const username = cleanUsername(msg.username);
        const acc = deviceId ? accounts.get(deviceId) : null;
        const okUser = acc && username && acc.username.toLowerCase() === username.toLowerCase();
        const okSecret = okUser && rememberSecret(deviceId, cleanId(msg.secret));
        if (!okUser || !okSecret) { safeSend(ws, { type: 'login_failed' }); break; }
        state.loginTries = 0;
        pendingDeletes.delete(deviceId);
        safeSend(ws, { type: 'login_ok', deviceId });
        break;
      }

      case 'set_password': {
        const deviceId = cleanId(msg.deviceId);
        if (!rememberSecret(deviceId, cleanId(msg.secret))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        const password = typeof msg.password === 'string' ? msg.password : '';
        if (password.length < 8 || password.length > 128) { safeSend(ws, { type: 'error', code: 'weak_password' }); break; }
        const salt = randomHex(16);
        passwordStore.set(deviceId, { salt, hash: await pbkdf2Hex(password, salt), iterations: PBKDF2_ITERATIONS });
        safeSend(ws, { type: 'password_set' });
        break;
      }

      case 'password_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'login_failed' }); break; }
        const uname = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const owner = uname ? usernames.get(uname.toLowerCase()) : '';
        const cred = owner ? passwordStore.get(owner) : null;
        if (!cred || !password) { safeSend(ws, { type: 'login_failed' }); break; }
        const hash = await pbkdf2Hex(password, cred.salt, cred.iterations);
        if (hash !== cred.hash) { safeSend(ws, { type: 'login_failed' }); break; }
        state.loginTries = 0;
        let secret = deviceSecrets.get(owner);
        if (!secret) { secret = randomHex(16); deviceSecrets.set(owner, secret); }
        pendingDeletes.delete(owner);
        safeSend(ws, { type: 'login_ok', deviceId: owner, secret });
        break;
      }

      case 'account_check': {
        const deviceId = cleanId(msg.deviceId);
        if (!deviceId || !pendingDeletes.has(deviceId)) { safeSend(ws, { type: 'account_none' }); break; }
        if (!rememberSecret(deviceId, cleanId(msg.secret))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        if (Date.now() >= pendingDeletes.get(deviceId)) {
          purgeDevice(deviceId);
          safeSend(ws, { type: 'account_purged' });
        } else {
          pendingDeletes.delete(deviceId);
          safeSend(ws, { type: 'account_restored' });
        }
        break;
      }

      case 'profile_update': {
        const name = safeDisplayName(msg.name);
        if (name) state.name = name;
        if (msg.avatar !== undefined) state.avatar = cleanAvatar(msg.avatar);
        const prevUsername = state.username;
        if (msg.username !== undefined) state.username = cleanUsername(msg.username);
        if (msg.gov !== undefined) state.gov = cleanName(msg.gov).slice(0, 24);
        if (msg.bio !== undefined) state.bio = cleanBio(msg.bio);
        if (['all', 'friends', 'none'].includes(msg.bioPrivacy)) state.bioPrivacy = msg.bioPrivacy;
        if (msg.showGov !== undefined) state.showGov = msg.showGov !== false;
        if (msg.showAge !== undefined) state.showAge = msg.showAge !== false;
        if (!registerAccount(state).ok) {
          state.username = prevUsername;
          safeSend(ws, { type: 'error', code: 'username_taken' });
          break;
        }
        const profileTarget = state.partner || (state.dmFriendId && dmOpen.get(state.dmFriendId) && dmOpen.get(state.dmFriendId).get(state.dmPeerId));
        if (profileTarget) safeSend(profileTarget, { type: 'peer_profile', profile: profileOf(state) });
        break;
      }

      /* الأصدقاء */
      case 'friend_request': {
        const targetId = cleanId(msg.toDeviceId);
        let targetWs = null;
        if (targetId) {
          for (const candidate of clients.keys()) {
            const st = clients.get(candidate);
            if (st && st.deviceId === targetId && candidate.readyState === 1) { targetWs = candidate; break; }
          }
          if (!targetWs) { safeSend(ws, { type: 'error', code: 'peer_offline' }); break; }
        } else {
          targetWs = state.partner;
        }
        const partnerState = targetWs && clients.get(targetWs);
        if (!partnerState || targetWs === ws) { safeSend(ws, { type: 'error', code: 'peer_offline' }); break; }
        if (partnerState.friendRequestFrom) { safeSend(ws, { type: 'error', code: 'request_pending' }); break; }
        let already = false;
        if (state.deviceId && partnerState.deviceId) {
          for (const rec of friends.values()) {
            const ids = rec.members.map((m) => m.deviceId);
            if (ids.includes(state.deviceId) && ids.includes(partnerState.deviceId)) { already = true; break; }
          }
        }
        if (already) { safeSend(ws, { type: 'error', code: 'already_friends' }); break; }
        state.friendRequestTo = targetWs;
        partnerState.friendRequestFrom = ws;
        safeSend(targetWs, { type: 'friend_request', from: profileOf(state) });
        break;
      }

      case 'friend_response': {
        const requester = state.friendRequestFrom;
        const requesterState = requester && clients.get(requester);
        if (!requesterState) {
          state.friendRequestFrom = null;
          return;
        }
        if (msg.accept === true) {
          const friendId = crypto.randomUUID();
          const members = [
            storedMemberOf(requesterState),
            storedMemberOf(state),
          ];
          friends.set(friendId, { friendId, members, createdAt: Date.now() });
          safeSend(requester, { type: 'friend_added', friendId, friend: friendProfileOf(state) });
          safeSend(ws, { type: 'friend_added', friendId, friend: friendProfileOf(requesterState) });
        } else {
          safeSend(requester, { type: 'friend_declined' });
        }
        requesterState.friendRequestTo = null;
        state.friendRequestFrom = null;
        break;
      }

      case 'friend_join': {
        const friendId = cleanId(msg.friendId);
        const deviceId = cleanId(msg.deviceId);
        const peerHint = cleanId(msg.peerId);
        let record = friendId ? friends.get(friendId) : null;
        let actualId = friendId;
        if ((!record || !record.members.some((m) => m.deviceId === deviceId)) && peerHint) {
          for (const [fid, rec] of friends) {
            if (rec.members.some((m) => m.deviceId === deviceId) && rec.members.some((m) => m.deviceId === peerHint)) {
              record = rec;
              actualId = fid;
              break;
            }
          }
        }
        if (!record || !record.members.some((m) => m.deviceId === deviceId)) {
          safeSend(ws, { type: 'error', code: 'friend_not_found' });
          return;
        }
        if (deviceId) state.deviceId = deviceId;
        rememberSecret(state.deviceId, cleanId(msg.secret));
        const joinName = safeDisplayName(msg.name);
        if (joinName) state.name = joinName;
        if (msg.gender === 'girl' || msg.gender === 'boy') state.gender = msg.gender;
        state.age = cleanAge(msg.age);
        if (msg.avatar !== undefined) state.avatar = cleanAvatar(msg.avatar);
        state.username = cleanUsername(msg.username) || state.username;
        state.gov = cleanName(msg.gov).slice(0, 24) || state.gov;
        state.bio = cleanBio(msg.bio) || state.bio;
        if (['all', 'friends', 'none'].includes(msg.bioPrivacy)) state.bioPrivacy = msg.bioPrivacy;
        if (msg.showGov !== undefined) state.showGov = msg.showGov !== false;
        if (msg.showAge !== undefined) state.showAge = msg.showAge !== false;
        registerAccount(state);
        dequeue(ws);
        if (state.partner) unpair(ws, 'skip');
        leaveDm(ws);
        const other = record.members.find((m) => m.deviceId !== deviceId) || record.members[0];
        const otherAcc = accounts.get(other.deviceId);
        state.dmFriendId = actualId;
        state.dmPeerId = other.deviceId || '';
        const opens = dmOpenMap(actualId);
        opens.set(state.deviceId, ws);
        const peerOpen = other.deviceId ? opens.get(other.deviceId) : null;
        safeSend(ws, {
          type: 'friend_history',
          friendId: actualId,
          messages: historySlice(dmChats.get(actualId) || []),
          online: deviceOnline(other.deviceId),
          lastSeen: lastSeen.get(other.deviceId) || 0,
          peer: {
            deviceId: other.deviceId || '',
            username: (otherAcc && otherAcc.username) || other.username || '',
            gov: (otherAcc && otherAcc.gov) || other.gov || '',
            name: other.name || '',
            gender: other.gender === 'girl' ? 'girl' : 'boy',
            country: other.country || 'XX',
            age: other.age || 0,
            bio: otherAcc
              ? (otherAcc.bioPrivacy !== 'none' ? (otherAcc.bio || '') : '')
              : (other.bio || ''),
          },
        });
        if (peerOpen) safeSend(peerOpen, { type: 'friend_presence', online: true, lastSeen: 0 });
        const queuedAsk = dmAskQueue.get(state.deviceId);
        if (queuedAsk) {
          dmAskQueue.delete(state.deviceId);
          if (Date.now() - queuedAsk.at < 24 * 60 * 60 * 1000) {
            safeSend(ws, { type: 'friend_ask', from: queuedAsk.from, friendId: queuedAsk.friendId });
          }
        }
        break;
      }

      case 'friend_cancel': {
        if (state.friendWaitId) {
          if (friendWait.get(state.friendWaitId) === ws) friendWait.delete(state.friendWaitId);
          state.friendWaitId = null;
        }
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'friend_ask': {
        const friendId = cleanId(msg.friendId);
        const record = friendId ? friends.get(friendId) : null;
        const me = record && record.members.find((m) => m.deviceId === state.deviceId);
        if (!me) return;
        const other = record.members.find((m) => m.deviceId !== state.deviceId);
        const otherWs = other && findWsByDevice(other.deviceId);
        if (!otherWs) {
          dmAskQueue.set(other.deviceId, { from: profileOf(state), friendId, at: Date.now() });
          safeSend(ws, { type: 'friend_ask_sent' });
          break;
        }
        const otherState = clients.get(otherWs);
        if (otherState.partner && otherState.dmFriendId !== friendId) { safeSend(ws, { type: 'error', code: 'peer_busy' }); break; }
        dmAsks.set(other.deviceId, { fromWs: ws, friendId });
        safeSend(otherWs, { type: 'friend_ask', from: profileOf(state), friendId });
        safeSend(ws, { type: 'friend_ask_sent' });
        break;
      }

      case 'friend_ask_response': {
        const ask = dmAsks.get(state.deviceId);
        if (!ask) { safeSend(ws, { type: 'error', code: 'request_expired' }); break; }
        dmAsks.delete(state.deviceId);
        if (msg.accept === true) {
          safeSend(ask.fromWs, { type: 'friend_ask_ok', friendId: ask.friendId });
          safeSend(ws, { type: 'friend_ask_ok', friendId: ask.friendId });
        } else {
          safeSend(ask.fromWs, { type: 'friend_ask_declined' });
        }
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    const state = clients.get(ws);
    if (state && state.deviceId) lastSeen.set(state.deviceId, Date.now());
    leaveDm(ws);
    if (state && state.deviceId) {
      for (const [targetId, ask] of dmAsks) {
        if (ask.fromWs === ws || targetId === state.deviceId) dmAsks.delete(targetId);
      }
    }
    dequeue(ws);
    if (state && state.partner && state.deviceId) {
      const partnerWs = state.partner;
      const partnerState = clients.get(partnerWs);
      state.partner = null;
      clearFriendRequests(state);
      if (partnerState) {
        partnerState.partner = null;
        partnerState.privateFriend = null;
        clearFriendRequests(partnerState);
        safeSend(partnerWs, { type: 'peer_net', status: 'bad' });
        partnerState.parkedFor = state.deviceId;
        const timer = setTimeout(() => {
          const entry = pending.get(state.deviceId);
          if (!entry) return;
          pending.delete(state.deviceId);
          for (const item of entry.msgs || []) safeSend(entry.partnerWs, { type: 'ack', id: item.id, state: 'failed' });
          const ps = clients.get(entry.partnerWs);
          if (ps && ps.parkedFor === state.deviceId) {
            ps.parkedFor = null;
            safeSend(entry.partnerWs, { type: 'partner_left', reason: 'disconnect' });
          }
        }, 15000);
        pending.set(state.deviceId, { partnerWs, timer, msgs: [] });
      }
    } else {
      unpair(ws, 'disconnect');
    }
    if (state && state.friendWaitId && friendWait.get(state.friendWaitId) === ws) {
      friendWait.delete(state.friendWaitId);
    }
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
    console.log(`طيف شغال على ${HOST}:${PORT}`);
  });
}

module.exports = { server, wss, handleConnection };
