// Turns a list of field specs into a form, and validates it. Values are edited in place on the plain data object.
import { h, icon, getPath, setPath, processImage, fmtBytes, toast, store } from './lib.js';

const uid = (() => { let n = 0; return () => 'f' + ++n; })();
export const autosize = (root) => root.querySelectorAll('textarea.auto').forEach((t) => { t.style.height = 'auto'; if (t.offsetParent !== null) t.style.height = Math.min(t.scrollHeight + 2, 560) + 'px'; });

function wrap(spec, path, control, extra) {
  const id = control && control.id;
  const w = h('div', { class: 'field f-' + spec.t, 'data-path': path },
    spec.label ? h('label', { class: 'lbl', for: id }, spec.label, spec.req ? h('span', { class: 'req', title: 'Required' }, ' *') : null, extra) : null,
    spec.hint ? h('p', { class: 'hint', id: id ? id + '-h' : null }, spec.hint) : null, control,
    h('p', { class: 'err', role: 'alert', hidden: true }));
  if (id && spec.hint) control.setAttribute('aria-describedby', id + '-h');
  return w;
}

export function renderFields(specs, obj, ctx, prefix = '') {
  return h('div', { class: 'fields' }, specs.map((s) => renderField(s, obj, ctx, prefix)));
}

function renderField(spec, obj, ctx, prefix) {
  const path = prefix + spec.k;
  const get = () => getPath(obj, spec.k);
  const set = (v) => { setPath(obj, spec.k, v); ctx.touch(); };
  const locked = spec.lockAfterCreate && ctx.existing;
  switch (spec.t) {
    case 'line': {
      const i = h('input', { type: 'text', id: uid(), class: spec.big ? 'big' : '', value: get() ?? '', inputmode: spec.inputmode, autocomplete: 'off', readOnly: locked, oninput: (e) => set(e.target.value) });
      if (locked) i.setAttribute('title', 'This cannot be changed after creation');
      const w = wrap(spec, path, i);
      if (spec.slug && !locked) i.addEventListener('input', () => { i.dataset.touched = '1'; });
      if (locked) w.classList.add('locked');
      return w;
    }
    case 'text': {
      const ta = h('textarea', { id: uid(), class: 'auto', rows: spec.rows || 3, value: get() ?? '', oninput: (e) => { set(e.target.value); autosize(w); count(); } });
      const cnt = h('span', { class: 'count' });
      const count = () => { if (spec.max) { cnt.textContent = ta.value.length + '/' + spec.max; cnt.classList.toggle('over', ta.value.length > spec.max); } };
      const w = wrap(spec, path, ta, spec.max ? cnt : null); count();
      return w;
    }
    case 'num': {
      const v = get(); const i = h('input', { type: 'number', id: uid(), inputmode: 'numeric', min: spec.min, value: v ?? spec.def ?? '', oninput: (e) => set(e.target.value === '' ? null : Number(e.target.value)) });
      return wrap(spec, path, i);
    }
    case 'date': return wrap(spec, path, h('input', { type: 'date', id: uid(), value: get() || '', oninput: (e) => set(e.target.value) }));
    case 'bool': {
      const cb = h('input', { type: 'checkbox', role: 'switch', id: uid(), checked: !!get(), onchange: (e) => set(e.target.checked) });
      const w = h('div', { class: 'field f-bool', 'data-path': path }, h('label', { class: 'switch', for: cb.id }, cb, h('span', { class: 'track' }), h('span', { class: 'lbl' }, spec.label)), spec.hint ? h('p', { class: 'hint' }, spec.hint) : null);
      return w;
    }
    case 'select': {
      const opts = spec.options(ctx);
      const sel = h('select', { id: uid(), onchange: (e) => set(e.target.value) }, h('option', { value: '' }, spec.req ? 'Choose...' : 'None'), opts.map((o) => h('option', { value: o.value }, o.label)));
      const cur = get() ?? ''; if (cur && !opts.some((o) => o.value === cur)) sel.appendChild(h('option', { value: cur }, cur + ' (missing)'));
      sel.value = cur;
      return wrap(spec, path, sel);
    }
    case 'bi': return renderBi(spec, obj, ctx, path);
    case 'strs': return renderStrs(spec, obj, ctx, path);
    case 'objs': return renderObjs(spec, obj, ctx, path);
    case 'image': return renderImage(spec, obj, ctx, path);
    default: return h('div', null, 'Unknown field ' + spec.t);
  }
}

function renderBi(spec, obj, ctx, path) {
  if (!obj[spec.k] || typeof obj[spec.k] !== 'object') obj[spec.k] = { en: '', id: '' };
  const mk = (lang, label) => {
    const el = spec.multiline
      ? h('textarea', { class: 'auto', rows: 2, value: obj[spec.k][lang] ?? '', 'aria-label': spec.label + ' ' + label, oninput: (e) => { obj[spec.k][lang] = e.target.value; ctx.touch(); autosize(w); } })
      : h('input', { type: 'text', value: obj[spec.k][lang] ?? '', 'aria-label': spec.label + ' ' + label, oninput: (e) => { obj[spec.k][lang] = e.target.value; ctx.touch(); } });
    return h('div', { class: 'lang-cell', 'data-lang': lang }, h('span', { class: 'lang-tag' }, lang.toUpperCase()), el);
  };
  const w = h('div', { class: 'field f-bi', 'data-path': path }, h('div', { class: 'lbl' }, spec.label), spec.hint ? h('p', { class: 'hint' }, spec.hint) : null,
    h('div', { class: 'lang-pair' }, mk('en', 'English'), mk('id', 'Indonesian')), h('p', { class: 'err', role: 'alert', hidden: true }));
  return w;
}

