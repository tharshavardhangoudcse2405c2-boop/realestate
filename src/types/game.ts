export type GameMode = 'career' | 'sandbox' | 'challenge';

export type GraphicsQuality = 'ultra' | 'high' | 'medium' | 'low';

export type TimeOfDay = 'morning' | 'afternoon' | 'golden_hour' | 'night';

export type WeatherCondition = 'clear' | 'monsoon_rain' | 'overcast';

export type LanguageCode = 'en' | 'hi' | 'te';

export type CityId = 'hyderabad' | 'mumbai' | 'bengaluru' | 'delhi_ncr' | 'chennai' | 'pune';

export type NeighbourhoodId =
  | 'gachibowli'
  | 'hitec_city'
  | 'madhapur'
  | 'kondapur'
  | 'kukatpally'
  | 'miyapur'
  | 'jubilee_hills'
  | 'banjara_hills'
  | 'secunderabad'
  | 'uppal'
  | 'financial_district'
  | 'shamshabad';

export type PropertyCategory = 'residential' | 'commercial' | 'land';

export type PropertySubType =
  | '1 BHK'
  | '2 BHK'
  | '3 BHK'
  | '4 BHK'
  | 'Villa'
  | 'Duplex House'
  | 'Penthouse'
  | 'Luxury Apartment'
  | 'Independent House'
  | 'Shop'
  | 'Office'
  | 'Hotel'
  | 'Shopping Complex'
  | 'Shopping Mall'
  | 'Warehouse'
  | 'IT Park'
  | 'Residential Plot'
  | 'Commercial Plot'
  | 'Industrial Land'
  | 'Agricultural Land'
  | 'Development Land';

export type LegalStatus = 'clear_title' | 'rera_pending' | 'encumbrance_alert' | 'title_dispute';

export type SellerPersonality =
  | 'urgent_nri'
  | 'tough_investor'
  | 'bank_recovery'
  | 'corporate_developer'
  | 'family_owner';

export type ExteriorMaterialStyle = 'travertine' | 'exposed_brick' | 'glass_curtain' | 'heritage_plaster';
export type InteriorFinishStyle = 'modern_minimal' | 'italian_luxury' | 'warm_teak' | 'executive_slate';

export interface CharacterConfig {
  name: string;
  skinTone: string;
  hairStyle: 'executive' | 'classic_part' | 'cropped' | 'bun';
  hairColor: string;
  outfit: 'formal_suit' | 'smart_casual' | 'site_engineer';
  suitColor: string;
  glasses: boolean;
}

export interface CityInfo {
  id: CityId;
  name: string;
  state: string;
  tagline: string;
  avgRateSqFt: number;
  growthRate: number;
  unlockLevel: number;
  expansionCost: number;
  unlocked: boolean;
}

export interface Neighbourhood {
  id: NeighbourhoodId;
  cityId: CityId;
  name: string;
  zoneType: 'IT Corridor' | 'Luxury Enclave' | 'Residential Hub' | 'Commercial Core' | 'Industrial & Airport';
  description: string;
  baseRateSqFt: number;
  rentalDemand: number; // 1 - 100
  commercialActivity: number; // 1 - 100
  infrastructureScore: number; // 1 - 100
  metroConnected: boolean;
  populationDensity: 'Very High' | 'High' | 'Medium' | 'Emerging';
  worldX: number;
  worldZ: number;
  accentColor: string;
}

export interface InspectionIssue {
  id: string;
  system: 'Walls & Paint' | 'Electrical' | 'Plumbing' | 'Flooring' | 'Structural' | 'Elevator' | 'Waterproofing' | 'Legal Due Diligence';
  severity: 'minor' | 'moderate' | 'critical';
  description: string;
  repairCost: number;
  repaired: boolean;
}

export interface InspectionReport {
  inspected: boolean;
  structuralScore: number;
  wallCondition: number;
  electricalHealth: number;
  plumbingHealth: number;
  flooringQuality: number;
  exteriorScore: number;
  legalVerified: boolean;
  issues: InspectionIssue[];
  estimatedRepairTotal: number;
}

export interface NegotiationState {
  active: boolean;
  sellerName: string;
  personality: SellerPersonality;
  askingPrice: number;
  sellerFloorPrice: number;
  lastOffer: number;
  sellerCounter: number;
  round: number;
  maxRounds: number;
  status: 'open' | 'accepted' | 'rejected' | 'walked_away';
  paymentTerms: 'full_cash' | 'bank_loan' | 'staged_30_70';
  history: Array<{ sender: 'player' | 'seller'; message: string; amount?: number }>;
}

