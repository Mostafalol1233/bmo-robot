// GET /api/proxy-game?url=https://www.numuki.com/game/...
// Proxies the remote game page and strips X-Frame-Options so it can be iframed inside BMO.
// Used for Option 1: connect their site so anyone can play freely from your site.
export default async function handler(req: any, res: any) {
  const url = req.query.url as string;
  if (!url || !/^https:\/\/(www\.numuki\.com|cartoongames\.io)\//.test(url)) {
    return res.status(400).send('Invalid url');
  }
  try {
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,*/*',
        'Referer': 'https://www.numuki.com/',
      },
    });
    if (!r.ok) return res.status(r.status).send('Upstream error');
    let html = await r.text();
    // Remove frame-busting headers by not forwarding them, and fix relative URLs
    html = html.replace(/<head>/i, `<head><base href="${url}">`);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Frame-Options', 'ALLOWALL');
    res.setHeader('Content-Security-Policy', '');
    res.send(html);
  } catch (e: any) {
    res.status(500).send('Proxy error: ' + e.message);
  }
}
