// Small helpers shared by the dashboard: DOM builder, storage, image processing and the GitHub client.

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (['value', 'checked', 'disabled', 'hidden', 'selected', 'readOnly'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  layers: 'm12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5 12 22l9-4.5',
  doc: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  tag: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM8 8h.01',
  folder: 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  quote: 'M7 7h4v5a4 4 0 0 1-4 4M15 7h4v5a4 4 0 0 1-4 4',
  image: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 16l-5-5-8 8',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  menu: 'M4 6h16M4 12h16M4 18h16',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
  check: 'M5 12.5 10 17.5 19 7',
  alert: 'M12 3 2 20h20zM12 10v5M12 18h.01',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  chev: 'm9 6 6 6-6 6',
  nav: 'M4 6h16M4 12h10M4 18h16',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
};
export function icon(name, size = 20) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  s.classList.add('ico');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', ICONS[name] || ICONS.doc); s.appendChild(p);
  return s;
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
export const slugify = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const today = () => new Date().toISOString().slice(0, 10);

export function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
export function setPath(o, path, v) {
  const ks = path.split('.'); const last = ks.pop();
  const t = ks.reduce((a, k) => (a[k] == null || typeof a[k] !== 'object' ? (a[k] = {}) : a[k]), o);
  t[last] = v;
}

export function relTime(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
  return new Date(iso).toLocaleDateString();
}

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } },
};

// ---------- toast + modal ----------
let toastBox;
export function toast(msg, kind = 'ok', ms = 4200) {
  if (!toastBox) { toastBox = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastBox); }
  const t = h('div', { class: 'toast ' + kind }, icon(kind === 'err' ? 'alert' : 'check', 18), h('span', null, msg));
  toastBox.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

export function modal({ title, body, actions }) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const close = (v) => { back.remove(); document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', null, title), h('div', { class: 'modal-body' }, body),
      h('div', { class: 'modal-actions' }, actions.map((a) => h('button', { type: 'button', class: 'btn ' + (a.kind || ''), onclick: () => close(a.value) }, a.label))));
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } }, box);
    document.body.appendChild(back); document.addEventListener('keydown', onKey);
    (box.querySelector('.btn.primary, .btn.danger') || box.querySelector('.btn')).focus();
  });
}
export const confirmBox = (title, text, okLabel = 'Continue', kind = 'primary') =>
  modal({ title, body: h('p', null, text), actions: [{ label: 'Cancel', value: false }, { label: okLabel, value: true, kind }] }).then((v) => v === true);

// ---------- images: shrink in the browser, convert to WebP ----------
export async function processImage(file, { maxEdge = 2400, quality = 0.86, keepAlpha = false } = {}) {
  if (file.type === 'image/svg+xml') {
    const buf = new Uint8Array(await file.arrayBuffer());
    return { base64: bytesToB64(buf), ext: 'svg', mime: 'image/svg+xml', width: 0, height: 0, bytes: buf.length, blob: new Blob([buf], { type: 'image/svg+xml' }) };
  }
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('This file is not an image the browser can read. Use JPG, PNG or WebP.'); }
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale)), hgt = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  const ctx = c.getContext('2d');
  if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, hgt); }
  ctx.drawImage(bmp, 0, 0, w, hgt); bmp.close && bmp.close();
  let blob = await new Promise((r) => c.toBlob(r, 'image/webp', quality));
  let ext = 'webp', mime = 'image/webp';
  if (!blob || blob.type !== 'image/webp') { blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality)); ext = 'jpg'; mime = 'image/jpeg'; }
  const buf = new Uint8Array(await blob.arrayBuffer());
  return { base64: bytesToB64(buf), ext, mime, width: w, height: hgt, bytes: buf.length, blob };
}
export function bytesToB64(buf) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < buf.length; i += CH) s += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
  return btoa(s);
}
const utf8ToB64 = (str) => bytesToB64(new TextEncoder().encode(str));
export const fmtBytes = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

// ---------- GitHub ----------
export class GitHubError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

