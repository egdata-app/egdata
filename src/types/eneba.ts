export type EnebaPlatform =
  | "epic"
  | "steam"
  | "gog"
  | "ubisoft"
  | "ea"
  | "windows"
  | "rockstar"
  | "battlenet"
  | "bethesda"
  | "zenimax"
  | "other_pc";

export interface EnebaOfferListing {
  slug: string;
  title: string;
  platform: EnebaPlatform;
  platformLabel: string;
  region: string;
  activatableCountries: string[];
  priceAmount: number | null;
  priceAmountEur?: number | null;
  priceCurrency: string;
  imageLink?: string | null;
  link?: string | null;
  edition?: string | null;
  url: string;
}

export interface OfferEnebaData {
  offerId: string;
  available: boolean;
  country: string;
  currency?: string | null;
  edition: string | null;
  matchMethod: string | null;
  confidence: number | null;
  availablePlatforms: EnebaPlatform[];
  lowestPrice?: number | null;
  lowestPriceEur: number | null;
  bestOffer: EnebaOfferListing | null;
  offers: EnebaOfferListing[];
  updatedAt: string | null;
}
