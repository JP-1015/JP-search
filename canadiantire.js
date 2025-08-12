const WORKER = "https://YOUR-WORKER.subdomain.workers.dev";
export const canadiantireProvider = {
  async search(query, category) {
    const url = new URL(WORKER + "/fetch");
    url.searchParams.set("store","canadiantire");
    url.searchParams.set("q", query);
    if (category) url.searchParams.set("cat", category);
    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = await res.json();
    // Ensure store label
    return data.map(x => ({ ...x, store: "Canadian Tire" }));
  }
};