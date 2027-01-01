/** "Açúcar" → "acucar". To search and order without caring about accents and case. */
export const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
