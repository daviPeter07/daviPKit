import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { Allow } from '../auth/permissions.js'; // dp:auth
import {
  type CreateProduct,
  createProduct,
  type ListProducts,
  listProducts,
  type UpdateProduct,
  updateProduct,
} from './products.schemas.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Allow('products:read') // dp:auth
  @Get()
  list(@Query({ schema: listProducts }) query: ListProducts) {
    return this.products.list(query);
  }

  @Allow('products:read') // dp:auth
  @Get(':id')
  get(@Param('id', { schema: z.uuid() }) id: string) {
    return this.products.get(id);
  }

  @Allow('products:write') // dp:auth
  @Post()
  create(@Body({ schema: createProduct }) body: CreateProduct) {
    return this.products.create(body);
  }

  @Allow('products:write') // dp:auth
  @Patch(':id')
  update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateProduct }) body: UpdateProduct) {
    return this.products.update(id, body);
  }

  @Allow('products:write') // dp:auth
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: z.uuid() }) id: string) {
    return this.products.remove(id);
  }
}