export interface PropertyListing {
  id: string;
  title: string;
  cityId: CityId;
  neighbourhoodId: NeighbourhoodId;
  category: PropertyCategory;
  subType: PropertySubType;
  price: number;
  marketValuation: number;
  areaSqFt: number;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  parkingSlots: number;
  condition: number; // 0 - 100
  monthlyRentEstimate: number;
  ownerType: 'market' | 'player' | 'competitor' | 'bank_auction';
  ownerName: string;
  legalStatus: LegalStatus;
  reraId: string;
  ecStatus: string;
  zoning: 'Residential' | 'Commercial' | 'Mixed-Use' | 'Industrial';
  sellerPersonality: SellerPersonality;
  imageUrl: string;
  worldPos: { x: number; z: number; rotY: number };
  footprint: { w: number; d: number; h: number };
  exteriorStyle: ExteriorMaterialStyle;
  interiorStyle: InteriorFinishStyle;
  isConstructedCustom?: boolean;
  constructionId?: string;
  inspection: InspectionReport;
  listedForSale: boolean;
  listedForRent: boolean;
  askingRent: number;
  tenantId?: string;
  isPersonalHome?: boolean;
}

export interface TenantProfile {
  id: string;
  name: string;
  segment: 'IT Employee' | 'Family' | 'Student' | 'Retail Business' | 'Corporate Lease';
  occupation: string;
  creditScore: number;
  monthlyBudget: number;
  offeredRent: number;
  securityDepositMonths: number;
  leaseMonths: number;
  reliability: number; // 0 - 100
  propertyId: string;
  monthsActive: number;
  satisfaction: number; // 0 - 100
  latePaymentMonths: number;
  activeComplaint?: string;
}

export type ConstructionStageName =
  | 'Land & Title Verification'
  | 'Architect & Floor Plan'
  | 'Municipal & RERA Permissions'
  | 'Excavation'
  | 'Foundation & Pillars'
  | 'Structural Framework & Slabs'
  | 'Brickwork, Plumbing & Electrical'
  | 'Plastering, Flooring & Painting'
  | 'Interior Finishing & Occupancy Cert';

export interface BuildingDesignSpec {
  projectName: string;
  buildingType: 'Independent House' | 'Apartment Complex' | 'Luxury Villa' | 'Commercial Tower' | 'Shopping Complex' | 'Warehouse' | 'Gated Community';
  floors: number;
  bedroomsPerUnit: number;
  bathroomsPerUnit: number;
  balconies: number;
  hasElevator: boolean;
  parkingCapacity: number;
  exteriorStyle: ExteriorMaterialStyle;
  interiorStyle: InteriorFinishStyle;
  landscapingTier: 'standard' | 'courtyard' | 'luxury_resort';
  estimatedCost: number;
  estimatedMarketValue: number;
  estimatedMonthlyRent: number;
  durationMonths: number;
}

export interface ConstructionProject {
  id: string;
  landPropertyId: string;
  neighbourhoodId: NeighbourhoodId;
  spec: BuildingDesignSpec;
  currentStageIndex: number; // 0..8
  progressPct: number; // 0..100
  monthsElapsed: number;
  totalSpent: number;
  qualityScore: number;
  architectHired: boolean;
  permitsApproved: boolean;
  contractorTier: 'standard' | 'tier1_lnt' | 'premium_boutique';
  materialsStocked: boolean;
  completed: boolean;
  worldPos: { x: number; z: number; rotY: number };
}

export interface LoanAccount {
  id: string;
  type: 'Home Loan' | 'Construction Loan' | 'Land Loan' | 'Business Line';
  principal: number;
  remainingPrincipal: number;
  annualRatePct: number;
  tenureMonths: number;
  monthsRemaining: number;
  monthlyEmi: number;
  linkedPropertyId?: string;
}

export interface BankTransaction {
  id: string;
  month: number;
  year: number;
  category: 'Property Purchase' | 'Property Sale' | 'Rental Income' | 'Loan EMI' | 'Loan Disbursal' | 'Construction' | 'Maintenance' | 'Salaries' | 'Marketing' | 'Stamp Duty & Legal' | 'Auction EMD';
  description: string;
  amount: number; // positive = inflow, negative = outflow
  account: 'personal' | 'business';
}

