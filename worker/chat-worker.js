/**
 * طيف على Cloudflare Workers
 * - الملفات الثابتة من مجلد public (عبر Assets)
 * - الدردشة والمطابقة في Durable Object واحد اسمه Lobby
 * - الرسائل تُمرَّر فقط ولا تُخزَّن
 * - الصداقات تُخزَّن في storage الـ Durable Object لتبقى بعد إعادة التشغيل
 */

const MAX_MESSAGE_LENGTH = 1000;
const MAX_VOICE_CHARS = 850000;
const MAX_REPORTS_KEPT = 50000;
const MAX_NAME_LENGTH = 24;
const MAX_ID_LENGTH = 64;
const DM_MAX_MESSAGES = 200;

/** قائمة التفاعلات المسموح بها، بالترتيب */
const ALLOWED_REACTIONS = ['❤️', '😍', '😔', '😂', '🙂', '🫣', '🥲', '🙈', '🤍', '👍', '👌'];

async function hashIp(ip) {
  const data = new TextEncoder().encode(ip + '|tayf');
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(payload));
      return true;
    } catch {
      /* تجاهل */
    }
  }
  return false;
}

function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}
function cleanBio(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

function cleanId(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_ID_LENGTH);
}
const RESERVED_USERNAMES = new Set(['admin', 'administrator', 'owner', 'root', 'system', 'tayf', 'support', 'moderator', 'mod', 'staff', 'official', 'help', 'security', 'user', 'test', 'guest', 'anonymous', 'stranger', 'null', 'undefined']);
function cleanUsername(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20);
}

