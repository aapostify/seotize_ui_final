// SEOTIZE Blog — server-renders /blogs so search engines
// get every article as real HTML (title, meta, canonical, Open Graph, JSON-LD and the body).
// Runs as a Cloudflare Pages Function (functions/blogs/[[path]].js), deployed with the site.
// The page shell is the static blogs.html; articles come from api.seotize.net.
//
//   /blogs                 latest articles as crawlable links (?page=N for older pages)
//   /blogs/<slug>/<id>     the article itself, opened in the reader
//   /blogs?id=<id>         301 to /blogs/<slug>/<id> (old address)
//   /blogs/sitemap.xml     every article — submit it in Google Search Console
//   /blogs.html?…          301 to /blogs?… so each article has a single URL

const API = 'https://api.seotize.net';
const SITE = 'https://seotize.net';
const PAGE_SIZE = 9;
const LIST_TITLE = 'SEO Blog: Guides, Tips & AI Content Strategies | Seotize';

export default {
  async fetch(req, env) {
    // Pages serves static files through ASSETS; a plain fetch() of our own URL would call this code again
    const assets = env && env.ASSETS ? r => env.ASSETS.fetch(r) : fetch;
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method !== 'GET' && req.method !== 'HEAD') return assets(req);
    if (path === '/blogs/sitemap.xml') return sitemap().catch(() => new Response('Unavailable', { status: 503, headers: { 'retry-after': '600' } }));
    if (path === '/blogs.html') return Response.redirect(SITE + '/blogs' + url.search, 301);
    const m = path.match(/^\/blogs\/[^/]+\/([^/]+)$/);
    if (path !== '/blogs' && !m) return assets(req);
    const id = m ? decode(m[1]) : url.searchParams.get('id');
    try {
      return id ? await article(url, id, assets) : await listing(url, assets);
    } catch (e) {
      return unavailable(url, assets);
    }
  }
};

// ---------- Data ----------

// null = the API answered but has no such thing; a throw = the API is down. The difference matters:
// a 404 makes Google drop the page, a 503 makes it come back later.
async function api(path) {
  const r = await fetch(API + path, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (r.status >= 500 || r.status === 429) throw new Error('api ' + r.status);
  return r.ok ? r.json() : null;
}

async function list(page, size = PAGE_SIZE, search = '') {
  const d = await api(`/blogs?page=${page}&page_size=${size}${search ? '&search=' + encodeURIComponent(search) : ''}`);
  const ok = d && d.code === 200 && d.data && Array.isArray(d.data.blogs);
  if (!ok) throw new Error('unexpected list response');
  return { blogs: d.data.blogs, pages: d.data.pagination?.pages || 1, total: d.data.pagination?.total || 0 };
}

// Articles that share the rarest-looking words of the title, topped up with the latest ones.
// Linking by topic (not just "latest") is what keeps older articles reachable for crawlers.
const COMMON = new Set('about after best better bring change complete does fix from google keep make must one page pages quick reader readers rank ranking search seo simple small site today visitors want ways website guide have increase into more most should that their these this tips traffic ultimate using what when where which will with your 2024 2025 2026'.split(' '));
const words = s => [...new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !COMMON.has(w)))];
async function related(a, id) {
  const own = words(a.subject), terms = [...own].sort((x, y) => y.length - x.length).slice(0, 3);
  const found = await Promise.all([...terms.map(t => list(1, 6, t)), list(1, 8)].map(p => p.then(l => l.blogs, () => [])));
  const all = new Map(found.flat().filter(b => b._id !== id && b.subject).map(b => [b._id, b]));
  const score = b => words(b.subject).filter(w => own.includes(w)).length;
  return [...all.values()].sort((x, y) => score(y) - score(x)).slice(0, 6);
}

async function shell(url, assets) {
  const r = await assets(new Request(new URL('/blogs', url.origin), { headers: { accept: 'text/html' } }));
  if (!r.ok) throw new Error('shell ' + r.status);
  return r;
}

// ---------- Helpers ----------

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Keep in step with slug() in blogs.html
const slug = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '') || 'article';
const link = b => '/blogs/' + slug(b.subject) + '/' + encodeURIComponent(b._id);
const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
const iso = d => { const t = new Date(d); return isNaN(t) ? '' : t.toISOString(); };
const nice = d => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
const clock = d => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'; };
const sized = (u, w, h) => !u ? '' : /image-api\.seotize\.net/.test(u) ? u + (u.includes('?') ? '&' : '?') + `w=${w}&h=${h}&fit=cover` : u;
const text = html => String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const set = (attr, value) => ({ element: e => { e.setAttribute(attr, value); } });
const inner = (html, isHtml = true) => ({ element: e => { e.setInnerContent(html, { html: isHtml }); } });

