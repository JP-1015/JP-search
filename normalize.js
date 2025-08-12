// Helpers for model normalization and similarity
export function normalizeModel(model){
  if (!model) return '';
  let s = model.toUpperCase();
  s = s.replace(/[^A-Z0-9]+/g,''); // strip non-alphanum
  // remove common retailer suffixes
  s = s.replace(/(BBY|BB|CT|LD|AMZ|WM|VSN|SRC|STPL|COSTCO)$/,'');
  return s;
}

// Return a weak "similar" signal: count items with same first 6 alnum of normalized model
export function similarKey(item, groups){
  const norm = normalizeModel(item.model || item.title);
  const key = norm.slice(0, 6);
  let similarCount = 0;
  for (const [gkey, arr] of groups.entries()){
    if (gkey.startsWith(key)) similarCount += arr.length;
  }
  return { key, similarCount };
}
