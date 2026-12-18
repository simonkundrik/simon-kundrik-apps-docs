// Set only after uploading the private ZIP and checking the live GBP price in Payhip.
const productKey = '';

export function payhipCheckout(key) {
  if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(key)) return null;
  return 'https://payhip.com/buy?link=' + encodeURIComponent(key);
}

const checkout = payhipCheckout(productKey);
if (checkout && typeof document !== 'undefined') {
  const buy = document.getElementById('pack-buy');
  buy.href = checkout;
  buy.hidden = false;
  document.getElementById('early-access').hidden = true;
  document.getElementById('pack-status').textContent =
    'Checkout opens on Payhip. Download the ZIP there after payment. Your quotes stay in this tab, so save or note your figures before leaving.';
  if (location.hash === '#early-access') document.getElementById('decision-pack').scrollIntoView();
}
