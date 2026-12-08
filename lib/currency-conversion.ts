// Currency conversion utility with real-time exchange rates
// Using a reliable free API for exchange rates

export interface ExchangeRates {
  USD: number;
  EUR: number;
  GBP: number;
  CAD: number;
  AUD: number;
  INR: number;
}

// Base rates (1 USD = X currency)
const BASE_RATES: ExchangeRates = {
  USD: 1,
  EUR: 0.92, // 1 USD = 0.92 EUR (approximate)
  GBP: 0.79, // 1 USD = 0.79 GBP (approximate)
  CAD: 1.35, // 1 USD = 1.35 CAD (approximate)
  AUD: 1.52, // 1 USD = 1.52 AUD (approximate)
  INR: 83.0, // 1 USD = 83.0 INR (approximate)
};

// Currency symbols and formatting
export const CURRENCY_INFO = {
  USD: { symbol: "$", name: "US Dollar", code: "USD" },
  INR: { symbol: "₹", name: "Indian Rupee", code: "INR" },
  EUR: { symbol: "€", name: "Euro", code: "EUR" },
  GBP: { symbol: "£", name: "British Pound", code: "GBP" },
  CAD: { symbol: "C$", name: "Canadian Dollar", code: "CAD" },
  AUD: { symbol: "A$", name: "Australian Dollar", code: "AUD" },
};

// Cache for exchange rates
let exchangeRatesCache: ExchangeRates | null = null;
let lastFetchTime = 0;
const CACHE_DURATION = 1000 * 60 * 60; // 1 hour

/**
 * Fetch real-time exchange rates from a free API
 */
async function fetchExchangeRates(): Promise<ExchangeRates> {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    const data = await response.json();
    
    return {
      USD: 1,
      EUR: data.rates.EUR || BASE_RATES.EUR,
      GBP: data.rates.GBP || BASE_RATES.GBP,
      CAD: data.rates.CAD || BASE_RATES.CAD,
      AUD: data.rates.AUD || BASE_RATES.AUD,
      INR: data.rates.INR || BASE_RATES.INR,
    };
  } catch (error) {
    console.warn('Failed to fetch exchange rates, using cached/base rates:', error);
    return exchangeRatesCache || BASE_RATES;
  }
}

/**
 * Get current exchange rates (cached for 1 hour)
 */
export async function getExchangeRates(): Promise<ExchangeRates> {
  const now = Date.now();
  
  // Return cached rates if still valid
  if (exchangeRatesCache && (now - lastFetchTime) < CACHE_DURATION) {
    return exchangeRatesCache;
  }
  
  // Fetch new rates
  const rates = await fetchExchangeRates();
  exchangeRatesCache = rates;
  lastFetchTime = now;
  
  return rates;
}

/**
 * Convert amount from one currency to another
 */
export async function convertCurrency(
  amount: number,
  fromCurrency: keyof ExchangeRates,
  toCurrency: keyof ExchangeRates
): Promise<number> {
  const rates = await getExchangeRates();
  
  // Convert to USD first (base currency)
  const usdAmount = amount / rates[fromCurrency];
  
  // Convert from USD to target currency
  return usdAmount * rates[toCurrency];
}

/**
 * Format currency amount with proper symbol and formatting
 */
export function formatCurrency(amount: number, currency: keyof ExchangeRates): string {
  const currencyInfo = CURRENCY_INFO[currency];
  const symbol = currencyInfo.symbol;
  
  // Special formatting for INR (no decimals)
  if (currency === 'INR') {
    return `${symbol}${Math.round(amount).toLocaleString()}`;
  }
  
  // Format with 2 decimal places for other currencies
  return `${symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Get suggested rate ranges for different currencies
 */
export function getSuggestedRateRanges(currency: keyof ExchangeRates) {
  const ranges = {
    USD: { min: 0, max: 8000, step: 25 },
    EUR: { min: 5, max: 460, step: 25 },
    GBP: { min: 0, max: 395, step: 20 },
    CAD: { min: 0, max: 675, step: 35 },
    AUD: { min: 0, max: 760, step: 40 },
    INR: { min: 0, max: 200000, step: 2000 }, // Limited to 2 lakhs
  };
  
  return ranges[currency] || ranges.USD;
}

/**
 * Validate if a rate is reasonable for the selected currency
 */
export function validateRateRange(min: number, max: number, currency: keyof ExchangeRates): {
  isValid: boolean;
  message?: string;
} {
  const ranges = getSuggestedRateRanges(currency);
  
  // For USD, be more permissive - allow any reasonable values
  if (currency === 'USD') {
    if (min < 0) {
      return {
        isValid: false,
        message: "Minimum rate cannot be negative"
      };
    }
    
    if (max > 8000) {
      return {
        isValid: false,
        message: "Maximum rate cannot exceed $8,000 for USD"
      };
    }
    
    if (min > max) {
      return {
        isValid: false,
        message: "Minimum rate cannot be greater than maximum rate"
      };
    }
    
    return { isValid: true };
  }
  
  // For other currencies, use the existing validation
  if (min < ranges.min) {
    return {
      isValid: false,
      message: `Minimum rate should be at least ${formatCurrency(ranges.min, currency)} for ${currency}`
    };
  }
  
  if (max > ranges.max) {
    return {
      isValid: false,
      message: `Maximum rate cannot exceed ${formatCurrency(ranges.max, currency)} for ${currency}`
    };
  }
  
  if (min > max) {
    return {
      isValid: false,
      message: "Minimum rate cannot be greater than maximum rate"
    };
  }
  
  return { isValid: true };
} 