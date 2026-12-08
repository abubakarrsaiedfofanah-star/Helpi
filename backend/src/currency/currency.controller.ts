import {
  BadRequestException,
  Controller,
  Get,
  Query,
  ServiceUnavailableException,
} from '@nestjs/common';

const currencyCode = /^[A-Z]{3}$/;
const dailyRateHosts = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies',
  'https://latest.currency-api.pages.dev/v1/currencies',
];

@Controller('currency')
export class CurrencyController {
  @Get('convert')
  async convert(
    @Query('amount') amount: string,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    const value = Number(amount);
    const base = (from || '').toUpperCase();
    const target = (to || '').toUpperCase();
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException('Invalid amount.');
    }
    if (!currencyCode.test(base) || !currencyCode.test(target)) {
      throw new BadRequestException('Use three-letter currency codes.');
    }
    if (base === target) {
      return {
        amount: value,
        from: base,
        to: target,
        rate: 1,
        converted: value,
        source: 'same currency',
        rateDate: new Date().toISOString().slice(0, 10),
      };
    }

    const configuredProvider = process.env.FX_PROVIDER_URL;
    if (configuredProvider) {
      const configuredRate = await this.configuredRate(configuredProvider, base, target);
      if (configuredRate) {
        return this.result(value, base, target, configuredRate.rate, configuredRate.source, configuredRate.rateDate);
      }
    }

    for (const host of dailyRateHosts) {
      try {
        const url = `${host}/${base.toLowerCase()}.min.json`;
        const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (!response.ok) continue;
        const data: any = await response.json();
        const rate = Number(data?.[base.toLowerCase()]?.[target.toLowerCase()]);
        if (Number.isFinite(rate) && rate > 0) {
          return this.result(
            value,
            base,
            target,
            rate,
            'Daily reference rates',
            typeof data.date === 'string' ? data.date : new Date().toISOString().slice(0, 10),
          );
        }
      } catch {
        // Try the alternate public mirror below.
      }
    }

    throw new ServiceUnavailableException('Exchange rates are temporarily unavailable.');
  }

  private async configuredRate(url: string, base: string, target: string) {
    try {
      const endpoint = new URL(url);
      endpoint.searchParams.set('base', base);
      endpoint.searchParams.set('symbols', target);
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) return null;
      const data: any = await response.json();
      const rate = Number(data?.rates?.[target]);
      if (!Number.isFinite(rate) || rate <= 0) return null;
      return {
        rate,
        source: `Configured provider (${endpoint.host})`,
        rateDate: typeof data.date === 'string' ? data.date : new Date().toISOString().slice(0, 10),
      };
    } catch {
      return null;
    }
  }

  private result(
    amount: number,
    from: string,
    to: string,
    rate: number,
    source: string,
    rateDate: string,
  ) {
    return { amount, from, to, rate, converted: amount * rate, source, rateDate };
  }
}
