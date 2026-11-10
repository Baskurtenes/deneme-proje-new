import { Controller, Get } from '@nestjs/common';

import { MarketDataService, MarketRates } from './market-data.service';

@Controller('market-data')
export class MarketDataController {
  constructor(private marketDataService: MarketDataService) {}

  @Get()
  getRates(): Promise<MarketRates> {
    return this.marketDataService.getRates();
  }
}
