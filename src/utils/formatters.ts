import { LanguageCode } from '../types/game';

/**
 * Formats an amount in Indian Rupees using standard Indian numbering (Lakhs / Crores)
 */
export function formatINR(amount: number, compact = false): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (compact) {
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${(abs / 1_000).toFixed(1)} K`;
    }
  }

  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function formatArea(sqFt: number): string {
  const sqYds = Math.round(sqFt / 9);
  return `${sqFt.toLocaleString('en-IN')} sq.ft (${sqYds.toLocaleString('en-IN')} sq.yd)`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatGameDate(month: number, year: number): string {
  const idx = ((month - 1) % 12 + 12) % 12;
  return `${MONTHS[idx]} ${year}`;
}

export const CAREER_TITLES = [
  'Level 1 · Beginner Investor',
  'Level 2 · Property Dealer',
  'Level 3 · Small Builder',
  'Level 4 · Real Estate Developer',
  'Level 5 · Major Developer',
  'Level 6 · National Real Estate Tycoon',
];

export const UI_TRANSLATIONS: Record<
  LanguageCode,
  {
    tagline: string;
    cash: string;
    bank: string;
    netWorth: string;
    nextMonth: string;
    map: string;
    marketplace: string;
    portfolio: string;
    construction: string;
    auctions: string;
    banking: string;
    company: string;
    settings: string;
    walk: string;
    drive: string;
    inspect: string;
  }
> = {
  en: {
    tagline: 'Dream Small. Build Big. Own India.',
    cash: 'Personal Cash',
    bank: 'Business Bank',
    netWorth: 'Net Worth',
    nextMonth: 'Advance Month',
    map: 'City Map',
    marketplace: 'Marketplace',
    portfolio: 'My Properties',
    construction: 'Build & Design',
    auctions: 'Auctions',
    banking: 'Banking',
    company: 'Company & AI',
    settings: 'Settings & Save',
    walk: 'Walk',
    drive: 'Drive',
    inspect: 'Inspect Property',
  },
  hi: {
    tagline: 'छोटा सोचो। बड़ा बनाओ। भारत का निर्माण करो।',
    cash: 'नकद राशि',
    bank: 'व्यापार बैंक',
    netWorth: 'कुल संपत्ति',
    nextMonth: 'अगला महीना',
    map: 'शहर का नक्शा',
    marketplace: 'प्रॉपर्टी बाज़ार',
    portfolio: 'मेरी संपत्तियां',
    construction: 'निर्माण और डिज़ाइन',
    auctions: 'नीलामी',
    banking: 'बैंकिंग',
    company: 'कंपनी और बाज़ार',
    settings: 'सेटिंग्स और सेव',
    walk: 'पैदल चलें',
    drive: 'ड्राइव करें',
    inspect: 'निरीक्षण करें',
  },
  te: {
    tagline: 'చిన్నగా కలలు కనండి. పెద్దగా నిర్మించండి.',
    cash: 'నగదు',
    bank: 'బిజినెస్ బ్యాంక్',
    netWorth: 'నికర ఆస్తి',
    nextMonth: 'తదుపరి నెల',
    map: 'నగర మ్యాప్',
    marketplace: 'మార్కెట్‌ప్లేస్',
    portfolio: 'నా ఆస్తులు',
    construction: 'నిర్మాణం & డిజైన్',
    auctions: 'వేలం',
    banking: 'బ్యాంకింగ్',
    company: 'కంపెనీ & మార్కెట్',
    settings: 'సెట్టింగ్స్ & సేవ్',
    walk: 'నడవండి',
    drive: 'డ్రైవ్ చేయండి',
    inspect: 'తనిఖీ చేయండి',
  },
};
