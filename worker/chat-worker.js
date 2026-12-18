/**
 * غريبين على Cloudflare Workers
 * - الملفات الثابتة من مجلد public (عبر Assets)
 * - الدردشة والمطابقة في Durable Object واحد اسمه Lobby (في الذاكرة)
 * - الرسائل تُمرَّر فقط ولا تُخزَّن
 */

const MAX_MESSAGE_LENGTH = 1000;
const MAX_REPORTS_KEPT = 50000;

async function hashIp(ip) {
  const data = new TextEncoder().encode(ip + '|stranger-chat');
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
    } catch {
      /* تجاهل */
    }
  }
}

export class Lobby {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    /** ws -> { ipHash, partner, queued, msgTimes, warned, ageOk } */
    this.clients = new Map();
    this.queue = [];
    /** ipHash مُبلِّغ -> Set(ipHash مُبلَّغ عنه) */
    this.reports = new Map();
  }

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
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const state = {
      ipHash: await hashIp(ip),
      partner: null,
      queued: false,
      msgTimes: [],
      warned: false,
      ageOk: false,
    };
    this.clients.set(ws, state);
    this.broadcastOnline();

    ws.addEventListener('message', (event) => this.onMessage(ws, event.data));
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

  isBlocked(a, b) {
    const aReports = this.reports.get(a.ipHash);
    const bReports = this.reports.get(b.ipHash);
    return Boolean((aReports && aReports.has(b.ipHash)) || (bReports && bReports.has(a.ipHash)));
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

  unpair(ws, notifyReason) {
    const state = this.clients.get(ws);
    if (!state || !state.partner) return false;
    const partner = state.partner;
    const partnerState = this.clients.get(partner);
    state.partner = null;
    if (partnerState) partnerState.partner = null;
    if (notifyReason) safeSend(partner, { type: 'partner_left', reason: notifyReason });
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
    safeSend(a, { type: 'matched' });
    safeSend(b, { type: 'matched' });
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
        if (sa && sb && !this.isBlocked(sa, sb)) {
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
    this.dequeue(ws);
    this.unpair(ws, 'disconnect');
    this.clients.delete(ws);
    this.tryMatch();
    this.broadcastOnline();
  }

  onMessage(ws, raw) {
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
        if (msg.ageOk !== true) {
          safeSend(ws, { type: 'error', code: 'age_required' });
          return;
        }
        state.ageOk = true;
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
        if (!state.partner && !state.queued) {
          safeSend(ws, { type: 'idle' });
          return;
        }
        this.addToQueue(ws);
        break;
      }

      case 'leave': {
        this.dequeue(ws);
        this.unpair(ws, 'skip');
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
        const partnerState = this.clients.get(partner);
        this.addReport(state.ipHash, partnerState && partnerState.ipHash);
        state.partner = null;
        if (partnerState) partnerState.partner = null;
        safeSend(partner, { type: 'partner_left', reason: 'ended' });
        safeSend(ws, { type: 'reported' });
        this.dequeue(ws);
        state.queued = true;
        this.queue.push(ws);
        safeSend(ws, { type: 'waiting', afterReport: true });
        this.tryMatch();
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
      const stub = env.LOBBY.get(env.LOBBY.idFromName('main'));
      return stub.fetch(request);
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    const pageMap = { '/terms': '/terms.html', '/privacy': '/privacy.html', '/support': '/support.html' };
    const assetPath = pageMap[url.pathname];
    if (assetPath) {
      return env.ASSETS.fetch(new Request(new URL(assetPath, url), request));
    }

    return env.ASSETS.fetch(request);
  },
};
