import { fetchFromProviders, ALL_STORES } from './providers/index.js';
import { normalizeModel, similarKey } from './utils/normalize.js';

const CATEGORIES = ["TVs","Computers","Smart Home","Cameras","Video Games","Speakers","Headphones","Sound"];

const q = document.getElementById('q');
const searchBtn = document.getElementById('searchBtn');
const categoriesEl = document.getElementById('categories');
const retailersEl = document.getElementById('retailers');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const aiToggle = document.getElementById('aiToggle');
const salesToggle = document.getElementById('salesToggle');
const micToggle = document.getElementById('micToggle');

let activeCategory = null;
const enabledStores = new Set(ALL_STORES.map(s => s.id));

function chip(label){
  const el = document.createElement('button');
  el.className = 'chip';
  el.textContent = label;
  el.onclick = () => {
    [...categoriesEl.children].forEach(c => c.classList.remove('active'));
    if (activeCategory === label){ activeCategory = null; el.classList.remove('active'); }
    else { activeCategory = label; el.classList.add('active'); }
  };
  return el;
}

function renderRetailers(){
  retailersEl.innerHTML = '';
  ALL_STORES.forEach(store => {
    const wrap = document.createElement('label');
    wrap.className = 'retailer';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = enabledStores.has(store.id);
    cb.onchange = () => {
      if (cb.checked) enabledStores.add(store.id);
      else enabledStores.delete(store.id);
    };
    const span = document.createElement('span');
    span.textContent = store.name;
    wrap.append(cb, span);
    retailersEl.appendChild(wrap);
  });
}

function setStatus(msg){ statusEl.textContent = msg; }
function clear(){ resultsEl.innerHTML = ''; setStatus(''); }

categoriesEl.append(...CATEGORIES.map(chip));
renderRetailers();

async function doSearch(){
  clear();
  const query = q.value.trim();
  if (!query){ setStatus('Type a product name to search.'); return; }

  const storeList = ALL_STORES.filter(s => enabledStores.has(s.id)).map(s => s.id);
  setStatus('Searching ' + storeList.length + ' stores…');

  let { items, notes } = await fetchFromProviders(query, activeCategory, storeList);

  if (micToggle.checked) {
    items = items.filter(x => x.made_in_canada === true);
  }

  if (!items.length){
    setStatus('No results (try a more specific name or another category). ' + (notes || ''));
    return;
  }

  // Group by normalized model
  const groups = new Map();
  for (const it of items){
    const key = normalizeModel(it.model || it.title);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }

  // Mark best price in each group
  for (const arr of groups.values()){
    arr.sort((a,b) => a.price - b.price);
    arr[0].best = true;
  }

  // If "best sales" toggle, filter/reshape
  let list = [...items];
  if (salesToggle.checked){
    list = list.filter(x => x.msrp && x.msrp > x.price)
               .map(x => ({...x, discountPct: Math.round((1 - x.price/x.msrp)*100)}))
               .filter(x => x.discountPct >= 10)
               .sort((a,b) => b.discountPct - a.discountPct);
  } else {
    // Sort by group best then price
    list.sort((a,b) => {
      if (a.best && !b.best) return -1;
      if (!a.best && b.best) return 1;
      return a.price - b.price;
    });
  }

  setStatus(`${list.length} results. ${notes||''}`);

  // Render
  const header = document.createElement('div');
  header.className = 'grid card';
  header.innerHTML = `
    <div class="h">Product</div>
    <div class="h">Store</div>
    <div class="h">Price</div>
    <div class="h hide-sm">Model</div>
    <div class="h">Actions</div>
  `;
  resultsEl.appendChild(header);

  for (const it of list){
    const row = document.createElement('div');
    row.className = 'card row' + (it.best ? ' best' : '');

    const left = document.createElement('div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '10px';
    const img = document.createElement('img');
    img.className = 'thumb';
    img.src = it.image || 'assets/placeholder.png';
    img.alt = it.title;
    const title = document.createElement('div');
    title.innerHTML = `<div>${escapeHtml(it.title)}</div>
      <div style="color:var(--muted);font-size:12px">${escapeHtml(it.category||'')}</div>`;
    left.append(img, title);

    const store = document.createElement('div');
    store.className = 'store';
    store.textContent = it.store;

    const price = document.createElement('div');
    price.className = 'price';
    price.innerHTML = `$${it.price.toFixed(2)}`
      + (it.made_in_canada ? ` <span class="badge best">Made in Canada</span>` : '')
      + (it.msrp && it.msrp>it.price ? ` <span class="badge warn">-${Math.round((1 - it.price/it.msrp)*100)}%</span>` : '')
      + (it.best ? ` <span class="badge best">Best price</span>` : '');

    const model = document.createElement('div');
    model.className = 'hide-sm';
    model.textContent = it.model || '—';

    const actions = document.createElement('div');
    actions.className = 'actions';
    const buy = document.createElement('a');
    buy.href = it.url; buy.target = '_blank'; buy.rel='noopener';
    buy.textContent = 'View at ' + it.store;
    actions.appendChild(buy);

    const container = document.createElement('div');
    container.className = 'grid';
    container.append(left, store, price, model, actions);
    row.appendChild(container);

    // Compatibility + AI recommendation
    const extras = document.createElement('div');
    const compat = similarKey(it, groups);
    const badges = [];

    if (compat && compat.similarCount > 1){
      const b = document.createElement('span');
      b.className = 'badge';
      b.textContent = `Compatible: ${compat.similarCount-1} alt(s) found`;
      badges.push(b);
    }

    if (aiToggle.checked){
      const {recommended, reason, pros, cons} = aiRecommend(it);
      const b = document.createElement('span');
      b.className = 'badge ' + (recommended ? 'best' : 'bad');
      b.textContent = recommended ? 'Recommended' : 'Not recommended';
      badges.push(b);
      const pc = document.createElement('div');
      pc.className = 'proscons';
      pc.innerHTML = `
        <div><strong>Why:</strong> ${escapeHtml(reason)}</div>
        <div>
          <div><strong>Top pros</strong></div>
          <ul>${(pros||[]).slice(0,2).map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
        </div>
        <div>
          <div><strong>Top cons</strong></div>
          <ul>${(cons||[]).slice(0,2).map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
        </div>`;
      extras.appendChild(pc);
    }

    if (badges.length){
      const wrap = document.createElement('div');
      wrap.style.marginTop = '6px';
      badges.forEach(b=>wrap.appendChild(b));
      extras.prepend(wrap);
    }

    if (extras.childElementCount) row.appendChild(extras);
    resultsEl.appendChild(row);
  }
}

function aiRecommend(item){
  // Simple on-device heuristic; replace with API-backed review summarizer for production
  const rating = item.rating ?? null;
  const recommended = rating !== null ? rating >= 4 : false;
  const reason = rating !== null ? `Average rating ${rating.toFixed(1)} from ${item.review_count||0} review(s).`
                                 : 'Insufficient review data.';
  return {
    recommended,
    reason,
    pros: item.pros || [],
    cons: item.cons || []
  };
}

function escapeHtml(s){
  return (s??'').toString().replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
}

searchBtn.onclick = doSearch;
q.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });

// Initial category chips state
// (No auto-search; keep it explicit)

