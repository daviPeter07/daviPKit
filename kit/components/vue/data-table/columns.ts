export type Column = {
  /** The name of its slot in the table: `#cell-<key>`. */
  key: string
  header: string
  /** For numbers and money. */
  align?: 'right'
  /** Hidden on narrow screens. */
  secondary?: boolean
}
