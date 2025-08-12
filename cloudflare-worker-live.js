// Cloudflare Worker: JP Find It live fetcher using SerpAPI Google Shopping
// Set SERPAPI_KEY in Worker Environment Variables
// Usage: /fetch?store=bestbuy&q=wh-1000xm5
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/fetch") {
      const store = url.searchParams.get("store");
      const q = url.searchParams.get("q") || "";
      const cat = url.searchParams.get("cat") || "";

      if (!store || !q) return json({ error: "Missing store or q" }, 400);

      const domainMap = {
        bestbuy: "bestbuy.ca",
        canadiantire: "canadiantire.ca",
        walmart: "walmart.ca",
        costco: "costco.ca",
        staples: "staples.ca",
        thesource: "thesource.ca",
        londondrugs: "londondrugs.com",
        visions: "visions.ca"
      };
      const domain = domainMap[store];
      if (!domain) return json({ error: "Store not supported" }, 400);

      // Cache key per store/q
      const cache = caches.default;
      const cacheKey = new Request(url.toString(), request);
      const cached = await cache.match(cacheKey);
      if (cached) return cached;

      try {
        const items = await fetchSerpGoogleShopping(q, domain, env.SERPAPI_KEY);
        // Optional: category filter heuristic
        const filtered = cat ? items.filter(x => (x.category || "").toLowerCase() === cat.toLowerCase()) : items;

        const resp = json(filtered);
        ctx.waitUntil(cache.put(cacheKey, resp.clone()));
        return resp;
      } catch (e) {
        return json({ error: e.message }, 500);
      }
    }
    return json({ ok: true, hint: "Use /fetch?store=bestbuy&q=tv" });
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*"
    }
  });
}

async function fetchSerpGoogleShopping(query, domain, key) {
  if (!key) throw new Error("Missing SERPAPI_KEY");

  const params = new URLSearchParams({
    engine: "google_shopping",
    gl: "ca",
    hl: "en",
    api_key: key,
    q: query
  });
  const serpUrl = "https://serpapi.com/search.json?" + params.toString();
  const r = await fetch(serpUrl);
  if (!r.ok) throw new Error("SerpAPI error: " + r.status);
  const data = await r.json();
  const results = (data.shopping_results || []).concat(data.ads || []);

  return results
    .map(mapSerpItem)
    .filter(x => x && hostMatches(x.url, domain))
    .map(normalizeItem);
}

function hostMatches(link, domain) {
  try {
    const h = new URL(link).host;
    return h === domain || h.endsWith("." + domain);
  } catch { return false; }
}

function mapSerpItem(x) {
  // SerpAPI fields vary; try to be resilient
  return {
    title: x.title || "",
    url: x.link || x.product_link || "",
    price_text: x.price || x.extracted_price,
    extracted_price: x.extracted_price ?? parsePrice(x.price),
    image: x.thumbnail || x.product_photos?.[0],
    rating: x.rating ?? x.product_rating,
    review_count: x.reviews ?? x.product_num_reviews,
    source: x.source,
    product_id: x.product_id,
    about_this_result: x.about_this_result,
  };
}

function parsePrice(s) {
  if (!s) return null;
  const m = String(s).replace(/[^0-9.,]/g,"").replace(",",".").match(/[0-9.]+/);
  return m ? parseFloat(m[0]) : null;
}

function normalizeItem(it) {
  // Extract model guess from title (heuristic)
  const model = (it.title || "").match(/[A-Z0-9-]{5,}/g)?.[0] || "";
  // Category guess (simple heuristics)
  let category = "";
  const t = it.title.toLowerCase();
  if (/(tv|oled|qled|uhd|hdr)/.test(t)) category = "TVs";
  else if (/(laptop|desktop|macbook|intel|ryzen|ssd)/.test(t)) category = "Computers";
  else if (/(thermostat|bulb|smart|ring|nest|doorbell)/.test(t)) category = "Smart Home";
  else if (/(camera|mirrorless|dslr|lens)/.test(t)) category = "Cameras";
  else if (/(ps5|xbox|nintendo|switch|game)/.test(t)) category = "Video Games";
  else if (/(speaker|soundbar|sonos|jbl|bose)/.test(t)) category = "Sound";
  else if (/(headphone|earbud|airpods|anc)/.test(t)) category = "Headphones";
  else if (/(subwoofer|amp|receiver)/.test(t)) category = "Speakers";

  return {
    store: "", // client will fill
    title: it.title,
    model,
    price: Number(it.extracted_price) || null,
    msrp: null, // not reliable from search
    url: it.url,
    rating: it.rating ? Number(it.rating) : null,
    review_count: it.review_count ? Number(String(it.review_count).replace(/[^0-9]/g,"")) : null,
    pros: [],
    cons: [],
    image: it.image || "",
    category,
    made_in_canada: false // can't infer safely; override here if you have a list
  };
}