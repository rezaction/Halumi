// What the dashboard can edit. Field types: line, text, num, date, bool, select, strs (list of lines), objs (list of groups), bi (English + Indonesian pair), image.
import { today } from './lib.js';

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const slugMsg = 'Lowercase letters, numbers and hyphens only, for example: my-new-article';
const line = (k, label, o = {}) => Object.assign({ t: 'line', k, label }, o);
const text = (k, label, o = {}) => Object.assign({ t: 'text', k, label }, o);
const strs = (k, label, o = {}) => Object.assign({ t: 'strs', k, label }, o);
const slug = (k, label, hint) => line(k, label, { req: true, pattern: slugPattern, patternMsg: slugMsg, hint, lockAfterCreate: true, slug: true });
const order = (k = 'order', label = 'Position (1 = first)', def = 10) => ({ t: 'num', k, label, min: 1, def });

export const COLLECTIONS = {
  articles: {
    title: 'Articles', singular: 'Article', icon: 'doc', dir: 'content/articles', idField: 'slug_en',
    desc: 'Knowledge-center articles under Insights, in English and Indonesian.',
    describe: (it) => ({ title: it.en?.title || it.slug_en, meta: [it.date, it.en?.category].filter(Boolean) }),
    sort: (a, b) => String(b.date || '').localeCompare(String(a.date || '')),
    viewUrl: (it) => `/insights/${it.slug_en}/`,
    nameFrom: (it) => it.en?.title,
    blank: () => ({ order: 50, slug_en: '', slug_id: '', date: today(), en: { category: '', read: '5 min read', title: '', description: '', related: [], sections: [{ heading: '', paragraphs: [''] }] }, id: { category: '', read: '5 menit baca', title: '', description: '', related: [], sections: [{ heading: '', paragraphs: [''] }] } }),
    general: [slug('slug_en', 'Address (English)', 'Part of the web address, for example how-to-decide-moq. It cannot be changed after the article is created.'),
      slug('slug_id', 'Address (Indonesian)', 'Same idea for the Indonesian version, for example cara-menentukan-moq.'), { t: 'date', k: 'date', label: 'Publish date' }, order('order', 'Order when dates are equal', 50)],
    lang: [line('category', 'Category label'), line('read', 'Reading time', { hint: 'For example: 5 min read' }),
      line('title', 'Title', { req: true, big: true }), text('description', 'Summary', { req: true, rows: 3, max: 220, hint: 'Also shown in Google results. Around 150 characters works best.' }),
      { t: 'objs', k: 'sections', label: 'Article body', itemLabel: 'Section', min: 1, summary: (o) => o.heading || 'New section', fields: [line('heading', 'Heading', { req: true }), strs('paragraphs', 'Paragraphs', { multiline: true, hint: 'One box per paragraph.' })] },
      { t: 'objs', k: 'related', label: 'Related links', itemLabel: 'Link', summary: (o) => o.label || 'New link', fields: [line('path', 'Page address', { hint: 'For example /products/coffee/' }), line('label', 'Link text')] }],
  },
  products: {
    title: 'Products & prices', singular: 'Product', icon: 'box', dir: 'content/products', idField: 'slug',
    desc: 'Rows of the minimum-order and price table.',
    describe: (it, ctx) => ({ title: it.en?.name || it.slug, meta: [ctx.catName(it.category), it.en?.price].filter(Boolean) }),
    sort: (a, b) => (a.order || 99) - (b.order || 99),
    nameFrom: (it) => it.en?.name,
    blank: () => ({ slug: '', order: 50, category: '', en: { name: '', format: '', moq: '', price: '', lead_time: '' }, id: { name: '', format: '', moq: '', price: '', lead_time: '' } }),
    general: [slug('slug', 'File name', 'Only used internally. Lowercase with hyphens.'), { t: 'select', k: 'category', label: 'Category', req: true, options: (ctx) => ctx.categoryOptions() }, order('order', 'Position in the table')],
    lang: [line('name', 'Product', { req: true, big: true }), line('format', 'Format', { hint: 'For example: Sachet 25 g' }), line('moq', 'Minimum order'), line('price', 'Indicative price'), line('lead_time', 'Lead time')],
  },
  categories: {
    title: 'Product categories', singular: 'Category', icon: 'tag', dir: 'content/categories', idField: 'slug_en',
    desc: 'The four product pages: intro, formulas, packaging, key numbers and FAQ.',
    describe: (it) => ({ title: it.en?.name || it.slug_en, meta: ['Min. order ' + (it.en?.moq || '-')] }),
    sort: (a, b) => (a.order || 99) - (b.order || 99),
    viewUrl: (it) => `/products/${it.slug_en}/`,
    nameFrom: (it) => it.en?.name,
    blank: () => { const l = () => ({ name: '', short: '', desc: '', moq: '', formats: '', hero: '', lead: '', intro: [''], types: [''], formula: [''], pack: [''], specs: [{ label: 'Minimum order', value: '' }], faqs: [{ q: '', a: '' }] }); return { order: 50, slug_en: '', slug_id: '', photo: '', en: l(), id: l() }; },
    general: [slug('slug_en', 'Address (English)', 'For example coffee. It cannot be changed after the category is created.'), slug('slug_id', 'Address (Indonesian)', 'For example kopi.'), order('order', 'Position on the site', 10),
      { t: 'select', k: 'photo', label: 'Card photo', options: (ctx) => ctx.photoOptions(), hint: 'Pick a photo slot. Upload the picture under Photos.' }],
    lang: [line('name', 'Name', { req: true, big: true }), line('short', 'Short name'), text('desc', 'Card description', { rows: 2 }), line('moq', 'Minimum order (on the card)'), line('formats', 'Formats (on the card)'),
      line('hero', 'Page heading'), text('lead', 'Page intro', { rows: 3 }), strs('intro', 'Introduction paragraphs', { multiline: true }), strs('types', 'Product types'), strs('formula', 'Formula options'), strs('pack', 'Packaging options'),
      { t: 'objs', k: 'specs', label: 'Key numbers', itemLabel: 'Number', summary: (o) => o.label || 'New number', fields: [line('label', 'Label'), line('value', 'Value')] },
      { t: 'objs', k: 'faqs', label: 'Questions and answers', itemLabel: 'Question', summary: (o) => o.q || 'New question', fields: [line('q', 'Question'), text('a', 'Answer', { rows: 3 })] }],
  },
  projects: {
    title: 'Portfolio', singular: 'Project', icon: 'folder', dir: 'content/projects', idField: 'slug',
    desc: 'Case studies shown in the Portfolio and on the home page.',
    describe: (it, ctx) => ({ title: it.en?.name || it.slug, meta: [it.date, ctx.catName(it.category)].filter(Boolean) }),
    sort: (a, b) => String(b.date || '').localeCompare(String(a.date || '')),
    viewUrl: (it) => `/portfolio/${it.slug}/`,
    nameFrom: (it) => it.en?.name,
    blank: () => ({ slug: '', category: '', photo: '', date: today(), en: { name: '', client: '', note: '', fmt: '', batch: '', time: '', need: '', concept: '', challenge: '', solution: '', result: '' }, id: { name: '', client: '', note: '', fmt: '', batch: '', time: '', need: '', concept: '', challenge: '', solution: '', result: '' } }),
    general: [slug('slug', 'Address', 'Same in English and Indonesian. It cannot be changed after the project is created.'), { t: 'date', k: 'date', label: 'Date' },
      { t: 'select', k: 'category', label: 'Category', req: true, options: (ctx) => ctx.categoryOptions() }, { t: 'select', k: 'photo', label: 'Photo', options: (ctx) => ctx.photoOptions() }],
    lang: [line('name', 'Project name', { req: true, big: true }), line('client', 'Client'), text('note', 'One-line summary', { rows: 2 }), line('fmt', 'Format'), line('batch', 'First batch'), line('time', 'Time to launch'),
      text('need', 'The client needed', { rows: 3 }), text('concept', 'Concept', { rows: 3 }), text('challenge', 'Challenge', { rows: 3 }), text('solution', 'Solution', { rows: 3 }), text('result', 'Result', { rows: 3 })],
  },
  testimonials: {
    title: 'Testimonials', singular: 'Testimonial', icon: 'quote', dir: 'content/testimonials', idField: 'slug',
    desc: 'Customer quotes shown on the home page.',
    describe: (it) => ({ title: it.en?.name || it.slug, meta: [it.en?.role] }),
    sort: (a, b) => (a.order || 99) - (b.order || 99),
    nameFrom: (it) => it.en?.name,
    blank: () => ({ slug: '', order: 50, en: { quote: '', name: '', role: '' }, id: { quote: '', name: '', role: '' } }),
    general: [slug('slug', 'File name', 'Only used internally, for example rina-anggraini.'), order('order', 'Position')],
    lang: [text('quote', 'Quote', { req: true, rows: 4 }), line('name', 'Name', { req: true }), line('role', 'Role and company')],
  },
};
export const COLLECTION_ORDER = ['articles', 'products', 'categories', 'projects', 'testimonials'];