function head(rw, o) {
  return rw
    .on('html', set('data-clean-urls', '')) // tells blogs.html to build /blogs/<slug>/<id> links
    .on('title', inner(o.title, false))
    .on('meta[name="description"]', set('content', o.desc))
    .on('link[rel="canonical"]', set('href', o.url))
    .on('meta[property="og:type"]', set('content', o.type))
    .on('meta[property="og:title"]', set('content', o.title))
    .on('meta[property="og:description"]', set('content', o.desc))
    .on('meta[property="og:url"]', set('content', o.url))
    .on('meta[name="twitter:title"]', set('content', o.title))
    .on('meta[name="twitter:description"]', set('content', o.desc))
    .on('head', { element: e => { if (o.extra) e.append(o.extra, { html: true }); } });
}

function card(b, i) {
  return `<a class="card card-hover blog-card" href="${link(b)}" data-id="${esc(b._id)}">
    <div class="thumb"><img src="${esc(sized(b.image_url, 750, 422))}" alt="${esc(b.subject)}" width="750" height="422"${i > 2 ? ' loading="lazy"' : ''}><span class="cat">Blog</span></div>
    <div class="body">
      <div class="meta"><i class="ri-calendar-line"></i><time datetime="${iso(b.creation_date)}">${nice(b.creation_date)}</time></div>
      <h2>${esc(b.subject)}</h2>
      <p class="excerpt">${esc(b.title)}</p>
      <div class="foot"><span class="author"><span class="avatar">ST</span>SEOTIZE Team</span><span class="read">Read more <i class="ri-arrow-right-line"></i></span></div>
    </div>
  </a>`;
}

function pager(page, pages) {
  if (pages <= 1) return '';
  const a = (p, label, rel) => `<a class="page-btn${p === page ? ' active' : ''}" href="/blogs${p > 1 ? '?page=' + p : ''}"${rel ? ` rel="${rel}"` : ''}>${label}</a>`;
  const out = [];
  if (page > 1) out.push(a(page - 1, '‹', 'prev'));
  // Neighbours, first/last and every tenth page: any page is only a few clicks from /blogs
  let last = 0;
  for (let p = 1; p <= pages; p++) {
    if (p !== 1 && p !== pages && p % 10 && Math.abs(p - page) > 2) continue;
    if (p - last > 1) out.push('<span class="page-info">…</span>');
    out.push(a(p, p));
    last = p;
  }
  if (page < pages) out.push(a(page + 1, '›', 'next'));
  return out.join('');
}

const html = (res, status = 200) => new Response(res.body, {
  status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public, max-age=300' }
});

// ---------- Pages ----------

// API down: visitors still get the page (it retries in the browser), crawlers are told to come back.
async function unavailable(url, assets) {
  const headers = { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'retry-after': '600' };
  const body = await shell(url, assets).then(r => r.body, () => '<h1>The blog is briefly unavailable</h1><p>Please try again in a few minutes.</p>');
  return new Response(body, { status: 503, headers });
}

async function listing(url, assets) {
  const page = Math.max(1, parseInt(url.searchParams.get('page')) || 1);
  const [res, l] = await Promise.all([shell(url, assets), list(page)]);
  if (page > l.pages) return Response.redirect(SITE + '/blogs', 302);
  const canon = SITE + '/blogs' + (page > 1 ? '?page=' + page : '');
  const title = page > 1 ? `SEO Blog - Page ${page} | Seotize` : LIST_TITLE;
  const items = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    itemListElement: l.blogs.map((b, i) => ({ '@type': 'ListItem', position: (page - 1) * PAGE_SIZE + i + 1, url: SITE + link(b), name: b.subject }))
  };
  const rw = head(new HTMLRewriter(), {
    title, url: canon, type: 'website',
    desc: 'Practical SEO guides on title tags, featured snippets, image SEO, keyword research and AI content. New articles from the Seotize team.',
    extra: (l.blogs.length ? ld(items) : '') + (page > 1 ? `<link rel="prev" href="${SITE}/blogs${page > 2 ? '?page=' + (page - 1) : ''}">` : '') + (page < l.pages ? `<link rel="next" href="${SITE}/blogs?page=${page + 1}">` : '')
  });
  if (l.blogs.length) rw.on('#blogGrid', inner(l.blogs.map(card).join(''))).on('#pagination', inner(pager(page, l.pages)));
  return html(rw.transform(res));
}

// Same list as in blogs.html
const TOOL_LINKS = [
  [/background|product photo|transparent/i, '/tools/ai-background-remover', 'AI Background Remover', 'Cut out any photo and download a transparent PNG. Free, no sign-up.'],
  [/image|webp|avif|page speed|core web vitals|loading|performance/i, '/tools/image-optimizer', 'SEO Image Optimizer', 'Compress images and convert them to WebP or AVIF. Free, no sign-up.']
];

