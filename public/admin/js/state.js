import { h, confirmBox } from './lib.js';

export const S = { repo: null, user: null, catalog: { groups: [], fields: [], pages: [] }, editor: null, refs: null, onChange() {}, reload() {} };

export function setEditor(ed) { S.editor = ed; S.onChange(); }
export const touch = () => S.onChange();
export const isDirty = () => !!(S.editor && S.editor.dirty());

/** Saves changes as one commit. `expect` maps a path to the version we loaded (null = did not exist) so we never overwrite someone else's edit by accident. */
export async function publish({ changes, message, expect = {} }) {
  for (const [path, sha] of Object.entries(expect)) {
    const cur = await S.repo.sha(path);
    if ((cur || null) !== (sha || null)) {
      const ok = await confirmBox('This was changed somewhere else', 'Another person (or another tab) saved this page after you opened it. Saving now would replace their changes. You can cancel, reload, and re-apply your edits, or overwrite.', 'Overwrite', 'danger');
      if (!ok) return false;
      break;
    }
  }
  await S.repo.commit(changes, message);
  S.refs = null;
  return true;
}

export const filesToChanges = (files) => [...files.entries()].map(([path, r]) => ({ path, base64: r.base64 }));

export async function loadRefs() {
  if (S.refs && Date.now() - S.refs.t < 45000) return S.refs;
  const [cats, photos] = await Promise.all([S.repo.jsonDir('content/categories'), S.repo.json('content/photos.json')]);
  const list = cats.map((c) => c.data).sort((a, b) => (a.order || 99) - (b.order || 99));
  S.refs = { t: Date.now(), cats: list, slots: (photos && photos.data.slots) || [], photosSha: photos && photos.sha };
  return S.refs;
}
export const refCtx = (refs) => ({
  categoryOptions: () => refs.cats.map((c) => ({ value: c.slug_en, label: c.en.name })),
  photoOptions: () => refs.slots.map((s) => ({ value: s.key, label: s.label_en || s.key })),
  catName: (slug) => (refs.cats.find((c) => c.slug_en === slug) || { en: { name: slug } }).en.name,
});

export const pageHead = ({ title, desc, crumbs, actions }) => h('header', { class: 'page-head' },
  crumbs ? h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, crumbs.map((c, i) => [i ? h('span', { class: 'sep' }, '/') : null, c.href ? h('a', { href: c.href }, c.label) : h('span', null, c.label)])) : null,
  h('div', { class: 'ph-row' }, h('div', null, h('h1', { tabindex: '-1', id: 'page-title' }, title), desc ? h('p', { class: 'lead' }, desc) : null), actions ? h('div', { class: 'ph-actions' }, actions) : null));
