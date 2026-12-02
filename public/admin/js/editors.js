// The editing screens: sections (settings, site text, page titles), content collections, and photos.
import { h, icon, clone, slugify, relTime, toast, confirmBox, modal } from './lib.js';
import { COLLECTIONS, SECTIONS, SETTINGS_FORMS } from './schema.js';
import { renderFields, validate, showErrors, langBar, autosize } from './form.js';
import { S, setEditor, touch, publish, filesToChanges, loadRefs, refCtx, pageHead } from './state.js';

const card = (...kids) => h('section', { class: 'card' }, kids);
const cardTitle = (t, sub) => h('div', { class: 'card-title' }, h('h2', null, t), sub ? h('p', null, sub) : null);
const viewLink = (url) => h('a', { class: 'btn small ghost', href: url, target: '_blank', rel: 'noopener' }, icon('ext', 16), 'View on site');
const saveFlow = async (fn) => { try { return await fn(); } catch (e) { if (e.status === 401) throw e; toast(e.message || 'Could not save. Try again.', 'err', 7000); return false; } };

// ===================================================== settings sections
export async function settingsView(sec) {
  const f = await S.repo.json('content/settings.json');
  if (!f) throw new Error('content/settings.json was not found in the repository.');
  const data = clone(f.data); const initial = JSON.stringify(data);
  const files = new Map(); const specs = SETTINGS_FORMS[sec.id];
  const ctx = { touch, files, existing: true };
  const form = renderFields(specs, data, ctx);
  const root = h('div', { class: 'editor' }, pageHead({ title: sec.title, desc: sec.desc, crumbs: [{ label: 'Sections', href: '#/sections' }, { label: sec.title }] }),
    specs.some((s) => s.t === 'bi') ? h('div', { class: 'toolbar' }, langBar(form)) : null, card(form));
  setEditor({
    dirty: () => JSON.stringify(data) !== initial || files.size > 0,
    discard: () => S.reload(),
    save: () => saveFlow(async () => {
      if (showErrors(root, validate(specs, data))) return false;
      if (sec.id === 'contact') data.whatsapp = String(data.whatsapp).replace(/\D/g, '');
      if (sec.id === 'brand') data.domain = String(data.domain).trim().replace(/\/+$/, '');
      return publish({ changes: [{ path: 'content/settings.json', json: data }, ...filesToChanges(files)], message: `Dashboard: update ${sec.title}`, expect: { 'content/settings.json': f.sha } });
    }),
  });
  return root;
}

// ===================================================== site text sections
const brandSub = (s, brand) => (brand && brand !== 'HALUMI' ? s.replace(/\bHALUMI\b/g, brand) : s);

