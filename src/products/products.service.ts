import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Product } from "src/entities/product.entity";
import { Category } from "src/entities/category.entity";

@Injectable()
export class ProductsService {
constructor(
  @InjectModel("Product") private productModel: Model<Product>,
  @InjectModel("Category") private categoryModel: Model<Category>,
) {}


async addProduct(data: any, user: { id: string; fullname: string }) {

  const category = await this.categoryModel.findOne({ name: data.category_name });

  if (!category) {
    throw new Error("Bunday category topilmadi. \n Shularga mos categorydan foydalaning: Phones,Smart Watches,Cameras,Headphones,Computers,Gaming");
  }

  const newProduct = await this.productModel.create({
    ...data,
    seller_id: user.id,
    seller_fullname: user.fullname
  });

  await this.categoryModel.updateOne(
    { _id: category._id },
    { $push: { products: newProduct._id } }
  );

  return {
    message: "Product added",
    product: newProduct
  };
}



async getOneSeller(sellerFullname: string) {
  const products = await this.productModel.find({ seller_fullname: sellerFullname })
  return products
}

async getByCategory(categoryName: string) {
  const products = await this.productModel.find({
    category: new RegExp(`^${categoryName}$`, 'i')
  });

  return {
    category: categoryName,
    count: products.length,
    products
  };
}



}


