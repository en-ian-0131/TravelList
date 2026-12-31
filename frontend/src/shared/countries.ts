import { countryCodes } from '@travellist/shared';

const LOCALE = 'zh-TW';

/** Intl 內建名稱中，與台灣常用說法不同的項目 */
const OVERRIDES: Record<string, string> = { HK: '香港', MO: '澳門' };

const chineseNames = new Intl.DisplayNames([LOCALE], { type: 'region' });
const englishNames = new Intl.DisplayNames(['en'], { type: 'region' });

export function getCountryName(code: string): string {
  return OVERRIDES[code] ?? chineseNames.of(code) ?? code;
}

export interface CountryOption {
  code: string;
  name: string;
  /** 讓使用者也能用英文名稱或國碼搜尋 */
  searchText: string;
}

export const countryOptions: CountryOption[] = countryCodes
  .map((code) => {
    const name = getCountryName(code);
    return { code, name, searchText: `${name} ${englishNames.of(code) ?? ''} ${code}` };
  })
  .sort((a, b) => a.name.localeCompare(b.name, LOCALE));
