import { froxy } from './brand.js?v=53a83d0ad2e3';
// Prices are in rubles. The listed subscription includes up to three devices.
export const periods = [1, 3, 6, 12];
export const froxyPrices = { amounts: [299, 759, 1399, 2599], extraDevice: 99 };
export const plans = periods.map((months, i) => ({ months, amount: !froxy && i === 0 ? 499 : froxyPrices.amounts[i] }));
let extraDevice = froxyPrices.extraDevice;

export function validPrices(value) {
  return Array.isArray(value?.amounts) && value.amounts.length === periods.length &&
    value.amounts.every(n => Number.isSafeInteger(n) && n > 0 && n <= 1000000) &&
    Number.isSafeInteger(value.extraDevice) && value.extraDevice >= 0 && value.extraDevice <= 100000;
}

export function applyPrices(value) {
  if (!froxy || !validPrices(value)) return;
  for (const [i, plan] of plans.entries()) plan.amount = value.amounts[i];
  extraDevice = value.extraDevice;
}

export const formatNumber = new Intl.NumberFormat('ru-RU');

export function monthsLabel(months) {
  return months === 1 ? '1 месяц' : months === 3 ? '3 месяца' : months + ' месяцев';
}

export function devicesLabel(count) {
  return count + (count === 1 ? ' устройство' : count < 5 ? ' устройства' : ' устройств');
}

export function planPrice(plan, devices) {
  return plan.amount + Math.max(0, devices - 3) * extraDevice * plan.months;
}
