import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

@Schema()
export class User extends Document {
  @Prop({ required: true })
  fullname: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: String, enum: ['user', 'admin'], default: 'admin' })
  role: string;

  @Prop()
  verificationCode?: string;
  static role: any;
}

export const UserSchema = SchemaFactory.createForClass(User);