const moveBtn = (name, label, fn, disabled) => h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, disabled, onclick: (e) => { e.preventDefault(); e.stopPropagation(); fn(); } }, icon(name, 16));

function renderStrs(spec, obj, ctx, path) {
  if (!Array.isArray(obj[spec.k])) obj[spec.k] = [];
  const arr = obj[spec.k];
  const box = h('div', { class: 'strs' });
  const w = wrap(spec, path, box);
  const draw = () => {
    box.replaceChildren(...arr.map((v, i) => {
      const inp = spec.multiline
        ? h('textarea', { class: 'auto', rows: 2, value: v, 'aria-label': (spec.label || '') + ' ' + (i + 1), oninput: (e) => { arr[i] = e.target.value; ctx.touch(); autosize(box); } })
        : h('input', { type: 'text', value: v, 'aria-label': (spec.label || '') + ' ' + (i + 1), oninput: (e) => { arr[i] = e.target.value; ctx.touch(); } });
      return h('div', { class: 'str-row' }, h('span', { class: 'num' }, i + 1), inp,
        h('div', { class: 'row-tools' }, moveBtn('up', 'Move up', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; ctx.touch(); draw(); }, i === 0),
          moveBtn('down', 'Move down', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; ctx.touch(); draw(); }, i === arr.length - 1),
          moveBtn('trash', 'Remove', () => { arr.splice(i, 1); ctx.touch(); draw(); })));
    }), h('button', { type: 'button', class: 'btn small ghost', onclick: () => { arr.push(''); ctx.touch(); draw(); const l = box.querySelectorAll('.str-row'); l[l.length - 1].querySelector('input,textarea').focus(); } }, icon('plus', 16), 'Add'));
    autosize(box);
  };
  draw();
  return w;
}

function renderObjs(spec, obj, ctx, path) {
  if (!Array.isArray(obj[spec.k])) obj[spec.k] = [];
  const arr = obj[spec.k];
  const box = h('div', { class: 'objs' });
  const w = wrap(spec, path, box);
  const draw = () => {
    const blank = () => Object.fromEntries(spec.fields.map((f) => [f.k, f.t === 'strs' ? [''] : f.t === 'objs' ? [] : '']));
    const addBtn = h('button', { type: 'button', class: 'btn small ghost', hidden: spec.max && arr.length >= spec.max, onclick: () => { arr.push(blank()); ctx.touch(); draw(); const d = box.querySelectorAll('details.item'); const last = d[d.length - 1]; last.open = true; last.scrollIntoView({ block: 'center', behavior: 'smooth' }); const f = last.querySelector('input,textarea'); f && f.focus({ preventScroll: true }); } }, icon('plus', 16), 'Add ' + (spec.itemLabel || 'item').toLowerCase());
    box.replaceChildren(...arr.map((o, i) => {
      const sum = h('span', { class: 'sum-text' }, spec.summary ? spec.summary(o) : spec.itemLabel + ' ' + (i + 1));
      const d = h('details', { class: 'item', open: arr.length <= 6 || i === 0 },
        h('summary', null, h('span', { class: 'num' }, i + 1), sum, h('span', { class: 'row-tools' },
          moveBtn('up', 'Move up', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; ctx.touch(); draw(); }, i === 0),
          moveBtn('down', 'Move down', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; ctx.touch(); draw(); }, i === arr.length - 1),
          moveBtn('trash', 'Remove', () => { if (spec.min && arr.length <= spec.min) { toast('At least ' + spec.min + ' is needed here.', 'err'); return; } arr.splice(i, 1); ctx.touch(); draw(); }))),
        h('div', { class: 'item-body' + (spec.quad ? ' quad' : '') }, renderFields(spec.fields, o, ctx, `${path}.${i}.`)));
      d.addEventListener('input', () => { if (spec.summary) sum.textContent = spec.summary(o) || ' '; });
      d.addEventListener('toggle', () => autosize(d));
      return d;
    }), arr.length ? null : h('p', { class: 'empty-note' }, 'Nothing here yet.'), addBtn);
    autosize(box);
  };
  draw();
  return w;
}

