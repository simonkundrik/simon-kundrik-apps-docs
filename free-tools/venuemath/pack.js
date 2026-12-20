// No checkout for the paused pack, including older pages that still load this module.
export const productKey = null;

export function payhipCheckout(key) {
  if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(key)) return null;
  return 'https://payhip.com/buy?link=' + encodeURIComponent(key);
}

const checkout = payhipCheckout(productKey);
if (checkout && typeof document !== 'undefined') {
  const buy = document.getElementById('pack-buy');
  buy.href = checkout;
  buy.hidden = false;
  document.getElementById('pack-status').textContent =
    'Payhip opens in a new tab. Check the total there and download the ZIP after payment. Your quotes stay here. Keep this tab open to copy them into the planner.';
  if (location.hash === '#early-access') document.getElementById('decision-pack').scrollIntoView();
}