// Sections follow the page from top to bottom. kind: settings = content/settings.json, text = editable text catalog, pages = page titles.
export const SECTIONS = [
  { id: 'brand', n: 1, title: 'Brand & logo', desc: 'Name shown in the header, footer and browser tab, plus an optional logo image.', kind: 'settings', icon: 'star', where: 'Header' },
  { id: 'header', n: 2, title: 'Header & menu', desc: 'Menu labels and the button at the top of every page.', kind: 'text', group: 'header', icon: 'nav', where: 'Header' },
  { id: 'home-hero', n: 3, title: 'Home: Hero', desc: 'Headline, buttons and the sample brief card.', kind: 'text', group: 'home-hero', icon: 'spark', where: 'Home page' },
  { id: 'stats', n: 4, title: 'Home: Numbers band', desc: 'The four big numbers under the hero.', kind: 'settings', icon: 'grid', where: 'Home page' },
  { id: 'home-intro', n: 5, title: 'Home: Introduction', desc: 'Who we are.', kind: 'text', group: 'home-intro', icon: 'doc', where: 'Home page' },
  { id: 'home-expertise', n: 6, title: 'Home: Expertise', desc: 'Heading above the product categories.', kind: 'text', group: 'home-expertise', icon: 'tag', where: 'Home page' },
  { id: 'home-why', n: 7, title: 'Home: Why us', desc: 'The four reasons on the green band.', kind: 'text', group: 'home-why', icon: 'check', where: 'Home page' },
  { id: 'home-process', n: 8, title: 'Home: Process', desc: 'Heading above the six steps.', kind: 'text', group: 'home-process', icon: 'list', where: 'Home page' },
  { id: 'home-pricing', n: 9, title: 'Home: Pricing table', desc: 'Heading above the price table. Rows are under Content: Products.', kind: 'text', group: 'home-pricing', icon: 'box', where: 'Home page' },
  { id: 'home-quality', n: 10, title: 'Home: Quality', desc: 'Quality text and certificate badges.', kind: 'text', group: 'home-quality', icon: 'check', where: 'Home page' },
  { id: 'home-portfolio', n: 11, title: 'Home: Portfolio', desc: 'Heading above the project cards. Projects are under Content: Portfolio.', kind: 'text', group: 'home-portfolio', icon: 'folder', where: 'Home page' },
  { id: 'home-testimonials', n: 12, title: 'Home: Testimonials', desc: 'Heading above the quotes. Quotes are under Content: Testimonials.', kind: 'text', group: 'home-testimonials', icon: 'quote', where: 'Home page' },
  { id: 'home-insights', n: 13, title: 'Home: Articles', desc: 'Heading above the latest articles. Articles are under Content: Articles.', kind: 'text', group: 'home-insights', icon: 'doc', where: 'Home page' },
  { id: 'cta', n: 14, title: 'Call-to-action band', desc: 'The yellow band near the bottom of most pages.', kind: 'text', group: 'cta', icon: 'spark', where: 'Most pages' },
  { id: 'footer', n: 15, title: 'Footer', desc: 'Footer text, column titles and the WhatsApp button message.', kind: 'text', group: 'footer', icon: 'layers', where: 'Footer' },
  { id: 'contact', n: 16, title: 'Contact details', desc: 'WhatsApp, email, office hours and address.', kind: 'settings', icon: 'inbox', where: 'Contact page, footer' },
  { id: 'pages', n: 17, title: 'Page titles & Google', desc: 'Title, description and banner text of every page.', kind: 'pages', icon: 'globe', where: 'All pages' },
  { id: 'tracking', n: 18, title: 'Tracking & demo mode', desc: 'Google Analytics, Clarity and the demo marquee.', kind: 'settings', icon: 'gear', where: 'Whole site' },
];