export interface AuctionItem {
  id: string;
  propertyId: string;
  title: string;
  neighbourhoodId: NeighbourhoodId;
  auctionType: 'Bank SARFAESI Auction' | 'HMDA Land E-Auction' | 'Distressed Developer Sale';
  reservePrice: number;
  emdDeposit: number;
  currentBid: number;
  highestBidder: string;
  playerDepositedEmd: boolean;
  roundsRemaining: number;
  status: 'upcoming' | 'live' | 'won' | 'lost';
  competitorBids: Array<{ company: string; amount: number }>;
}

export interface Employee {
  id: string;
  name: string;
  role: 'Property Broker' | 'Site Engineer' | 'Chief Architect' | 'Chartered Accountant' | 'Corporate Lawyer' | 'Marketing Lead' | 'Property Manager';
  department: 'Sales' | 'Construction' | 'Design' | 'Finance' | 'Legal' | 'Marketing' | 'Operations';
  monthlySalary: number;
  skillRating: number; // 1 - 100
  productivityBonus: string;
  hired: boolean;
}

export interface MarketingCampaign {
  id: string;
  channel: 'Property Portal Featured' | 'Newspaper Front Jacket' | 'HITEC Metro Billboards' | 'Broker Network Meet' | 'Luxury Expo Pavilion';
  monthlyCost: number;
  leadBoostPct: number;
  active: boolean;
  enquiriesGenerated: number;
}

export interface CompetitorCompany {
  id: string;
  name: string;
  hqNeighbourhood: NeighbourhoodId;
  netWorth: number;
  propertiesOwned: number;
  activeConstructions: number;
  strategy: 'Aggressive Land Bank' | 'Luxury Residential' | 'Commercial IT Leasing' | 'Distressed Auctions';
  reputation: number;
  lastAction: string;
}

export interface VehicleItem {
  id: string;
  name: string;
  category: 'Motorcycle' | 'Hatchback' | 'Sedan' | 'SUV' | 'Luxury Sedan' | 'Construction Truck';
  price: number;
  topSpeedKmh: number;
  handling: number;
  fuelCapacityL: number;
  fuelLevelPct: number;
  conditionPct: number;
  colorHex: string;
  owned: boolean;
}

export interface EconomyEvent {
  id: string;
  title: string;
  description: string;
  impactSummary: string;
  affectedNeighbourhoods: NeighbourhoodId[];
  priceMultiplierDelta: number;
  rentDemandDelta: number;
  monthTriggered: number;
  yearTriggered: number;
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardReputation: number;
  completed: boolean;
  progressText: string;
}

export interface CompanyProfile {
  founded: boolean;
  name: string;
  emblem: 'compass' | 'tower' | 'crown' | 'arch';
  officeNeighbourhood: NeighbourhoodId;
  officeTier: 'Small Cubicle' | 'Boutique Studio' | 'Corporate Floor' | 'Signature HQ Tower';
  reputation: number; // 0 - 100
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  timeOfDay: TimeOfDay;
  weather: WeatherCondition;
  audioEnabled: boolean;
  audioVolume: number;
  language: LanguageCode;
  showControlsHint: boolean;
}

export interface GameState {
  version: number;
  mode: GameMode;
  started: boolean;
  month: number; // 1..12
  year: number;
  totalMonthsElapsed: number;
  personalCash: number;
  businessBalance: number;
  creditScore: number; // 300..900
  careerLevel: number; // 1..6
  playerPos: { x: number; z: number; rotY: number };
  currentNeighbourhood: NeighbourhoodId;
  drivingVehicleId: string | null;
  character: CharacterConfig;
  company: CompanyProfile;
  cities: CityInfo[];
  neighbourhoods: Neighbourhood[];
  properties: PropertyListing[];
  tenants: TenantProfile[];
  pendingApplications: TenantProfile[];
  constructions: ConstructionProject[];
  loans: LoanAccount[];
  transactions: BankTransaction[];
  auctions: AuctionItem[];
  employees: Employee[];
  campaigns: MarketingCampaign[];
  competitors: CompetitorCompany[];
  vehicles: VehicleItem[];
  missions: MissionItem[];
  economyHistory: EconomyEvent[];
  marketCycle: 'Expansion' | 'Boom' | 'Correction' | 'Steady Growth';
  repoRatePct: number;
  settings: GameSettings;
  lastSavedAt: string | null;
}

export interface SaveSlotSummary {
  slotId: string;
  label: string;
  mode: GameMode;
  companyName: string;
  careerLevel: number;
  netWorth: number;
  month: number;
  year: number;
  savedAt: string;
}
