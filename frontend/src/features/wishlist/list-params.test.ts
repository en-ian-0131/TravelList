import { describe, expect, it } from 'vitest';
import { countActiveFilters, parseListParams, toListParams } from './list-params';

const parse = (search: string) => parseListParams(new URLSearchParams(search));

describe('列表的網址參數', () => {
  it('沒有參數時使用預設值', () => {
    expect(parse('')).toEqual({ page: 1, limit: 12, sortBy: 'createdAt', order: 'DESC' });
  });

  it('把網址轉成有型別的查詢條件', () => {
    expect(parse('page=2&priority=3&collectionId=5&status=PLANNED&countryCode=JP')).toMatchObject({
      page: 2,
      priority: 3,
      collectionId: 5,
      status: 'PLANNED',
      countryCode: 'JP',
    });
  });

  it('只忽略無效的參數，保留其他條件', () => {
    const query = parse('page=abc&status=UNKNOWN&type=CITY');
    expect(query).toMatchObject({ page: 1, type: 'CITY' });
    expect(query.status).toBeUndefined();
  });

  it('網址省略預設值與空值', () => {
    expect(toListParams(parse('page=1&keyword=&type=CITY')).toString()).toBe('type=CITY');
  });

  it('轉換後再讀回來，條件不變', () => {
    const query = parse('page=3&keyword=京都 清水&collectionId=none&sortBy=name&order=ASC');
    expect(parseListParams(toListParams(query))).toEqual(query);
  });

  it('排序與頁碼不算篩選條件', () => {
    expect(countActiveFilters(parse('page=2&sortBy=name&order=ASC'))).toBe(0);
    expect(countActiveFilters(parse('status=PLANNED&keyword=京都'))).toBe(2);
  });
});
