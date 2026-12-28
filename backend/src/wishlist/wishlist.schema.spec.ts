import { createWishlistItemSchema, updateWishlistItemSchema } from '@travellist/shared';
import { describe, expect, it } from 'vitest';

const valid = { type: 'ATTRACTION', name: '清水寺', countryCode: 'JP', city: '京都' };
const accepts = (changes: object) =>
  createWishlistItemSchema.safeParse({ ...valid, ...changes }).success;

describe('地點 schema', () => {
  it('修改用的 schema 不會補上預設值', () => {
    expect(updateWishlistItemSchema.parse({ status: 'VISITED' })).toEqual({ status: 'VISITED' });
  });

  it('國家不需要城市，其他類型需要', () => {
    expect(accepts({ type: 'COUNTRY', city: undefined })).toBe(true);
    expect(accepts({ city: undefined })).toBe(false);
    expect(accepts({ city: '  ' })).toBe(false);
  });

  it.each(['https://example.com/a.jpg', 'HTTPS://example.com/a.jpg?size=1', '', null])(
    '接受照片網址 %s',
    (imageUrl) => expect(accepts({ imageUrl })).toBe(true),
  );

  it.each([
    'http://example.com/a.jpg',
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '//example.com/a.jpg',
    'https://',
    'example.com/a.jpg',
    `https://example.com/${'a'.repeat(2048)}`,
  ])('拒絕照片網址 %s', (imageUrl) => expect(accepts({ imageUrl })).toBe(false));

  it('檢查日期是否存在', () => {
    expect(accepts({ plannedDate: '2028-02-29' })).toBe(true);
    expect(accepts({ plannedDate: '2027-02-29' })).toBe(false);
    expect(accepts({ plannedDate: '0000-01-01' })).toBe(false);
  });

  it('檢查預算範圍', () => {
    expect(accepts({ budget: 0 })).toBe(true);
    expect(accepts({ budget: 99_999_999 })).toBe(true);
    expect(accepts({ budget: 100_000_000 })).toBe(false);
    expect(accepts({ budget: -1 })).toBe(false);
    expect(accepts({ budget: '100' })).toBe(false);
  });
});
