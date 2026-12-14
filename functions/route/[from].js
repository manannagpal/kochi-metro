import { getStationBySlug, getStationSlug } from '../../src/utils/slugify.js';

export async function onRequest(context) {
  const { params } = context;
  const slug = params.from;
  // URL object removed in favor of locked canonical host https://kochi.metro.org.in

  const st = getStationBySlug(slug);
  if (st) {
    const canonicalSlug = getStationSlug(st);
    return new Response(null, {
      status: 301,
      headers: {
        'Location': `https://kochi.metro.org.in/station/${canonicalSlug}/`,
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
  }

  return new Response('<!DOCTYPE html><html><head><title>404 - Page Not Found</title><meta name="robots" content="noindex, follow" /></head><body><h1>404 - Station Not Found</h1><p><a href="/stations/">Browse All Stations</a></p></body></html>', {
    status: 404,
    headers: { 'Content-Type': 'text/html;charset=UTF-8', 'X-Robots-Tag': 'noindex, follow' }
  });
}