export const SETTINGS_FORMS = {
  brand: [
    line('brand', 'Brand name', { req: true, hint: 'Replaces the name everywhere on the site, in both languages.' }),
    { t: 'image', k: 'logo', label: 'Logo (optional)', hint: 'Leave empty to show the brand name as text. PNG, WebP or SVG with a transparent background looks best, about 3 to 5 times wider than tall.', dir: 'uploads', name: 'logo', maxEdge: 700, keepAlpha: true, free: true, previewUrl: (v) => '/assets/img/brand-logo.' + String(v).split('.').pop().toLowerCase() },
    line('domain', 'Website address', { req: true, hint: 'For example https://www.yourcompany.com. Used for Google tags and the sitemap.', pattern: /^https?:\/\/[^\s/]+\S*$/, patternMsg: 'Start with https://' }),
  ],
  contact: [
    line('whatsapp', 'WhatsApp number (for links)', { req: true, pattern: /^[0-9]{8,16}$/, patternMsg: 'Digits only, no + or spaces, for example 6281234567890', hint: 'International format without +.', inputmode: 'numeric' }),
    line('whatsapp_display', 'WhatsApp number (as shown)', { hint: 'For example +62 812-3456-7890' }),
    line('email', 'Email address', { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternMsg: 'Enter a valid email address' }),
    { t: 'bi', k: 'hours', label: 'Office hours' },
    { t: 'bi', k: 'address', label: 'Address', multiline: true },
  ],
  stats: [
    { t: 'objs', k: 'stats', label: 'Numbers', itemLabel: 'Number', min: 1, max: 4, summary: (o) => (o.en_value || 'New') + ' ' + (o.en_label || ''), fields: [
      line('en_value', 'Value (English)', { req: true }), line('en_label', 'Label (English)', { req: true }), line('id_value', 'Value (Indonesian)', { req: true }), line('id_label', 'Label (Indonesian)', { req: true })], quad: true },
  ],
  tracking: [
    line('analytics.ga_id', 'Google Analytics ID', { hint: 'Looks like G-XXXXXXXXXX. Leave empty to switch analytics off.', pattern: /^$|^G-[A-Z0-9]{6,}$/i, patternMsg: 'Should look like G-XXXXXXXXXX' }),
    line('analytics.clarity_id', 'Microsoft Clarity ID', { hint: 'Optional. Leave empty to switch off.' }),
    { t: 'bool', k: 'demo.enabled', label: 'Demo mode', hint: 'Shows the running marquee strip and asks Google not to list the site. Turn off when the site goes live.' },
    line('demo.tape_text', 'Marquee text', { hint: 'The sentence that scrolls above the header and below the footer.' }),
  ],
};
