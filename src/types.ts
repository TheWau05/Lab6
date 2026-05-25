export interface CountryDetail {
  countryCode: string;
  countryName: string;
  localCurrency: string;
  currencySymbol: string;
  localPrice: number;
  usdPrice: number;
  mxnPrice: number;
  minWageHourlyLocal: number;
  hoursToEarn: number;
  contextNote: string;
}

export interface ComparisonResult {
  itemName: string;
  description: string;
  countries: CountryDetail[];
  globalAverageMxn: number;
  cheapestCountry: string;
  mostExpensiveCountry: string;
  analysisInsights: string;
}

export interface PresetItem {
  id: string;
  name: string;
  category: string;
  emoji: string;
}