export async function textView(sec) {
  const fields = S.catalog.fields.filter((x) => x.group === sec.group);
  if (!fields.length) throw new Error('The text catalog is missing. Publish the site once so /admin/catalog.json exists, then reload.');
  const [site, settings] = await Promise.all([S.repo.json('content/site.json'), S.repo.json('content/settings.json')]);
  const brand = settings && settings.data.brand; const over = (site && site.data) || {};
  const state = {}; const dflt = {};
  for (const fd of fields) {
    state[fd.key] = {}; dflt[fd.key] = {};
    for (const l of ['en', 'id']) {
      const d = brandSub(fd[l], brand); dflt[fd.key][l] = d;
      const o = over[fd.key] && typeof over[fd.key][l] === 'string' ? over[fd.key][l].trim() : '';
      state[fd.key][l] = o === '-' ? { v: d, hide: true } : { v: o || d, hide: false };
    }
  }
  const snap = () => JSON.stringify(state); const initial = snap();
  const form = h('div', { class: 'fields' });
  for (const fd of fields) {
    const cells = ['en', 'id'].map((l) => {
      const st = state[fd.key][l];
      const multi = fd.kind !== 'line';
      const ctl = multi ? h('textarea', { class: 'auto', rows: fd.kind === 'lines' ? 4 : 2, value: st.v, 'aria-label': `${fd.label} (${l === 'en' ? 'English' : 'Indonesian'})` }) : h('input', { type: 'text', value: st.v, 'aria-label': `${fd.label} (${l === 'en' ? 'English' : 'Indonesian'})` });
      const status = h('span', { class: 'status' });
      const reset = h('button', { type: 'button', class: 'link-btn', onclick: () => { st.v = dflt[fd.key][l]; ctl.value = st.v; refresh(); touch(); autosize(cell); } }, 'Reset');
      const hide = fd.optional ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.hide, onchange: (e) => { st.hide = e.target.checked; refresh(); touch(); } }), 'Hide') : null;
      const refresh = () => { const edited = st.v.trim() !== dflt[fd.key][l].trim(); status.textContent = st.hide ? 'Hidden' : edited ? 'Edited' : 'Standard text'; status.className = 'status' + (edited || st.hide ? ' on' : ''); reset.hidden = !edited; ctl.disabled = st.hide; };
      ctl.addEventListener('input', () => { st.v = ctl.value; refresh(); touch(); if (multi) autosize(cell); });
      const cell = h('div', { class: 'lang-cell', 'data-lang': l }, h('span', { class: 'lang-tag' }, l.toUpperCase()), ctl, h('div', { class: 'cell-foot' }, status, hide, reset));
      refresh(); return cell;
    });
    form.appendChild(h('div', { class: 'field f-bi', 'data-path': fd.key }, h('div', { class: 'lbl' }, fd.label), fd.hint ? h('p', { class: 'hint' }, fd.hint) : null, h('div', { class: 'lang-pair' }, cells)));
  }
  const root = h('div', { class: 'editor' }, pageHead({ title: sec.title, desc: sec.desc, crumbs: [{ label: 'Sections', href: '#/sections' }, { label: sec.title }], actions: viewLink(sec.group === 'footer' || sec.group === 'header' || sec.group === 'cta' ? '/' : '/') }),
    h('div', { class: 'toolbar' }, langBar(form), h('span', { class: 'tb-note' }, 'Shown on: ' + sec.where)), card(form));
  setEditor({
    dirty: () => snap() !== initial, discard: () => S.reload(),
    save: () => saveFlow(async () => {
      const next = clone(over);
      for (const fd of fields) {
        const o = {};
        for (const l of ['en', 'id']) {
          const st = state[fd.key][l], v = st.v.trim();
          if (st.hide) o[l] = '-'; else if (v && v !== dflt[fd.key][l].trim()) o[l] = v;
        }
        if (Object.keys(o).length) next[fd.key] = o; else delete next[fd.key];
      }
      return publish({ changes: [{ path: 'content/site.json', json: next }], message: `Dashboard: update ${sec.title}`, expect: { 'content/site.json': site ? site.sha : null } });
    }),
  });
  requestAnimationFrame(() => autosize(root));
  return root;
}

// ===================================================== page titles & Google
export async function pagesListView(sec) {
  const pages = S.catalog.pages || [];
  const pj = await S.repo.json('content/pages.json'); const ov = (pj && pj.data) || {};
  let lang = 'all', q = '';
  const list = h('div', { class: 'rows' });
  const draw = () => {
    const rows = pages.filter((p) => (lang === 'all' || p.lang === lang) && (!q || (p.path + ' ' + p.title).toLowerCase().includes(q)));
    list.replaceChildren(...(rows.length ? rows.map((p) => h('a', { class: 'row-link', href: '#/page/' + encodeURIComponent(p.path) },
      h('div', { class: 'rl-main' }, h('strong', null, (ov[p.path] && ov[p.path].title) || p.title), h('span', { class: 'meta' }, p.path)),
      ov[p.path] ? h('span', { class: 'pill on' }, 'Edited') : null, h('span', { class: 'pill' }, p.lang.toUpperCase()), icon('chev', 18))) : [h('p', { class: 'empty' }, 'No pages match.')]));
  };
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Language filter' }, [['all', 'All'], ['en', 'English'], ['id', 'Indonesia']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(v === 'all'), onclick: (e) => { lang = v; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); draw(); } }, l)));
  draw();
  setEditor(null);
  return h('div', { class: 'editor' }, pageHead({ title: sec.title, desc: sec.desc, crumbs: [{ label: 'Sections', href: '#/sections' }, { label: sec.title }] }),
    h('div', { class: 'toolbar' }, seg, h('label', { class: 'search' }, icon('search', 18), h('input', { type: 'search', placeholder: 'Search pages', 'aria-label': 'Search pages', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } }))),
    h('p', { class: 'note-box' }, 'Product category, article and project pages are edited under Content, because their text comes from there.'), list);
}

