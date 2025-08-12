// Simple mock provider that filters local JSON for demo on GitHub Pages
export function mockProvider(storeName){
  return {
    async search(query, category){
      const q = query.toLowerCase();
      const res = await fetch('data/mock_products.json');
      const all = await res.json();
      return all
        .filter(x => x.store === storeName)
        .filter(x => x.title.toLowerCase().includes(q) || (x.model && x.model.toLowerCase().includes(q)))
        .filter(x => !category || x.category === category);
    }
  };
}
