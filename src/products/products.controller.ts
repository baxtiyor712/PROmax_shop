import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ProductsService } from "../products/products.service";
import {AdminGuard}  from "../guards/admin.guard";

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }
  @Post('add_product')
  @UseGuards(AdminGuard)
  async addproduct(@Req() req, @Body() body: any) {
    const user = req.user;
    return this.productsService.addProduct(body, user);
  }
  @Get('get_one_seller/:sellerFullname')
  async getOneSeller(@Param('sellerFullname') sellerFullname: string) {
    return this.productsService.getOneSeller(sellerFullname);
  }

    @Get('category/:name')
  async getByCategory(@Param('name') name: string) {
    return this.productsService.getByCategory(name);
  }





}