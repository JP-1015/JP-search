import { bestbuyProvider } from "./bestbuy.js";
import { canadiantireProvider } from "./canadiantire.js";
import { walmartProvider } from "./walmart.js";
import { costcoProvider } from "./costco.js";
import { staplesProvider } from "./staples.js";
import { thesourceProvider } from "./thesource.js";
import { londondrugsProvider } from "./londondrugs.js";
import { visionsProvider } from "./visions.js";
import { mockProvider } from './mock.js';

// Placeholder: add real providers here when you connect APIs or a proxy.
// Each provider should expose: search(query, category) -> Promise<Product[]>

export const ALL_STORES = [
  { id: 'bestbuy', name: 'Best Buy' },
  { id: 'canadiantire', name: 'Canadian Tire' },
  { id: 'walmart', name: 'Walmart' },
  { id: 'costco', name: 'Costco' },
  { id: 'staples', name: 'Staples' },
  { id: 'thesource', name: 'The Source' },
  { id: 'londondrugs', name: 'London Drugs' },
  { id: 'visions', name: 'Visions' }
];

const PROVIDERS = {
  bestbuy: bestbuyProvider,
  canadiantire: canadiantireProvider,
  walmart: walmartProvider,
  costco: costcoProvider,
  staples: staplesProvider,
  thesource: thesourceProvider,
  londondrugs: londondrugsProvider,
  visions: visionsProvider
};


export async function fetchFromProviders(query, category, storeIds){
  const tasks = storeIds.map(async id => {
    try{
      return await PROVIDERS[id].search(query, category);
    }catch(e){
      console.warn('Provider failed', id, e);
      return [];
    }
  });

  const arrays = await Promise.all(tasks);
  const items = arrays.flat();
  let notes = '';
  if (!items.length){
    notes = 'Using mock data only. Connect providers to fetch live prices.';
  }
  return { items, notes };
}
