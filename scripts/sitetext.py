"""Editable website text (header, footer, home page sections, call-to-action).
The dashboard shows these as forms; edits are stored in content/site.json as {"key": {"en": "...", "id": "..."}}.
A missing or empty value falls back to the default below. Values are plain text (no HTML)."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (id, title, description, where it appears)
GROUPS = [
    ('header', 'Header', 'Menu labels and the button at the top of every page.', 'Every page'),
    ('home-hero', 'Home: Hero', 'The first screen of the home page: headline, buttons and the sample brief card.', 'Home page'),
    ('home-intro', 'Home: Introduction', 'The "who we are" block under the numbers.', 'Home page'),
    ('home-expertise', 'Home: Expertise', 'Heading above the four product categories.', 'Home page'),
    ('home-why', 'Home: Why us', 'The four reasons on the green band.', 'Home page'),
    ('home-process', 'Home: Process', 'Heading above the six process steps.', 'Home page'),
    ('home-pricing', 'Home: Pricing table', 'Heading above the minimum order and price table.', 'Home page'),
    ('home-quality', 'Home: Quality', 'Quality block with certificate badges.', 'Home page'),
    ('home-portfolio', 'Home: Portfolio', 'Heading above the project cards.', 'Home page'),
    ('home-testimonials', 'Home: Testimonials', 'Heading above the customer quotes.', 'Home page'),
    ('home-insights', 'Home: Articles', 'Heading above the latest articles.', 'Home page'),
    ('cta', 'Call-to-action band', 'The yellow band near the bottom of most pages.', 'Most pages'),
    ('footer', 'Footer', 'Footer text, column titles and the floating WhatsApp message.', 'Every page'),
]

def F(key, group, label, kind, en, id_, hint='', optional=False):
    return dict(key=key, group=group, label=label, kind=kind, en=en, id=id_, hint=hint, optional=optional)

FIELDS = [
    # header
    F('nav.home', 'header', 'Menu: Home', 'line', 'Home', 'Beranda'),
    F('nav.about', 'header', 'Menu: About', 'line', 'About', 'Tentang'),
    F('nav.services', 'header', 'Menu: Services', 'line', 'Services', 'Layanan'),
    F('nav.products', 'header', 'Menu: Products', 'line', 'Products', 'Produk'),
    F('nav.portfolio', 'header', 'Menu: Portfolio', 'line', 'Portfolio', 'Portofolio'),
    F('nav.insights', 'header', 'Menu: Articles', 'line', 'Insights', 'Wawasan'),
    F('nav.contact', 'header', 'Menu: Contact', 'line', 'Contact', 'Kontak'),
    F('header.cta', 'header', 'Header button', 'line', "Let's Talk", 'Hubungi Kami'),
    # hero
    F('hero.eyebrow', 'home-hero', 'Small label', 'line', 'Food & Beverage Contract Manufacturing', 'Jasa Maklon Makanan & Minuman'),
    F('hero.title', 'home-hero', 'Headline', 'text', "Building Better Products. Manufacturing Your Brand's Vision.", 'Membangun Produk Lebih Baik. Memproduksi Visi Brand Anda.'),
    F('hero.lead', 'home-hero', 'Intro text', 'text', 'HALUMI is your partner for food and beverage product development and contract manufacturing. We take your idea from formula to a finished product that is ready for the shelf.', 'HALUMI adalah mitra Anda untuk pengembangan produk dan jasa maklon makanan dan minuman. Kami membawa ide Anda dari formula sampai produk jadi yang siap dipasarkan.'),
    F('hero.btn1', 'home-hero', 'Main button', 'line', 'Discuss Your Project', 'Diskusikan Proyek Anda'),
    F('hero.btn2', 'home-hero', 'Second button', 'line', 'Explore Capabilities', 'Lihat Kemampuan Kami'),
    F('hero.tags', 'home-hero', 'Tags under the buttons', 'lines', 'Powdered Beverage\nCoffee\nSeasoning & Spices\nHerbal', 'Minuman Serbuk\nKopi\nBumbu & Rempah\nHerbal', 'One tag per line.'),
    F('brief.title', 'home-hero', 'Brief card: title', 'line', 'Sample project brief', 'Contoh brief proyek'),
    F('brief.chip', 'home-hero', 'Brief card: small badge', 'line', 'Example', 'Contoh'),
    F('brief.product', 'home-hero', 'Brief card: product', 'line', 'Matcha Latte Premix', 'Premix Latte Matcha'),
    F('brief.category', 'home-hero', 'Brief card: category', 'line', 'Powdered Beverage', 'Minuman Serbuk'),
    F('brief.format', 'home-hero', 'Brief card: format', 'line', 'Sachet, 25 g net', 'Sachet, 25 g neto'),
    F('brief.batch', 'home-hero', 'Brief card: first batch', 'line', '1,000 kg', '1.000 kg'),
    F('brief.sample', 'home-hero', 'Brief card: sample time', 'line', '7 to 10 working days', '7 sampai 10 hari kerja'),
    F('brief.price', 'home-hero', 'Brief card: price', 'line', 'from Rp 2.900 / sachet', 'mulai Rp 2.900 / sachet'),
    F('brief.button', 'home-hero', 'Brief card: button', 'line', 'Request a similar quote', 'Minta penawaran serupa'),
    # intro
    F('intro.eyebrow', 'home-intro', 'Small label', 'line', 'Company introduction', 'Tentang perusahaan'),
    F('intro.title', 'home-intro', 'Heading', 'text', 'More Than a Manufacturer. Your Product Development Partner.', 'Lebih dari Sekadar Pabrik. Mitra Pengembangan Produk Anda.'),
    F('intro.p1', 'home-intro', 'Paragraph 1', 'text', 'Most contract manufacturers sell capacity. HALUMI also brings formulation, sampling, quality control and packaging support, so you can launch a product with your own brand without building a factory.', 'Kebanyakan pabrik maklon menjual kapasitas. HALUMI juga membawa formulasi, sampel, kontrol mutu, dan dukungan kemasan, sehingga Anda bisa meluncurkan produk dengan merek sendiri tanpa membangun pabrik.'),
    F('intro.p2', 'home-intro', 'Paragraph 2', 'text', 'We work with entrepreneurs starting their first brand, owners extending a product line, and distributors who need a reliable production partner.', 'Kami bekerja dengan pengusaha yang memulai brand pertamanya, pemilik brand yang menambah lini produk, dan distributor yang membutuhkan mitra produksi yang andal.'),
    F('intro.link', 'home-intro', 'Link text', 'line', 'About HALUMI', 'Tentang HALUMI'),
    # expertise
    F('expertise.eyebrow', 'home-expertise', 'Small label', 'line', 'Manufacturing capabilities', 'Kemampuan manufaktur'),
    F('expertise.title', 'home-expertise', 'Heading', 'text', 'Our Manufacturing Expertise', 'Keahlian Manufaktur Kami'),
    F('expertise.sub', 'home-expertise', 'Text under the heading', 'text', 'Four product categories, each with its own page covering formulas, packaging options, minimum order and sampling.', 'Empat kategori produk, masing-masing dengan halaman sendiri tentang formula, pilihan kemasan, pesanan minimum, dan sampel.'),
    # why
    F('why.eyebrow', 'home-why', 'Small label', 'line', 'Why HALUMI', 'Mengapa HALUMI'),
    F('why.title', 'home-why', 'Heading', 'text', 'The Right Partner for Your Next Product', 'Mitra yang Tepat untuk Produk Anda Berikutnya'),
    F('why.c1t', 'home-why', 'Card 1: title', 'line', 'Product development', 'Pengembangan produk'),
    F('why.c1d', 'home-why', 'Card 1: text', 'text', 'Formulation, flavor tuning and sample rounds handled by our R&D team.', 'Formulasi, penyesuaian rasa, dan putaran sampel ditangani tim R&D kami.'),
    F('why.c2t', 'home-why', 'Card 2: title', 'line', 'Manufacturing', 'Manufaktur'),
    F('why.c2d', 'home-why', 'Card 2: text', 'text', 'Blending, filling and sealing lines sized for startups and growing brands.', 'Lini pencampuran, pengisian, dan penyegelan yang ukurannya pas untuk startup dan brand yang bertumbuh.'),
    F('why.c3t', 'home-why', 'Card 3: title', 'line', 'Quality control', 'Kontrol mutu'),
    F('why.c3d', 'home-why', 'Card 3: text', 'text', 'Batch checks against your approved spec, with records kept for every run.', 'Pemeriksaan batch terhadap spesifikasi yang Anda setujui, dengan catatan untuk setiap produksi.'),
    F('why.c4t', 'home-why', 'Card 4: title', 'line', 'Packaging solutions', 'Solusi kemasan'),
    F('why.c4d', 'home-why', 'Card 4: text', 'text', 'Help choosing pouch, sachet or jar, plus label and artwork guidance.', 'Bantuan memilih pouch, sachet, atau jar, plus panduan label dan desain.'),
    # process
    F('process.eyebrow', 'home-process', 'Small label', 'line', 'Manufacturing process', 'Proses manufaktur'),
    F('process.title', 'home-process', 'Heading', 'text', 'From Your Idea to a Finished Product', 'Dari Ide Anda sampai Produk Jadi'),
    F('process.sub', 'home-process', 'Text under the heading', 'text', 'Six stages, the same order on every project. Typical time from first consultation to delivery is 5 to 8 weeks.', 'Enam tahap dengan urutan yang sama di setiap proyek. Waktu umum dari konsultasi pertama sampai pengiriman adalah 5 sampai 8 minggu.'),
    F('process.link', 'home-process', 'Link text', 'line', 'See the full process', 'Lihat proses lengkap'),
    # pricing
    F('pricing.eyebrow', 'home-pricing', 'Small label', 'line', 'Minimum order and indicative pricing', 'Pesanan minimum dan harga indikatif'),
    F('pricing.title', 'home-pricing', 'Heading', 'text', 'Know the Numbers Before You Call', 'Ketahui Angkanya Sebelum Menghubungi Kami'),
    F('pricing.sub', 'home-pricing', 'Text under the heading', 'text', 'Clear starting points help serious buyers decide faster. Final price depends on formula, ingredients, packaging and volume.', 'Titik awal yang jelas membantu pembeli serius mengambil keputusan lebih cepat. Harga akhir tergantung formula, bahan baku, kemasan, dan volume.'),
    # quality
    F('quality.eyebrow', 'home-quality', 'Small label', 'line', 'Facilities and quality assurance', 'Fasilitas dan jaminan mutu'),
    F('quality.title', 'home-quality', 'Heading', 'text', 'Quality Starts Behind the Scenes', 'Mutu Dimulai di Balik Layar'),
    F('quality.text', 'home-quality', 'Paragraph', 'text', 'Every batch is checked against your approved specification: moisture, particle size, taste, net weight and packaging seal before it leaves the plant.', 'Setiap batch diperiksa terhadap spesifikasi yang Anda setujui: kadar air, ukuran partikel, rasa, berat neto, dan segel kemasan sebelum meninggalkan pabrik.'),
    F('quality.badges', 'home-quality', 'Certificate badges', 'lines', 'BPOM\nHalal\nHACCP\nISO 22000', 'BPOM\nHalal\nHACCP\nISO 22000', 'One badge per line. Show only certificates the company really holds.'),
    F('quality.note', 'home-quality', 'Small note under the badges', 'text', 'Placeholder badges. Show only certificates the company actually holds, with valid dates.', 'Lencana ini hanya placeholder. Tampilkan hanya sertifikat yang benar-benar dimiliki perusahaan, lengkap dengan masa berlakunya.', 'Tick "Hide" to remove the note.', optional=True),
    # portfolio
    F('portfolio.eyebrow', 'home-portfolio', 'Small label', 'line', 'Selected product portfolio', 'Portofolio pilihan'),
    F('portfolio.title', 'home-portfolio', 'Heading', 'text', 'Products We Have Brought to Market', 'Produk yang Sudah Kami Bawa ke Pasar'),
    F('portfolio.link', 'home-portfolio', 'Link text', 'line', 'View all projects', 'Lihat semua proyek'),
    # testimonials
    F('testi.eyebrow', 'home-testimonials', 'Small label', 'line', 'Our business partners', 'Mitra bisnis kami'),
    F('testi.title', 'home-testimonials', 'Heading', 'text', 'Building Successful Products Together', 'Membangun Produk yang Sukses Bersama'),
    # insights
    F('insights.eyebrow', 'home-insights', 'Small label', 'line', 'Insights and knowledge', 'Wawasan dan pengetahuan'),
    F('insights.title', 'home-insights', 'Heading', 'text', 'Knowledge for Better Products', 'Pengetahuan untuk Produk yang Lebih Baik'),
    F('insights.sub', 'home-insights', 'Text under the heading', 'text', 'Guides on contract manufacturing, product development and packaging.', 'Panduan tentang jasa maklon, pengembangan produk, dan kemasan.'),
    F('insights.link', 'home-insights', 'Link text', 'line', 'All articles', 'Semua artikel'),
    # cta
    F('cta.title', 'cta', 'Heading', 'text', "Let's Develop Your Next Product", 'Mari Kembangkan Produk Anda Berikutnya'),
    F('cta.lead', 'cta', 'Text', 'text', 'Have a product idea, or looking for a manufacturing partner? Tell us what you need and our team will reply within one business day.', 'Punya ide produk, atau sedang mencari mitra produksi? Ceritakan kebutuhan Anda dan tim kami akan membalas dalam satu hari kerja.'),
    F('cta.button', 'cta', 'Button', 'line', 'Start Your Consultation', 'Mulai Konsultasi'),
    # footer
    F('footer.desc', 'footer', 'Description under the brand', 'text', 'Food and beverage product development and contract manufacturing.', 'Pengembangan produk dan jasa maklon makanan dan minuman.'),
    F('footer.col_services', 'footer', 'Column title: services', 'line', 'Services', 'Layanan'),
    F('footer.col_products', 'footer', 'Column title: products', 'line', 'Products', 'Produk'),
    F('footer.col_company', 'footer', 'Column title: company', 'line', 'Company', 'Perusahaan'),
    F('footer.rights', 'footer', 'Copyright line', 'line', 'All rights reserved.', 'Hak cipta dilindungi.', 'Shown after the year and brand name.'),
    F('footer.privacy', 'footer', 'Link: privacy policy', 'line', 'Privacy Policy', 'Kebijakan Privasi'),
    F('footer.terms', 'footer', 'Link: terms', 'line', 'Terms and Conditions', 'Syarat dan Ketentuan'),
    F('wa.message', 'footer', 'WhatsApp button: first message', 'text', 'Hello HALUMI, I would like to discuss a product project.', 'Halo HALUMI, saya ingin berdiskusi tentang proyek produk.', 'The text that is pre-filled when a visitor taps the green WhatsApp button.'),
]
BY_KEY = {f['key']: f for f in FIELDS}

def _load():
    p = ROOT / 'content' / 'site.json'
    try:
        return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
    except Exception:
        return {}
OVERRIDES = _load()

def raw(key, lang):
    """Plain text for a key: the dashboard value if set, otherwise the default."""
    v = (OVERRIDES.get(key) or {}).get(lang)
    if isinstance(v, str) and v.strip():
        return '' if v.strip() == '-' else v.strip()      # a single "-" hides an optional field
    return BY_KEY[key][lang]

def lines(key, lang):
    return [x.strip() for x in raw(key, lang).replace('\r', '').split('\n') if x.strip()]

def catalog():
    return dict(groups=[dict(id=i, title=t, desc=d, where=w) for i, t, d, w in GROUPS], fields=FIELDS)
