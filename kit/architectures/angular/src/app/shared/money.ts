const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** "1234.50" → "R$ 1.234,50". The text goes straight to Intl, without losing cents as a number would. */
export const formatMoney = (value: string) => brl.format(value as unknown as number);

/** What a person types, "1.234,50", as the API expects it, "1234.50". */
export function parseMoney(text: string) {
  const clean = text.replace(/R\$|\s/g, '');
  return clean.includes(',') ? clean.replaceAll('.', '').replace(',', '.') : clean;
}

/** "1234.50" → "1234,50", to fill a field that the person edits. */
export const moneyToInput = (value: string) => value.replace('.', ',');