export class Repo {
  constructor({ repo, branch, token }) { this.repo = repo; this.branch = branch || 'main'; this.token = token; this.base = 'https://api.github.com'; }
  async req(path, { method = 'GET', body } = {}) {
    let res;
    try {
      res = await fetch(this.base + path, {
        method, cache: 'no-store',
        headers: Object.assign({ Authorization: 'Bearer ' + this.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw new GitHubError('Could not reach GitHub. Check your internet connection.', 0); }
    if (res.status === 204) return null;
    const text = await res.text(); let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) {
      const m = (data && data.message) || res.statusText || 'GitHub error';
      if (res.status === 401) throw new GitHubError('Your GitHub sign-in has expired. Please sign in again.', 401);
      if (res.status === 403 || res.status === 429) throw new GitHubError(/rate limit/i.test(m) ? 'GitHub is limiting requests. Wait a minute and try again.' : 'GitHub refused this action: ' + m, res.status);
      throw new GitHubError(m, res.status);
    }
    return data;
  }
  me() { return this.req('/user'); }
  info() { return this.req(`/repos/${this.repo}`); }
  async file(path) {
    try {
      const f = await this.req(`/repos/${this.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(this.branch)}`);
      return { sha: f.sha, text: f.encoding === 'base64' ? new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))) : '', size: f.size };
    } catch (e) { if (e.status === 404) return null; throw e; }
  }
  async json(path) { const f = await this.file(path); if (!f) return null; try { return { sha: f.sha, data: JSON.parse(f.text) }; } catch { throw new GitHubError(path + ' is not valid JSON.', 0); } }
  async dir(path) {
    try { const l = await this.req(`/repos/${this.repo}/contents/${path}?ref=${encodeURIComponent(this.branch)}`); return Array.isArray(l) ? l.filter((x) => x.type === 'file') : []; }
    catch (e) { if (e.status === 404) return []; throw e; }
  }
  async jsonDir(path) {
    const files = (await this.dir(path)).filter((f) => f.name.endsWith('.json'));
    const out = await Promise.all(files.map((f) => this.json(f.path).then((r) => r && { path: f.path, name: f.name, sha: r.sha, data: r.data })));
    return out.filter(Boolean);
  }
  async sha(path) { const f = await this.req(`/repos/${this.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(this.branch)}`).catch((e) => { if (e.status === 404) return null; throw e; }); return f ? f.sha : null; }
  commits(n = 6) { return this.req(`/repos/${this.repo}/commits?sha=${encodeURIComponent(this.branch)}&per_page=${n}`); }
  /** One commit for all changes. changes: [{path, json}|{path, text}|{path, base64}|{path, remove:true}] */
  async commit(changes, message) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const ref = await this.req(`/repos/${this.repo}/git/ref/heads/${encodeURIComponent(this.branch)}`);
      const head = ref.object.sha;
      const cm = await this.req(`/repos/${this.repo}/git/commits/${head}`);
      const tree = [];
      for (const c of changes) {
        if (c.remove) { tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); continue; }
        const content = c.base64 != null ? c.base64 : utf8ToB64(c.json !== undefined ? JSON.stringify(c.json, null, 2) + '\n' : c.text);
        const b = await this.req(`/repos/${this.repo}/git/blobs`, { method: 'POST', body: { content, encoding: 'base64' } });
        tree.push({ path: c.path, mode: '100644', type: 'blob', sha: b.sha });
      }
      const t = await this.req(`/repos/${this.repo}/git/trees`, { method: 'POST', body: { base_tree: cm.tree.sha, tree } });
      const nc = await this.req(`/repos/${this.repo}/git/commits`, { method: 'POST', body: { message, tree: t.sha, parents: [head] } });
      try {
        await this.req(`/repos/${this.repo}/git/refs/heads/${encodeURIComponent(this.branch)}`, { method: 'PATCH', body: { sha: nc.sha } });
        return nc;
      } catch (e) { if (e.status === 422 && attempt === 0) continue; throw e; }
    }
  }
}

// ---------- login ----------
export function githubPopupLogin() {
  return new Promise((resolve, reject) => {
    const win = window.open('/oauth/auth?scope=repo,user', 'halumi-login', 'width=600,height=720');
    if (!win) return reject(new Error('The sign-in window was blocked. Allow pop-ups for this site and try again.'));
    const timer = setInterval(() => { if (win.closed) { clearInterval(timer); window.removeEventListener('message', onMsg); reject(new Error('Sign-in was cancelled.')); } }, 600);
    function onMsg(e) {
      if (e.origin !== location.origin || typeof e.data !== 'string') return;
      if (e.data === 'authorizing:github') { e.source && e.source.postMessage('authorizing:github', e.origin); return; }
      const m = e.data.match(/^authorization:github:(success|error):(.*)$/s);
      if (!m) return;
      clearInterval(timer); window.removeEventListener('message', onMsg);
      let d = {}; try { d = JSON.parse(m[2]); } catch { /* ignore */ }
      if (m[1] === 'success' && d.token) resolve(d.token); else reject(new Error(d.message || 'GitHub sign-in failed.'));
    }
    window.addEventListener('message', onMsg);
  });
}