const PBKDF2_ITERATIONS = 120000;

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function pbkdf2Hex(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const salt = Uint8Array.from((saltHex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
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

export class Lobby {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    /** ws -> { ipHash, country, name, gender, deviceId, partner, queued, ... } */
    this.clients = new Map();
    this.queue = [];
    /** ipHash مُبلِّغ -> Set(ipHash مُبلَّغ عنه) */
    this.reports = new Map();
    /** deviceId لحاظر -> Set(deviceId) لمحظورين */
    this.blocks = new Map();
    /** friendId -> ws منتظر صديقه */
    this.friendWait = new Map();
    /** friendId -> [رسائل المحادثة الخاصة] (نسخة في الذاكرة) */
    this.dmChats = new Map();
    /** friendId -> Map(deviceId -> ws المفتوح على المحادثة) */
    this.dmOpen = new Map();
    /** deviceId -> { fromWs, friendId } طلبات دردشة معلقة */
    this.dmAsks = new Map();
    /** pairKey -> Set(admin ws) */
    this.adminWatch = new Map();
  }

  /* --------------------------- تخزين (للدردشة مع الأصدقاء) --------------------------- */

  storageGet(key) {
    return this.ctx.storage ? this.ctx.storage.get(key) : Promise.resolve(undefined);
  }

  storagePut(key, value) {
    return this.ctx.storage ? this.ctx.storage.put(key, value) : Promise.resolve();
  }

  storageDelete(key) {
    return this.ctx.storage && this.ctx.storage.delete ? this.ctx.storage.delete(key) : Promise.resolve();
  }

  async loadBlocks(deviceId) {
    if (!deviceId || this.blocks.has(deviceId)) return;
    const list = await this.storageGet('blocks:' + deviceId);
    const map = new Map();
    (Array.isArray(list) ? list : []).forEach((item) => {
      if (typeof item === 'string') map.set(item, { id: item, name: '', username: '' });
      else if (item && item.id) map.set(item.id, item);
    });
    this.blocks.set(deviceId, map);
  }

  async rememberSecret(deviceId, secret) {
    if (!deviceId || !secret) return false;
    const cur = await this.storageGet('deviceSecret:' + deviceId);
    if (typeof cur !== 'string') { await this.storagePut('deviceSecret:' + deviceId, secret); return true; }
    return cur === secret;
  }

  storageList(prefix) {
    return this.ctx.storage && this.ctx.storage.list
      ? this.ctx.storage.list({ prefix })
      : Promise.resolve(new Map());
  }

  async alreadyFriends(aId, bId) {
    if (!aId || !bId) return false;
    const all = await this.storageList('friend:');
    for (const rec of all.values()) {
      if (!rec || !Array.isArray(rec.members)) continue;
      const ids = rec.members.map((m) => m.deviceId);
      if (ids.includes(aId) && ids.includes(bId)) return true;
    }
    return false;
  }

  async purgeDevice(deviceId) {
    if (!deviceId) return;
    const all = await this.storageList('friend:');
    for (const [key, rec] of all) {
      if (rec && Array.isArray(rec.members) && rec.members.some((m) => m.deviceId === deviceId)) {
        await this.storageDelete(key);
      }
    }
    await this.storageDelete('blocks:' + deviceId);
    await this.storageDelete('lastSeen:' + deviceId);
    await this.storageDelete('pendingDelete:' + deviceId);
    await this.storageDelete('deviceSecret:' + deviceId);
    await this.storageDelete('password:' + deviceId);
    const acc = await this.storageGet('account:' + deviceId);
    if (acc && acc.username) await this.storageDelete('username:' + acc.username.toLowerCase());
    await this.storageDelete('account:' + deviceId);
  }

  async purgeExpiredDeletes() {
    const now = Date.now();
    if (this._lastPurge && now - this._lastPurge < 60000) return;
    this._lastPurge = now;
    const all = await this.storageList('pendingDelete:');
    for (const [key, at] of all) {
      if (typeof at === 'number' && now >= at) await this.purgeDevice(key.slice('pendingDelete:'.length));
    }
  }

  historySlice(messages, maxCount = 200, maxChars = 600000) {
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

  deviceOnline(deviceId) {
    if (!deviceId) return false;
    for (const st of this.clients.values()) if (st.deviceId === deviceId) return true;
    return false;
  }

  dmOpenMap(friendId) {
    let m = this.dmOpen.get(friendId);
    if (!m) { m = new Map(); this.dmOpen.set(friendId, m); }
    return m;
  }

  leaveDm(ws) {
    const state = this.clients.get(ws);
    if (!state || !state.dmFriendId) return;
    const friendId = state.dmFriendId;
    const peerId = state.dmPeerId;
    state.dmFriendId = null;
    state.dmPeerId = null;
    const opens = this.dmOpen.get(friendId);
    if (!opens) return;
    if (opens.get(state.deviceId) === ws) opens.delete(state.deviceId);
    if (opens.size === 0) this.dmOpen.delete(friendId);
    const peerWs = peerId && opens.get(peerId);
    if (peerWs) {
      const notify = async () => {
        const ts = await this.storageGet('lastSeen:' + peerId);
        safeSend(peerWs, { type: 'friend_presence', online: this.deviceOnline(peerId), lastSeen: typeof ts === 'number' ? ts : 0 });
      };
      if (this.ctx.waitUntil) this.ctx.waitUntil(notify()); else notify();
    }
  }

  findWsByDevice(deviceId, exclude) {
    if (!deviceId) return null;
    for (const [candidate, st] of this.clients) {
      if (candidate !== exclude && st.deviceId === deviceId && candidate.readyState === 1) return candidate;
    }
    return null;
  }

  async registerAccount(state) {
    if (!state.deviceId || !state.username) return { ok: true };
    const lower = state.username.toLowerCase();
    if (RESERVED_USERNAMES.has(lower)) return { ok: false };
    const owner = await this.storageGet('username:' + lower);
    if (owner && owner !== state.deviceId) return { ok: false };
    const prev = await this.storageGet('account:' + state.deviceId);
    if (prev && prev.username && prev.username.toLowerCase() !== lower) await this.storageDelete('username:' + prev.username.toLowerCase());
    await this.storagePut('username:' + lower, state.deviceId);
    await this.storagePut('account:' + state.deviceId, {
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
      createdAt: prev && prev.createdAt ? prev.createdAt : Date.now(),
      updatedAt: Date.now(),
    });
    return { ok: true };
  }

  async dmMessages(friendId) {
    if (this.dmChats.has(friendId)) return this.dmChats.get(friendId);
    const list = await this.storageGet('chat:' + friendId);
    const arr = Array.isArray(list) ? list : [];
    this.dmChats.set(friendId, arr);
    return arr;
  }

  async saveDmMessages(friendId, list) {
    this.dmChats.set(friendId, list);
    await this.storagePut('chat:' + friendId, list);
  }

  /* --------------------------- الاتصالات --------------------------- */

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected Upgrade: websocket', { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    await this.acceptSocket(server, request);
    return new Response(null, { status: 101, webSocket: client });
  }

  async acceptSocket(ws, request) {
    ws.accept();
    const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
    const state = {
      ipHash: await hashIp(ip),
      country: request.headers.get('x-country') || 'XX',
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
    };
    this.clients.set(ws, state);
    this.broadcastOnline();

    ws.addEventListener('message', (event) => {
      this.onMessage(ws, event.data).catch(() => {});
    });
    ws.addEventListener('close', () => this.onClose(ws));
    ws.addEventListener('error', () => this.onClose(ws));
  }

  broadcastOnline() {
    const payload = JSON.stringify({ type: 'online', count: this.clients.size });
    for (const ws of this.clients.keys()) {
      if (ws.readyState === 1) {
        try {
          ws.send(payload);
        } catch {
          /* تجاهل */
        }
      }
    }
  }

  /* --------------------------- المطابقة --------------------------- */

  isBlocked(a, b) {
    const aReports = this.reports.get(a.ipHash);
    const bReports = this.reports.get(b.ipHash);
    if ((aReports && aReports.has(b.ipHash)) || (bReports && bReports.has(a.ipHash))) return true;
    if (!a.deviceId || !b.deviceId) return false;
    const ab = this.blocks.get(a.deviceId);
    const ba = this.blocks.get(b.deviceId);
    return Boolean((ab && ab.has(b.deviceId)) || (ba && ba.has(a.deviceId)));
  }

  cleanQueue() {
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const ws = this.queue[i];
      const state = this.clients.get(ws);
      if (!state || ws.readyState !== 1 || !state.queued) this.queue.splice(i, 1);
    }
  }

  dequeue(ws) {
    const state = this.clients.get(ws);
    if (state) state.queued = false;
    const idx = this.queue.indexOf(ws);
    if (idx !== -1) this.queue.splice(idx, 1);
  }

  clearFriendRequests(state) {
    if (state.friendRequestTo) {
      const other = this.clients.get(state.friendRequestTo);
      if (other) other.friendRequestFrom = null;
      state.friendRequestTo = null;
    }
    if (state.friendRequestFrom) {
      const other = this.clients.get(state.friendRequestFrom);
      if (other) other.friendRequestTo = null;
      state.friendRequestFrom = null;
    }
  }

  unpair(ws, notifyReason) {
    const state = this.clients.get(ws);
    if (!state || !state.partner) return false;
    const partner = state.partner;
    const partnerState = this.clients.get(partner);
    const pairKey = state.pairKey;
    state.partner = null;
    state.privateFriend = null;
    state.pairKey = null;
    this.clearFriendRequests(state);
    if (partnerState) {
      partnerState.partner = null;
      partnerState.privateFriend = null;
      partnerState.pairKey = null;
      this.clearFriendRequests(partnerState);
    }
    if (pairKey) this.endAdminWatch(pairKey);
    if (notifyReason) {
      safeSend(partner, { type: 'partner_left', reason: notifyReason });
    }
    return true;
  }

  pair(a, b) {
    const sa = this.clients.get(a);
    const sb = this.clients.get(b);
    if (!sa || !sb) return;
    this.dequeue(a);
    this.dequeue(b);
    sa.partner = b;
    sb.partner = a;
    sa.privateFriend = null;
    sb.privateFriend = null;
    const key = crypto.randomUUID();
    sa.pairKey = sb.pairKey = key;
    sa.pairStartedAt = sb.pairStartedAt = Date.now();
    this.adminWatch.set(key, new Set());
    safeSend(a, { type: 'matched', partner: profileOf(sb) });
    safeSend(b, { type: 'matched', partner: profileOf(sa) });
  }

  areFriends(a, b) {
    if (!a.deviceId || !b.deviceId) return false;
    return Boolean(
      (a.friendPeerIds && a.friendPeerIds.has(b.deviceId)) ||
      (b.friendPeerIds && b.friendPeerIds.has(a.deviceId))
    );
  }

  async verifyAdmin(username, password, ownerPassword) {
    const lower = String(username || '').toLowerCase();
    if (!lower || !password) return null;
    const acc = await this.storageGet('admin:' + lower);
    if (!acc) {
      if (lower === 'owner' && password === (ownerPassword || 'admin123')) return { username: 'Owner', role: 'owner' };
      return null;
    }
    const hash = await pbkdf2Hex(password, acc.salt, acc.iterations);
    return hash === acc.hash ? { username: acc.username, role: acc.role } : null;
  }

  mirrorToAdmins(key, payload) {
    const set = key && this.adminWatch.get(key);
    if (!set) return;
    for (const aws of set) safeSend(aws, payload);
  }

  endAdminWatch(key) {
    const set = key && this.adminWatch.get(key);
    if (!set) return;
    for (const aws of set) safeSend(aws, { type: 'admin_chat_ended', key });
    this.adminWatch.delete(key);
  }

  async loadFriendPeers(state) {
    if (!state.deviceId) return;
    const all = await this.storageList('friend:');
    const peers = new Set();
    for (const rec of all.values()) {
      if (!rec || !Array.isArray(rec.members)) continue;
      if (!rec.members.some((m) => m.deviceId === state.deviceId)) continue;
      rec.members.forEach((m) => { if (m.deviceId && m.deviceId !== state.deviceId) peers.add(m.deviceId); });
    }
    state.friendPeerIds = peers;
  }

  tryMatch() {
    this.cleanQueue();
    let guard = this.queue.length * 2 + 4;
    while (this.queue.length >= 2 && guard-- > 0) {
      const a = this.queue[0];
      let partnerIndex = -1;
      for (let i = 1; i < this.queue.length; i++) {
        const sa = this.clients.get(a);
        const sb = this.clients.get(this.queue[i]);
        if (sa && sb && !this.isBlocked(sa, sb) && !this.areFriends(sa, sb)) {
          partnerIndex = i;
          break;
        }
      }
      if (partnerIndex === -1) {
        this.queue.push(this.queue.shift());
        continue;
      }
      const b = this.queue.splice(partnerIndex, 1)[0];
      this.dequeue(a);
      this.pair(a, b);
    }
  }

  addToQueue(ws) {
    const state = this.clients.get(ws);
    if (!state) return;
    this.dequeue(ws);
    if (state.partner) this.unpair(ws, 'skip');
    state.privateFriend = null;
    state.queued = true;
    this.queue.push(ws);
    safeSend(ws, { type: 'waiting' });
    this.tryMatch();
  }

  addReport(reporterHash, reportedHash) {
    if (!reporterHash || !reportedHash || reporterHash === reportedHash) return;
    let set = this.reports.get(reporterHash);
    if (!set) {
      if (this.reports.size >= MAX_REPORTS_KEPT) {
        this.reports.delete(this.reports.keys().next().value);
      }
      set = new Set();
      this.reports.set(reporterHash, set);
    }
    set.add(reportedHash);
  }

  onClose(ws) {
    if (!this.clients.has(ws)) return;
    const state = this.clients.get(ws);
    this.dequeue(ws);
    this.leaveDm(ws);
    if (state && state.deviceId) {
      for (const [targetId, ask] of this.dmAsks) {
        if (ask.fromWs === ws || targetId === state.deviceId) this.dmAsks.delete(targetId);
      }
      const saved = this.storagePut('lastSeen:' + state.deviceId, Date.now());
      if (this.ctx.waitUntil) this.ctx.waitUntil(saved);
    }

    // Grace period: if user was chatting, keep partner waiting briefly.
    if (state && state.partner && state.deviceId) {
      const partner = state.partner;
      const partnerState = this.clients.get(partner);
      state.partner = null;
      this.clearFriendRequests(state);
      if (partnerState) {
        partnerState.partner = null;
        partnerState.privateFriend = null;
        this.clearFriendRequests(partnerState);
        // tell partner to wait
        safeSend(partner, { type: 'peer_net', status: 'bad' });
        // park partner for reconnect window
        partnerState.parkedFor = state.deviceId;
        partnerState.partner = null;
        this.pending = this.pending || new Map();
        const token = state.deviceId;
        const timer = setTimeout(() => {
          const p = this.pending && this.pending.get(token);
          if (!p) return;
          this.pending.delete(token);
          const pw = p.partnerWs;
          const ps = this.clients.get(pw);
          if (ps && ps.parkedFor === token) {
            ps.parkedFor = null;
            for (const item of p.msgs || []) safeSend(pw, { type: 'ack', id: item.id, state: 'failed' });
            safeSend(pw, { type: 'partner_left', reason: 'disconnect' });
          }
        }, 15000);
        this.pending = this.pending || new Map();
        this.pending.set(token, { partnerWs: partner, timer, msgs: [], exState: { name: state.name, gender: state.gender, country: state.country } });
      }
    } else {
      this.unpair(ws, 'disconnect');
    }

    if (state && state.friendWaitId && this.friendWait.get(state.friendWaitId) === ws) {
      this.friendWait.delete(state.friendWaitId);
    }
    if (state) state._closed = true;
    this.clients.delete(ws);
    this.tryMatch();
    this.broadcastOnline();
  }

  /* --------------------------- الرسائل --------------------------- */

  async onMessage(ws, raw) {
    const state = this.clients.get(ws);
    if (!state) return;
    let msg;
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw));
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'join': {
        await this.purgeExpiredDeletes();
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
        if (await this.storageGet('banned:' + state.deviceId)) { safeSend(ws, { type: 'error', code: 'banned' }); return; }
        state.avatar = cleanAvatar(msg.avatar);
        state.birthOk = msg.birthOk === true;
        await this.loadBlocks(state.deviceId);
        await this.rememberSecret(state.deviceId, cleanId(msg.secret));
        state.username = cleanUsername(msg.username);
        state.gov = cleanName(msg.gov).slice(0, 24);
        state.bio = cleanBio(msg.bio);
        state.bioPrivacy = ['all', 'friends', 'none'].includes(msg.bioPrivacy) ? msg.bioPrivacy : 'all';
        state.showGov = msg.showGov !== false;
        state.showAge = msg.showAge !== false;
        if (!(await this.registerAccount(state)).ok) {
          safeSend(ws, { type: 'error', code: 'username_taken' });
          return;
        }
        await this.loadFriendPeers(state);
        if (msg.takeover === true) {
          const prevWs = this.findWsByDevice(state.deviceId, ws);
          if (prevWs) {
            safeSend(prevWs, { type: 'session_kicked' });
            try { prevWs.close(); } catch { /* تجاهل */ }
          }
        }

        // reconnect: if this device had a parked partner, reunite them
        this.pending = this.pending || new Map();
        const pending = state.deviceId ? this.pending.get(state.deviceId) : null;
        if (pending) {
          clearTimeout(pending.timer);
          this.pending.delete(state.deviceId);
          const partnerWs = pending.partnerWs;
          const partnerState = this.clients.get(partnerWs);
          if (partnerState && partnerState.parkedFor === state.deviceId && partnerWs.readyState === 1) {
            partnerState.parkedFor = null;
            partnerState.partner = ws;
            state.partner = partnerWs;
            state.privateFriend = partnerState.privateFriend || null;
            safeSend(ws, { type: 'matched', partner: profileOf(partnerState), resumed: true });
            safeSend(partnerWs, { type: 'matched', partner: profileOf(state), resumed: true });
            safeSend(partnerWs, { type: 'peer_net', status: 'ok' });
            (pending.msgs || []).forEach((item) => safeSend(ws, item.payload));
            break;
          }
        }
        this.addToQueue(ws);
        break;
      }

      case 'cancel': {
        this.dequeue(ws);
        if (state.partner) this.unpair(ws, 'skip');
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'skip': {
        if (state.privateFriend) {
          this.unpair(ws, 'skip');
          safeSend(ws, { type: 'idle' });
          return;
        }
        if (!state.partner && !state.queued) {
          safeSend(ws, { type: 'idle' });
          return;
        }
        this.addToQueue(ws);
        break;
      }

      case 'leave': {
        this.dequeue(ws);
        this.leaveDm(ws);
        if (state.friendWaitId) {
          if (this.friendWait.get(state.friendWaitId) === ws) this.friendWait.delete(state.friendWaitId);
          state.friendWaitId = null;
        }
        this.unpair(ws, 'skip');
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'message': {
        if (!state.partner && !state.dmFriendId && !(state.parkedFor && this.pending && this.pending.has(state.parkedFor))) return;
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
          const list = await this.dmMessages(state.dmFriendId);
          list.push(entry);
          if (list.length > DM_MAX_MESSAGES) list.splice(0, list.length - DM_MAX_MESSAGES);
          await this.saveDmMessages(state.dmFriendId, list);
          const opens = this.dmOpen.get(state.dmFriendId);
          const peerWs = opens && opens.get(state.dmPeerId);
          if (peerWs) safeSend(peerWs, payload);
          else {
            const peerAny = this.findWsByDevice(state.dmPeerId);
            if (peerAny) safeSend(peerAny, { type: 'dm_new', friendId: state.dmFriendId, from: profileOf(state), kind: isVoice ? 'voice' : 'text', preview: isVoice ? '' : text.slice(0, 80), at: Date.now() });
          }
          safeSend(ws, { type: 'ack', id, state: 'delivered' });
          break;
        }
        if (state.partner && safeSend(state.partner, payload)) {
          this.mirrorToAdmins(state.pairKey, { type: 'admin_message', key: state.pairKey, from: profileOf(state), kind: isVoice ? 'voice' : 'text', text: isVoice ? '' : text, at: Date.now() });
          safeSend(ws, { type: 'ack', id, state: 'sent' });
        } else if (state.parkedFor && this.pending && this.pending.has(state.parkedFor)) {
          this.pending.get(state.parkedFor).msgs.push({ id, payload });
          safeSend(ws, { type: 'ack', id, state: 'sent' });
        } else {
          safeSend(ws, { type: 'ack', id, state: 'failed' });
        }
        break;
      }

      case 'reaction': {
        const opens = state.dmFriendId && this.dmOpen.get(state.dmFriendId);
        const target = state.partner || (opens && opens.get(state.dmPeerId));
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
          const opens = this.dmOpen.get(state.dmFriendId);
          const peerWs = opens && opens.get(state.dmPeerId);
          if (peerWs) safeSend(peerWs, { type: 'typing' });
        }
        break;
      }

      case 'report': {
        const partner = state.partner;
        if (!partner) return;
        const partnerState = this.clients.get(partner);
        this.addReport(state.ipHash, partnerState && partnerState.ipHash);
        this.unpair(ws, 'ended');
        safeSend(ws, { type: 'reported' });
        this.dequeue(ws);
        state.queued = true;
        this.queue.push(ws);
        safeSend(ws, { type: 'waiting', afterReport: true });
        this.tryMatch();
        break;
      }

      case 'block': {
        this.leaveDm(ws);
        const partner = state.partner;
        const partnerState = partner && this.clients.get(partner);
        const targetId = partnerState && partnerState.deviceId;
        if (!targetId || !state.deviceId) return;
        let set = this.blocks.get(state.deviceId);
        if (!set) { set = new Map(); this.blocks.set(state.deviceId, set); }
        set.set(targetId, { id: targetId, name: partnerState.name || '', username: partnerState.username || '' });
        await this.storagePut('blocks:' + state.deviceId, [...set.values()]);
        let removedFriendId = '';
        const friendKeys = await this.storageList('friend:');
        for (const [key, rec] of friendKeys) {
          if (rec && Array.isArray(rec.members) && rec.members.some((m) => m.deviceId === state.deviceId) && rec.members.some((m) => m.deviceId === targetId)) {
            await this.storageDelete(key);
            removedFriendId = key.slice('friend:'.length);
          }
        }
        this.unpair(ws, null);
        state.blockedPeer = targetId;
        safeSend(partner, { type: 'blocked', peerId: state.deviceId, friendId: removedFriendId });
        safeSend(ws, { type: 'block_ack', peerId: targetId, friendId: removedFriendId });
        break;
      }

      case 'unblock': {
        const targetId = cleanId(msg.toDeviceId) || state.blockedPeer;
        if (!targetId) return;
        const set = this.blocks.get(state.deviceId);
        if (set) {
          set.delete(targetId);
          await this.storagePut('blocks:' + state.deviceId, [...set.values()]);
        }
        state.blockedPeer = null;
        safeSend(ws, { type: 'unblocked', peerId: targetId });
        this.tryMatch();
        break;
      }

      case 'get_blocks': {
        const deviceId = cleanId(msg.deviceId);
        if (!(await this.rememberSecret(deviceId, cleanId(msg.secret)))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        await this.loadBlocks(deviceId);
        const set = this.blocks.get(deviceId);
        safeSend(ws, { type: 'block_list', blocks: set ? [...set.values()] : [] });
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
        const opens = state.dmFriendId && this.dmOpen.get(state.dmFriendId);
        const target = state.partner || (opens && opens.get(state.dmPeerId));
        if (!id || !target) return;
        safeSend(target, { type: 'ack', id, state: msg.type === 'heard' ? 'heard' : 'delivered' });
        break;
      }

      case 'admin_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'admin_failed' }); break; }
        const username = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const who = await this.verifyAdmin(username, password, this.env.OWNER_PASSWORD);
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
        for (const st of this.clients.values()) {
          if (!st.pairKey || seen.has(st.pairKey) || !st.partner) continue;
          const pst = this.clients.get(st.partner);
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
        if (!key || !this.adminWatch.has(key)) { safeSend(ws, { type: 'admin_chat_ended', key }); break; }
        if (state.watchKey && this.adminWatch.get(state.watchKey)) this.adminWatch.get(state.watchKey).delete(ws);
        state.watchKey = key;
        this.adminWatch.get(key).add(ws);
        safeSend(ws, { type: 'admin_watching', key });
        break;
      }

      case 'admin_unwatch':
        if (state.watchKey && this.adminWatch.get(state.watchKey)) this.adminWatch.get(state.watchKey).delete(ws);
        state.watchKey = null;
        safeSend(ws, { type: 'admin_watching', key: '' });
        break;

      case 'admin_warn': {
        if (!state.adminRole) return;
        const key = cleanId(msg.key);
        const text = cleanName(msg.text).slice(0, 200);
        if (!key || !text) return;
        const targets = new Set();
        for (const [cws, st] of this.clients) {
          if (st.pairKey !== key) continue;
          targets.add(cws);
          if (st.partner) targets.add(st.partner);
        }
        if (!targets.size) { safeSend(ws, { type: 'admin_chat_ended', key }); break; }
        for (const tws of targets) safeSend(tws, { type: 'admin_warning', text });
        this.mirrorToAdmins(key, { type: 'admin_action', key, action: 'warn', text, by: state.adminUser });
        break;
      }

      case 'admin_end': {
        if (!state.adminRole) return;
        const key = cleanId(msg.key);
        let done = false;
        for (const [cws, st] of this.clients) {
          if (st.pairKey === key && st.partner) {
            safeSend(cws, { type: 'admin_ended' });
            safeSend(st.partner, { type: 'admin_ended' });
            this.unpair(cws, null);
            done = true;
            break;
          }
        }
        if (done) this.mirrorToAdmins(key, { type: 'admin_action', key, action: 'end', by: state.adminUser });
        break;
      }

      case 'admin_ban': {
        if (state.adminRole !== 'owner') return;
        const deviceId = cleanId(msg.deviceId);
        if (!deviceId) return;
        await this.storagePut('banned:' + deviceId, Date.now());
        const targetWs = this.findWsByDevice(deviceId);
        if (targetWs) { safeSend(targetWs, { type: 'banned_notice' }); try { targetWs.close(); } catch { /* تجاهل */ } }
        const all = await this.storageList('banned:');
        safeSend(ws, { type: 'admin_ban_list', banned: [...all.keys()].map((k) => k.slice('banned:'.length)) });
        break;
      }

      case 'admin_unban': {
        if (state.adminRole !== 'owner') return;
        await this.storageDelete('banned:' + cleanId(msg.deviceId));
        const all = await this.storageList('banned:');
        safeSend(ws, { type: 'admin_ban_list', banned: [...all.keys()].map((k) => k.slice('banned:'.length)) });
        break;
      }

      case 'admin_ban_list': {
        if (state.adminRole !== 'owner') return;
        const all = await this.storageList('banned:');
        safeSend(ws, { type: 'admin_ban_list', banned: [...all.keys()].map((k) => k.slice('banned:'.length)) });
        break;
      }

      case 'admin_grant': {
        if (state.adminRole !== 'owner') return;
        const username = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const role = msg.role === 'owner' ? 'owner' : 'admin';
        if (!username || password.length < 8) { safeSend(ws, { type: 'error', code: 'weak_password' }); break; }
        const salt = randomHex(16);
        await this.storagePut('admin:' + username.toLowerCase(), { username, salt, hash: await pbkdf2Hex(password, salt), iterations: PBKDF2_ITERATIONS, role });
        safeSend(ws, { type: 'admin_granted', username, role });
        break;
      }

      case 'admin_list': {
        if (state.adminRole !== 'owner') return;
        const all = await this.storageList('admin:');
        safeSend(ws, { type: 'admin_list', admins: [...all.values()].map((a) => ({ username: a.username, role: a.role })) });
        break;
      }

      case 'admin_revoke': {
        if (state.adminRole !== 'owner') return;
        await this.storageDelete('admin:' + cleanUsername(msg.username).toLowerCase());
        const all = await this.storageList('admin:');
        safeSend(ws, { type: 'admin_list', admins: [...all.values()].map((a) => ({ username: a.username, role: a.role })) });
        break;
      }

      case 'presence': {
        const ids = Array.isArray(msg.deviceIds)
          ? [...new Set(msg.deviceIds.map(cleanId).filter(Boolean))].slice(0, 50)
          : [];
        const connected = new Set();
        for (const st of this.clients.values()) if (st.deviceId) connected.add(st.deviceId);
        const online = ids.filter((id) => connected.has(id));
        const seen = {};
        for (const id of ids) {
          if (connected.has(id)) continue;
          const ts = await this.storageGet('lastSeen:' + id);
          if (typeof ts === 'number') seen[id] = ts;
        }
        safeSend(ws, { type: 'presence', online, lastSeen: seen });
        break;
      }

      case 'check_username': {
        const uname = cleanUsername(msg.username);
        const deviceId = cleanId(msg.deviceId);
        if (!uname) { safeSend(ws, { type: 'username_taken', username: '' }); break; }
        const owner = await this.storageGet('username:' + uname.toLowerCase());
        if (owner && owner !== deviceId) safeSend(ws, { type: 'username_taken', username: uname });
        else safeSend(ws, { type: 'username_ok', username: uname });
        break;
      }

      case 'search_user': {
        const uname = cleanUsername(msg.username);
        const searcherId = cleanId(msg.deviceId);
        const owner = uname ? await this.storageGet('username:' + uname.toLowerCase()) : '';
        const acc = owner ? await this.storageGet('account:' + owner) : null;
        if (!acc) { safeSend(ws, { type: 'user_not_found', username: uname }); break; }
        await this.loadBlocks(searcherId);
        const myBlocks = searcherId ? this.blocks.get(searcherId) : null;
        const theirBlocks = await this.storageGet('blocks:' + acc.deviceId);
        const theyBlockedMe = Array.isArray(theirBlocks) && theirBlocks.some((b) => (typeof b === 'string' ? b : b.id) === searcherId);
        if ((myBlocks && myBlocks.has(acc.deviceId)) || theyBlockedMe) {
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
            online: Boolean(this.findWsByDevice(acc.deviceId)),
          },
        });
        break;
      }

      case 'friend_sync': {
        const deviceId = cleanId(msg.deviceId);
        if (!(await this.rememberSecret(deviceId, cleanId(msg.secret)))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        const all = await this.storageList('friend:');
        const out = [];
        for (const [friendId, rec] of all) {
          if (!rec || !Array.isArray(rec.members)) continue;
          const me = rec.members.find((m) => m.deviceId === deviceId);
          if (!me) continue;
          const other = rec.members.find((m) => m.deviceId !== deviceId) || me;
          const chat = await this.dmMessages(friendId);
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
        if (!(await this.rememberSecret(deviceId, cleanId(msg.secret)))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        this.leaveDm(ws);
        this.leaveDm(ws);
        this.unpair(ws, 'ended');
        this.dequeue(ws);
        await this.purgeDevice(deviceId);
        safeSend(ws, { type: 'account_purged' });
        break;
      }

      case 'account_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'login_failed' }); break; }
        const deviceId = cleanId(msg.deviceId);
        const username = cleanUsername(msg.username);
        const acc = deviceId ? await this.storageGet('account:' + deviceId) : null;
        const okUser = acc && username && acc.username && acc.username.toLowerCase() === username.toLowerCase();
        const okSecret = okUser && (await this.rememberSecret(deviceId, cleanId(msg.secret)));
        if (!okUser || !okSecret) { safeSend(ws, { type: 'login_failed' }); break; }
        state.loginTries = 0;
        await this.storageDelete('pendingDelete:' + deviceId);
        safeSend(ws, { type: 'login_ok', deviceId });
        break;
      }

      case 'set_password': {
        const deviceId = cleanId(msg.deviceId);
        if (!(await this.rememberSecret(deviceId, cleanId(msg.secret)))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        const password = typeof msg.password === 'string' ? msg.password : '';
        if (password.length < 8 || password.length > 128) { safeSend(ws, { type: 'error', code: 'weak_password' }); break; }
        const salt = randomHex(16);
        await this.storagePut('password:' + deviceId, { salt, hash: await pbkdf2Hex(password, salt), iterations: PBKDF2_ITERATIONS });
        safeSend(ws, { type: 'password_set' });
        break;
      }

      case 'password_login': {
        state.loginTries = (state.loginTries || 0) + 1;
        if (state.loginTries > 8) { safeSend(ws, { type: 'login_failed' }); break; }
        const uname = cleanUsername(msg.username);
        const password = typeof msg.password === 'string' ? msg.password : '';
        const owner = uname ? await this.storageGet('username:' + uname.toLowerCase()) : '';
        const cred = owner ? await this.storageGet('password:' + owner) : null;
        if (!cred || !password) { safeSend(ws, { type: 'login_failed' }); break; }
        const hash = await pbkdf2Hex(password, cred.salt, cred.iterations);
        if (hash !== cred.hash) { safeSend(ws, { type: 'login_failed' }); break; }
        state.loginTries = 0;
        let secret = await this.storageGet('deviceSecret:' + owner);
        if (!secret) { secret = randomHex(16); await this.storagePut('deviceSecret:' + owner, secret); }
        await this.storageDelete('pendingDelete:' + owner);
        safeSend(ws, { type: 'login_ok', deviceId: owner, secret });
        break;
      }

      case 'account_check': {
        const deviceId = cleanId(msg.deviceId);
        if (!deviceId) return;
        const deleteAfter = await this.storageGet('pendingDelete:' + deviceId);
        if (typeof deleteAfter !== 'number') { safeSend(ws, { type: 'account_none' }); break; }
        if (!(await this.rememberSecret(deviceId, cleanId(msg.secret)))) { safeSend(ws, { type: 'error', code: 'bad_secret' }); break; }
        if (Date.now() >= deleteAfter) {
          await this.purgeDevice(deviceId);
          safeSend(ws, { type: 'account_purged' });
        } else {
          await this.storageDelete('pendingDelete:' + deviceId);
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
        if (!(await this.registerAccount(state)).ok) {
          state.username = prevUsername;
          safeSend(ws, { type: 'error', code: 'username_taken' });
          break;
        }
        const profileTarget = state.partner || (state.dmFriendId && this.dmOpen.get(state.dmFriendId) && this.dmOpen.get(state.dmFriendId).get(state.dmPeerId));
        if (profileTarget) safeSend(profileTarget, { type: 'peer_profile', profile: profileOf(state) });
        break;
      }

      /* --------------------------- الأصدقاء --------------------------- */

      case 'friend_request': {
        const targetId = cleanId(msg.toDeviceId);
        let targetWs = null;
        if (targetId) {
          for (const candidate of this.clients.keys()) {
            const st = this.clients.get(candidate);
            if (st && st.deviceId === targetId && candidate.readyState === 1) { targetWs = candidate; break; }
          }
          if (!targetWs) { safeSend(ws, { type: 'error', code: 'peer_offline' }); break; }
        } else {
          targetWs = state.partner;
        }
        const partnerState = targetWs && this.clients.get(targetWs);
        if (!partnerState || targetWs === ws) { safeSend(ws, { type: 'error', code: 'peer_offline' }); break; }
        if (partnerState.friendRequestFrom) { safeSend(ws, { type: 'error', code: 'request_pending' }); break; }
        if (await this.alreadyFriends(state.deviceId, partnerState.deviceId)) {
          safeSend(ws, { type: 'error', code: 'already_friends' });
          break;
        }
        state.friendRequestTo = targetWs;
        partnerState.friendRequestFrom = ws;
        safeSend(targetWs, { type: 'friend_request', from: profileOf(state) });
        break;
      }

      case 'friend_response': {
        const requester = state.friendRequestFrom;
        const requesterState = requester && this.clients.get(requester);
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
          await this.storagePut('friend:' + friendId, { friendId, members, createdAt: Date.now() });
          if (requesterState.friendPeerIds) requesterState.friendPeerIds.add(state.deviceId);
          if (state.friendPeerIds) state.friendPeerIds.add(requesterState.deviceId);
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
        let record = friendId ? await this.storageGet('friend:' + friendId) : null;
        let actualId = friendId;
        if ((!record || !record.members.some((m) => m.deviceId === deviceId)) && peerHint) {
          const all = await this.storageList('friend:');
          for (const [fid, rec] of all) {
            if (rec && Array.isArray(rec.members) && rec.members.some((m) => m.deviceId === deviceId) && rec.members.some((m) => m.deviceId === peerHint)) {
              record = rec;
              actualId = fid.slice('friend:'.length);
              break;
            }
          }
        }
        if (!record || !record.members.some((m) => m.deviceId === deviceId)) {
          safeSend(ws, { type: 'error', code: 'friend_not_found' });
          return;
        }
        if (deviceId) state.deviceId = deviceId;
        await this.loadBlocks(state.deviceId);
        await this.rememberSecret(state.deviceId, cleanId(msg.secret));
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
        await this.registerAccount(state);
        await this.loadFriendPeers(state);
        this.dequeue(ws);
        if (state.partner) this.unpair(ws, 'skip');
        this.leaveDm(ws);
        const other = record.members.find((m) => m.deviceId !== deviceId) || record.members[0];
        const otherAcc = other.deviceId ? await this.storageGet('account:' + other.deviceId) : null;
        state.dmFriendId = actualId;
        state.dmPeerId = other.deviceId || '';
        const opens = this.dmOpenMap(actualId);
        opens.set(state.deviceId, ws);
        const peerOpen = other.deviceId ? opens.get(other.deviceId) : null;
        const messages = await this.dmMessages(actualId);
        const seenTs = await this.storageGet('lastSeen:' + other.deviceId);
        safeSend(ws, {
          type: 'friend_history',
          friendId: actualId,
          messages: this.historySlice(messages),
          online: this.deviceOnline(other.deviceId),
          lastSeen: typeof seenTs === 'number' ? seenTs : 0,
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
        const queuedAsk = await this.storageGet('ask:' + state.deviceId);
        if (queuedAsk) {
          await this.storageDelete('ask:' + state.deviceId);
          if (Date.now() - queuedAsk.at < 24 * 60 * 60 * 1000) {
            safeSend(ws, { type: 'friend_ask', from: queuedAsk.from, friendId: queuedAsk.friendId });
          }
        }
        break;
      }

      case 'friend_cancel': {
        if (state.friendWaitId) {
          if (this.friendWait.get(state.friendWaitId) === ws) this.friendWait.delete(state.friendWaitId);
          state.friendWaitId = null;
        }
        safeSend(ws, { type: 'idle' });
        break;
      }

      case 'friend_ask': {
        const friendId = cleanId(msg.friendId);
        const record = friendId ? await this.storageGet('friend:' + friendId) : null;
        const me = record && Array.isArray(record.members) && record.members.find((m) => m.deviceId === state.deviceId);
        if (!me) return;
        const other = record.members.find((m) => m.deviceId !== state.deviceId);
        const otherWs = other && this.findWsByDevice(other.deviceId);
        if (!otherWs) {
          await this.storagePut('ask:' + other.deviceId, { from: profileOf(state), friendId, at: Date.now() });
          safeSend(ws, { type: 'friend_ask_sent' });
          break;
        }
        const otherState = this.clients.get(otherWs);
        if (otherState.partner && otherState.dmFriendId !== friendId) { safeSend(ws, { type: 'error', code: 'peer_busy' }); break; }
        this.dmAsks.set(other.deviceId, { fromWs: ws, friendId });
        safeSend(otherWs, { type: 'friend_ask', from: profileOf(state), friendId });
        safeSend(ws, { type: 'friend_ask_sent' });
        break;
      }

      case 'friend_ask_response': {
        const ask = this.dmAsks.get(state.deviceId);
        if (!ask) { safeSend(ws, { type: 'error', code: 'request_expired' }); break; }
        this.dmAsks.delete(state.deviceId);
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
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/ws') {
      const headers = new Headers(request.headers);
      headers.set('x-country', (request.cf && request.cf.country) || 'XX');
      const stub = env.LOBBY.get(env.LOBBY.idFromName('main'));
      return stub.fetch(new Request(request, { headers }));
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    const pageMap = { '/terms': '/terms.html', '/privacy': '/privacy.html', '/support': '/support.html', '/admin': '/admin.html' };
    const assetPath = pageMap[url.pathname];
    if (assetPath) {
      return env.ASSETS.fetch(new Request(new URL(assetPath, url), request));
    }

    return env.ASSETS.fetch(request);
  },
};
