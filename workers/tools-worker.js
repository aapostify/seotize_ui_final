// SEOTIZE Tools — single-file Cloudflare Worker serving /tools/*
// Route:    seotize.net/tools*
// Bindings: Workers AI → "AI" · Images → "IMAGES" · Variable → "TURNSTILE_SITE_KEY" · Secret → "TURNSTILE_SECRET_KEY"
// Header, footer, mobile nav and tool cards use the main site's /assets/site.css + /assets/site.js (same origin).

const MAX = 25 * 1048576;
const FORMATS = { jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', png: 'image/png' };

const SITE = 'https://seotize.net';

// Animated QR card preview for the tools grid (driven by MINIJS)
const QRMINI = (() => {
  const N = 21, C = 3.2, X = 120 - N * C / 2, Y = 70 - N * C / 2, d = (x, y) => (Math.hypot(x - 10, y - 10) / 14.2).toFixed(2);
  let s = 7, m = '';
  const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const fin = (x, y) => `<rect class="qf" data-d="${d(x + 3, y + 3)}" x="${X + x * C + C / 2}" y="${Y + y * C + C / 2}" width="${C * 6}" height="${C * 6}" rx="3"/><rect class="qm" data-d="${d(x + 3, y + 3)}" x="${X + (x + 2) * C}" y="${Y + (y + 2) * C}" width="${C * 3}" height="${C * 3}" rx="1.5"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    if (!((x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9)) && r() > .48)
      m += `<rect class="qm" data-d="${d(x, y)}" x="${X + x * C + .3}" y="${Y + y * C + .3}" width="${C - .6}" height="${C - .6}" rx="1"/>`;
  return `<div class="qr-mini"><svg viewBox="14 8 212 124" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<rect class="qt" x="${X - 7}" y="${Y - 7}" width="${N * C + 14}" height="${N * C + 14}" rx="9"/>${fin(0, 0)}${fin(N - 7, 0)}${fin(0, N - 7)}${m}
<g class="ph"><rect class="pb" x="88" y="15" width="64" height="110" rx="12"/><rect class="ps" x="93" y="23" width="54" height="94" rx="6"/><rect class="pn" x="112" y="18" width="16" height="2" rx="1"/>
<rect class="pl" x="97" y="30" width="46" height="2" rx="1"/><circle class="rp" cx="120" cy="70" r="12"/><circle class="ok" cx="120" cy="70" r="12"/><path class="okp" d="M114 70.5l4.5 4.5 8-9"/></g>
<g class="chq"><rect x="126" y="12" width="76" height="20" rx="10"/><text x="164" y="25">✓ seotize.net</text></g></svg></div>`;
})();

// Animated favicon card preview: icon morphs square → circle, then flies into a browser tab
const FAVMINI = `<div class="fav-mini"><svg viewBox="14 8 212 124" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs><linearGradient id="fvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>
<rect class="bw" x="30" y="16" width="180" height="108" rx="10"/>${[41, 49, 57].map(x => `<circle class="bd" cx="${x}" cy="27" r="2.5"/>`).join('')}
<rect class="tb" x="66" y="19" width="76" height="16" rx="5"/><rect class="tt" x="83" y="25.5" width="0" height="3.5" rx="1.75"/>
<g class="sz">${[[96, 4], [106, 6], [118, 8], [132, 12]].map(([x, w]) => `<rect x="${x}" y="${110 - w}" width="${w}" height="${w}" rx="${w / 4}"/>`).join('')}</g>
<g class="gi"><rect class="bi" x="95" y="42" width="50" height="50" rx="4"/><text class="bl" x="120" y="77.5">S</text></g></svg></div>`;

const TOOLS = [
  {
    slug: 'ai-background-remover', mini: 'bgremove', tag: 'AI', stat: ['ri-timer-flash-line', 'Ready in seconds'],
    name: 'AI Background Remover', eyebrow: 'AI-powered', h: ['AI Background', 'Remover'],
    desc: 'Remove the background from any photo with AI and download a clean transparent PNG.',
    title: 'AI Background Remover: Free Transparent PNG',
    steps: ['Drop in a photo or click to browse. JPG, PNG and WebP files up to 25 MB work.', 'The AI finds the subject and removes everything behind it.', 'Download the cut-out as a PNG with a transparent background.'],
    about: ['When a transparent background helps', 'Product photos on a plain or transparent background look consistent in shop grids, ads and marketplaces. The same cut-out also works for profile pictures, logos, slides and thumbnails, because you can place it on any colour.', 'A PNG with transparency can be large. If the image is going on a web page, run it through the <a href="/tools/image-optimizer">SEO image optimizer</a> next: WebP and AVIF keep the transparency in a much smaller file.'],
    faq: [
      ['Is the background remover free?', 'Yes. There is no sign-up and no watermark.'],
      ['Which photos work best?', 'Photos where the subject stands out clearly from what is behind it. Hair, glass and motion blur are the hardest parts to cut out.'],
      ['Do you keep my photos?', 'No. The photo is processed to create the result and is not stored.']
    ],
    sub: 'Our AI finds the subject in your photo and removes the background in seconds. Download a clean, transparent PNG ready for products, profiles and ads.'
  },
  {
    slug: 'image-optimizer', mini: 'optimize', tag: 'Fast', stat: ['ri-arrow-down-circle-line', 'Up to 90% smaller'],
    name: 'Image Optimizer', eyebrow: 'SEO speed boost', h: ['SEO Image', 'Optimizer'],
    desc: 'Compress and convert images to WebP, AVIF, JPEG or PNG to make your pages load faster.',
    title: 'Free SEO Image Optimizer: Compress to WebP & AVIF',
    steps: ['Drop in an image up to 25 MB: JPG, PNG, WebP, AVIF or GIF.', 'Pick a format and a quality. The estimated new size updates as you change them.', 'Optimize, compare the before and after size, and download the file.'],
    about: ['Why image size matters for SEO', 'Images are often the heaviest part of a page. When the largest one loads slowly, it delays Largest Contentful Paint, one of the Core Web Vitals that Google measures. Smaller files make that moment arrive sooner, above all on phones.', 'File size is only one part of image SEO. Give each file a descriptive name, write alt text that says what the picture shows, set its width and height so the page does not jump, and lazy-load the images below the first screen. Need a different shape first? Use the <a href="/tools/image-crop">image crop tool</a>.'],
    faq: [
      ['Should I use WebP or AVIF?', 'WebP is a safe default that all current browsers show. AVIF is often smaller at the same visual quality but takes longer to encode. Try both and compare the estimated size.'],
      ['What quality setting should I use?', 'Start at 80. For photos you can often go down to about 60 before you see a difference. Use a higher setting for screenshots and images with text.'],
      ['Does compressing images improve rankings?', 'It makes pages faster, which helps visitors and Core Web Vitals. Speed is one signal among many, so it works alongside useful content and does not replace it.'],
      ['Do you keep my images?', 'No. The image is processed to create the result and is not stored.']
    ],
    sub: 'Shrink image file size without visible quality loss. Convert to WebP or AVIF and help your pages load faster for better SEO.'
  },
  {
    slug: 'image-crop', mini: 'crop', tag: 'Free', stat: ['ri-aspect-ratio-line', '5 aspect ratios'],
    name: 'Image Crop', eyebrow: 'Precise cropping', h: ['Image', 'Crop'],
    desc: 'Crop images freely or to popular aspect ratios like 1:1, 4:3, 16:9 and 9:16.',
    title: 'Crop Image Online Free: 1:1, 4:3, 16:9 & 9:16',
    steps: ['Drop in an image up to 25 MB: JPG, PNG, WebP or AVIF.', 'Drag the corners freely, or lock the crop to 1:1, 4:3, 16:9 or 9:16.', 'Choose a file format, crop and download.'],
    about: ['Which aspect ratio to use', 'Use 16:9 for blog covers, video thumbnails and link previews, 1:1 for product grids and profile pictures, 4:3 for general photos, and 9:16 for stories and short videos.', 'Cropping to the shape a page really shows also saves data, since visitors no longer download parts they never see. For the smallest file, follow up with the <a href="/tools/image-optimizer">SEO image optimizer</a>.'],
    faq: [
      ['Does cropping reduce quality?', 'Cropping only removes the area outside your selection. The file is saved again afterwards, so choose PNG if you want to avoid any compression.'],
      ['Can I crop to an exact ratio?', 'Yes. Pick 1:1, 4:3, 16:9 or 9:16 and the selection keeps that shape while you resize it.'],
      ['Do you keep my images?', 'No. The image is processed to create the result and is not stored.']
    ],
    sub: 'Drag to select the area you want, pick an aspect ratio, and download the cropped image in seconds.'
  },
  {
    slug: 'qr-code-generator', preview: QRMINI, wide: 1, tag: 'New', stat: ['ri-qr-code-line', 'Up to 4096 px'],
    name: 'QR Code Generator', eyebrow: 'Links, Wi-Fi, contacts & more', h: ['QR Code', 'Generator'],
    desc: 'Design QR codes for links, Wi-Fi, contacts, email or phone — with colors, gradients, dot styles and your logo.',
    title: 'Free QR Code Generator with Logo & Colors',
    steps: ['Choose what the code should hold: a link, text, Wi-Fi login, email, phone number or contact card.', 'Style it with colors, a gradient, dot and corner shapes, and your own logo.', 'Pick a size up to 4096 px and a file type, then download a PNG, WebP or JPEG.'],
    about: ['How to make a QR code that scans', 'Keep strong contrast: a dark code on a light background is the safest choice. Leave the empty margin around the code, called the quiet zone, because scanners use it to find the edges. Shorter content makes a simpler code that is easier to read at small sizes.', 'A logo covers part of the pattern, so the generator switches to High error correction when you add one. For posters and packaging, export at 2048 or 4096 px, and always test the printed code with more than one phone.'],
    faq: [
      ['Do these QR codes expire?', 'No. Your content is stored in the pattern itself, so the code keeps working as long as the link or details inside it stay valid.'],
      ['Can I change the content after printing?', 'No. The content is fixed in the pattern. If a link may change, point the code at a page on your own site that you can update or redirect.'],
      ['Which error correction level should I use?', 'Medium suits most codes. Use High when you add a logo or when the print may get scratched or dirty. Higher levels make the pattern denser.'],
      ['Is the QR code generator free?', 'Yes. There is no sign-up and no watermark.']
    ],
    sub: 'Create a QR code for a link, text, Wi-Fi, contact card, email or phone. Style it with gradients, dot shapes and your own logo, then download a sharp PNG, WebP or JPEG up to 4096 px.'
  },
  {
    slug: 'favicon-generator', preview: FAVMINI, wide: 1, tag: 'New', stat: ['ri-apps-2-line', 'ICO, PNG & manifest'],
    name: 'Favicon Generator', eyebrow: 'Every size in one click', h: ['Favicon', 'Generator'],
    desc: 'Turn one image into a complete favicon pack — ICO, PNG, Apple touch icon, Android icons and web manifest.',
    title: 'Free Favicon Generator: ICO, PNG & Web Manifest',
    steps: ['Drop in your logo as PNG, JPG, WebP or SVG. A square image works best.', 'Choose the shape, padding and background, and check the preview at real sizes.', 'Download the zip, copy the files to the root of your site and paste the HTML tags into the head of your pages.'],
    about: ['Which favicon sizes a website needs', 'Browsers show 16 and 32 px icons in tabs and bookmarks, iPhones use a 180 px Apple touch icon on the home screen, and Android reads 192 and 512 px icons from the web manifest. The download holds all of them, plus favicon.ico with 16, 32 and 48 px versions.', 'Google can also show your favicon next to your pages in search results. It asks for a square icon and recommends one larger than 48 px. Simple shapes and one or two letters stay readable at 16 px, while full logos with small text usually do not.'],
    faq: [
      ['Where do I put the files?', 'Upload them to the root folder of your site, so the icon opens at yourdomain.com/favicon.ico. Then paste the HTML tags into the head of every page.'],
      ['Why does my old favicon still show?', 'Browsers keep favicons for a long time. Clear the cache or open the site in a private window. Search results can take days or weeks to update.'],
      ['Can I make the background transparent?', 'Yes. Turn on Transparent and the tool also removes a plain background colour from around your logo.'],
      ['Is the favicon generator free?', 'Yes. There is no sign-up and no watermark.']
    ],
    sub: 'Upload your logo and get every favicon your site needs: favicon.ico, 16 and 32 px PNGs, Apple touch icon, Android icons and a ready site.webmanifest — plus the HTML tags to paste in. Made in your browser.'
  }
];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'POST') {
      const api = API[path];
      if (!api) return err('Not found', 404);
      if (+req.headers.get('content-length') > MAX + 2097152) return err('Max file size is 25 MB', 413);
      const bad = await verify(req, env);
      if (bad) return bad;
      try {
        return await api(req, env);
      } catch (e) {
        return err(e.message || 'Processing failed');
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return err('Method not allowed', 405);
    if (path === '/tools') return render(url, env, {
      path, title: 'Free SEO Tools: Images, QR Codes & Favicons', eyebrow: 'Free tools', h: ['Free SEO & image tools.', 'No sign-up.'],
      sub: 'Fast, private tools running on our global network — made for product photos, blog images, QR codes and page speed.',
      desc: 'Free online tools by SEOTIZE: AI background remover, image optimizer, image crop, QR code generator and favicon generator.'
    });
    const t = TOOLS.find(x => '/tools/' + x.slug === path);
    if (t) return render(url, env, { path, tool: t, title: t.title, eyebrow: t.eyebrow, h: t.h, sub: t.sub, desc: t.desc });
    return render(url, env, {
      path: '/tools', title: 'Page not found', eyebrow: '404', h: ['Tool', 'not found'],
      sub: 'This tool does not exist. Try one of our free tools below.', desc: 'Page not found'
    }, 404);
  }
};

// ---------- API ----------

const API = {
  '/tools/api/remove-bg': removeBg,
  '/tools/api/optimize': optimize,
  '/tools/api/crop': crop,
  '/tools/api/qr': qrcode,
  '/tools/api/favicon': faviconPack
};

const err = (error, status = 500) => Response.json({ error }, { status, headers: { 'cache-control': 'no-store' } });

async function verify(req, env) {
  if (!env.TURNSTILE_SECRET_KEY) return err('Missing secret "TURNSTILE_SECRET_KEY"');
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
      response: req.headers.get('x-turnstile') || '',
      remoteip: req.headers.get('CF-Connecting-IP') || ''
    })
  }).then(r => r.json()).catch(() => ({}));
  return r.success ? null : err('Verification failed, please try again', 403);
}

async function removeBg(req, env) {
  if (!env.AI) return err('Missing Workers AI binding "AI"');
  const image = await req.text();
  if (!/^data:image\/(jpeg|png);base64,/.test(image)) return err('Only JPEG or PNG is supported', 415);
  const r = await env.AI.run('bria/remove-background', { image });
  const out = r?.image || r?.result?.image;
  if (!out) return err('Model returned no image');
  const body = out.startsWith('http')
    ? await fetch(out).then(p => { if (!p.ok) throw new Error('Could not fetch the result image'); return p.body; })
    : Uint8Array.from(atob(out.split(',').pop()), c => c.charCodeAt(0));
  return new Response(body, { headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } });
}

async function readFile(req, env) {
  if (!env.IMAGES) throw new Error('Missing Images binding "IMAGES"');
  let form;
  try { form = await req.formData(); } catch { throw new Error('Bad upload'); }
  const file = form.get('file');
  if (!file || typeof file === 'string') throw new Error('No file uploaded');
  if (file.size > MAX) throw new Error('Max file size is 25 MB');
  return { form, file };
}

async function output(img, type, quality) {
  try {
    const out = (await img.output({ format: type, quality })).response();
    return new Response(out.body, { headers: { 'content-type': type, 'cache-control': 'no-store' } });
  } catch {
    return err('Could not read this image', 400);
  }
}

async function optimize(req, env) {
  const { form, file } = await readFile(req, env);
  const type = FORMATS[form.get('format')] || FORMATS.webp;
  const quality = Math.min(100, Math.max(1, parseInt(form.get('quality')) || 80));
  return output(env.IMAGES.input(file.stream()), type, quality);
}

async function crop(req, env) {
  const { form, file } = await readFile(req, env);
  const [left, top, width, height] = ['left', 'top', 'width', 'height'].map(k => Math.max(0, parseInt(form.get(k)) || 0));
  if (!width || !height) return err('Invalid crop area', 400);
  const type = FORMATS[form.get('format')] || (Object.values(FORMATS).includes(file.type) ? file.type : FORMATS.png);
  return output(env.IMAGES.input(file.stream()).transform({ trim: { left, top, width, height } }), type, 92);
}

// QR: drawn in the browser; this Turnstile-verified endpoint delivers it and converts the format.
async function qrcode(req, env) {
  const data = await req.text();
  if (!/^data:image\/png;base64,/.test(data)) return err('Invalid QR image', 415);
  if (data.length > MAX) return err('QR image is too large', 413);
  const bytes = Uint8Array.from(atob(data.split(',').pop()), c => c.charCodeAt(0));
  const type = FORMATS[new URL(req.url).searchParams.get('format')];
  if (type && type !== FORMATS.png && env.IMAGES) return output(env.IMAGES.input(new Blob([bytes]).stream()), type, 95);
  return new Response(bytes, { headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } });
}

// Favicon: the zip is built in the browser; this Turnstile-verified endpoint delivers it.
async function faviconPack(req) {
  const b = new Uint8Array(await req.arrayBuffer());
  if (b[0] !== 0x50 || b[1] !== 0x4b) return err('Invalid favicon package', 415);
  return new Response(b, { headers: { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="favicon.zip"', 'cache-control': 'no-store' } });
}

// ---------- Page ----------

const full = t => t.h.join(' ');
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;
const schema = t => ld({
  '@type': 'WebApplication', name: full(t), url: SITE + '/tools/' + t.slug, description: t.desc,
  applicationCategory: 'MultimediaApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': SITE + '/#org' }
}) + ld({
  '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Free SEO Tools', '/tools'], [full(t), '/tools/' + t.slug]]
    .map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path }))
});

// How-to, background and FAQ under each tool: the text that lets the page rank for more than its name
const guide = t => `<section class="section"><div class="container tguide">
  <div class="guide">
    <div><h2>How to use the ${full(t)}</h2><ol class="howto">${t.steps.map(x => `<li>${x}</li>`).join('')}</ol></div>
    <div class="prose"><h2>${t.about[0]}</h2>${t.about.slice(1).map(x => `<p>${x}</p>`).join('')}</div>
  </div>
  <div class="section-head"><h2>Common questions</h2></div>
  <div class="faq-list">${t.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>`;

function render(url, env, o, status = 200) {
  const t = o.tool;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${o.title} | SEOTIZE</title>
<meta name="description" content="${o.desc}">
<meta property="og:title" content="${o.title} | SEOTIZE">
<meta property="og:description" content="${o.desc}">
<meta property="og:type" content="website">
<meta name="robots" content="${status === 200 ? 'index, follow, max-image-preview:large' : 'noindex'}">
<meta property="og:site_name" content="Seotize">
<meta property="og:url" content="${SITE}${o.path}">
<meta property="og:image" content="${SITE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}${o.path}">
${t ? schema(t) : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://cdnjs.cloudflare.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@800&family=Outfit:wght@500;600;700;800;900&family=JetBrains+Mono:wght@500;600&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/remixicon@4.0.0/fonts/remixicon.css">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#0b1222">
<link rel="stylesheet" href="/assets/site.css">
<script defer src="https://seotize.net/seotize-engine.js?id=0x4AAAAAACGBdhanjO8qCW6A"></script>
<style>${CSS}</style>
</head>
<body>
<script>try{localStorage.getItem('theme')==='dark'&&document.body.classList.add('dark')}catch(e){}</script>
${HEADER}
<main class="tools-page">
  <section class="section">
    <div class="container">
      ${t ? `<nav class="crumb" aria-label="Breadcrumb"><a href="/tools">Tools</a><i class="ri-arrow-right-s-line"></i><span>${t.name}</span></nav>` : ''}
      <div class="section-head">
        <span class="eyebrow"><span class="dot"></span>${o.eyebrow}</span>
        <h1>${o.h[0]} <span class="gradient-text">${o.h[1]}</span></h1>
        <p>${o.sub}</p>
      </div>
      ${t
        ? `<div class="card tool-box${t.wide ? ' xl' : ''}">${BODY[t.slug](env.TURNSTILE_SITE_KEY || '')}</div>`
        : `<div class="tools-grid" data-stagger>${TOOLS.map(card).join('')}</div>`}
    </div>
  </section>
  ${t ? guide(t) + `<section class="section section-alt">
    <div class="container">
      <div class="section-head"><h2>More <span class="gradient-text">free tools</span></h2></div>
      <div class="tools-grid" data-stagger>${TOOLS.filter(x => x !== t).map(card).join('')}</div>
    </div>
  </section>` : ''}
</main>
${FOOTER}
${MNAV}
<button class="to-top" aria-label="Back to top"><i class="ri-arrow-up-line"></i></button>
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js"></script>
<script defer src="/assets/site.js"></script>
<script>addEventListener('DOMContentLoaded',()=>{${MINIJS}})</script>
${t ? `<script>addEventListener('DOMContentLoaded',()=>{${TOOLJS}${SCRIPT[t.slug]}})</script>` : ''}
</body>
</html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-cache' } });
}

const card = t => `<a class="card tool-card" href="/tools/${t.slug}">
  <div class="tool-preview"${t.mini ? ` data-mini="${t.mini}"` : ''}>${t.preview || ''}<span class="chip tag">${t.tag}</span></div>
  <div class="tool-body">
    <h3>${t.name}</h3>
    <p>${t.desc}</p>
    <div class="tool-foot"><span class="tool-stat"><i class="${t.stat[0]}"></i>${t.stat[1]}</span><span class="go">Open tool <i class="ri-arrow-right-line"></i></span></div>
  </div>
</a>`;

const DROP = hint => `<label class="drop" id="drop"><input type="file" id="file" accept="image/*" hidden><span class="dicon"><i class="ri-upload-cloud-2-line"></i></span><b>Drop your image here</b><small>or click to browse · ${hint}</small></label>`;

const PROG = steps => `<div class="view" id="prog"><div class="prow"><b id="lbl">Uploading…</b><span id="pct">0%</span></div><div class="bar"><div class="fill" id="fill"></div></div><div class="steps">${steps.map((s, i) => `<div class="st" id="s${i}">${s}</div>`).join('')}</div><div class="thumb"><img id="pv" alt=""><div class="scan"></div></div></div>`;

const DL = label => `<a class="btn btn-primary btn-lg wide" id="dl"><i class="ri-download-2-line"></i>${label}</a>`;

const TS = key => `<div class="tsw" id="tsw"><div id="ts" data-sitekey="${key}"></div></div>`;

const END = (key, res) => `<div class="view" id="res"><img id="r" class="checker" alt="Result">${res}</div><div class="errm" id="errm"></div>${TS(key)}`;

// QR form helpers
const IN = (id, label, ph, type = 'text', w) => `<label${w ? ' class="w"' : ''}>${label}${type === 'area'
  ? `<textarea id="${id}" rows="3" placeholder="${ph}"></textarea>`
  : `<input type="${type}" id="${id}" placeholder="${ph}" autocomplete="off">`}</label>`;

const TG = (id, label) => `<label class="tg"><input type="checkbox" id="${id}"><i></i>${label}</label>`;

const CPICK = (id, label, val) => `<label>${label}<span class="cpick"><input type="color" id="${id}" value="${val}"><em id="${id}v">${val}</em></span></label>`;

const CHIPS = (k, list) => `<div class="chips" data-k="${k}"><span class="cbg"></span>${list.map(([v, n, r], i) => `<button type="button" data-v="${v}"${i === 1 ? ' class="on"' : ''}><b class="sh${k === 'eye' ? ' eye' : ''}" style="--r:${r}"></b>${n}</button>`).join('')}</div>`;

const SEG = [['link', 'ri-link', 'Link'], ['text', 'ri-text', 'Text'], ['wifi', 'ri-wifi-line', 'Wi-Fi'], ['email', 'ri-mail-line', 'Email'], ['phone', 'ri-phone-line', 'Phone'], ['vcard', 'ri-contacts-book-2-line', 'Contact']]
  .map(([t, i, n], k) => `<button type="button" role="tab" data-t="${t}"${k ? '' : ' class="on"'}><i class="${i}"></i><span>${n}</span></button>`).join('');

const SWATCH = ['#0b1222,#0b1222', '#4f46e5,#06b6d4', '#7c3aed,#db2777', '#047857,#0891b2', '#c2410c,#be123c', '#1e3a8a,#7c3aed']
  .map((c, i) => `<button type="button" class="sw${i ? '' : ' on'}" data-c="${c}" style="--sw:linear-gradient(135deg,${c})" aria-label="Color preset ${i + 1}"></button>`).join('');

const GROUPS = [
  ['link', IN('url', 'Website or link', 'https://seotize.net', 'url', 1)],
  ['text', IN('txt', 'Your text', 'Anything you want to share', 'area', 1)],
  ['wifi', IN('ssid', 'Network name (SSID)', 'MyNetwork') + IN('pass', 'Password', 'Wi-Fi password') +
    `<label>Security<select id="sec"><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">Open network</option></select></label>` + TG('hid', 'Hidden network')],
  ['email', IN('mail', 'Email address', 'you@example.com', 'email') + IN('subj', 'Subject', 'Hello') + IN('msg', 'Message', 'Your message', 'area', 1)],
  ['phone', IN('tel', 'Phone number', '+968 9000 0000', 'tel') +
    `<label>When scanned<select id="act"><option value="call">Call this number</option><option value="sms">Send an SMS</option></select></label>` + IN('sms', 'SMS message (optional)', 'Hi!', 'area', 1)],
  ['vcard', IN('fn', 'First name', 'Sara') + IN('ln', 'Last name', 'Ahmadi') + IN('vtel', 'Phone', '+968 9000 0000', 'tel') +
    IN('vmail', 'Email', 'sara@example.com', 'email') + IN('org', 'Company', 'SEOTIZE') + IN('web', 'Website', 'https://seotize.net', 'url')]
].map(([t, h], i) => `<div class="grp fl${i ? '' : ' on'}" data-t="${t}">${h}</div>`).join('');

const BODY = {
  'ai-background-remover': k => `<div class="view" id="up" style="display:block">${DROP('JPG, PNG, WEBP · up to 25 MB')}</div>${PROG(['Upload', 'AI removing background', 'Finish'])}${END(k, DL('Download PNG'))}`,
  'image-optimizer': k => `<div class="view" id="up" style="display:block">${DROP('JPG, PNG, WEBP, AVIF, GIF · up to 25 MB')}</div>
    <div class="view" id="edit"><img id="op" class="checker prev" alt="">
      <div class="est"><span>Original<b id="fn"></b></span><span>New size<b id="es">…</b></span></div>
      <div class="opts">
        <label>Format<select id="fmt"><option value="webp">WebP</option><option value="avif">AVIF</option><option value="jpeg">JPEG</option><option value="png">PNG</option></select></label>
        <label>Quality: <b id="qv">80</b><input type="range" id="q" min="1" max="100" value="80"></label></div>
      <button class="btn btn-primary btn-lg wide" id="go"><i class="ri-speed-up-line"></i>Optimize image</button>
    </div>${PROG(['Upload', 'Optimizing', 'Finish'])}${END(k, `<div class="stats"><div><small>Original</small><b id="o1"></b></div><div><small>Optimized</small><b id="o2"></b></div><div><small>Saved</small><b id="o3"></b></div></div>${DL('Download image')}`)}`,
  'image-crop': k => `<div class="view" id="up" style="display:block">${DROP('JPG, PNG, WEBP, AVIF · up to 25 MB')}</div>
    <div class="view" id="edit">
      <div class="ratios" id="ratios"><button class="on" data-r="0">Free</button><button data-r="1">1:1</button><button data-r="1.3333">4:3</button><button data-r="1.7778">16:9</button><button data-r="0.5625">9:16</button></div>
      <div class="stage"><img id="ci" alt=""><div class="cbox" id="cb"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div>
      <div class="opts"><span class="dim" id="cw"></span><label>Format<select id="fmt"><option value="">Same as original</option><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select></label></div>
      <button class="btn btn-primary btn-lg wide" id="go"><i class="ri-crop-line"></i>Crop image</button>
    </div>${PROG(['Upload', 'Cropping', 'Finish'])}${END(k, DL('Download image'))}`,
  'qr-code-generator': k => `<div class="view qr" id="edit" style="display:block">
    <div class="segwrap"><div class="seg" id="types" role="tablist"><span class="pill" id="pill"></span>${SEG}</div></div>
    <div class="qgrid">
      <div class="qside">
        <section class="qcard" id="cbox"><h3 class="qh"><span>1</span>Content</h3>${GROUPS}</section>
        <section class="qcard"><h3 class="qh"><span>2</span>Style</h3>
          <div class="sws" id="sws"><span class="ring" id="ring"></span>${SWATCH}</div>
          <div class="fl">
            ${CPICK('fg', 'Code color', '#0b1222')}${CPICK('fg2', 'Gradient end', '#4f46e5')}${CPICK('bgc', 'Background', '#ffffff')}
            <div class="tgs">${TG('grad', 'Gradient')}${TG('tr', 'Transparent')}</div>
            <div class="f">Dots${CHIPS('mod', [['sq', 'Square', '2px'], ['round', 'Rounded', '6px'], ['dot', 'Dots', '50%']])}</div>
            <div class="f">Corners${CHIPS('eye', [['sq', 'Square', '2px'], ['round', 'Rounded', '7px'], ['circle', 'Circle', '50%']])}</div>
            <div class="f w">Logo<div class="lrow">
              <label class="lbtn"><input type="file" id="logo" accept="image/png,image/jpeg,image/webp" hidden><i class="ri-image-add-line"></i><span id="lname">Add your logo</span></label>
              <button type="button" class="lrm" id="lrm" hidden aria-label="Remove logo"><i class="ri-close-line"></i></button>
              <small>Switches to High error correction so it still scans</small></div></div>
          </div>
        </section>
        <section class="qcard"><h3 class="qh"><span>3</span>Export</h3>
          <div class="fl">
            <label>Size<select id="size"><option value="512">512 × 512 px</option><option value="1024" selected>1024 × 1024 px</option><option value="2048">2048 × 2048 px</option><option value="4096">4096 × 4096 px · print</option></select></label>
            <label>Error correction<select id="lvl"><option value="L">Low · 7%</option><option value="M" selected>Medium · 15%</option><option value="Q">Quartile · 25%</option><option value="H">High · 30%</option></select></label>
            <label>Quiet zone<select id="pad"><option value="0">None</option><option value="0.04">Small</option><option value="0.08" selected>Normal</option><option value="0.12">Large</option></select></label>
            <label>File type<select id="fmt"><option value="png">PNG</option><option value="webp">WebP</option><option value="jpeg">JPEG</option></select></label>
          </div>
        </section>
      </div>
      <div class="qpreview">
        <div class="qstage empty" id="stage"><canvas id="qr" width="640" height="640" aria-label="QR code preview"></canvas><div class="qph"><i class="ri-qr-code-line"></i><span>Your QR code will appear here</span></div></div>
        <p class="meta" id="meta">Loading…</p>
        <div class="warn" id="warn"></div>
        <div class="errm" id="errm"></div>
        ${TS(k)}
        <button class="btn btn-primary btn-lg wide" id="go" disabled><i class="ri-download-2-line"></i>Download QR code</button>
      </div>
    </div>
  </div>${PROG(['Verify', 'Rendering', 'Finish'])}
  <div class="view qres" id="res"><img id="r" class="checker" alt="Your QR code">${DL('Download QR code')}<button type="button" class="ghost" id="again"><i class="ri-arrow-go-back-line"></i>Back to editor</button></div>`,
  'favicon-generator': k => `<div class="view" id="up" style="display:block">${DROP('PNG, JPG, WEBP or SVG · square works best')}</div>
  <div class="view qr" id="edit"><div class="qgrid">
    <div class="qside">
      <section class="qcard"><h3 class="qh"><span>1</span>Shape</h3><div class="fl">
        <div class="f">Corners${CHIPS('shape', [['0', 'Square', '2px'], ['.22', 'Rounded', '6px'], ['.5', 'Circle', '50%']])}</div>
        <label><span>Padding · <b id="padv">8%</b></span><input type="range" id="fpad" min="0" max="30" value="8"></label></div></section>
      <section class="qcard"><h3 class="qh"><span>2</span>Background</h3><div class="fl">
        ${CPICK('fbg', 'Color', '#ffffff')}<div class="tgs">${TG('ftr', 'Transparent')}</div></div></section>
      <section class="qcard"><h3 class="qh"><span>3</span>App details</h3><div class="fl">
        ${IN('fname', 'App name', 'My Website')}${CPICK('fth', 'Theme color', '#4f46e5')}</div></section>
      <button type="button" class="ghost" id="swap"><i class="ri-image-edit-line"></i>Use another image</button>
    </div>
    <div class="qpreview">
      <div class="ftab"><span class="dots"><i></i><i></i><i></i></span><span class="tab"><img id="t16" alt=""><b id="tname">My Website</b><i class="ri-close-line"></i></span></div>
      <div class="qstage fst" id="fst"><canvas id="fv" width="512" height="512" aria-label="Favicon preview"></canvas></div>
      <div class="fsz" id="fsz"></div>
      ${TS(k)}
      <button class="btn btn-primary btn-lg wide" id="go"><i class="ri-download-2-line"></i>Download favicon pack</button>
    </div>
  </div></div>${PROG(['Verify', 'Packing', 'Finish'])}
  <div class="view qres fres" id="res"><img id="r" class="checker" alt="Your favicon"><pre class="code" id="code"></pre>
    <button type="button" class="ghost" id="copy"><i class="ri-file-copy-line"></i>Copy HTML tags</button>${DL('Download favicon.zip')}
    <button type="button" class="ghost" id="again"><i class="ri-arrow-go-back-line"></i>Back to editor</button></div>
  <div class="errm" id="errm"></div>`
};

// ---------- Client scripts (raw strings: no backticks / no ${}) ----------

// Animates the QR card preview on every page that renders the tools grid.
const MINIJS = String.raw`
if(window.gsap){
const play=(w,tl)=>{window.ScrollTrigger?ScrollTrigger.create({trigger:w,start:'top 95%',once:true,onEnter:()=>tl.play()}):tl.play();
  const c=w.closest('.tool-card');c.addEventListener('mouseenter',()=>tl.timeScale(1.6));c.addEventListener('mouseleave',()=>tl.timeScale(1))};
document.querySelectorAll('.qr-mini').forEach(w=>{
  const q=s=>w.querySelectorAll(s),mods=q('.qm,.qf'),ph=q('.ph'),chip=q('.chq'),ok=q('.ok'),d=(i,e)=>e.dataset.d*.55;
  gsap.set([mods,q('.qt'),q('.rp'),ok,chip],{transformOrigin:'50% 50%'});
  play(w,gsap.timeline({paused:true,repeat:-1,repeatDelay:.4,defaults:{ease:'power3.out'}})
    .set(q('.ps'),{fill:'rgba(99,102,241,.14)'})
    .fromTo(q('.qt'),{scale:.5,opacity:0},{scale:1,opacity:1,duration:.5,ease:'back.out(2)'})
    .fromTo(mods,{scale:0},{scale:1,duration:.45,ease:'back.out(3)',stagger:d},'-=.25')
    .fromTo(ph,{x:230,rotate:16},{x:0,rotate:0,duration:.85},'-=.2')
    .fromTo(q('.pl'),{y:0,opacity:0},{y:84,opacity:1,duration:.6,ease:'sine.inOut',repeat:1,yoyo:true})
    .to(q('.ps'),{fill:'rgba(16,185,129,.3)',duration:.25})
    .fromTo(ok,{scale:0},{scale:1,duration:.5,ease:'back.out(3)'},'<')
    .fromTo(q('.rp'),{scale:1,opacity:.9},{scale:3.4,opacity:0,duration:.9,ease:'power2.out',immediateRender:false},'<')
    .fromTo(q('.okp'),{strokeDashoffset:20},{strokeDashoffset:0,duration:.35},'-=.25')
    .fromTo(chip,{y:10,scale:.4,opacity:0},{y:0,scale:1,opacity:1,duration:.55,ease:'back.out(2.5)'},'-=.3')
    .to(ph,{x:-230,rotate:-16,duration:.6,ease:'power3.in'},'+=1.3')
    .to(chip,{y:-8,opacity:0,duration:.3,ease:'power2.in'},'<')
    .to(mods,{scale:0,duration:.3,ease:'power2.in',stagger:(i,e)=>(1-e.dataset.d)*.35},'<.2')
    .to(q('.qt'),{scale:.5,opacity:0,duration:.35,ease:'power2.in'},'-=.15'))});
document.querySelectorAll('.fav-mini').forEach(w=>{
  const q=s=>w.querySelectorAll(s),gi=q('.gi'),bi=q('.bi'),sz=q('.sz rect'),tt=q('.tt');
  gsap.set([gi,sz],{transformOrigin:'50% 50%'});
  play(w,gsap.timeline({paused:true,repeat:-1,repeatDelay:.3,defaults:{ease:'power3.out'}})
    .set(tt,{attr:{width:0}}).set(bi,{attr:{rx:4}})
    .fromTo(gi,{scale:0,rotate:-90,x:0,y:0,opacity:1},{scale:1,rotate:0,duration:.7,ease:'back.out(2)'})
    .to(bi,{attr:{rx:14},duration:.45,ease:'power2.inOut'},'+=.15')
    .to(bi,{attr:{rx:25},duration:.45,ease:'power2.inOut'},'+=.2')
    .to(bi,{attr:{rx:12},duration:.5,ease:'back.out(2)'},'+=.2')
    .fromTo(sz,{scale:0},{scale:1,duration:.4,stagger:.08,ease:'back.out(3)'},'<')
    .to(sz,{scale:0,duration:.25,stagger:.05,ease:'power2.in'},'+=.5')
    .to(gi,{x:-44,y:-40,scale:.16,duration:.75,ease:'power3.inOut'},'<.1')
    .to(tt,{attr:{width:44},duration:.5},'-=.15')
    .to(gi,{opacity:0,duration:.3},'+=1.4').to(tt,{attr:{width:0},duration:.3},'<'))})}
`;

const TOOLJS = String.raw`
const $=id=>document.getElementById(id);
let tok='',busy=0,timer,url,FV='up';
const offTs=()=>{tok=''},A=window.gsap;
window.tsInit=()=>turnstile.render('#ts',{sitekey:$('ts').dataset.sitekey,theme:document.body.classList.contains('dark')?'dark':'light',size:innerWidth<360?'compact':'flexible','refresh-expired':'auto',callback:t=>{tok=t},'expired-callback':offTs,'error-callback':offTs});
document.head.appendChild(Object.assign(document.createElement('script'),{src:'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=tsInit',async:true}));
const base=f=>(f.name||'image').replace(/\.[^.]+$/,''),kb=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
function view(v){['up','edit','prog','res'].forEach(k=>{const e=$(k);if(e)e.style.display=k==v?'block':'none'});$('tsw').style.display=v=='up'||v=='edit'?'flex':'none'}
function step(i){for(let k=0;k<3;k++)$('s'+k).className='st'+(k<i?' ok':k==i?' act':'')}
function setP(p,l){p=Math.min(100,p);$('fill').style.width=p+'%';$('pct').textContent=Math.round(p)+'%';if(l)$('lbl').textContent=l}
function fail(m){clearInterval(timer);busy=0;$('errm').textContent=m;$('errm').style.display='block';view(FV);const f=$('file');if(f)f.value='';
  A&&A.fromTo('#errm',{x:-12},{x:0,duration:.7,ease:'elastic.out(1,.3)'})}
function check(f,needTok){$('errm').style.display='none';if(busy)return 0;
  if(!f.type.startsWith('image/'))return fail('Please choose an image file'),0;
  if(f.size>26214400)return fail('Max file size is 25 MB'),0;
  if(needTok&&!tok)return fail('Please complete the verification below first'),0;return 1}
function bindDrop(cb){const d=$('drop');
  ['dragenter','dragover'].forEach(e=>d.addEventListener(e,v=>{v.preventDefault();d.classList.add('on')}));
  ['dragleave','drop'].forEach(e=>d.addEventListener(e,v=>{v.preventDefault();d.classList.remove('on')}));
  d.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];f&&cb(f)});
  $('file').onchange=e=>{const f=e.target.files[0];f&&cb(f)}}
function send(path,body,proc,done){
  busy=1;view('prog');step(0);setP(0,'Uploading…');
  A&&A.fromTo('#prog',{opacity:0,y:16},{opacity:1,y:0,duration:.4,clearProps:'transform,opacity'});
  const x=new XMLHttpRequest(),reset=()=>{tok='';window.turnstile&&turnstile.reset()},bad=m=>{reset();fail(m)};
  x.open('POST',path);x.responseType='blob';x.timeout=120000;x.setRequestHeader('x-turnstile',tok);
  x.upload.onprogress=e=>{e.lengthComputable&&setP(e.loaded/e.total*35)};
  x.upload.onload=()=>{step(1);let p=35;setP(p,proc);timer=setInterval(()=>setP(p+=(90-p)*.04),200)};
  x.onprogress=e=>{if(e.lengthComputable&&e.loaded){clearInterval(timer);step(2);setP(90+e.loaded/e.total*10,'Finishing…')}};
  x.onerror=()=>bad('Network error, please try again');x.ontimeout=()=>bad('Request timed out, please try again');
  x.onload=async()=>{clearInterval(timer);
    if(x.status!=200){let m='Server error '+x.status;try{m=JSON.parse(await x.response.text()).error||m}catch(e){}return bad(m)}
    reset();step(3);setP(100,'Done');done(x)};
  x.send(body)}
function glide(p,b,anim){if(!p||!b||!b.offsetWidth)return;const o={x:b.offsetLeft,y:b.offsetTop,width:b.offsetWidth,height:b.offsetHeight};
  if(!A)return Object.assign(p.style,{transform:'translate('+o.x+'px,'+o.y+'px)',width:o.width+'px',height:o.height+'px'});
  A[anim?'to':'set'](p,{...o,duration:.6,ease:'elastic.out(1,.75)',overwrite:true})}
const glideAll=()=>document.querySelectorAll('.pill,.cbg,.ring').forEach(p=>glide(p,p.parentNode.querySelector('.on')));
function pick(box,b){box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x==b));glide(box.querySelector('.pill,.cbg,.ring'),b,1)}
function showResult(b,name){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);const r=$('r');
  r.onload=()=>setTimeout(()=>{view('res');busy=0;
    A&&A.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}}).fromTo('#r',{scale:.9,opacity:0},{scale:1,opacity:1,duration:.6,ease:'back.out(1.6)'})
      .fromTo('#res>:not(#r)',{y:16,opacity:0},{y:0,opacity:1,duration:.45,stagger:.08},'-=.3')},300);
  r.onerror=()=>fail('Result could not be displayed');
  r.src=url;$('dl').href=url;$('dl').download=name}
`;

const SCRIPT = {
  'ai-background-remover': String.raw`
async function prep(f){const im=await createImageBitmap(f),k=Math.min(1,2048/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();
  return c.toDataURL(f.type=='image/jpeg'?'image/jpeg':'image/png',.92)}
bindDrop(async f=>{if(!check(f,1))return;busy=1;let d;
  try{d=await prep(f)}catch(e){return fail('This image format is not supported')}
  $('pv').src=d;send('/tools/api/remove-bg',d,'AI is removing the background…',x=>showResult(x.response,base(f)+'-nobg.png'))});
`,
  'image-optimizer': String.raw`
let F,est;const op=$('op'),cv=document.createElement('canvas');
const pct=(a,b)=>b<=a?'<em class="good">−'+Math.round((1-b/a)*100)+'% smaller</em>':'<em class="bad">+'+Math.round((b/a-1)*100)+'% bigger</em>';
function estimate(){clearTimeout(est);$('es').textContent='…';est=setTimeout(()=>{const t='image/'+$('fmt').value;
  cv.toBlob(b=>{$('es').innerHTML=b&&b.type==t?kb(b.size)+' '+pct(F.size,b.size):'shown after optimizing'},t,$('q').value/100)},250)}
$('q').oninput=e=>{$('qv').textContent=e.target.value;estimate()};$('fmt').onchange=estimate;
bindDrop(f=>{if(!check(f,0))return;F=f;$('fn').textContent=kb(f.size);
  op.onload=()=>{cv.width=op.naturalWidth;cv.height=op.naturalHeight;cv.getContext('2d').drawImage(op,0,0);FV='edit';view('edit');estimate()};
  op.onerror=()=>fail('This image format is not supported');
  if(op.src)URL.revokeObjectURL(op.src);op.src=URL.createObjectURL(f)});
$('go').onclick=()=>{if(busy)return;$('errm').style.display='none';
  if(!tok)return fail('Please complete the verification below first');
  const fmt=$('fmt').value,fd=new FormData();fd.append('file',F);fd.append('format',fmt);fd.append('quality',$('q').value);$('pv').src=op.src;
  send('/tools/api/optimize',fd,'Optimizing your image…',x=>{const a=F.size,b=x.response.size;
    $('o1').textContent=kb(a);$('o2').textContent=kb(b);$('o3').innerHTML=pct(a,b);
    showResult(x.response,base(F)+'.'+(fmt=='jpeg'?'jpg':fmt))})};
`,
  'image-crop': String.raw`
let F,C={x:0,y:0,w:0,h:0},ratio=0,drag=null;const ci=$('ci'),cb=$('cb'),cl=(v,a,b)=>Math.min(Math.max(v,a),b);
function draw(){const s=cb.style,k=ci.naturalWidth/ci.clientWidth;s.left=C.x+'px';s.top=C.y+'px';s.width=C.w+'px';s.height=C.h+'px';
  $('cw').textContent=Math.round(C.w*k)+' × '+Math.round(C.h*k)+' px'}
function initBox(){const W=ci.clientWidth,H=ci.clientHeight;let w=W*.8,h=H*.8;
  if(ratio){if(w/h>ratio)w=h*ratio;else h=w/ratio}C={x:(W-w)/2,y:(H-h)/2,w:w,h:h};draw()}
bindDrop(f=>{if(!check(f,0))return;F=f;
  ci.onload=()=>{FV='edit';view('edit');initBox()};ci.onerror=()=>fail('This image format is not supported');
  if(ci.src)URL.revokeObjectURL(ci.src);ci.src=URL.createObjectURL(f)});
$('ratios').onclick=e=>{const b=e.target.closest('button');if(!b)return;ratio=+b.dataset.r;
  document.querySelectorAll('#ratios button').forEach(x=>x.classList.toggle('on',x==b));initBox()};
addEventListener('resize',()=>{if(F&&$('edit').style.display=='block')initBox()});
cb.onpointerdown=e=>{e.preventDefault();cb.setPointerCapture(e.pointerId);drag={h:e.target.dataset.h||'m',sx:e.clientX,sy:e.clientY,o:Object.assign({},C)}};
cb.onpointermove=e=>{if(!drag)return;const o=drag.o,h=drag.h,dx=e.clientX-drag.sx,dy=e.clientY-drag.sy,W=ci.clientWidth,H=ci.clientHeight;
  if(h=='m'){C.x=cl(o.x+dx,0,W-o.w);C.y=cl(o.y+dy,0,H-o.h);return draw()}
  const L=h.includes('w'),T=h.includes('n'),ax=L?o.x+o.w:o.x,ay=T?o.y+o.h:o.y;
  let nw=L?ax-cl(o.x+dx,0,ax-24):cl(o.x+o.w+dx,ax+24,W)-ax,nh=T?ay-cl(o.y+dy,0,ay-24):cl(o.y+o.h+dy,ay+24,H)-ay;
  if(ratio){if(nw/nh>ratio)nw=nh*ratio;else nh=nw/ratio}
  const mw=L?ax:W-ax,mh=T?ay:H-ay;
  if(nw>mw){nw=mw;if(ratio)nh=nw/ratio}if(nh>mh){nh=mh;if(ratio)nw=nh*ratio}
  C={x:L?ax-nw:ax,y:T?ay-nh:ay,w:nw,h:nh};draw()};
cb.onpointerup=cb.onpointercancel=()=>{drag=null};
$('go').onclick=()=>{if(busy)return;$('errm').style.display='none';
  if(!tok)return fail('Please complete the verification below first');
  const k=ci.naturalWidth/ci.clientWidth,N=v=>Math.round(v*k),l=N(C.x),t=N(C.y),fd=new FormData();
  fd.append('file',F);fd.append('left',l);fd.append('top',t);
  fd.append('width',Math.max(1,Math.min(N(C.w),ci.naturalWidth-l)));fd.append('height',Math.max(1,Math.min(N(C.h),ci.naturalHeight-t)));
  fd.append('format',$('fmt').value);$('pv').src=ci.src;
  send('/tools/api/crop',fd,'Cropping your image…',x=>{const ty=(x.response.type.split('/')[1])||'png';
    showResult(x.response,base(F)+'-cropped.'+(ty=='jpeg'?'jpg':ty))})};
`,
  'qr-code-generator': String.raw`
FV='edit';
const G=matchMedia('(prefers-reduced-motion: reduce)').matches?null:window.gsap,cv=$('qr'),stg=$('stage'),go=$('go'),ST={mod:'round',eye:'round'},P={p:0},
  MS={sq:[0,1],round:[.32,1],dot:[.5,.9]},ES={sq:[0,0,0],round:[.3,.22,.28],circle:[.5,.5,.5]},
  v=id=>$(id).value.trim(),esc=s=>s.replace(/([\\;,:"])/g,'\\$1'),
  lum=h=>{const n=parseInt(h.slice(1),16);return(.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255},
  rgb=(h,k,o)=>{const n=parseInt(h.slice(1),16);o[k+'r']=n>>16;o[k+'g']=n>>8&255;o[k+'b']=n&255;return o},
  col=(s,k)=>'rgb('+[s[k+'r'],s[k+'g'],s[k+'b']].map(Math.round)+')',
  back=x=>{const y=x-1;return 1+2.7*y*y*y+1.7*y*y},cl=x=>Math.min(1,Math.max(0,x));
let T='link',M=null,N=null,LOGO=null,last='',tmr,RT,L;
$('url').value='https://seotize.net';

function value(){switch(T){
  case'link':{const u=v('url');return u?(/^[a-z][a-z0-9+.-]*:/i.test(u)?u:'https://'+u):''}
  case'text':return v('txt');
  case'wifi':{const s=v('ssid'),m=$('sec').value;return s?'WIFI:T:'+m+';S:'+esc(s)+';P:'+(m=='nopass'?'':esc(v('pass')))+';'+($('hid').checked?'H:true;':'')+';':''}
  case'email':{const a=v('mail');if(!a)return'';
    const q=[['subject',v('subj')],['body',v('msg')]].filter(p=>p[1]).map(p=>p[0]+'='+encodeURIComponent(p[1])).join('&');return'mailto:'+a+(q?'?'+q:'')}
  case'phone':{const n=v('tel').replace(/[^\d+]/g,'');return!n?'':$('act').value=='sms'?'SMSTO:'+n+':'+v('sms'):'tel:'+n}
  case'vcard':{const f=v('fn'),l=v('ln');if(!f&&!l&&!v('vtel')&&!v('vmail'))return'';
    return['BEGIN:VCARD','VERSION:3.0','N:'+l+';'+f,'FN:'+(f+' '+l).trim(),v('org')&&'ORG:'+v('org'),v('vtel')&&'TEL:'+v('vtel'),
      v('vmail')&&'EMAIL:'+v('vmail'),v('web')&&'URL:'+v('web'),'END:VCARD'].filter(Boolean).join('\n')}}}

// Numeric style state, so GSAP can morph colors and shapes
function target(solid){const g=$('grad').checked,m=MS[ST.mod],e=ES[ST.eye],o={ba:$('tr').checked&&!solid?0:1,mr:m[0],ms:m[1],e0:e[0],e1:e[1],e2:e[2]};
  rgb($('fg').value,'a',o);rgb(g?$('fg2').value:$('fg').value,'b',o);return rgb($('bgc').value,'c',o)}

// p 0..1: modules ripple out from the center with a small overshoot
function paint(c,S,p,s,Q){
  const x=c.getContext('2d'),n=Q.getModuleCount(),pd=S*+$('pad').value,u=(S-2*pd)/n,m=(n-1)/2,D=m*1.4143,
    rr=(a,b,w,h,r)=>x.roundRect?x.roundRect(a,b,w,h,Math.max(0,r)):x.rect(a,b,w,h),lw=LOGO?(Math.round(n*.24)|1):0,lo=(n-lw)/2;
  c.width=c.height=S;
  if(s.ba>.01){x.globalAlpha=s.ba;x.fillStyle=col(s,'c');x.fillRect(0,0,S,S);x.globalAlpha=1}
  const g=x.createLinearGradient(pd,pd,S-pd,S-pd);g.addColorStop(0,col(s,'a'));g.addColorStop(1,col(s,'b'));x.fillStyle=g;x.beginPath();
  for(let r=0;r<n;r++)for(let k=0;k<n;k++){
    if(!Q.isDark(r,k)||(r<7&&k<7)||(r<7&&k>n-8)||(r>n-8&&k<7)||(lw&&r>=lo&&r<lo+lw&&k>=lo&&k<lo+lw))continue;
    const t=cl((p-Math.hypot(r-m,k-m)/D*.55)/.45);if(!t)continue;
    const w=u*s.ms*back(t)+(s.mr<.05?.5:0),o=(u-w)/2;rr(pd+k*u+o,pd+r*u+o,w,w,w*s.mr)}
  x.fill();
  const e=back(cl(p*2.2));
  [[0,0],[0,n-7],[n-7,0]].forEach(([r,k])=>{const z=7*u*e,o=pd+(k+3.5)*u-z/2,q=pd+(r+3.5)*u-z/2,h=z/7;
    x.beginPath();rr(o,q,z,z,z*s.e0);rr(o+h,q+h,z-2*h,z-2*h,(z-2*h)*s.e1);x.fill('evenodd');
    x.beginPath();rr(o+2*h,q+2*h,3*h,3*h,3*h*s.e2);x.fill()});
  if(lw&&p>.55){const z=lw*u*back(cl((p-.55)/.45)),o=pd+lo*u+(lw*u-z)/2,k=z*.76/Math.max(LOGO.width,LOGO.height),w=LOGO.width*k,h=LOGO.height*k;
    x.fillStyle=s.ba>.5?col(s,'c'):'#fff';x.beginPath();rr(o,o,z,z,z*.22);x.fill();x.drawImage(LOGO,o+(z-w)/2,o+(z-h)/2,w,h)}}
const draw=()=>M&&paint(cv,640,P.p,L,M);

function warn(m){const w=$('warn');w.innerHTML=m?'<i class="ri-error-warning-line"></i>'+m:'';w.style.display=m?'flex':'none'}
function restyle(){const t=target();G?G.to(L,{...t,duration:.6,ease:'power3.inOut',overwrite:'auto',onUpdate:draw}):(Object.assign(L,t),draw());
  if(N)warn(Math.max(lum($('fg').value),$('grad').checked?lum($('fg2').value):0)>($('tr').checked?1:lum($('bgc').value))-.4?'Low contrast — some phones may not scan this.':'')}
// Old code folds into the center, the new one ripples out
function swap(next){RT&&RT.kill();const done=()=>{M=next;stg.classList.toggle('empty',!M);M||cv.getContext('2d').clearRect(0,0,640,640)};
  if(!G){done();P.p=1;return draw()}
  RT=G.timeline();M&&P.p>.05&&RT.to(P,{p:0,duration:.25,ease:'power2.in',onUpdate:draw});
  RT.add(done);next&&RT.fromTo(P,{p:0},{p:1,duration:1,ease:'power1.out',onUpdate:draw})}
function update(){
  ['fg','fg2','bgc'].forEach(i=>$(i+'v').textContent=$(i).value);
  $('fg2').closest('label').classList.toggle('off',!$('grad').checked);$('bgc').closest('label').classList.toggle('off',$('tr').checked);
  stg.classList.toggle('tr',$('tr').checked);
  if(!window.qrcode)return;
  const s=value(),key=s+'|'+$('lvl').value+'|'+!!LOGO;
  if(key==last)return restyle();
  last=key;N=null;go.disabled=true;warn();
  if(!s){$('meta').textContent='Start typing to create your QR code';return swap(null)}
  try{const q=qrcode(0,$('lvl').value);q.addData(s);q.make();N=q}catch(e){return warn('Too much content for one QR code — shorten it or lower the error correction.')}
  const n=N.getModuleCount();$('meta').textContent='Version '+(n-17)/4+' · '+n+' × '+n+' · '+s.length+' chars';go.disabled=false;restyle();swap(N)}


$('types').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.t==T)return;T=b.dataset.t;pick($('types'),b);
  document.querySelectorAll('.grp').forEach(g=>g.classList.toggle('on',g.dataset.t==T));
  G&&G.fromTo('.grp.on>*',{y:14,opacity:0},{y:0,opacity:1,duration:.45,stagger:.05,ease:'power3.out',clearProps:'transform,opacity'});update()};
document.querySelectorAll('.chips').forEach(c=>c.onclick=e=>{const b=e.target.closest('button');if(!b)return;ST[c.dataset.k]=b.dataset.v;pick(c,b);update()});
$('sws').onclick=e=>{const b=e.target.closest('.sw');if(!b)return;const c=b.dataset.c.split(',');
  $('fg').value=c[0];$('fg2').value=c[1];$('grad').checked=c[0]!=c[1];pick($('sws'),b);update()};
$('edit').addEventListener('input',e=>{if(e.target.id=='logo')return;clearTimeout(tmr);tmr=setTimeout(update,e.target.closest('.grp')?160:0)});
$('logo').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{LOGO=await createImageBitmap(f)}catch(x){return fail('This logo image is not supported')}
  $('lvl').value='H';$('lname').textContent=f.name;$('lrm').hidden=false;update()};
$('lrm').onclick=()=>{LOGO=null;$('logo').value='';$('lname').textContent='Add your logo';$('lrm').hidden=true;update()};
go.onclick=()=>{if(busy||!N)return;$('errm').style.display='none';
  if(!tok)return fail('Please complete the verification above first');
  const fmt=$('fmt').value,c=document.createElement('canvas');paint(c,+$('size').value,1,target(fmt=='jpeg'),N);
  const d=c.toDataURL('image/png');$('pv').src=d;
  send('/tools/api/qr?format='+fmt,d,'Rendering your QR code…',x=>showResult(x.response,'qr-code.'+(fmt=='jpeg'?'jpg':fmt)))};
$('again').onclick=()=>{view('edit');glideAll()};

L=target();glideAll();document.fonts&&document.fonts.ready.then(glideAll);addEventListener('resize',()=>glideAll());
G&&G.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}})
  .fromTo('.seg',{y:20,opacity:0},{y:0,opacity:1,duration:.6})
  .fromTo('.qcard',{y:30,opacity:0},{y:0,opacity:1,duration:.7,stagger:.1},'-=.4')
  .fromTo(stg,{y:30,opacity:0},{y:0,opacity:1,duration:.8},'-=.7');
G&&G.to('.qph i',{scale:1.08,opacity:.55,duration:1.4,ease:'sine.inOut',yoyo:true,repeat:-1});
document.head.appendChild(Object.assign(document.createElement('script'),{
  src:'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',async:true,
  onload:()=>{qrcode.stringToBytesFuncs&&(qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']);update()},
  onerror:()=>fail('Could not load the QR engine, please refresh the page')}));
update();
`,
  'favicon-generator': String.raw`
let IMG,KEY,SH=.22,tmr;const fv=$('fv'),v=id=>$(id).value.trim(),E=new TextEncoder(),
  png=c=>new Promise(r=>c.toBlob(b=>b.arrayBuffer().then(a=>r(new Uint8Array(a))),'image/png')),
  CRC=[...Array(256)].map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),
  crc=d=>{let c=-1;for(const b of d)c=CRC[(c^b)&255]^c>>>8;return(c^-1)>>>0},
  tags=th=>['<link rel="icon" href="/favicon.ico" sizes="any">','<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">','<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">','<meta name="theme-color" content="'+th+'">'].join('\n');

// One icon at size S: shape clip, background, padded image
function icon(S){const c=document.createElement('canvas'),x=c.getContext('2d'),p=S*$('fpad').value/100,
    I=$('ftr').checked?keyed():IMG,W=I.naturalWidth||I.width||512,H=I.naturalHeight||I.height||512,k=Math.min((S-2*p)/W,(S-2*p)/H);
  c.width=c.height=S;x.beginPath();x.roundRect?x.roundRect(0,0,S,S,S*SH):x.rect(0,0,S,S);x.clip();
  if(!$('ftr').checked){x.fillStyle=$('fbg').value;x.fillRect(0,0,S,S)}
  x.imageSmoothingQuality='high';x.drawImage(I,(S-W*k)/2,(S-H*k)/2,W*k,H*k);return c}

// Transparent mode also removes the image's own background: flood-fill from the edges, keyed on the corner color
function keyed(){if(KEY)return KEY;const W=IMG.naturalWidth||512,H=IMG.naturalHeight||512,s=Math.min(1,1024/Math.max(W,H)),c=document.createElement('canvas'),
    w=c.width=Math.round(W*s),h=c.height=Math.round(H*s),x=c.getContext('2d');x.drawImage(IMG,0,0,w,h);
  const im=x.getImageData(0,0,w,h),d=im.data,r=d[0],g=d[1],b=d[2],seen=new Uint8Array(w*h),st=[];
  for(let i=0;i<w;i++)st.push(i,i+(h-1)*w);for(let j=0;j<h;j++)st.push(j*w,j*w+w-1);
  while(st.length){const q=st.pop();if(seen[q])continue;seen[q]=1;const o=q*4;
    if(d[o+3]<10||Math.abs(d[o]-r)+Math.abs(d[o+1]-g)+Math.abs(d[o+2]-b)<60){d[o+3]=0;const X=q%w;
      X>0&&st.push(q-1);X<w-1&&st.push(q+1);q>=w&&st.push(q-w);q<w*(h-1)&&st.push(q+w)}}
  x.putImageData(im,0,0);return KEY=c}

// favicon.ico holding 16/32/48 PNGs
function ico(L){const h=new DataView(new ArrayBuffer(6+16*L.length));let o=6+16*L.length;h.setUint16(2,1,1);h.setUint16(4,L.length,1);
  L.forEach(([s,d],i)=>{const e=6+16*i;h.setUint8(e,s);h.setUint8(e+1,s);h.setUint16(e+4,1,1);h.setUint16(e+6,32,1);h.setUint32(e+8,d.length,1);h.setUint32(e+12,o,1);o+=d.length});
  return new Blob([h,...L.map(x=>x[1])]).arrayBuffer().then(a=>new Uint8Array(a))}

// Minimal store-only zip
function zip(F){const P=[],C=[];let o=0;
  F.forEach(([n,d])=>{const nm=E.encode(n),c=crc(d),l=new DataView(new ArrayBuffer(30)),z=new DataView(new ArrayBuffer(46));
    l.setUint32(0,0x04034b50,1);l.setUint16(4,20,1);l.setUint16(12,33,1);l.setUint32(14,c,1);l.setUint32(18,d.length,1);l.setUint32(22,d.length,1);l.setUint16(26,nm.length,1);
    z.setUint32(0,0x02014b50,1);z.setUint16(4,20,1);z.setUint16(6,20,1);z.setUint16(14,33,1);z.setUint32(16,c,1);z.setUint32(20,d.length,1);z.setUint32(24,d.length,1);z.setUint16(28,nm.length,1);z.setUint32(42,o,1);
    P.push(l,nm,d);C.push(z,nm);o+=30+nm.length+d.length});
  const s=C.reduce((a,b)=>a+b.byteLength,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,1);e.setUint16(8,F.length,1);e.setUint16(10,F.length,1);e.setUint32(12,s,1);e.setUint32(16,o,1);
  return new Blob([...P,...C,e],{type:'application/zip'})}

function render(){if(!IMG)return;
  $('padv').textContent=$('fpad').value+'%';$('fbgv').textContent=$('fbg').value;$('fthv').textContent=$('fth').value;$('tname').textContent=v('fname')||'My Website';
  $('fbg').closest('label').classList.toggle('off',$('ftr').checked);$('fst').classList.toggle('tr',$('ftr').checked);
  const x=fv.getContext('2d');x.clearRect(0,0,512,512);x.drawImage(icon(512),0,0);$('t16').src=icon(32).toDataURL();
  $('fsz').innerHTML=[16,32,48,180].map(s=>'<figure><img alt="" src="'+icon(s).toDataURL()+'" style="width:'+Math.min(s,56)+'px"><figcaption>'+s+'</figcaption></figure>').join('')}

bindDrop(f=>{if(!check(f,0))return;const i=new Image();
  i.onload=()=>{IMG=i;KEY=null;FV='edit';view('edit');glideAll();render();
    A&&A.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}})
      .fromTo('#edit .qside>*',{y:24,opacity:0},{y:0,opacity:1,duration:.6,stagger:.08})
      .fromTo('#fst',{scale:.85,rotate:-6,opacity:0},{scale:1,rotate:0,opacity:1,duration:.8,ease:'back.out(1.7)'},.1)
      .fromTo('#fsz figure',{y:16,opacity:0},{y:0,opacity:1,duration:.45,stagger:.07},'-=.4')};
  i.onerror=()=>fail('This image format is not supported');i.src=URL.createObjectURL(f)});
document.querySelectorAll('.chips').forEach(c=>c.onclick=e=>{const b=e.target.closest('button');if(!b)return;SH=+b.dataset.v;pick(c,b);render();
  A&&A.fromTo('#fv',{scale:.92},{scale:1,duration:.6,ease:'elastic.out(1,.5)'})});
$('edit').addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(render,30)});
$('swap').onclick=()=>$('file').click();
$('go').onclick=async()=>{if(busy||!IMG)return;$('errm').style.display='none';
  if(!tok)return fail('Please complete the verification first');
  const th=$('fth').value,name=v('fname')||'My Website',[a,b,c]=await Promise.all([16,32,48].map(async s=>[s,await png(icon(s))]));
  const F=[['favicon.ico',await ico([a,b,c])],['favicon-16x16.png',a[1]],['favicon-32x32.png',b[1]],['apple-touch-icon.png',await png(icon(180))],
    ['android-chrome-192x192.png',await png(icon(192))],['android-chrome-512x512.png',await png(icon(512))],
    ['site.webmanifest',E.encode(JSON.stringify({name:name,short_name:name,icons:[192,512].map(s=>({src:'/android-chrome-'+s+'x'+s+'.png',sizes:s+'x'+s,type:'image/png'})),
      theme_color:th,background_color:$('ftr').checked?'#ffffff':$('fbg').value,display:'standalone'},null,2))],['favicon-tags.html',E.encode(tags(th))]];
  $('pv').src=fv.toDataURL();
  send('/tools/api/favicon',zip(F),'Packing your icons…',x=>{if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(x.response);
    $('dl').href=url;$('dl').download='favicon.zip';$('code').textContent=tags(th);$('r').src=fv.toDataURL();view('res');busy=0;
    A&&A.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}})
      .fromTo('#r',{scale:.7,rotate:-10,opacity:0},{scale:1,rotate:0,opacity:1,duration:.8,ease:'back.out(1.8)'})
      .fromTo('#res>:not(#r)',{y:16,opacity:0},{y:0,opacity:1,duration:.45,stagger:.07},'-=.4')})};
$('copy').onclick=()=>navigator.clipboard.writeText($('code').textContent).then(()=>{const b=$('copy'),h=b.innerHTML;b.innerHTML='<i class="ri-check-line"></i>Copied';setTimeout(()=>b.innerHTML=h,1500)});
$('again').onclick=()=>{view('edit');glideAll()};
addEventListener('resize',()=>glideAll());
`
};

// ---------- Shared layout (identical to seotize.net/index.html) ----------

const LOGO = `<a href="/" class="logo" aria-label="Seotize home"><svg viewBox="0 0 32 32" aria-hidden="true"><path class="logo-bg" d="M16 0C28.5 0 32 3.5 32 16S28.5 32 16 32 0 28.5 0 16 3.5 0 16 0z"/><path class="logo-base" d="M7 25.5h18"/><path class="logo-line" d="M7 21.5l5.2-6 4 3.2L24 10"/><path class="logo-flow" d="M7 21.5l5.2-6 4 3.2L24 10"/><path class="logo-head" d="M18.6 10H24v5.4"/></svg><span>Seotize<i class="logo-dot"></i></span></a>`;

const HEADER = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="seo-g" x1="7" y1="22" x2="24" y2="10" gradientUnits="userSpaceOnUse"><stop stop-color="#818cf8"/><stop offset="1" stop-color="#22d3ee"/></linearGradient><linearGradient id="seo-gd" x1="7" y1="22" x2="24" y2="10" gradientUnits="userSpaceOnUse"><stop stop-color="#4f46e5"/><stop offset="1" stop-color="#0891b2"/></linearGradient></defs></svg>
<header class="topnav" id="topnav">
  <div class="nav-inner">
    ${LOGO}
    <nav aria-label="Main"><ul class="nav-links">
      <li><a href="/" data-key="home">Home</a></li><li><a href="/#features" data-key="features">Features</a></li><li><a href="/#pricing" data-key="pricing">Pricing</a></li><li><a href="/tools" data-key="tools" class="active">Tools <span class="new-chip">FREE</span></a></li><li><a href="/blogs" data-key="blog">Blog</a></li>
    </ul></nav>
    <div class="nav-actions">
      <button class="icon-btn" onclick="toggleTheme()" aria-label="Toggle dark mode"><i id="themeIcon" class="ri-moon-line"></i></button>
      <a href="/connect" class="btn btn-primary nav-cta"><span>Get Started</span><i class="ri-arrow-right-line"></i></a>
    </div>
  </div>
</header>`;

const MNAV = `<nav class="mobile-nav" aria-label="Mobile">
  <div class="mobile-items"><span class="mobile-pill"></span>
    <a href="/" class="mobile-item" data-key="home"><i class="ri-home-5-line"></i><span>Home</span></a><a href="/tools" class="mobile-item active" data-key="tools"><i class="ri-tools-line"></i><span>Tools</span></a><a href="/#pricing" class="mobile-item" data-key="pricing"><i class="ri-price-tag-3-line"></i><span>Pricing</span></a><a href="/blogs" class="mobile-item" data-key="blog"><i class="ri-article-line"></i><span>Blog</span></a><a href="/connect" class="mobile-item" data-key="connect"><i class="ri-user-star-line"></i><span>Connect</span></a>
  </div>
</nav>`;

const FOOTER = `<footer class="footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        ${LOGO}
        <p>Real people, real rankings. Human engagement, AI content and a global CDN &mdash; in one platform.</p>
      </div>
      <div><h4>Product</h4><ul>
        <li><a href="/#features">Features</a></li><li><a href="/#pricing">Pricing</a></li><li><a href="/tools">Free SEO Tools</a></li>${TOOLS.map(t => `<li><a href="/tools/${t.slug}">${t.h.join(' ')}</a></li>`).join('')}<li><a href="/connect">Get Started</a></li>
      </ul></div>
      <div><h4>Company</h4><ul>
        <li><a href="/about-us">About Us</a></li><li><a href="/contact-us">Contact Us</a></li><li><a href="/partner/">Become a Partner</a></li>
      </ul></div>
      <div><h4>Resources</h4><ul>
        <li><a href="/blogs">Blog</a></li><li><a href="/terms-of-service">Terms of Service</a></li><li><a href="/terms-of-service#privacy">Privacy Policy</a></li>
      </ul></div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2026 SEOTIZE. All rights reserved.</p>
      <div class="social-links">
      <a href="mailto:support@seotize.net" aria-label="Email"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#2563EB" d="M12 12.713.015 3h23.97L12 12.713ZM6.575 10.89.001 5.562V18.06l6.574-7.17Zm10.85 0 6.575 7.17V5.561l-6.575 5.329Zm-1.557 1.262L12 15.29l-3.868-3.138L0 21h24l-8.11-8.847Z"/></svg></a>
      <a href="https://t.me/seotize" aria-label="Telegram" target="_blank" rel="noopener"><svg width="27" height="27" viewBox="0 0 24 24" aria-hidden="true"><path fill="#29B6F6" d="M19,24l-14,0c-2.761,0 -5,-2.239 -5,-5l0,-14c0,-2.761 2.239,-5 5,-5l14,0c2.762,0 5,2.239 5,5l0,14c0,2.761 -2.238,5 -5,5Zm-2.744,-5.148c0.215,0.153 0.491,0.191 0.738,0.097c0.246,-0.093 0.428,-0.304 0.483,-0.56c0.579,-2.722 1.985,-9.614 2.512,-12.09c0.039,-0.187 -0.027,-0.381 -0.173,-0.506c-0.147,-0.124 -0.351,-0.16 -0.532,-0.093c-2.795,1.034 -11.404,4.264 -14.923,5.567c-0.223,0.082 -0.368,0.297 -0.361,0.533c0.008,0.235 0.167,0.44 0.395,0.509c1.578,0.471 3.65,1.128 3.65,1.128c0,0 0.967,2.924 1.472,4.41c0.063,0.187 0.21,0.334 0.402,0.384c0.193,0.05 0.397,-0.002 0.541,-0.138c0.811,-0.765 2.064,-1.948 2.064,-1.948c0,0 2.381,1.746 3.732,2.707Zm-7.34,-5.784l1.119,3.692l0.249,-2.338c0,0 4.324,-3.9 6.79,-6.124c0.072,-0.065 0.082,-0.174 0.022,-0.251c-0.06,-0.077 -0.169,-0.095 -0.251,-0.043c-2.857,1.825 -7.929,5.064 -7.929,5.064Z"/></svg></a>
      <a href="https://instagram.com/seotize" aria-label="Instagram" target="_blank" rel="noopener"><svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="igGradFooter" x1="0" y1="24" x2="24" y2="0"><stop offset="0" stop-color="#FEE411"/><stop offset=".3" stop-color="#FB5133"/><stop offset=".65" stop-color="#C6229D"/><stop offset="1" stop-color="#5E22B7"/></linearGradient></defs><path fill="url(#igGradFooter)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg></a>
      <a href="https://x.com/seotize" aria-label="X (Twitter)" target="_blank" rel="noopener"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.3 10.9 19 4.5h-1.9l-4.9 5.6-4-5.6H3l6 8.6-6 6.9h1.9l5.2-6 4.3 6H21l-6.2-8.7Zm-1.8 2.1-.6-.8-4.8-6.8h2.1l3.9 5.5.6.8 5.1 7.2h-2.1l-4.2-5.9Z"/></svg></a>
      <a href="https://signal.me/#u/seotize" aria-label="Signal" target="_blank" rel="noopener"><svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path fill="#3A76F0" d="M12 2a10 10 0 0 0-8.7 15.03L2 22l5.17-1.3A10 10 0 1 0 12 2Z"/></svg></a>
      </div>
    </div>
  </div>
</footer>`;

// Tool-only styles; everything else comes from /assets/site.css
const CSS = String.raw`
.tools-page{padding-top:calc(var(--nav-h,64px) + 1rem);overflow-x:clip}
.tools-page .section-head h1{font-family:Outfit,sans-serif;font-size:clamp(2rem,5vw,3.25rem);font-weight:800;line-height:1.1;letter-spacing:-.02em;margin:.9rem 0 .75rem}
.crumb{display:flex;align-items:center;justify-content:center;gap:.25rem;font-size:.85rem;color:var(--text-light,#64748b);margin-bottom:1rem}
.crumb a{color:var(--primary,#2563eb);text-decoration:none;font-weight:600}
.tool-box{max-width:820px;margin:0 auto;padding:clamp(.85rem,3vw,1.75rem);min-width:0}
.tool-box.xl{max-width:1120px}
.view{display:none}
.drop{display:block;border:2px dashed var(--border,#e2e8f0);border-radius:18px;padding:clamp(2.5rem,7vw,3.75rem) 1rem;text-align:center;cursor:pointer;transition:.25s}
.drop:hover,.drop.on{border-color:var(--primary,#2563eb);background:rgba(99,102,241,.07)}
.dicon{width:64px;height:64px;margin:0 auto 1rem;border-radius:18px;display:grid;place-items:center;font-size:1.9rem;color:#fff;background:linear-gradient(135deg,#6366f1,#06b6d4);box-shadow:0 12px 28px rgba(99,102,241,.3)}
.drop b{display:block;font-size:1.1rem;margin-bottom:.35rem}.drop small{color:var(--text-light,#64748b)}
.tsw{display:flex;justify-content:center;margin-top:1rem;min-height:65px}
#ts{width:100%;max-width:400px}
.opts{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:1rem;margin-top:1rem}
.opts label{flex:1 1 150px;min-width:0;max-width:280px;display:flex;flex-direction:column;gap:.4rem;font-size:.85rem;font-weight:600;color:var(--text-light,#64748b);text-align:left}
.opts select{padding:.7rem .8rem;border-radius:12px;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);color:inherit;font:500 .9rem Inter,sans-serif;outline:none}
.opts select:focus{border-color:var(--primary,#2563eb)}
.opts input[type=range]{accent-color:var(--primary,#2563eb);height:40px;width:100%}
.opts b{color:var(--primary,#2563eb)}
.dim{font:600 .85rem 'JetBrains Mono',monospace;color:var(--primary,#2563eb);background:rgba(99,102,241,.1);padding:.75rem 1rem;border-radius:12px}
.prow{display:flex;justify-content:space-between;font-size:.9rem;color:var(--text-light,#64748b);margin-bottom:.6rem}.prow b{color:inherit}
.bar{height:12px;border-radius:99px;background:var(--border,#e2e8f0);overflow:hidden}
.fill{height:100%;width:0;border-radius:99px;transition:width .3s;position:relative;background:linear-gradient(90deg,#6366f1,#22d3ee)}
.fill:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);animation:sh 1.2s infinite}
@keyframes sh{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.steps{display:flex;gap:.5rem;margin-top:1rem}
.st{flex:1;min-width:0;font-size:.75rem;font-weight:600;text-align:center;padding:.55rem .35rem;border-radius:10px;border:1px solid var(--border,#e2e8f0);color:var(--text-light,#64748b);transition:.3s}
.st.act{border-color:#6366f1;color:#6366f1;background:rgba(99,102,241,.1)}.st.ok{border-color:#059669;color:#059669}
.thumb{margin-top:1.25rem;border-radius:14px;overflow:hidden;position:relative;display:flex;justify-content:center;background:rgba(127,127,127,.08)}
.thumb img{max-height:280px;max-width:100%;filter:saturate(.6) brightness(.8)}
.scan{position:absolute;left:0;right:0;height:3px;background:#22d3ee;box-shadow:0 0 20px #22d3ee;animation:sc 1.6s ease-in-out infinite alternate}
@keyframes sc{from{top:0}to{top:calc(100% - 3px)}}
#res,#edit{text-align:center}
.checker{background:repeating-conic-gradient(rgba(127,127,127,.18) 0 25%,transparent 0 50%) 0 0/20px 20px}
#r,.prev{display:block;margin:0 auto;max-width:100%;border-radius:14px;border:1px solid var(--border,#e2e8f0)}
#r{max-height:62vh}.prev{max-height:45vh}
.wide{display:flex;width:100%;justify-content:center;margin-top:1.25rem}
.errm{display:none;margin-top:1rem;padding:.8rem 1rem;border-radius:12px;background:rgba(220,38,38,.08);border:1px solid rgba(220,38,38,.35);color:#dc2626;font-size:.9rem;text-align:center}
.est{display:flex;justify-content:center;gap:.75rem;margin-top:1rem}
.est span,.stats div{flex:1 1 0;max-width:220px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:.65rem .5rem;border-radius:12px;border:1px solid var(--border,#e2e8f0);font-size:.75rem;color:var(--text-light,#64748b)}
.est b,.stats b{font:600 1rem 'JetBrains Mono',monospace;color:var(--text,inherit)}
.stats{display:flex;justify-content:center;gap:.75rem;margin-top:1.25rem}
.good,.bad{display:block;font-style:normal;font-weight:800;font-size:.85rem;color:#059669}.bad{color:#dc2626}
.ratios{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin-bottom:1rem}
.ratios button{padding:.5rem 1rem;border-radius:10px;border:1px solid var(--border,#e2e8f0);background:transparent;color:inherit;font:600 .85rem Inter,sans-serif;cursor:pointer;transition:.2s}
.ratios button.on{background:var(--primary,#2563eb);border-color:var(--primary,#2563eb);color:#fff}
.stage{position:relative;display:inline-block;max-width:100%;overflow:hidden;border-radius:12px;touch-action:none;user-select:none;-webkit-user-select:none;line-height:0}
.stage img{display:block;max-width:100%;max-height:60vh;pointer-events:none}
.cbox{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move;touch-action:none;
background:linear-gradient(90deg,transparent calc(33.33% - 1px),rgba(255,255,255,.45) 0 calc(33.33% + 1px),transparent 0 calc(66.66% - 1px),rgba(255,255,255,.45) 0 calc(66.66% + 1px),transparent 0),linear-gradient(transparent calc(33.33% - 1px),rgba(255,255,255,.45) 0 calc(33.33% + 1px),transparent 0 calc(66.66% - 1px),rgba(255,255,255,.45) 0 calc(66.66% + 1px),transparent 0)}
.cbox i{position:absolute;width:18px;height:18px;background:#fff;border:3px solid #6366f1;border-radius:50%}
.cbox [data-h=nw]{left:-2px;top:-2px;cursor:nwse-resize}.cbox [data-h=ne]{right:-2px;top:-2px;cursor:nesw-resize}
.cbox [data-h=sw]{left:-2px;bottom:-2px;cursor:nesw-resize}.cbox [data-h=se]{right:-2px;bottom:-2px;cursor:nwse-resize}

/* ---- Guide and FAQ ---- */
.tguide{max-width:1120px}
.guide{display:grid;grid-template-columns:1fr 1.3fr;gap:clamp(2rem,5vw,4rem);margin-bottom:4.5rem}
.guide h2,.guide .prose h2{font-family:var(--font-display);font-size:1.6rem;font-weight:700;letter-spacing:-.02em;line-height:1.2;margin:0 0 1.2rem}
.howto{list-style:none;counter-reset:s;display:grid;gap:1.1rem}
.howto li{counter-increment:s;display:flex;gap:.9rem;color:var(--text-2);line-height:1.6}
.howto li::before{content:counter(s);flex:none;width:30px;height:30px;display:grid;place-items:center;border-radius:10px;background:var(--glow);color:var(--primary-ink);font-weight:700;font-size:.9rem}
@media(max-width:820px){.guide{grid-template-columns:1fr;margin-bottom:3rem}}

/* ---- QR card preview (tools grid) ---- */
.tool-preview:has(.qr-mini,.fav-mini){position:relative;overflow:hidden}
.qr-mini{position:absolute;inset:0;color:#334155;background:radial-gradient(circle at 50% 50%,rgba(99,102,241,.14),transparent 65%)}
body.dark .qr-mini{color:#cbd5e1}
.qr-mini svg{display:block;width:100%;height:100%}
.qr-mini .qt{fill:#fff;filter:drop-shadow(0 6px 12px rgba(15,23,42,.25))}
.qr-mini .qm{fill:#0f172a}.qr-mini .qf{fill:none;stroke:#0f172a;stroke-width:3.2}
.qr-mini .pb{fill:none;stroke:currentColor;stroke-width:3}.qr-mini .pn{fill:currentColor}
.qr-mini .ps{fill:rgba(99,102,241,.14)}
.qr-mini .pl{fill:#22d3ee;filter:drop-shadow(0 0 3px #22d3ee)}
.qr-mini .ok{fill:#10b981}.qr-mini .rp{fill:none;stroke:#10b981;stroke-width:1.5;opacity:0}.qr-mini .okp{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:20}
.qr-mini .chq rect{fill:#10b981;filter:drop-shadow(0 4px 8px rgba(16,185,129,.45))}.qr-mini .chq text{fill:#fff;font:700 8.5px Inter,sans-serif;text-anchor:middle}

/* ---- QR generator ---- */
.segwrap{display:flex;justify-content:center;overflow-x:auto;scrollbar-width:none;padding:.3rem;margin:-.3rem -.3rem 1.25rem}
.segwrap::-webkit-scrollbar{display:none}
.seg{position:relative;display:inline-flex;gap:.2rem;padding:.3rem;border-radius:14px;background:rgba(127,127,127,.08);min-width:max-content;margin:0 auto}
.seg button{position:relative;z-index:1;display:inline-flex;align-items:center;gap:.4rem;padding:.6rem 1rem;border:0;border-radius:10px;background:none;color:var(--text-light,#64748b);font:600 .86rem Inter,sans-serif;cursor:pointer;transition:color .3s;white-space:nowrap}
.seg button:hover,.seg button.on{color:var(--text,#0f172a)}
.pill,.cbg{position:absolute;top:0;left:0;width:0;height:0;border-radius:10px;background:var(--surface,#fff);box-shadow:0 1px 2px rgba(15,23,42,.08),0 4px 12px -4px rgba(15,23,42,.15)}
body.dark .pill,body.dark .cbg{background:rgba(255,255,255,.1)}
.qgrid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:2rem;align-items:start;text-align:left}
.qside{display:grid;gap:1.5rem;min-width:0}
.qcard{padding:0}
.qh{display:flex;align-items:center;gap:.55rem;margin:0 0 .85rem;font:700 .95rem Outfit,sans-serif}
.qh span{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-size:.72rem;color:var(--primary,#4f46e5);background:rgba(99,102,241,.12)}
.fl{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.85rem}
.grp{display:none}.grp.on{display:grid}
.fl>label,.fl>.f{display:flex;flex-direction:column;gap:.4rem;font-size:.78rem;font-weight:600;color:var(--text-light,#64748b);min-width:0;transition:opacity .3s}
.fl .w{grid-column:1/-1}
.fl .off{opacity:.4;pointer-events:none}
.qr :is(input:not([type=color]):not([type=checkbox]):not([type=file]):not([type=range]),select,textarea){width:100%;box-sizing:border-box;padding:.7rem .85rem;border-radius:10px;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);color:inherit;font:500 .9rem Inter,sans-serif;outline:none;transition:border-color .2s,box-shadow .2s}
.qr :is(input,select,textarea):focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.15)}
.qr textarea{resize:vertical;min-height:84px}
.cpick{display:flex;align-items:center;gap:.6rem;padding:.3rem .7rem .3rem .3rem;border:1px solid var(--border,#e2e8f0);border-radius:10px;background:var(--surface,#fff)}
.cpick input{width:32px;height:32px;padding:0;border:0;border-radius:7px;background:none;cursor:pointer;flex:none}
.cpick input::-webkit-color-swatch-wrapper{padding:0}.cpick input::-webkit-color-swatch{border:0;border-radius:7px}.cpick input::-moz-color-swatch{border:0;border-radius:7px}
.cpick em{font:600 .78rem 'JetBrains Mono',monospace;font-style:normal;text-transform:uppercase;color:var(--text,inherit)}
.tg{display:inline-flex;align-items:center;gap:.55rem;cursor:pointer;font-size:.84rem;font-weight:600;color:var(--text-light,#64748b);user-select:none}
.fl>.tg{flex-direction:row;align-self:end;min-height:44px}
.tg input{position:absolute;opacity:0;pointer-events:none}
.tg i{position:relative;flex:none;width:38px;height:22px;border-radius:99px;background:var(--border,#e2e8f0);transition:background .3s}
.tg i:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .35s cubic-bezier(.34,1.6,.64,1)}
.tg input:checked+i{background:#6366f1}
.tg input:checked+i:after{transform:translateX(16px)}
.tgs{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;align-self:end;min-height:44px}
.sws{position:relative;display:flex;flex-wrap:wrap;gap:.7rem;margin-bottom:1rem;padding:4px}
.sw{position:relative;z-index:1;width:30px;height:30px;border:0;border-radius:50%;background:var(--sw);cursor:pointer;transition:transform .2s}
.sw:hover{transform:scale(1.1)}
.ring{position:absolute;top:0;left:0;width:0;height:0;border-radius:99px;outline:2px solid #6366f1;outline-offset:3px;pointer-events:none}
.chips{position:relative;display:flex;gap:.2rem;padding:.25rem;border-radius:12px;background:rgba(127,127,127,.08)}
.chips button{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.55rem .3rem;border:0;border-radius:9px;background:none;color:var(--text-light,#64748b);font:600 .72rem Inter,sans-serif;cursor:pointer;transition:color .3s}
.chips button.on{color:var(--text,#0f172a)}
.cbg{border-radius:9px}
.sh{display:block;width:16px;height:16px;background:currentColor;border-radius:var(--r)}
.sh.eye{background:none;border:3.5px solid currentColor;box-sizing:border-box}
.lrow{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem}
.lrow small{font-weight:500;color:var(--text-light,#64748b)}
.lbtn{display:inline-flex;align-items:center;gap:.5rem;max-width:100%;padding:.65rem 1rem;border:1px dashed var(--border,#e2e8f0);border-radius:10px;cursor:pointer;font-weight:600;font-size:.84rem;color:var(--text-light,#64748b);transition:.2s}
.lbtn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px}
.lbtn:hover{border-color:#6366f1;color:#6366f1}
.lrm{width:36px;height:36px;border-radius:10px;border:1px solid var(--border,#e2e8f0);background:none;color:#dc2626;cursor:pointer;font-size:1.05rem}
.lrm[hidden]{display:none}
.qpreview{position:sticky;top:calc(var(--nav-h,64px) + 1rem);display:flex;flex-direction:column;gap:.75rem;min-width:0}
.qstage{position:relative;aspect-ratio:1;padding:16px;border-radius:20px;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);box-shadow:0 20px 45px -28px rgba(15,23,42,.35)}
.qstage canvas{display:block;width:100%;height:100%;border-radius:8px}
.qstage.tr canvas{background:repeating-conic-gradient(rgba(127,127,127,.15) 0 25%,transparent 0 50%) 0 0/16px 16px}
.qstage.empty{border-style:dashed;box-shadow:none}
.qph{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;padding:2rem;text-align:center;font-size:.85rem;font-weight:500;color:var(--text-light,#64748b)}
.qph i{font-size:3.5rem;line-height:1;opacity:.35}
.qstage.empty .qph{display:flex}
.meta{margin:0;text-align:center;font:500 .74rem 'JetBrains Mono',monospace;color:var(--text-light,#64748b)}
.warn{display:none;align-items:center;gap:.45rem;padding:.6rem .8rem;border-radius:10px;font-size:.8rem;color:#b45309;background:rgba(245,158,11,.1)}
.qpreview .errm{margin:0}.qpreview .tsw{margin:0}.qpreview .wide{margin-top:0}
#go[disabled]{opacity:.45;pointer-events:none}
.qres{max-width:420px;margin:0 auto}
.ghost{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;width:100%;margin-top:.75rem;padding:.8rem 1rem;border-radius:12px;border:1px solid var(--border,#e2e8f0);background:none;color:inherit;font:600 .92rem Inter,sans-serif;cursor:pointer}
.ghost:hover{border-color:#6366f1;color:#6366f1}
/* ---- Favicon generator ---- */
.fav-mini{position:absolute;inset:0;color:#334155;background:radial-gradient(circle at 50% 50%,rgba(99,102,241,.14),transparent 65%)}
body.dark .fav-mini{color:#cbd5e1}
.fav-mini svg{display:block;width:100%;height:100%}
.fav-mini .bw{fill:rgba(127,127,127,.08);stroke:currentColor;stroke-opacity:.35;stroke-width:1.5}
.fav-mini .bd,.fav-mini .tt{fill:currentColor;opacity:.4}.fav-mini .tb{fill:currentColor;opacity:.14}
.fav-mini .bi,.fav-mini .sz rect{fill:url(#fvg)}
.fav-mini .bl{fill:#fff;font:800 30px Outfit,Inter,sans-serif;text-anchor:middle}
.fav-mini .gi{filter:drop-shadow(0 6px 12px rgba(79,70,229,.4))}
.ftab{display:flex;align-items:flex-end;gap:.7rem;padding:.55rem .7rem 0;border-radius:20px 20px 0 0;background:rgba(127,127,127,.12)}
.ftab .dots{display:flex;gap:5px;padding-bottom:.65rem}.ftab .dots i{width:9px;height:9px;border-radius:50%;background:rgba(127,127,127,.4)}
.ftab .tab{display:flex;align-items:center;gap:.45rem;flex:1;min-width:0;max-width:220px;padding:.5rem .7rem;border-radius:10px 10px 0 0;background:var(--surface,#fff);font-size:.78rem}
.ftab img{width:16px;height:16px;flex:none}.ftab .tab>i{opacity:.5}
.ftab b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.qpreview .fst{margin-top:-.75rem;border-radius:0 0 20px 20px;padding:40px}
.fsz{display:flex;align-items:flex-end;justify-content:center;gap:1.1rem;flex-wrap:wrap}
.fsz figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:.35rem}
.fsz img{display:block;height:auto}
.fst.tr~.fsz img{background:repeating-conic-gradient(rgba(127,127,127,.2) 0 25%,transparent 0 50%) 0 0/8px 8px}
.fsz figcaption{font:600 .68rem 'JetBrains Mono',monospace;color:var(--text-light,#64748b)}
.fres #r{max-width:160px;border-radius:24px}
.code{margin:1.1rem 0 0;padding:.9rem 1rem;border-radius:12px;background:rgba(127,127,127,.08);font:500 .72rem/1.65 'JetBrains Mono',monospace;text-align:left;white-space:pre-wrap;word-break:break-all;max-height:200px;overflow:auto}
.qr input[type=range]{accent-color:#6366f1;width:100%;height:40px;padding:0;border:0;box-shadow:none}
@media(max-width:900px){.qgrid{grid-template-columns:1fr}.qpreview{position:static;max-width:380px;width:100%;margin:0 auto}.segwrap{justify-content:flex-start}}
@media(max-width:480px){.st{font-size:.68rem}.est,.stats{gap:.5rem}.est b,.stats b{font-size:.85rem}}
`;
