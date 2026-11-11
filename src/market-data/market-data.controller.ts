import { Controller, Get } from '@nestjs/common';

import { MarketDataService, MarketRates } from './market-data.service';
import { Public } from '../authentication/decorators/public.decorator';

@Controller('market-data')
export class MarketDataController {
  constructor(private marketDataService: MarketDataService) {}

  @Public()
  @Get()
  getRates(): Promise<MarketRates> {
    return this.marketDataService.getRates();
  }
}
