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

@Injectable()
export class MarketDataService {
  // Basit bellek-içi cache — her istekte dış servisi çağırmamak için.
  // Redis/queue gerektirmeyen en basit çözüm: sadece bir zaman damgası.
  private cachedRates: MarketRates | null = null;
  private cachedAtMs = 0;
  private readonly cacheDurationMs = 5 * 60 * 1000;

  // Ücretsiz, anahtarsız bir altın fiyatı API'si bulunamadığı için gram altın,
  // sabit bir ons/USD referans değeri ile CANLI USD/TRY kurunun çarpımından
  // türetiliyor. USD/EUR/TRY kurları ise gerçek zamanlı çekiliyor.
  private readonly goldPricePerOunceUsd = 2650;

  async getRates(): Promise<MarketRates> {
    const now = Date.now();

    if (this.cachedRates && now - this.cachedAtMs < this.cacheDurationMs) {
      return this.cachedRates;
    }

    try {
      const response = await fetch(
        'https://api.exchangerate-api.com/v4/latest/USD',
      );

      if (!response.ok) {
        throw new Error(`Kur servisi ${response.status} döndü`);
      }

      const data = (await response.json()) as ExchangeRateApiResponse;
      const usdTry = data.rates.TRY;
      const eurTry = usdTry / data.rates.EUR;
      const goldGramTry = (this.goldPricePerOunceUsd / 31.1035) * usdTry;

      this.cachedRates = {
        usdTry: Number(usdTry.toFixed(2)),
        eurTry: Number(eurTry.toFixed(2)),
        goldGramTry: Number(goldGramTry.toFixed(2)),
        updatedAt: new Date(),
      };
      this.cachedAtMs = now;

      return this.cachedRates;
    } catch {
      // Dış servise ulaşılamadıysa, elimizde eski de olsa bir veri varsa onu
      // dönüyoruz — hiç veri hiç göstermemekten daha iyi bir kullanıcı deneyimi.
      if (this.cachedRates) {
        return this.cachedRates;
      }

      throw new ServiceUnavailableException(
        'Piyasa verileri şu anda alınamıyor',
      );
    }
  }
}
