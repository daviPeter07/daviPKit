/** Up to 7 items: the first, the last and the ones around the current. null is a gap. */
export function pageNumbers(page: number, lastPage: number): (number | null)[] {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (lastPage <= 7) return range(1, lastPage);
  if (page <= 4) return [...range(1, 5), null, lastPage];
  if (page >= lastPage - 3) return [1, null, ...range(lastPage - 4, lastPage)];
  return [1, null, page - 1, page, page + 1, null, lastPage];
}
