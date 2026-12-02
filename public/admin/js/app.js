// HALUMI dashboard: sign-in, layout, navigation and the overview screens.
import { h, icon, store, toast, confirmBox, relTime, Repo, GitHubError, githubPopupLogin } from './lib.js';
import { COLLECTIONS, COLLECTION_ORDER, SECTIONS } from './schema.js';
import { S, setEditor, isDirty, pageHead } from './state.js';
import { settingsView, textView, pagesListView, pageEditView, collectionView, itemView, mediaView } from './editors.js';

const CFG = window.HALUMI_ADMIN || {};
const $ = (s, r = document) => r.querySelector(s);
let repo; let view, saveBar, savePill, saveMsg, btnSave, btnDiscard, titleEl, drawerOpen = false;
let lastHash = '';
let skipGuard = false;

// ---------------------------------------------------------------- sign-in
function loginScreen(msg) {
  document.body.className = 'login-page';
  const repoIn = h('input', { type: 'text', id: 'repo', placeholder: 'your-name/halumi-website', value: store.get('halumi.repo') || CFG.repo || '', autocomplete: 'off', 'aria-describedby': 'repo-h' });
  const tokIn = h('input', { type: 'password', id: 'tok', placeholder: 'ghp_... or github_pat_...', autocomplete: 'off' });
  const err = h('p', { class: 'err show', role: 'alert', hidden: !msg }, msg || '');
  const need = () => { const r = repoIn.value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, ''); if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { err.textContent = 'Enter the repository as owner/name, for example your-name/halumi-website.'; err.hidden = false; repoIn.focus(); return null; } store.set('halumi.repo', r); return r; };
  const go = async (token) => { store.set('halumi.token', token); location.hash = '#/'; location.reload(); };
  const ghBtn = h('button', { type: 'button', class: 'btn primary big', onclick: async () => { if (!need()) return; ghBtn.disabled = true; err.hidden = true; try { go(await githubPopupLogin()); } catch (e) { err.textContent = e.message; err.hidden = false; ghBtn.disabled = false; } } }, icon('out', 18), 'Sign in with GitHub');
  const tokBtn = h('button', { type: 'button', class: 'btn', onclick: () => { if (!need()) return; if (tokIn.value.trim().length < 20) { err.textContent = 'Paste a GitHub token (it is long).'; err.hidden = false; return; } go(tokIn.value.trim()); } }, 'Use this token');
  document.body.replaceChildren(h('main', { class: 'login' }, h('div', { class: 'login-card' },
    h('div', { class: 'login-brand' }, h('span', { class: 'logo-mark' }, 'H'), h('div', null, h('strong', null, 'HALUMI'), h('span', null, 'Dashboard'))),
    h('h1', null, 'Manage your website'), h('p', { class: 'lead' }, 'Edit every section from header to footer, write articles, update products and photos. Changes are saved to GitHub and the website updates by itself.'),
    h('div', { class: 'field' }, h('label', { class: 'lbl', for: 'repo' }, 'GitHub repository'), h('p', { class: 'hint', id: 'repo-h' }, 'Where the website lives, written as owner/name. Remembered in this browser.'), repoIn),
    err, ghBtn,
    h('details', { class: 'adv' }, h('summary', null, 'Other way to sign in'), h('p', { class: 'hint' }, 'If the GitHub button does not work, create a fine-grained token on GitHub with "Contents: Read and write" for this repository and paste it here.'), tokIn, tokBtn))));
  repoIn.focus();
}

async function boot() {
  try { const c = await fetch('/admin/catalog.json', { cache: 'no-store' }); if (c.ok) S.catalog = await c.json(); } catch { /* catalog is optional for content editing */ }
  const token = store.get('halumi.token'), name = store.get('halumi.repo') || CFG.repo;
  if (!token || !name) return loginScreen();
  repo = new Repo({ repo: name, branch: store.get('halumi.branch') || CFG.branch || 'main', token });
  try {
    S.user = await repo.me();
    const info = await repo.info();
    if (info.permissions && !info.permissions.push) throw new GitHubError('Your GitHub account can read this repository but cannot change it. Ask the owner to give you write access.', 403);
    if (info.default_branch && !store.get('halumi.branch') && !CFG.branch) repo.branch = info.default_branch;
  } catch (e) {
    if (e.status === 401) { store.set('halumi.token', null); return loginScreen('Your GitHub sign-in expired. Please sign in again.'); }
    if (e.status === 404) return loginScreen('That repository was not found, or your account has no access to it. Check the name and sign in again.');
    store.set('halumi.token', e.status === 403 ? null : store.get('halumi.token'));
    return loginScreen(e.message);
  }
  S.repo = repo; S.reload = () => render();
  buildShell(); window.addEventListener('hashchange', onHash); window.addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });
  lastHash = location.hash || '#/'; render(); inboxBadge();
}

