import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/product.module';
import { BrandsModule } from './brand/brand.module';
import { CategoriesModule } from './category/category.module';
import { OrdersModule } from './order/order.module';
import { PaymentsModule } from './payment/payment.module';
import { CartModule } from './cart/cart.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),

    TypeOrmModule.forRoot({
      type: process.env.DB_TYPE as any || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASS || '1111',
      database: process.env.DB_NAME || 'promax_shop',
      autoLoadEntities: true,
      synchronize: true
    }),

    AuthModule,
    UsersModule,
    ProductsModule,
    BrandsModule,
    CategoriesModule,
    OrdersModule,
    CartModule,
    PaymentsModule
  ]
})
export class AppModule {}
