import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { BrandsModule } from './brands/brands.module';
import { TransactionsModule } from './transactions/transactions.module';
import { CustomersModule } from './customers/customers.module';
import { InvoicesModule } from './invoices/invoices.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { StockTransfersModule } from './stock-transfers/stock-transfers.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    BrandsModule,
    TransactionsModule,
    CustomersModule,
    InvoicesModule,
    AnalyticsModule,
    WarehousesModule,
    StockTransfersModule,
    TelegramModule,
  ],
})
export class AppModule {}