// ---------------------------------------------------------------- shell
const navItem = (href, ico, label, extra) => h('a', { class: 'nav-item', href, 'data-href': href }, icon(ico, 20), h('span', { class: 'nl' }, label), extra || null);

function buildShell() {
  document.body.className = 'app-page';
  const nav = h('nav', { class: 'side-nav', 'aria-label': 'Dashboard' },
    navItem('#/', 'home', 'Overview'),
    h('div', { class: 'nav-group' }, 'Website sections'),
    SECTIONS.map((s) => navItem('#/section/' + s.id, s.icon, s.title, h('span', { class: 'n' }, s.n))),
    h('div', { class: 'nav-group' }, 'Content'),
    COLLECTION_ORDER.map((c) => navItem('#/content/' + c, COLLECTIONS[c].icon, COLLECTIONS[c].title)),
    h('div', { class: 'nav-group' }, 'Media & messages'),
    navItem('#/media', 'image', 'Photos'),
    navItem('#/inbox', 'inbox', 'Inquiries', h('span', { class: 'badge', id: 'inbox-badge', hidden: true })));
  const side = h('aside', { class: 'side', id: 'side' },
    h('div', { class: 'side-top' }, h('a', { class: 'logo', href: '#/' }, h('span', { class: 'logo-mark' }, 'H'), h('span', { class: 'logo-text' }, h('strong', null, 'HALUMI'), h('small', null, 'Dashboard'))),
      h('button', { type: 'button', class: 'icon-btn only-drawer', 'aria-label': 'Close menu', onclick: () => toggleDrawer(false) }, icon('x', 22))),
    nav,
    h('div', { class: 'side-foot' }, h('a', { class: 'nav-item', href: '/', target: '_blank', rel: 'noopener' }, icon('ext', 20), h('span', { class: 'nl' }, 'Open website')),
      h('div', { class: 'who' }, S.user.avatar_url ? h('img', { src: S.user.avatar_url, alt: '', width: 36, height: 36 }) : null, h('div', null, h('strong', null, S.user.name || S.user.login), h('small', null, repo.repo + ' · ' + repo.branch)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Sign out', title: 'Sign out', onclick: async () => { if (isDirty() && !(await confirmBox('Sign out?', 'You have unsaved changes that will be lost.', 'Sign out', 'danger'))) return; store.set('halumi.token', null); location.hash = '#/'; location.reload(); } }, icon('out', 18)))));
  titleEl = h('span', { class: 'tb-title' }, 'Overview');
  const top = h('header', { class: 'topbar' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Open menu', 'aria-controls': 'side', onclick: () => toggleDrawer(true) }, icon('menu', 22)), titleEl,
    h('a', { class: 'icon-btn', href: '/', target: '_blank', rel: 'noopener', 'aria-label': 'Open website', title: 'Open website' }, icon('ext', 20)));
  view = h('main', { class: 'view', id: 'view', tabindex: '-1' });
  btnDiscard = h('button', { type: 'button', class: 'btn', onclick: async () => { if (await confirmBox('Discard changes?', 'Your edits on this page will be lost.', 'Discard', 'danger')) { S.editor && S.editor.discard(); } } }, 'Discard');
  btnSave = h('button', { type: 'button', class: 'btn primary', onclick: save }, icon('upload', 18), 'Save & publish');
  saveMsg = h('span', { class: 'sb-msg' }, 'You have unsaved changes');
  saveBar = h('div', { class: 'savebar', hidden: true, role: 'region', 'aria-label': 'Save changes' }, h('div', { class: 'sb-in' }, h('span', { class: 'dot' }), saveMsg, h('span', { class: 'sb-btns' }, btnDiscard, btnSave)));
  const tabs = h('nav', { class: 'tabbar', 'aria-label': 'Main' }, [['#/', 'home', 'Overview'], ['#/sections', 'layers', 'Sections'], ['#/content', 'doc', 'Content'], ['#/media', 'image', 'Photos'], ['#/inbox', 'inbox', 'Inbox']].map(([href, ic, l]) => h('a', { href, 'data-href': href, class: 'tab' }, icon(ic, 22), h('span', null, l))));
  const scrim = h('div', { class: 'scrim', onclick: () => toggleDrawer(false) });
  document.body.replaceChildren(h('a', { class: 'skip', href: '#view' }, 'Skip to content'), h('div', { class: 'app' }, side, h('div', { class: 'col' }, top, view), tabs), saveBar, scrim);
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) toggleDrawer(false); });
  S.onChange = updateBar;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawerOpen) toggleDrawer(false); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && isDirty()) { e.preventDefault(); save(); } });
}
function toggleDrawer(open) { drawerOpen = open; document.body.classList.toggle('drawer-open', open); }
function updateBar() {
  if (!saveBar) return; const d = isDirty(); saveBar.hidden = !d; document.body.classList.toggle('has-savebar', d);
}
async function save() {
  if (!S.editor || btnSave.disabled) return;
  btnSave.disabled = true; btnDiscard.disabled = true; btnSave.classList.add('busy'); saveMsg.textContent = 'Publishing...';
  let ok = false;
  try { ok = await S.editor.save(); } catch (e) { if (e.status === 401) { store.set('halumi.token', null); return location.reload(); } toast(e.message, 'err', 7000); }
  btnSave.disabled = false; btnDiscard.disabled = false; btnSave.classList.remove('busy'); saveMsg.textContent = 'You have unsaved changes';
  if (ok === 'navigated') { toast('Saved. The website updates in about a minute.'); return; }
  if (ok) { toast('Saved. The website updates in about a minute.'); S.editor = null; await render(); }
}

