import { Schema, SchemaFactory, Prop } from "@nestjs/mongoose";
import { Document } from "mongoose";

@Schema()
export class Product extends Document {

    @Prop({ type: String, required: true })
    seller_id: string;

    @Prop({ type: String, required: true })
    seller_fullname: string;

    @Prop({ required: true })
    product_name: string;

    @Prop({ required: true })
    product_image: string;

    @Prop({ required: true })
    stock: number;

    @Prop({ required: true })
    product_price: string;

    @Prop()
    old_price: string;

    @Prop({ type: String, required: true })
    category: string

    @Prop({
        type: String,
        enum: ['Black', 'White', 'Red', 'Blue'],
        required: function () {
            return this.category === 'Phone';
        }
    })
    color: string;

    @Prop({
        type: String,
        enum: ['16GB', '32GB', '64GB', '128GB', '256GB'],
        required: function () {
            return this.category === 'Phone';
        }
    })
    storage: string;

    @Prop({
        required: function () {
            return this.category === 'Phone' || this.category === 'Laptop';
        }
    })
    screen_size: number;

    @Prop({
        required: function () {
            return this.category === 'Phone' || this.category === 'Laptop';
        }
    })
    cpu: string;

    @Prop({
        required: function () {
            return this.category === 'Phone' || this.category === 'Laptop';
        }
    })
    number_of_cores: number;

    @Prop({
        required: function () {
            return this.category === 'Phone' || this.category === 'Laptop' || this.category === 'Camera';
        }
    })
    main_camera: string;

    @Prop()
    front_camera: string;

    @Prop({
        required: function () {
            return ['Phone', 'Laptop', 'Smart Watch', 'Headphone'].includes(this.category);
        }
    })
    battery_capacity: string;

    @Prop({ required: true })
    description: string;

    @Prop()
    weight: string;

    @Prop({ required: true })
    guaranteed: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