function renderImage(spec, obj, ctx, path) {
  const preview = h('div', { class: 'img-prev' + (spec.free ? ' free' : '') });
  const info = h('p', { class: 'hint img-info' });
  const input = h('input', { type: 'file', accept: 'image/*', class: 'sr-only', id: uid(), 'aria-label': (spec.label || 'Image') + ' file' });
  const draw = () => {
    const v = getPath(obj, spec.k); const pending = v && ctx.files.get(v);
    const url = pending ? URL.createObjectURL(pending.blob) : (v && spec.previewUrl ? spec.previewUrl(v, ctx) : '');
    preview.replaceChildren(url ? h('img', { src: url, alt: '', onerror: (e) => { e.target.replaceWith(h('span', { class: 'ph-note' }, 'Preview will appear after the site updates')); } }) : h('span', { class: 'ph-note' }, 'No image yet'));
    info.textContent = pending ? `Ready to publish: ${pending.width ? pending.width + ' x ' + pending.height + ', ' : ''}${fmtBytes(pending.bytes)} (compressed to ${pending.ext.toUpperCase()}).` : (v ? 'Current image is published.' : '');
    rm.hidden = !v;
  };
  const rm = h('button', { type: 'button', class: 'btn small ghost danger-text', onclick: () => { const v = getPath(obj, spec.k); if (v) ctx.files.delete(v); setPath(obj, spec.k, ''); ctx.touch(); draw(); } }, icon('trash', 16), 'Remove');
  input.addEventListener('change', async () => {
    const f = input.files[0]; if (!f) return; input.value = '';
    if (f.size > 40 * 1048576) { toast('That file is larger than 40 MB. Please pick a smaller one.', 'err'); return; }
    pick.disabled = true; pick.classList.add('busy');
    try {
      const r = await processImage(f, { maxEdge: spec.maxEdge || 2400, keepAlpha: !!spec.keepAlpha });
      const name = typeof spec.name === 'function' ? spec.name(obj, ctx) : spec.name;
      const p = `${spec.dir || 'uploads'}/${name}.${r.ext}`;
      const old = getPath(obj, spec.k);
      if (old && old !== p) ctx.files.delete(old);
      ctx.files.set(p, r); setPath(obj, spec.k, p); ctx.touch(); draw();
    } catch (e) { toast(e.message || 'Could not read that image.', 'err'); }
    pick.disabled = false; pick.classList.remove('busy');
  });
  const pick = h('button', { type: 'button', class: 'btn small', onclick: () => input.click() }, icon('upload', 16), 'Choose image');
  const w = h('div', { class: 'field f-image', 'data-path': path }, h('div', { class: 'lbl' }, spec.label), spec.hint ? h('p', { class: 'hint' }, spec.hint) : null, preview, info, h('div', { class: 'img-actions' }, pick, rm, input), h('p', { class: 'err', role: 'alert', hidden: true }));
  draw();
  return w;
}

// ---------- validation ----------
export function validate(specs, obj, prefix = '') {
  const errs = [];
  for (const s of specs) {
    const path = prefix + s.k; const v = getPath(obj, s.k);
    if (s.t === 'objs') {
      const arr = Array.isArray(v) ? v : [];
      if (s.min && arr.length < s.min) errs.push({ path, msg: `Add at least ${s.min}.` });
      arr.forEach((o, i) => errs.push(...validate(s.fields, o, `${path}.${i}.`)));
      continue;
    }
    if (s.t === 'strs') continue;
    if (s.t === 'bool' || s.t === 'image') continue;
    if (s.t === 'bi') continue;
    const str = v == null ? '' : String(v).trim();
    if (s.req && !str) { errs.push({ path, msg: 'This is required.' }); continue; }
    if (str && s.pattern && !s.pattern.test(str)) errs.push({ path, msg: s.patternMsg || 'Check this value.' });
    if (str && s.max && str.length > s.max + 60) errs.push({ path, msg: 'This is too long.' });
  }
  return errs;
}
export function showErrors(root, errs) {
  root.querySelectorAll('.field.bad').forEach((f) => { f.classList.remove('bad'); const e = f.querySelector(':scope > .err'); if (e) e.hidden = true; });
  let first = null;
  for (const er of errs) {
    const f = root.querySelector(`[data-path="${CSS.escape(er.path)}"]`); if (!f) continue;
    f.classList.add('bad'); const e = f.querySelector(':scope > .err'); if (e) { e.textContent = er.msg; e.hidden = false; }
    const d = f.closest('details'); if (d) d.open = true;
    first = first || f;
  }
  if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); const c = first.querySelector('input,textarea,select'); c && c.focus({ preventScroll: true }); }
  return !!first;
}

// ---------- language switch (English / Indonesian / both) ----------
export function langBar(target) {
  let cur = store.get('halumi.lang') || 'en';
  if (!['en', 'id', 'both'].includes(cur)) cur = 'en';
  const apply = () => { target.classList.remove('lang-en', 'lang-id', 'lang-both'); target.classList.add('lang-' + cur); btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cur))); requestAnimationFrame(() => autosize(target)); };
  const mk = (v, label, cls) => h('button', { type: 'button', class: cls || '', 'data-v': v, onclick: () => { cur = v; store.set('halumi.lang', v); apply(); } }, label);
  const btns = [mk('en', 'English'), mk('id', 'Indonesia'), mk('both', 'Both', 'only-wide')];
  const bar = h('div', { class: 'seg', role: 'group', 'aria-label': 'Language' }, btns);
  apply();
  return bar;
}
