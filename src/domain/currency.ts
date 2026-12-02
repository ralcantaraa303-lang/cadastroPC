import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { usePreferencesStore } from '@/store/usePreferencesStore';

export const DEFAULT_USD_TO_BRL_RATE = 5.8;

export type CurrencyCode = 'BRL' | 'USD';

export function isPortugueseLanguage(language?: string): boolean {
  return Boolean(language && language.toLowerCase().startsWith('pt'));
}

export function getCurrencyCode(language?: string): CurrencyCode {
  return isPortugueseLanguage(language) ? 'BRL' : 'USD';
}

export function getCurrencySymbol(language?: string): 'R$' | '$' {
  return isPortugueseLanguage(language) ? 'R$' : '$';
}

/**
 * Deterministic number formatting that never relies on incomplete Android/Hermes ICU locales.
 */
function formatLocalizedNumber(
  amount: number,
  decimalSep: string,
  thousandSep: string,
  decimals: number
): string {
  const fixed = amount.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep);
  return decimals > 0 && decPart !== undefined
    ? `${withThousands}${decimalSep}${decPart}`
    : withThousands;
}

/**
 * Formats a USD base price into BRL (R$) when language is Portuguese, or USD ($) when English.
 */
export function formatCurrencyPrice(
  priceUsd: number,
  language = 'en',
  naLabel?: string,
  usdToBrlRate = DEFAULT_USD_TO_BRL_RATE
): string {
  const isPt = isPortugueseLanguage(language);
  const fallbackNa = naLabel ?? (isPt ? 'N/D' : 'N/A');

  if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
    return fallbackNa;
  }

  if (isPt) {
    const safeRate =
      Number.isFinite(usdToBrlRate) && usdToBrlRate > 0
        ? usdToBrlRate
        : DEFAULT_USD_TO_BRL_RATE;
    const brl = priceUsd * safeRate;
    return `R$ ${formatLocalizedNumber(brl, ',', '.', 2)}`;
  }

  const hasCents = Math.abs(priceUsd - Math.round(priceUsd)) >= 0.01;
  return `$${formatLocalizedNumber(priceUsd, '.', ',', hasCents ? 2 : 0)}`;
}

export function formatZeroCurrency(language = 'en'): string {
  return isPortugueseLanguage(language) ? 'R$ 0,00' : '$0';
}

/**
 * Fetches live USD -> BRL rate from Frankfurter public API without requiring an API key.
 * Returns null if offline or unreachable so the app silently keeps the cached/default rate.
 */
export async function fetchLiveUsdToBrlRate(): Promise<number | null> {
  try {
    const response = await fetch('https://api.frankfurter.dev/v1/latest?from=USD&to=BRL', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { rates?: { BRL?: unknown } };
    const rate = Number(data?.rates?.BRL);
    return Number.isFinite(rate) && rate > 0.5 && rate < 50 ? Number(rate.toFixed(2)) : null;
  } catch {
    return null;
  }
}

/**
 * Reactive hook that automatically formats all USD prices into BRL (R$) in PT
 * or USD ($) in EN whenever the user switches language.
 */
export function useCurrencyFormatter() {
  const { i18n, t } = useTranslation();
  const usdToBrlRate = usePreferencesStore((s) => s.usdToBrlRate);
  const language = i18n.language || 'pt';

  const formatPrice = useCallback(
    (priceUsd: number, naLabel?: string) =>
      formatCurrencyPrice(priceUsd, language, naLabel ?? t('common.na'), usdToBrlRate),
    [language, t, usdToBrlRate]
  );

  const formatZero = useCallback(() => formatZeroCurrency(language), [language]);

  return {
    formatPrice,
    formatZero,
    language,
    usdToBrlRate,
    currencyCode: getCurrencyCode(language),
    currencySymbol: getCurrencySymbol(language),
  };
}