export async function pageEditView(path) {
  const entry = (S.catalog.pages || []).find((p) => p.path === path);
  if (!entry) throw new Error('That page was not found.');
  const pj = await S.repo.json('content/pages.json'); const all = clone((pj && pj.data) || {});
  const cur = all[path] || {};
  const keys = [['title', 'Page title', 'line', 'Shown in the browser tab and in Google. The brand name is added automatically.'], ['description', 'Google description', 'text', 'About 150 characters. Shown under the title in Google results.']];
  if (entry.h1 != null) keys.push(['h1', 'Banner heading', 'line', 'The big heading at the top of the page.'], ['lead', 'Banner intro', 'text', 'The sentence under the heading.']);
  const state = Object.fromEntries(keys.map(([k]) => [k, (cur[k] || entry[k] || '')]));
  const initial = JSON.stringify(state); const root = h('div', { class: 'editor' });
  const fields = h('div', { class: 'fields' }, keys.map(([k, label, kind, hint]) => {
    const ctl = kind === 'text' ? h('textarea', { class: 'auto', rows: 3, value: state[k] }) : h('input', { type: 'text', value: state[k] });
    const st = h('span', { class: 'status' }); const reset = h('button', { type: 'button', class: 'link-btn', onclick: () => { state[k] = entry[k] || ''; ctl.value = state[k]; ref(); touch(); autosize(root); } }, 'Reset');
    const ref = () => { const ed = state[k].trim() !== (entry[k] || '').trim(); st.textContent = ed ? 'Edited' : 'Standard text'; st.className = 'status' + (ed ? ' on' : ''); reset.hidden = !ed; };
    ctl.addEventListener('input', () => { state[k] = ctl.value; ref(); touch(); autosize(root); }); ref();
    return h('div', { class: 'field', 'data-path': k }, h('label', { class: 'lbl' }, label, k === 'description' ? h('span', { class: 'count' }, '') : null), h('p', { class: 'hint' }, hint), ctl, h('div', { class: 'cell-foot' }, st, reset));
  }));
  root.append(pageHead({ title: entry.title || path, desc: path + (entry.lang === 'id' ? '  (Indonesian)' : '  (English)'), crumbs: [{ label: 'Sections', href: '#/sections' }, { label: 'Page titles & Google', href: '#/section/pages' }, { label: path }], actions: viewLink(path) }), card(fields));
  setEditor({
    dirty: () => JSON.stringify(state) !== initial, discard: () => S.reload(),
    save: () => saveFlow(async () => {
      const o = {}; for (const [k] of keys) { const v = state[k].trim(); if (v && v !== (entry[k] || '').trim()) o[k] = v; }
      if (Object.keys(o).length) all[path] = o; else delete all[path];
      return publish({ changes: [{ path: 'content/pages.json', json: all }], message: `Dashboard: update page ${path}`, expect: { 'content/pages.json': pj ? pj.sha : null } });
    }),
  });
  requestAnimationFrame(() => autosize(root));
  return root;
}

// ===================================================== content collections
export async function collectionView(cid) {
  const c = COLLECTIONS[cid]; if (!c) throw new Error('Unknown content type.');
  const [items, refs] = await Promise.all([S.repo.jsonDir(c.dir), loadRefs()]);
  const rc = refCtx(refs); let q = '';
  const sorted = items.map((i) => i.data).sort(c.sort);
  const list = h('div', { class: 'rows' });
  const draw = () => {
    const rows = sorted.filter((it) => { const d = c.describe(it, rc); return !q || (d.title + ' ' + d.meta.join(' ')).toLowerCase().includes(q); });
    list.replaceChildren(...(rows.length ? rows.map((it) => { const d = c.describe(it, rc); return h('a', { class: 'row-link', href: `#/content/${cid}/${encodeURIComponent(it[c.idField])}` }, h('div', { class: 'rl-main' }, h('strong', null, d.title), h('span', { class: 'meta' }, d.meta.join('  ·  '))), icon('chev', 18)); })
      : [h('div', { class: 'empty' }, h('p', null, sorted.length ? 'Nothing matches your search.' : `No ${c.title.toLowerCase()} yet.`), sorted.length ? null : h('a', { class: 'btn primary', href: `#/content/${cid}/new` }, icon('plus', 16), 'Add the first one'))]));
  };
  draw(); setEditor(null);
  return h('div', null, pageHead({ title: c.title, desc: c.desc, crumbs: [{ label: 'Content', href: '#/content' }, { label: c.title }], actions: h('a', { class: 'btn primary', href: `#/content/${cid}/new` }, icon('plus', 18), 'New ' + c.singular.toLowerCase()) }),
    h('div', { class: 'toolbar' }, h('label', { class: 'search' }, icon('search', 18), h('input', { type: 'search', placeholder: `Search ${c.title.toLowerCase()}`, 'aria-label': 'Search', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } })), h('span', { class: 'tb-note' }, sorted.length + ' total')), list);
}

