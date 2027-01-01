import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type Product } from '../../generated/prisma/client.js';
import { normalize } from '../../shared/normalize.js';
import type { Page } from '../../shared/pagination.js';
import { PrismaService } from '../../shared/prisma.service.js';
import type { CreateProduct, ListProducts, UpdateProduct } from './products.schemas.js';

// Only what the client needs, by name, so that a new column does not leak.
const toResponse = ({ id, name, price, active, createdAt, updatedAt }: Product) => ({
  id,
  name,
  price: price.toFixed(2), // on its own, Decimal turns 10.50 into "10.5"
  active,
  createdAt,
  updatedAt,
});
type ProductResponse = ReturnType<typeof toResponse>;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ page, pageSize, search, active }: ListProducts): Promise<Page<ProductResponse>> {
    const where: Prisma.ProductWhereInput = {
      active,
      ...(search && { sortName: { contains: escapeLike(normalize(search)) } }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: [{ sortName: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: items.map(toResponse), page, pageSize, total };
  }

  async get(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Produto não encontrado');
    return toResponse(product);
  }

  async create(data: CreateProduct) {
    return toResponse(await this.prisma.product.create({ data: withSortName(data) }).catch(explain));
  }

  async update(id: string, data: UpdateProduct) {
    return toResponse(await this.prisma.product.update({ where: { id }, data: withSortName(data) }).catch(explain));
  }

  async remove(id: string) {
    await this.prisma.product.delete({ where: { id } }).catch(explain);
  }
}

// Saved together with the name, always here.
const withSortName = <T extends { name?: string }>(data: T) => ({
  ...data,
  sortName: (data.name === undefined ? undefined : normalize(data.name)) as T['name'],
});

// % and _ are wildcards in LIKE. The person who searches for them wants the character.
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

// The database decides what is a duplicate: checking first and saving later
// fails when two requests arrive together.
function explain(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new ConflictException('Já existe um produto com este nome');
    if (error.code === 'P2025') throw new NotFoundException('Produto não encontrado');
  }
  throw error;
}
