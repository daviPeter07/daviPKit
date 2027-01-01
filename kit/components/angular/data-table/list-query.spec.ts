import { expect, it } from 'vitest';
import { type Filter, listUrl, readListQuery, writeListQuery } from './list-query';

const filters: Filter[] = [
  { name: 'active', label: 'Situação', options: [{ value: 'true', label: 'Ativos' }] },
];

it('reads what is valid and ignores the rest', () => {
  expect(
    readListQuery(
      { page: '3', pageSize: '50', search: ' café ', active: 'true', other: 'x' },
      filters,
    ),
  ).toEqual({ page: 3, pageSize: 50, search: 'café', filters: { active: 'true' } });

  for (const page of ['0', '-1', '1.5', 'x', '', '9999999', null, ['2', '3']]) {
    expect(readListQuery({ page }).page).toBe(1);
  }
  expect(readListQuery({ pageSize: '1000', active: 'maybe' }, filters)).toEqual({
    page: 1,
    pageSize: 20,
    search: '',
    filters: {},
  });
});

it('writes only what is not the default', () => {
  expect(writeListQuery(readListQuery({}))).toEqual({});
  const query = { page: '2', search: 'a&b', active: 'true' };
  expect(writeListQuery(readListQuery(query, filters))).toEqual(query);
  expect(listUrl('/api/items', readListQuery({}))).toBe('/api/items');
  expect(listUrl('/api/items', readListQuery(query, filters))).toBe(
    '/api/items?page=2&search=a%26b&active=true',
  );
});