export async function itemView(cid, id) {
  const c = COLLECTIONS[cid]; if (!c) throw new Error('Unknown content type.');
  const isNew = id === 'new'; const refs = await loadRefs(); const rc = refCtx(refs);
  let sha = null, data;
  if (isNew) data = c.blank();
  else { const r = await S.repo.json(`${c.dir}/${id}.json`); if (!r) throw new Error('That item was not found. It may have been deleted.'); sha = r.sha; data = clone(r.data); }
  const initial = JSON.stringify(data); const files = new Map();
  const ctx = Object.assign({ touch, files, existing: !isNew }, rc);
  const general = renderFields(c.general, data, ctx);
  const panels = h('div', { class: 'lang-panels' }, ['en', 'id'].map((l) => h('div', { class: 'lang-col', 'data-lang': l }, h('div', { class: 'lang-head' }, h('span', { class: 'lang-tag big' }, l.toUpperCase()), l === 'en' ? 'English version' : 'Indonesian version'), renderFields(c.lang, data[l], ctx, l + '.'))));
  const root = h('div', { class: 'editor' });
  if (isNew) root.addEventListener('input', () => {
    c.general.filter((s) => s.slug).forEach((s) => {
      const inp = general.querySelector(`[data-path="${s.k}"] input`); if (!inp || inp.dataset.touched) return;
      const name = s.k.endsWith('_id') ? (data.id && c.nameFrom({ en: data.id })) || c.nameFrom(data) : c.nameFrom(data);
      const v = slugify(name); data[s.k] = v; inp.value = v;
    });
  });
  const del = isNew ? null : h('button', { type: 'button', class: 'btn danger-text', onclick: async () => {
    if (cid === 'categories') {
      const [prods, projs] = await Promise.all([S.repo.jsonDir('content/products'), S.repo.jsonDir('content/projects')]);
      const used = [...prods, ...projs].filter((x) => x.data.category === data.slug_en).length;
      if (used) { await modal({ title: 'This category is in use', body: h('p', null, `${used} product or project entries still use this category. Move or delete them first, otherwise the website build would fail.`), actions: [{ label: 'OK', value: true, kind: 'primary' }] }); return; }
    }
    const ok = await confirmBox('Delete this ' + c.singular.toLowerCase() + '?', `"${c.describe(data, rc).title}" will be removed from the website. You can restore it from GitHub history if needed.`, 'Delete', 'danger');
    if (!ok) return;
    try { await publish({ changes: [{ path: `${c.dir}/${id}.json`, remove: true }], message: `Dashboard: delete ${c.singular.toLowerCase()} ${id}`, expect: {} }); toast('Deleted. The website updates in about a minute.'); S.editor = null; location.hash = '#/content/' + cid; } catch (e) { toast(e.message, 'err', 7000); }
  } }, icon('trash', 16), 'Delete');
  root.append(pageHead({ title: isNew ? 'New ' + c.singular.toLowerCase() : c.describe(data, rc).title, desc: isNew ? 'Fill in both languages, then press Save and publish.' : null,
    crumbs: [{ label: 'Content', href: '#/content' }, { label: c.title, href: '#/content/' + cid }, { label: isNew ? 'New' : c.describe(data, rc).title }], actions: [!isNew && c.viewUrl ? viewLink(c.viewUrl(data)) : null, del] }),
    card(cardTitle('General'), general), h('div', { class: 'toolbar' }, langBar(panels), h('span', { class: 'tb-note' }, 'Texts for each language')), panels);
  setEditor({
    dirty: () => JSON.stringify(data) !== initial || files.size > 0, discard: () => (isNew ? (location.hash = '#/content/' + cid) : S.reload()),
    save: () => saveFlow(async () => {
      let errs = validate(c.general, data); ['en', 'id'].forEach((l) => errs = errs.concat(validate(c.lang, data[l], l + '.')));
      const key = String(data[c.idField] || '').trim();
      if (isNew && key) { const same = (await S.repo.dir(c.dir)).some((f) => f.name === key + '.json'); if (same) errs.push({ path: c.idField, msg: 'This address is already used. Pick another.' }); }
      if (showErrors(root, errs)) { toast('Please fix the highlighted fields.', 'err'); return false; }
      ['en', 'id'].forEach((l) => cleanLang(data[l], c.lang));
      const path = `${c.dir}/${key}.json`;
      const ok = await publish({ changes: [{ path, json: data }, ...filesToChanges(files)], message: `Dashboard: ${isNew ? 'add' : 'update'} ${c.singular.toLowerCase()} ${key}`, expect: isNew ? { [path]: null } : { [path]: sha } });
      if (ok && isNew) { S.editor = null; location.hash = `#/content/${cid}/${encodeURIComponent(key)}`; return 'navigated'; }
      return ok;
    }),
  });
  requestAnimationFrame(() => autosize(root));
  return root;
}
function cleanLang(o, specs) {
  for (const s of specs) {
    if (s.t === 'strs' && Array.isArray(o[s.k])) o[s.k] = o[s.k].map((x) => String(x).trim()).filter(Boolean);
    if (s.t === 'objs' && Array.isArray(o[s.k])) { o[s.k].forEach((it) => cleanLang(it, s.fields)); o[s.k] = o[s.k].filter((it) => Object.values(it).some((v) => (Array.isArray(v) ? v.length : String(v).trim()))); }
    if ((s.t === 'line' || s.t === 'text') && typeof o[s.k] === 'string') o[s.k] = o[s.k].trim();
  }
}

