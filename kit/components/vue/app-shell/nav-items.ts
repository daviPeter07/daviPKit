import type { Component } from 'vue'

export type NavItem = { to: string; label: string; icon?: Component }

/** The item of the page, or of the closest page above it: /products/new belongs to /products. */
export function currentItem(items: NavItem[], path: string) {
  return items
    .map((item) => item.to)
    .filter((to) => path === to || (to !== '/' && path.startsWith(`${to}/`)))
    .sort((a, b) => b.length - a.length)[0]
}
