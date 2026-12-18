// Read links as plain text. Pasted HTML never enters the document.
export function productLink(raw) {
  if (!/^https:\/\//i.test(raw)) throw Error('Use an HTTPS link.');
  const url = new URL(raw.replace(/&(?:amp|#38|#x26);/gi, '&'));
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z][a-z0-9-]+$/i.test(url.hostname) ||
      /\.(?:localhost|internal|local|lan|home|invalid|test)$/i.test(url.hostname)) throw Error('Use a public HTTPS store domain.');
  const path = url.pathname.match(/^\/(?:[a-z]{2,3}(?:-[a-z]{2,4})?\/)?(?:collections\/[^/]+\/)?products\/([^/]+)\/?$/i);
  if (!path) throw Error('Use a direct Shopify product URL.');
  const handle = decodeURIComponent(path[1]);
  if (!/^[\p{L}\p{N}\p{M}_-]{1,255}$/u.test(handle)) throw Error('Invalid product handle.');
  const variant = url.searchParams.get('variant');
  if (variant !== null && (!/^\d+$/.test(variant) || url.searchParams.getAll('variant').length > 1)) throw Error('Invalid variant ID.');
  return {host:url.hostname, handle, variant, href:url.origin + url.pathname + (variant ? '?variant=' + variant : '')};
}

// Scan tags without creating a document or loading images. Attribute values
// can contain > and even text that looks like another href.
function* candidates(text) {
  const tags = /<!--[\s\S]*?-->|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
  let end = 0, inAnchor = false, raw = '';
  function* plain(chunk, mixed = true) {
    for (const token of chunk.split(/,?\s+/)) {
      if (!token || (mixed && !/^https?:\/\//i.test(token))) continue;
      // Keep commas in tracking values. A second URL inside a query could
      // be part of that value or another link, so count it as unsupported.
      const query = token.search(/[?#]/);
      if (query !== -1 && /,https?:\/\//i.test(token.slice(query))) yield null;
      else yield* token.split(/,(?=https?:\/\/)/i);
    }
  }
  for (const tag of text.matchAll(tags)) {
    if (!raw && !inAnchor) yield* plain(text.slice(end,tag.index));
    end = tag.index + tag[0].length;
    const name = tag[2]?.toLowerCase();
    if (raw) {
      if (tag[1] && name === raw) raw = '';
    } else if (!tag[1] && (name === 'script' || name === 'style')) {
      raw = name;
    } else if (name === 'a') {
      inAnchor = !tag[1];
      if (!inAnchor) continue;
      const attrs = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      for (const [,key,double,single,bare] of tag[3].matchAll(attrs)) {
        if (key.toLowerCase() === 'href') {
          yield (double ?? single ?? bare ?? '').trim();
          break;
        }
      }
    }
  }
  if (!end) yield* plain(text, false);
  else if (!raw && !inAnchor) yield* plain(text.slice(end));
}

export function extract(text) {
  const links = new Map();
  let skipped = 0;
  for (const value of candidates(text)) {
    if (!value || !/^https:\/\//i.test(value)) { skipped++; continue; }
    try {
      const link = productLink(value);
      links.set(link.href, link);
    } catch { skipped++; }
  }
  return {links:[...links.values()], skipped};
}

const query = `query CampaignProduct($handle: String!, $country: CountryCode, $after: String) @inContext(country: $country) {
  product(handle: $handle) {
    title handle onlineStoreUrl
    variants(first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { id title availableForSale price {amount currencyCode} compareAtPrice {amount currencyCode} selectedOptions {name value} }
    }
  }
}`;

export async function lookup(link, country, signal) {
  const variants = [];
  let after = null;
  for (let page = 0; page < 21; page++) {
    const response = await fetch('https://' + link.host + '/api/2026-07/graphql.json', {
      method:'POST', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', redirect:'error',
      headers:{'Content-Type':'application/json'}, signal,
      body: JSON.stringify({query, variables:{handle:link.handle, country:country || null, after}})
    });
    if (response.status === 429) throw Error('The shop is busy. Try again later.');
    if (!response.ok) throw Error('The shop did not return product data. Check the storefront domain.');
    const json = await response.json();
    if (json.errors?.length || !json.data) throw Error('Shopify could not provide a complete result for this shop.');
    const product = json.data.product;
    if (product === null) throw Error('Product not found in this storefront or market. Check the link manually.');
    const {nodes, pageInfo} = product.variants;
    if (!Array.isArray(nodes) || !nodes.length || typeof pageInfo?.hasNextPage !== 'boolean') throw Error('Missing variant information.');
    variants.push(...nodes);
    if (!pageInfo.hasNextPage) return {title:product.title, handle:product.handle, onlineStoreUrl:product.onlineStoreUrl,
      market:json.extensions?.context?.country, variants};
    if (typeof pageInfo.endCursor !== 'string' || !pageInfo.endCursor || after === pageInfo.endCursor) break;
    after = pageInfo.endCursor;
  }
  throw Error('Incomplete variant list. Check the product manually.');
}

const normal = value => value.trim().toUpperCase();
const isSize = o => /^(?:size|sizes|.* size|taille|größe|talla|taglia|maat|tamanho)$/i.test(o.name.trim());
const sizeOf = v => v.selectedOptions.find(isSize)?.value;
export function splitSizes(text) {
  return [...new Set(text.split(',').map(normal).filter(Boolean))];
}
export function analyse(link, product, {country, currency, price, discount, sizes}) {
  const issues = [];
  const all = product.variants;
  if (!product.title || !all.length || !all.every(v => typeof v.availableForSale === 'boolean' &&
      Array.isArray(v.selectedOptions) && /^\d+(\.\d+)?$/.test(v.price?.amount) && /^[A-Z]{3}$/.test(v.price.currencyCode))) {
    throw Error('The shop returned incomplete price or availability data.');
  }
  const pin = link.variant && all.find(v => v.id === 'gid://shopify/ProductVariant/' + link.variant);
  if (link.variant && !pin) throw Error('The linked variant is missing from this product. Check the variant ID.');
  if (!product.onlineStoreUrl) issues.push('No published online store URL was returned. Open the link to confirm.');
  if (normal(product.handle) !== normal(link.handle)) issues.push('The store returned a different product handle.');
  if (country && product.market !== country) issues.push('Could not confirm the requested market.');
  // For a deep link, check its exact price and availability. Compare sizes only
  // within the same colour, cut and other non-size options.
  const family = pin ? all.filter(v => pin.selectedOptions.every(o =>
    isSize(o) || v.selectedOptions.some(p => p.name === o.name && p.value === o.value))) : all;
  const available = family.filter(v => v.availableForSale);
  if (!available.length) issues.push('Sold out across all checked options.');
  else if (pin && !pin.availableForSale) issues.push('The linked variant is sold out.');
  else if (!pin && available.length < all.length) issues.push((all.length - available.length) + ' of ' + all.length + ' variants sold out.');
  const sizeKnown = family.every(v => !!sizeOf(v));
  const stocked = sizeKnown ? [...new Set(available.map(v => normal(sizeOf(v))))] : null;
  if (sizes.length && !sizeKnown) issues.push('No recognised size option. Verify sizes manually.');
  if (sizes.length && stocked) {
    const missing = sizes.filter(s => !stocked.includes(s));
    if (missing.length) issues.push('Sizes unavailable or unlisted: ' + missing.join(', ') + '.');
  }
  const offers = pin ? [pin] : available.length ? available : all;
  const code = offers[0].price.currencyCode;
  if (offers.some(v => v.price.currencyCode !== code)) throw Error('Mixed currencies returned. Check the market.');
  const prices = offers.map(v => Number(v.price.amount));
  const min = Math.min(...prices), max = Math.max(...prices);
  const amounts = new Intl.NumberFormat('en-GB',{style:'currency',currency:code,currencyDisplay:'code'});
  const actual = amounts.format(min) + (min === max ? '' : ' to ' + amounts.format(max));
  if (price !== '') {
    if (currency !== code) issues.push('Advertised in ' + currency + ', shop returned ' + code + '. No conversion applied.');
    else if (prices.some(p => p !== Number(price))) issues.push('Advertised ' + amounts.format(Number(price)) + ' differs from ' + (min === max ? 'the listed price.' : 'one or more prices.'));
  }
  if (discount !== '') {
    const fails = offers.filter(v => !v.compareAtPrice || v.compareAtPrice.currencyCode !== code ||
      !(Number(v.compareAtPrice.amount) > 0) ||
      Number(v.price.amount) * 100 > Number(v.compareAtPrice.amount) * (100 - Number(discount)) + 1e-7);
    if (fails.length) issues.push('Cannot confirm ' + discount + '% off against the compare-at price for ' + fails.length + ' of ' + offers.length + ' checked variants.');
  }
  return {title:product.title, variant:pin ? pin.title : '', issues, actual, stocked, market:product.market,
    availability:(pin ? (pin.availableForSale ? 'Linked variant available · ' : 'Linked variant sold out · ') : '') +
      available.length + '/' + family.length + ' variants available',
    alternatives:pin && !pin.availableForSale ? available.slice(0,3).map(v => v.title) : []};
}

export function sharedSizes(results) {
  if (results.some(r => !r.stocked)) return null;
  return results[0].stocked.filter(s => results.every(r => r.stocked.includes(s)));
}

export function csv(rows) {
  const quote = value => {
    const s = String(value ?? '');
    return '"' + (/^[\s\u0000-\u001f]*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"','""') + '"';
  };
  return '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n');
}
