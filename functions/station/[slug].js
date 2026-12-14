import { stations, lines } from '../../src/data/kochiMetroData.js';
import { getStationBySlug, getStationSlug } from '../../src/utils/slugify.js';

function replaceRootContent(html, newInnerHtml) {
  const match = html.match(/<div\b[^>]*id=["']root["'][^>]*>/i);
  if (!match) return html;

  const rootStart = match.index;
  const openTag = match[0];
  const contentStart = rootStart + openTag.length;

  let depth = 1;
  const tagRegex = /<!--[\s\S]*?-->|<\/?div\b[^>]*>/gi;
  tagRegex.lastIndex = contentStart;
  let m;
  while ((m = tagRegex.exec(html)) !== null) {
    const token = m[0];
    if (token.startsWith('<!--')) continue;
    if (token.startsWith('</')) {
      depth--;
      if (depth === 0) {
        const rootEnd = tagRegex.lastIndex;
        return html.substring(0, rootStart) + `${openTag}${newInnerHtml}</div>` + html.substring(rootEnd);
      }
    } else if (!token.endsWith('/>')) {
      depth++;
    }
  }

  return html.replace(/<div\b[^>]*id=["']root["'][^>]*>[\s\S]*?<\/body>/i, `${openTag}${newInnerHtml}</div>\n</body>`);
}


async function render404(env, request) {
  try {
    const res404 = await env.ASSETS.fetch(new Request(new URL('/404.html', request.url).toString()));
    if (res404 && res404.ok) {
      let html = await res404.text();
      if (!/name=["']robots["']/i.test(html)) {
        html = html.replace('</head>', '<meta name="robots" content="noindex, follow" />\n</head>');
      }
      return new Response(html, {
        status: 404,
        headers: { 'Content-Type': 'text/html;charset=UTF-8', 'X-Robots-Tag': 'noindex, follow' }
      });
    }
  } catch (_) {}
  return new Response('<!DOCTYPE html><html><head><title>404 - Page Not Found</title><meta name="robots" content="noindex, follow" /></head><body><h1>404 - Page Not Found</h1><p><a href="/">Back to Home</a></p></body></html>', {
    status: 404,
    headers: { 'Content-Type': 'text/html;charset=UTF-8', 'X-Robots-Tag': 'noindex, follow' }
  });
}

export async function onRequest(context) {
  if (context.passThroughOnException) {
    context.passThroughOnException();
  }
  const { params, env, request } = context;

  const slug = params.slug;
  const st = getStationBySlug(slug);
  if (!st) return await render404(env, request);

  const canonicalSlug = getStationSlug(st);
  if (slug !== canonicalSlug) {
    return new Response(null, {
      status: 301,
      headers: {
        'Location': `/station/${canonicalSlug}/`,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800'
      }
    });
  }

  // Serve pre-rendered static HTML directly when present
  try {
    const staticRes = await env.ASSETS.fetch(request);
    if (staticRes && staticRes.ok) return staticRes;
  } catch (_) {}

  const assetResponse = await env.ASSETS.fetch(new Request(new URL('/', request.url).toString()));
  const lineIds = Array.isArray(st.lines) ? st.lines : (st.line ? [st.line] : []);
  const lineNames = lineIds.map(id => (lines[id] ? lines[id].name : id)).filter(Boolean).join(', ') || 'Metro';
  const title = `${st.name} Metro Station Timings, Lines & Fare | Kochi Metro (KMRL)`;
  const description = `${st.name} Metro Station (${lineNames}): Check first and last train timings, ticket fares, connecting lines, and station facilities on Kochi Metro.`;
  const keywords = `${st.name} metro station, ${st.name} metro timing, ${st.name} metro fare, Kochi metro ${st.name}`;
  const canonicalUrl = `https://kochi.metro.org.in/station/${canonicalSlug}/`;


  const escapeHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ssrStationHtml = '<div style="max-width:900px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,sans-serif;color:#1e293b;line-height:1.5;">' +
    '<header style="margin-bottom:20px;"><h1 style="font-size:1.6rem;font-weight:800;color:#0f172a;margin:0 0 8px 0;">' + escapeHtml(st.name) + ' Metro Station</h1>' +
    '<p style="color:#475569;font-size:0.95rem;margin:0;">Connected lines: <strong>' + escapeHtml(lineNames) + '</strong>. Timetable, line info, and route connections.</p></header>' +
    '<section style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;"><h2 style="font-size:1.1rem;font-weight:700;color:#0f172a;margin:0 0 8px 0;">Station Overview</h2>' +
    '<p style="font-size:0.88rem;color:#334155;margin:0;">Station Code: <strong>' + escapeHtml(st.code || st.id) + '</strong> &bull; Connected Lines: <strong>' + escapeHtml(lineNames) + '</strong></p></section>' +
    '<section style="margin-top:20px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:0.85rem;color:#64748b;">' +
    '<p><a href="/" style="color:#2563eb;text-decoration:none;font-weight:600;">Plan your journey with ' + 'Kochi Metro' + ' Route Finder &rarr;</a></p>' +
    '</section></div>';

  let html = await assetResponse.text();
  html = html.replace(/<title>.*?<\/title>/i, `<title>${title}<\/title>`);
  html = html.replace(/<meta name="description" content=".*?" \/?>/i, `<meta name="description" content="${description}" />`);
  html = html.replace(/<meta name="keywords" content=".*?" \/?>/i, `<meta name="keywords" content="${keywords}" />`);
  html = html.replace(/<link rel="canonical" href=".*?" \/?>/i, `<link rel="canonical" href="${canonicalUrl}" />`);

  const fullOg = `
  <meta property="og:title" content="${title.replace(/"/g, '&quot;')}" />
  <meta property="og:description" content="${description.replace(/"/g, '&quot;')}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${title.replace(/"/g, '&quot;')}" />
  <meta name="twitter:description" content="${description.replace(/"/g, '&quot;')}" />
  `;
  html = html.replace('</head>', `${fullOg}\n</head>`);
  html = replaceRootContent(html, ssrStationHtml);

  const response = new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'Cache-Control': 'public, max-age=604800, s-maxage=604800'
    }
  });


  return response;
}
