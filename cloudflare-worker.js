// Cloudflare Worker proxy for store APIs (optional).
// Deploy at: https://dash.cloudflare.com -> Workers -> Create
// Set an environment var ALLOW_ORIGINS as comma-separated list of your GitHub Pages origins.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const target = url.searchParams.get('url');
    if (!target) return new Response('Missing ?url=', { status: 400 });

    // Basic allowlist for security
    const allowedHosts = [
      'api.bestbuy.ca','www.bestbuy.ca',
      'www.walmart.ca','api.walmart.ca',
      'www.canadiantire.ca','api.canadiantire.ca',
      'www.costco.ca',
      'www.staples.ca','api.staples.ca',
      'www.thesource.ca',
      'www.londondrugs.com',
      'www.amazon.ca','api.amazon.com',
      'visions.ca','www.visions.ca'
    ];
    const host = new URL(target).host;
    if (!allowedHosts.includes(host)) {
      return new Response('Host not allowed', { status: 403 });
    }

    const resp = await fetch(target, {
      method: request.method,
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; PriceFinderBot/1.0)',
        // Copy selected headers
      }
    });
    // Pass through response but add CORS
    const newHeaders = new Headers(resp.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return new Response(resp.body, { status: resp.status, headers: newHeaders });
  }
}
