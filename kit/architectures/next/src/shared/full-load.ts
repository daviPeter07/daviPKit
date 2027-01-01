/**
 * Opens a page with a full load instead of a client navigation. For when the
 * user changes: nothing of who was here before may stay in memory.
 */
export function fullLoad(page: string) {
  window.location.assign(page);
}
