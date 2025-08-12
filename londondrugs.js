const WORKER = "https://YOUR-WORKER.subdomain.workers.dev";
export const londondrugsProvider = {
  async search(query, category) {
    const url = new URL(WORKER + "/fetch");
    url.searchParams.set("store","londondrugs");
    url.searchParams.set("q", query);
    if (category) url.searchParams.set("cat", category);
    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = await res.json();
    // Ensure store label
    return data.map(x => ({ ...x, store: "London Drugs" }));
  }
};