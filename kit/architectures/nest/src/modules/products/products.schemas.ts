import { z } from 'zod';
import { pageQuery } from '../../shared/pagination.js';

export const createProduct = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(120),
  // Text, not number: a JSON number is read as floating point.
  price: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Informe um valor com até 2 casas decimais'),
  active: z.boolean().optional(),
});
export type CreateProduct = z.infer<typeof createProduct>;

export const updateProduct = createProduct.partial();
export type UpdateProduct = z.infer<typeof updateProduct>;

export const listProducts = pageQuery.extend({
  search: z.string().trim().optional(),
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
export type ListProducts = z.infer<typeof listProducts>;
