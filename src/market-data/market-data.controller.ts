import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { MarketDataService, MarketRates } from './market-data.service';
import { Public } from '../authentication/decorators/public.decorator';

@ApiTags('market-data')
@Controller('market-data')
export class MarketDataController {
  constructor(private readonly marketDataService: MarketDataService) {}

  @Public()
  @Get()
  getRates(): Promise<MarketRates> {
    return this.marketDataService.getRates();
  }
}