async function article(url, id, assets) {
  const [res, a] = await Promise.all([shell(url, assets), api('/blog/' + encodeURIComponent(id))]);
  if (!a || !a.subject) {
    const rw = new HTMLRewriter()
      .on('title', inner('Article not found | Seotize Blog', false))
      .on('html', set('data-clean-urls', ''))
      .on('meta[name="robots"]', set('content', 'noindex'))
      .on('link[rel="canonical"]', { element: e => { e.remove(); } });
    return html(rw.transform(res), 404);
  }
  const path = link({ _id: id, subject: a.subject });
  if (url.pathname !== path) return Response.redirect(SITE + path, 301); // old ?id= address or changed title
  const canon = SITE + path;
  const desc = clip(text(a.title) || text(a.body), 160);
  const date = iso(a.creation_date);
  const cover = a.image_url ? sized(a.image_url, 1200, 675) : '';
  const more = await related(a, id);
  const tool = TOOL_LINKS.find(t => t[0].test(a.subject));
  const body = String(a.body || '').replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, '');

  // Same markup as showModal() in blogs.html
  const reader = `<div class="reader-main"><article>
      <nav class="reader-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blogs">Blog</a><span>/</span><span>${esc(a.subject)}</span></nav>
      ${cover ? `<div class="reader-cover"><img src="${esc(cover)}" alt="${esc(a.subject)}" width="1200" height="675" fetchpriority="high"></div>` : ''}
      <div class="reader-meta">
        <span class="reader-cat"><i class="ri-bookmark-line"></i>Blog</span>
        <span class="reader-date"><i class="ri-calendar-line"></i><time datetime="${date}">${nice(a.creation_date)}</time></span>
        <div class="reader-author"><span class="reader-avatar">ST</span><div><b>SEOTIZE Team</b><small>${clock(a.creation_date)}</small></div></div>
      </div>
      <div class="prose blog-content">${body}</div>
      ${tool ? `<a class="reader-tool" href="${tool[1]}"><span><b>${tool[2]}</b><small>${tool[3]}</small></span><i class="ri-arrow-right-line"></i></a>` : ''}
    </article></div>
    ${more.length ? `<aside class="related"><h2 class="sidebar-title"><i class="ri-article-line"></i>Related Articles</h2>${more.map(b => `<a class="related-card" href="${link(b)}" data-id="${esc(b._id)}">
      <img src="${esc(sized(b.image_url, 700, 394))}" alt="" width="700" height="394" loading="lazy">
      <div class="related-body"><span class="related-cat">Blog</span><h3>${esc(b.subject)}</h3><small><i class="ri-calendar-line"></i>${nice(b.creation_date)}</small></div></a>`).join('')}</aside>` : ''}`;

  const posting = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: clip(a.subject, 110), description: desc, image: a.image_url ? [a.image_url] : undefined,
    datePublished: date, dateModified: iso(a.update_date || a.updated_at || a.creation_date) || date,
    url: canon, mainEntityOfPage: { '@type': 'WebPage', '@id': canon },
    wordCount: text(a.body).split(' ').length,
    author: { '@type': 'Organization', name: 'SEOTIZE', url: SITE },
    publisher: { '@type': 'Organization', name: 'SEOTIZE', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/android-chrome-512x512.png' } }
  };
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blogs' },
      { '@type': 'ListItem', position: 3, name: a.subject, item: canon }
    ]
  };

  const rw = head(new HTMLRewriter(), {
    title: `${a.subject} | Seotize Blog`, desc, url: canon, type: 'article',
    extra: ld(posting) + ld(crumbs) + (date ? `<meta property="article:published_time" content="${date}">` : '')
  })
    .on('meta[property="og:image"]', set('content', a.image_url || SITE + '/assets/og.png'))
    .on('meta[name="twitter:image"]', set('content', a.image_url || SITE + '/assets/og.png'))
    .on('#blogModal', { element: e => { e.setAttribute('class', 'reader active'); e.setAttribute('data-ssr', id); } })
    // One h1 per article: the article title, not the blog's own heading behind the reader
    .on('.blog-hero h1', { element: e => { e.tagName = 'div'; e.setAttribute('class', 'h1'); } })
    .on('#readerTitle', { element: e => { e.tagName = 'h1'; e.setInnerContent(a.subject); } })
    .on('#blogModalBody', inner(reader));
  return html(rw.transform(res));
}

// Throws when the API is down (→ 503), so Google never sees an empty sitemap
async function sitemap() {
  const SIZE = 50, urls = [];
  const first = await list(1, SIZE);
  const rest = await Promise.all(Array.from({ length: Math.min(first.pages, 200) - 1 }, (_, i) => list(i + 2, SIZE)));
  [first, ...rest].forEach(p => p.blogs.forEach(b => urls.push(`<url><loc>${SITE}${esc(link(b))}</loc>${iso(b.creation_date) ? `<lastmod>${iso(b.creation_date)}</lastmod>` : ''}${b.image_url ? `<image:image><image:loc>${esc(b.image_url)}</image:loc></image:image>` : ''}</url>`)));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>${SITE}/blogs</loc><changefreq>daily</changefreq></url>
${urls.join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml;charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