// ===================================================== photos
const slotSlug = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '').replace(/--/g, '-');
export async function mediaView() {
  const r = await S.repo.json('content/photos.json'); if (!r) throw new Error('content/photos.json was not found.');
  const data = clone(r.data); const initial = JSON.stringify(data); const files = new Map();
  const ctx = { touch, files, existing: true };
  const specs = [{ t: 'image', k: 'image', label: null, dir: 'uploads', name: null, maxEdge: 2400, previewUrl: null }];
  const grid = h('div', { class: 'photo-grid' }, data.slots.map((slot, i) => {
    const spec = Object.assign({}, specs[0], { name: slotSlug(slot.key), previewUrl: () => `/assets/img/photos/${slotSlug(slot.key)}-800.webp`, label: slot.label_en || slot.key, hint: slot.label_id ? 'Indonesian: ' + slot.label_id : '' });
    return h('div', { class: 'card photo-card' }, renderFields([spec], slot, ctx, `slots.${i}.`));
  }));
  const root = h('div', { class: 'editor' }, pageHead({ title: 'Photos', desc: 'Pick any JPG, PNG or WebP of any size. It is shrunk and converted to WebP here, and cropped to the 3:2 frame when the site updates, so it can never break the layout.', crumbs: [{ label: 'Media' }, { label: 'Photos' }] }),
    h('p', { class: 'note-box' }, 'Photos appear where their name says (for example "production floor" is the home page introduction). Remove a photo to bring back the placeholder.'), grid);
  setEditor({
    dirty: () => JSON.stringify(data) !== initial || files.size > 0, discard: () => S.reload(),
    save: () => saveFlow(async () => {
      const changes = [{ path: 'content/photos.json', json: data }, ...filesToChanges(files)];
      const still = new Set(data.slots.map((s) => s.image).filter(Boolean));
      for (const o of r.data.slots) {
        if (o.image && !still.has(o.image) && o.image.startsWith('uploads/') && await S.repo.sha(o.image)) changes.push({ path: o.image, remove: true });
      }
      return publish({ changes, message: 'Dashboard: update photos', expect: { 'content/photos.json': r.sha } });
    }),
  });
  return root;
}
