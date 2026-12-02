// The dashboard forms must cover every field the site reads, and new items must have the same shape as existing ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { COLLECTIONS, SECTIONS, SETTINGS_FORMS } from '../public/admin/js/schema.js';

const root = path.resolve(import.meta.dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const keysOf = (specs) => new Set(specs.map((s) => s.k));
const shape = (o) => Object.keys(o).sort().join(',');

for (const [cid, c] of Object.entries(COLLECTIONS)) {
  test(`${cid}: forms cover every field of the real content files`, () => {
    const files = fs.readdirSync(path.join(root, c.dir)).filter((f) => f.endsWith('.json'));
    assert.ok(files.length > 0);
    const gen = keysOf(c.general), lang = keysOf(c.lang);
    const blank = c.blank();
    for (const f of files) {
      const d = read(`${c.dir}/${f}`);
      for (const k of Object.keys(d)) if (k !== 'en' && k !== 'id') assert.ok(gen.has(k), `${f}: top-level field "${k}" has no form field`);
      for (const l of ['en', 'id']) for (const k of Object.keys(d[l])) assert.ok(lang.has(k), `${f}: ${l}.${k} has no form field`);
      assert.equal(f, `${d[c.idField]}.json`, `${f}: file name must match ${c.idField}`);
      // a new item must contain every key an existing item has, so the build never hits a missing field
      assert.equal(shape(Object.fromEntries(Object.keys(d).map((k) => [k, 1]))), shape(Object.fromEntries(Object.keys(blank).map((k) => [k, 1]))), `${cid}: blank() top-level keys differ from ${f}`);
      for (const l of ['en', 'id']) {
        const missing = Object.keys(d[l]).filter((k) => !(k in blank[l]));
        assert.deepEqual(missing, [], `${cid}: blank().${l} lacks ${missing}`);
      }
    }
  });
}

test('settings forms cover settings.json', () => {
  const s = read('content/settings.json');
  const covered = new Set(Object.values(SETTINGS_FORMS).flat().map((f) => f.k.split('.')[0]));
  for (const k of Object.keys(s)) assert.ok(covered.has(k), `settings.${k} cannot be edited in the dashboard`);
});

test('every dashboard text field belongs to a group and has both languages', () => {
  const py = fs.readFileSync(path.join(root, 'public/admin/catalog.json'), 'utf8');
  const cat = JSON.parse(py);
  const groups = new Set(cat.groups.map((g) => g.id));
  for (const f of cat.fields) { assert.ok(groups.has(f.group), f.key); assert.ok(f.en && f.id, f.key + ' needs en and id'); }
  for (const s of SECTIONS.filter((x) => x.kind === 'text')) assert.ok(groups.has(s.group), `section ${s.id} has no catalog group`);
  assert.equal(new Set(SECTIONS.map((s) => s.id)).size, SECTIONS.length);
});

test('catalog default text appears on the built pages', () => {
  const norm = (t) => t.replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
  const en = norm(fs.readFileSync(path.join(root, 'public/index.html'), 'utf8'));
  const idp = norm(fs.readFileSync(path.join(root, 'public/id/index.html'), 'utf8'));
  const cat = JSON.parse(fs.readFileSync(path.join(root, 'public/admin/catalog.json'), 'utf8'));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const f of cat.fields.filter((x) => x.kind !== 'lines' && !['wa.message', 'footer.rights', 'quality.note'].includes(x.key))) {
    assert.ok(en.includes(esc(f.en)), `EN home is missing default of ${f.key}`);
    assert.ok(idp.includes(esc(f.id)), `ID home is missing default of ${f.key}`);
  }
});