// ---------------------------------------------------------------- routing
async function onHash() {
  if (skipGuard) { skipGuard = false; return; }
  if (isDirty() && !(await confirmBox('Leave without saving?', 'You have changes that are not saved yet.', 'Leave', 'danger'))) { skipGuard = true; location.hash = lastHash; return; }
  S.editor = null; lastHash = location.hash || '#/'; render();
}
function markActive(path) {
  document.querySelectorAll('[data-href]').forEach((a) => {
    const href = a.getAttribute('data-href').slice(1); let on = href === path;
    if (!on && href !== '/') on = path === href || path.startsWith(href + '/');
    if (a.classList.contains('tab')) on = (href === '/' && path === '/') || (href === '/sections' && (path.startsWith('/section') || path.startsWith('/page'))) || (href === '/content' && path.startsWith('/content')) || (href === '/media' && path === '/media') || (href === '/inbox' && path === '/inbox');
    a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
}
async function render() {
  const scroll = view.scrollTop; const path = (location.hash.slice(1) || '/').split('?')[0]; const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  markActive(path); updateBar();
  view.setAttribute('aria-busy', 'true'); view.replaceChildren(h('div', { class: 'skeleton' }, h('i'), h('i'), h('i')));
  try {
    let node; setEditor(null);
    if (!seg.length) node = await overview();
    else if (seg[0] === 'sections') node = sectionsIndex();
    else if (seg[0] === 'section') { const s = SECTIONS.find((x) => x.id === seg[1]); if (!s) throw new Error('That section does not exist.'); node = s.kind === 'settings' ? await settingsView(s) : s.kind === 'text' ? await textView(s) : await pagesListView(s); }
    else if (seg[0] === 'page') node = await pageEditView(seg[1]);
    else if (seg[0] === 'content' && !seg[1]) node = contentIndex();
    else if (seg[0] === 'content' && !seg[2]) node = await collectionView(seg[1]);
    else if (seg[0] === 'content') node = await itemView(seg[1], seg[2]);
    else if (seg[0] === 'media') node = await mediaView();
    else if (seg[0] === 'inbox') node = inbox();
    else node = await overview();
    view.replaceChildren(node);
    const t = node.querySelector && node.querySelector('h1'); titleEl.textContent = t ? t.textContent : 'Dashboard'; document.title = (t ? t.textContent + ' | ' : '') + 'HALUMI Dashboard';
    updateBar(); window.scrollTo(0, 0); if (scroll) view.scrollTop = scroll;
  } catch (e) {
    if (e.status === 401) { store.set('halumi.token', null); return loginScreen('Your GitHub sign-in expired. Please sign in again.'); }
    view.replaceChildren(h('div', { class: 'card error-card' }, icon('alert', 28), h('h2', null, 'Something went wrong'), h('p', null, e.message || 'Unknown error'), h('button', { class: 'btn primary', type: 'button', onclick: () => render() }, 'Try again')));
  }
  view.removeAttribute('aria-busy');
}

// ---------------------------------------------------------------- screens
async function overview() {
  setEditor(null);
  const counts = await Promise.all(COLLECTION_ORDER.map((c) => repo.dir(COLLECTIONS[c].dir).then((l) => l.filter((f) => f.name.endsWith('.json')).length).catch(() => '-')));
  const commits = await repo.commits(6).catch(() => []);
  const first = (S.user.name || S.user.login || '').split(' ')[0];
  const tiles = COLLECTION_ORDER.map((c, i) => h('a', { class: 'stat-tile t' + (i % 3), href: '#/content/' + c }, icon(COLLECTIONS[c].icon, 22), h('b', null, String(counts[i])), h('span', null, COLLECTIONS[c].title)));
  const quick = [['#/section/home-hero', 'spark', 'Edit the home headline', 'Hero text, buttons and the sample brief'], ['#/content/articles/new', 'plus', 'Write a new article', 'English and Indonesian in one place'], ['#/media', 'image', 'Change photos', 'Upload; it is compressed automatically'], ['#/section/brand', 'star', 'Brand name & logo', 'Header, footer and browser tab']];
  return h('div', { class: 'overview' }, pageHead({ title: first ? `Hello, ${first}` : 'Overview', desc: 'Everything on the website can be edited from here. Saved changes go live by themselves in about a minute.', actions: h('a', { class: 'btn', href: '/', target: '_blank', rel: 'noopener' }, icon('ext', 16), 'Open website') }),
    h('div', { class: 'tiles' }, tiles),
    h('div', { class: 'two' },
      h('section', { class: 'card' }, h('div', { class: 'card-title' }, h('h2', null, 'Quick actions')), h('div', { class: 'quick' }, quick.map(([href, ic, t, d]) => h('a', { class: 'quick-item', href }, h('span', { class: 'qi-ico' }, icon(ic, 20)), h('span', null, h('strong', null, t), h('small', null, d)), icon('chev', 18))))),
      h('section', { class: 'card' }, h('div', { class: 'card-title' }, h('h2', null, 'Recent changes'), h('p', null, 'From GitHub, newest first')),
        commits.length ? h('ul', { class: 'timeline' }, commits.map((c) => h('li', null, h('span', { class: 'tl-dot' }), h('div', null, h('strong', null, c.commit.message.split('\n')[0]), h('small', null, (c.commit.author && c.commit.author.name) + ' · ' + relTime(c.commit.author && c.commit.author.date)))))) : h('p', { class: 'empty' }, 'No changes yet.'))),
    h('section', { class: 'card tip' }, icon('help', 22), h('div', null, h('strong', null, 'How it works'), h('p', null, 'Open a section, change the text, press "Save & publish". The change is saved to your GitHub repository and Cloudflare rebuilds the website. Photos are shrunk and converted to WebP for you.'))));
}

function sectionsIndex() {
  setEditor(null);
  const groups = [['Header', ['brand', 'header']], ['Home page, top to bottom', ['home-hero', 'stats', 'home-intro', 'home-expertise', 'home-why', 'home-process', 'home-pricing', 'home-quality', 'home-portfolio', 'home-testimonials', 'home-insights']], ['Bottom of every page', ['cta', 'footer', 'contact']], ['All pages & settings', ['pages', 'tracking']]];
  return h('div', null, pageHead({ title: 'Website sections', desc: 'Follow the page from the header down to the footer. Each card opens the texts of that part, in English and Indonesian.' }),
    groups.map(([g, ids]) => h('section', { class: 'sec-group' }, h('h2', { class: 'group-title' }, g), h('div', { class: 'sec-grid' }, ids.map((id) => { const s = SECTIONS.find((x) => x.id === id); return h('a', { class: 'sec-card', href: '#/section/' + s.id }, h('span', { class: 'sec-n' }, s.n), h('span', { class: 'sec-ico' }, icon(s.icon, 20)), h('span', { class: 'sec-t' }, h('strong', null, s.title), h('small', null, s.desc)), icon('chev', 18)); })))));
}
function contentIndex() {
  setEditor(null);
  return h('div', null, pageHead({ title: 'Content', desc: 'Things that grow over time: write, edit or remove them here.' }),
    h('div', { class: 'sec-grid wide' }, COLLECTION_ORDER.map((c) => { const k = COLLECTIONS[c]; return h('a', { class: 'sec-card', href: '#/content/' + c }, h('span', { class: 'sec-ico lg' }, icon(k.icon, 24)), h('span', { class: 'sec-t' }, h('strong', null, k.title), h('small', null, k.desc)), icon('chev', 18)); })),
    h('p', { class: 'note-box' }, 'Photos are managed under Photos. Contact form messages are under Inquiries.'));
}
function inbox() {
  setEditor(null);
  return h('div', { class: 'inbox-wrap' }, pageHead({ title: 'Inquiries', desc: 'Messages sent through the contact form.', actions: h('a', { class: 'btn small', href: '/api/admin/inquiries?format=csv' }, icon('upload', 16), 'Export CSV') }), h('iframe', { class: 'inbox-frame', src: '/admin/inbox/?embed=1', title: 'Inquiries' }));
}
async function inboxBadge() {
  try { const r = await fetch('/api/admin/inquiries?limit=1', { cache: 'no-store' }); if (!r.ok) return; const j = await r.json(); const n = j.counts && j.counts.new; const b = $('#inbox-badge'); if (b && n) { b.textContent = n > 99 ? '99+' : n; b.hidden = false; } } catch { /* inbox is optional */ }
}

boot();
