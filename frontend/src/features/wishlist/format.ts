import type { WishlistItem } from '@travellist/shared';
import { getCountryName } from '../../shared/countries';

const dateFormat = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'long', timeZone: 'UTC' });
const currencyFormat = new Intl.NumberFormat('zh-TW');

/** YYYY-MM-DD 會被解析成 UTC 午夜，所以也用 UTC 顯示，避免在其他時區差一天。 */
export function formatPlannedDate(date: string): string {
  return dateFormat.format(new Date(date));
}

export function formatBudget(budget: number): string {
  return `NT$ ${currencyFormat.format(budget)}`;
}

export function formatPlace({ countryCode, city }: WishlistItem): string {
  return [getCountryName(countryCode), city].filter(Boolean).join('・');
}
