import { Module } from '@nestjs/common';

import { MarketDataService } from './market-data.service';
import { MarketDataController } from './market-data.controller';

// Bu modülün veritabanıyla hiç işi yok — kurlar bellek-içi cache'te tutuluyor,
// bu yüzden diğer modüllerin aksine TypeOrmModule.forFeature() import etmiyor.
@Module({
  controllers: [MarketDataController],
  providers: [MarketDataService],
})
export class MarketDataModule {}
