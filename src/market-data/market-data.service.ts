import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface MarketRates {
  usdTry: number;
  eurTry: number;
  goldGramTry: number;
  updatedAt: Date;
}

interface ExchangeRateApiResponse {
  rates: Record<string, number>;
}

interface GoldApiResponse {
  price: number;
}

const TROY_OUNCE_IN_GRAMS = 31.1035;

@Injectable()
export class MarketDataService {
  private cachedRates: MarketRates | null = null;
  private cachedAtMs = 0;
  private readonly cacheDurationMs = 5 * 60 * 1000;

  async getRates(): Promise<MarketRates> {
    const now = Date.now();

    if (this.cachedRates && this.isCacheFresh(now)) {
      return this.cachedRates;
    }

    try {
      this.cachedRates = await this.fetchLatestRates();
      this.cachedAtMs = now;

      return this.cachedRates;
    } catch {
      if (this.cachedRates) {
        return this.cachedRates;
      }

      throw new ServiceUnavailableException(
        'Piyasa verileri şu anda alınamıyor',
      );
    }
  }

  private isCacheFresh(now: number): boolean {
    const cacheAgeMs = now - this.cachedAtMs;

    return cacheAgeMs < this.cacheDurationMs;
  }

  private async fetchLatestRates(): Promise<MarketRates> {
    const [exchangeResponse, goldResponse] = await Promise.all([
      fetch('https://api.exchangerate-api.com/v4/latest/USD'),
      fetch('https://api.gold-api.com/price/XAU'),
    ]);

    if (!exchangeResponse.ok) {
      throw new Error(`Kur servisi ${exchangeResponse.status} döndü`);
    }

    if (!goldResponse.ok) {
      throw new Error(`Altın fiyatı servisi ${goldResponse.status} döndü`);
    }

    const exchangeData =
      (await exchangeResponse.json()) as ExchangeRateApiResponse;
    const goldData = (await goldResponse.json()) as GoldApiResponse;

    const usdTry = exchangeData.rates.TRY;
    const eurTry = usdTry / exchangeData.rates.EUR;
    const goldOuncePriceUsd = goldData.price;
    const goldGramTry = (goldOuncePriceUsd / TROY_OUNCE_IN_GRAMS) * usdTry;

    return {
      usdTry: Number(usdTry.toFixed(2)),
      eurTry: Number(eurTry.toFixed(2)),
      goldGramTry: Number(goldGramTry.toFixed(2)),
      updatedAt: new Date(),
    };
  }
}
