import { ECONOMY_EVENT_POOL, IMG_APARTMENT_TOWER, IMG_COMMERCIAL_IT, IMG_LUXURY_VILLA } from '../data/hyderabadData';
import {
  AuctionItem,
  BankTransaction,
  BuildingDesignSpec,
  ConstructionProject,
  ConstructionStageName,
  GameState,
  LoanAccount,
  NegotiationState,
  PropertyListing,
  SaveSlotSummary,
  TenantProfile,
} from '../types/game';

export const CONSTRUCTION_STAGES: ConstructionStageName[] = [
  'Land & Title Verification',
  'Architect & Floor Plan',
  'Municipal & RERA Permissions',
  'Excavation',
  'Foundation & Pillars',
  'Structural Framework & Slabs',
  'Brickwork, Plumbing & Electrical',
  'Plastering, Flooring & Painting',
  'Interior Finishing & Occupancy Cert',
];

export function calculateNetWorth(state: GameState): number {
  const propertyAssetValue = state.properties
    .filter((p) => p.ownerType === 'player')
    .reduce((sum, p) => sum + p.marketValuation, 0);
  const constructionAssetValue = state.constructions
    .filter((c) => !c.completed)
    .reduce((sum, c) => sum + c.totalSpent * 1.12, 0);
  const totalDebt = state.loans.reduce((sum, l) => sum + l.remainingPrincipal, 0);
  return Math.round(state.personalCash + state.businessBalance + propertyAssetValue + constructionAssetValue - totalDebt);
}

export function calculateTotalLiquidity(state: GameState): number {
  return state.personalCash + state.businessBalance;
}

export function calculateMonthlyRentIncome(state: GameState): number {
  return state.tenants.reduce((sum, t) => sum + t.offeredRent, 0);
}

export function calculateMonthlyExpenses(state: GameState): number {
  const emis = state.loans.reduce((sum, l) => sum + l.monthlyEmi, 0);
  const salaries = state.employees.filter((e) => e.hired).reduce((sum, e) => sum + e.monthlySalary, 0);
  const marketing = state.campaigns.filter((c) => c.active).reduce((sum, c) => sum + c.monthlyCost, 0);
  const officeUpkeep =
    state.company.officeTier === 'Signature HQ Tower'
      ? 180_000
      : state.company.officeTier === 'Corporate Floor'
        ? 75_000
        : state.company.officeTier === 'Boutique Studio'
          ? 28_000
          : 8_000;
  return Math.round(emis + salaries + marketing + officeUpkeep);
}

export function calculateStampDutyAndReg(price: number, hasAccountant: boolean): { stampDuty: number; registration: number; total: number } {
  const dutyRate = hasAccountant ? 0.052 : 0.06; // Telangana 6% stamp + reg optimized with CA
  const regRate = 0.005;
  const stampDuty = Math.round(price * dutyRate);
  const registration = Math.round(price * regRate);
  return { stampDuty, registration, total: stampDuty + registration };
}

export function calculateMonthlyEmi(principal: number, annualRatePct: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return Math.round(principal / tenureMonths);
  const pow = Math.pow(1 + r, tenureMonths);
  return Math.round((principal * r * pow) / (pow - 1));
}

export function computeCareerLevel(state: GameState): number {
  const netWorth = calculateNetWorth(state);
  const ownedCount = state.properties.filter((p) => p.ownerType === 'player').length;
  const completedProjects = state.constructions.filter((c) => c.completed).length;

  if (netWorth >= 250_000_000 && completedProjects >= 2 && state.cities.filter((c) => c.unlocked).length >= 2) return 6;
  if (netWorth >= 90_000_000 && ownedCount >= 5) return 5;
  if (netWorth >= 35_000_000 && (completedProjects >= 1 || ownedCount >= 4)) return 4;
  if (netWorth >= 12_000_000 && ownedCount >= 2) return 3;
  if (netWorth >= 3_500_000 && ownedCount >= 1) return 2;
  return 1;
}

export function deductFunds(state: GameState, amount: number): { personalCash: number; businessBalance: number; ok: boolean } {
  if (state.personalCash + state.businessBalance < amount) {
    return { personalCash: state.personalCash, businessBalance: state.businessBalance, ok: false };
  }
  let pCash = state.personalCash;
  let bBal = state.businessBalance;
  if (bBal >= amount) {
    bBal -= amount;
  } else {
    const remainder = amount - bBal;
    bBal = 0;
    pCash -= remainder;
  }
  return { personalCash: pCash, businessBalance: bBal, ok: true };
}

export function addTransaction(
  state: GameState,
  category: BankTransaction['category'],
  description: string,
  amount: number,
  account: 'personal' | 'business' = 'business'
): BankTransaction[] {
  const tx: BankTransaction = {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    month: state.month,
    year: state.year,
    category,
    description,
    amount,
    account,
  };
  return [tx, ...state.transactions].slice(0, 120);
}

export function createInitialNegotiation(property: PropertyListing): NegotiationState {
  const personality = property.sellerPersonality;
  const floorRatio =
    personality === 'urgent_nri'
      ? 0.84
      : personality === 'bank_recovery'
        ? 0.93
        : personality === 'family_owner'
          ? 0.88
          : personality === 'corporate_developer'
            ? 0.92
            : 0.90;

  const greetingMap: Record<PropertyListing['sellerPersonality'], string> = {
    urgent_nri: `Namaste, I am relocating overseas next month and seeking a clean, quick closure on ${property.title}.`,
    tough_investor: `This asset in ${property.neighbourhoodId.replace('_', ' ')} is appreciating rapidly. Make a serious market offer.`,
    bank_recovery: `Authorized Recovery Officer here. Reserve norms apply; reasonable offers above valuation floor will be reviewed.`,
    corporate_developer: `Welcome to our Sales Desk. Standard developer pricing applies, though payment terms can be discussed.`,
    family_owner: `We have maintained this property with care. We prefer a genuine buyer who values the locality.`,
  };

  return {
    active: true,
    sellerName: property.ownerName,
    personality,
    askingPrice: property.price,
    sellerFloorPrice: Math.round(property.price * floorRatio),
    lastOffer: 0,
    sellerCounter: property.price,
    round: 1,
    maxRounds: 5,
    status: 'open',
    paymentTerms: 'full_cash',
    history: [{ sender: 'seller', message: greetingMap[personality], amount: property.price }],
  };
}

export function evaluateNegotiationOffer(
  neg: NegotiationState,
  property: PropertyListing,
  offerAmount: number,
  paymentTerms: NegotiationState['paymentTerms'],
  hasBroker: boolean
): NegotiationState {
  if (neg.status !== 'open') return neg;

  const repairLeverage = property.inspection.inspected ? Math.round(property.inspection.estimatedRepairTotal * 0.65) : 0;
  const brokerDiscount = hasBroker ? Math.round(property.price * 0.025) : 0;
  const cashBonus = paymentTerms === 'full_cash' ? Math.round(property.price * 0.02) : 0;
  const effectiveFloor = Math.max(Math.round(property.price * 0.76), neg.sellerFloorPrice - repairLeverage - brokerDiscount - cashBonus);

  const nextHistory = [
    ...neg.history,
    {
      sender: 'player' as const,
      message: `Submitted offer (${paymentTerms.replace(/_/g, ' ')})`,
      amount: offerAmount,
    },
  ];

  if (offerAmount >= neg.sellerCounter || offerAmount >= effectiveFloor * 1.015) {
    return {
      ...neg,
      lastOffer: offerAmount,
      paymentTerms,
      status: 'accepted',
      history: [
        ...nextHistory,
        {
          sender: 'seller',
          message: `Deal accepted! Let us proceed to Sale Deed registration at ${offerAmount.toLocaleString('en-IN')}.`,
          amount: offerAmount,
        },
      ],
    };
  }

  if (offerAmount < neg.askingPrice * 0.68 || neg.round >= neg.maxRounds) {
    const tooLow = offerAmount < neg.askingPrice * 0.68;
    return {
      ...neg,
      lastOffer: offerAmount,
      paymentTerms,
      status: tooLow ? 'walked_away' : 'rejected',
      history: [
        ...nextHistory,
        {
          sender: 'seller',
          message: tooLow
            ? 'That offer is far below realistic Hyderabad market rates. I am ending discussions.'
            : 'We have reached our final round without bridging the gap. Come back if you revise your budget.',
        },
      ],
    };
  }

  // Compute realistic counter-offer converging toward effectiveFloor
  const stepFactor = neg.personality === 'urgent_nri' ? 0.55 : neg.personality === 'tough_investor' ? 0.3 : 0.42;
  const nextCounter = Math.max(
    effectiveFloor,
    Math.round((neg.sellerCounter - (neg.sellerCounter - Math.max(offerAmount, effectiveFloor)) * stepFactor) / 5000) * 5000
  );

  const counterMsg =
    repairLeverage > 0
      ? `Noting your inspection report findings, I can trim my expectation to this counter-price.`
      : paymentTerms === 'full_cash'
        ? `Since you offer ready liquidity, I can meet partway at this figure.`
        : `I appreciate the offer, though comparable deals closed higher. Meet me at this revised price.`;

  return {
    ...neg,
    lastOffer: offerAmount,
    sellerCounter: nextCounter,
    paymentTerms,
    round: neg.round + 1,
    history: [...nextHistory, { sender: 'seller', message: counterMsg, amount: nextCounter }],
  };
}

export function executePropertyPurchase(
  state: GameState,
  propertyId: string,
  agreedPrice: number,
  useLoan: boolean,
  downPaymentPct = 25
): { nextState: GameState; success: boolean; error?: string } {
  const prop = state.properties.find((p) => p.id === propertyId);
  if (!prop) return { nextState: state, success: false, error: 'Property not found.' };
  if (prop.ownerType === 'player') return { nextState: state, success: false, error: 'You already own this property.' };

  const hasAccountant = state.employees.some((e) => e.hired && e.role === 'Chartered Accountant');
  const fees = calculateStampDutyAndReg(agreedPrice, hasAccountant);

  let downPayment = agreedPrice;
  let loanPrincipal = 0;

  if (useLoan) {
    downPayment = Math.round(agreedPrice * (downPaymentPct / 100));
    loanPrincipal = agreedPrice - downPayment;
    const maxEligible = Math.max(3_000_000, calculateNetWorth(state) * 3.5);
    if (loanPrincipal > maxEligible) {
      return {
        nextState: state,
        success: false,
        error: `Loan eligibility limit (${Math.round(maxEligible / 100_000)} L) exceeded for this financing ratio.`,
      };
    }
  }

  const upfrontRequired = downPayment + fees.total;
  const deducted = deductFunds(state, upfrontRequired);
  if (!deducted.ok) {
    return {
      nextState: state,
      success: false,
      error: `Insufficient funds. Need ${upfrontRequired.toLocaleString('en-IN')} (Down Payment + Stamp Duty/Registration).`,
    };
  }

  const baseRate = prop.category === 'land' ? 10.2 : 8.75;
  const caDiscount = hasAccountant ? 1.0 : 0;
  const creditAdj = state.creditScore >= 760 ? -0.35 : state.creditScore < 680 ? 0.85 : 0;
  const finalRate = Math.max(7.25, +(state.repoRatePct + (baseRate - 6.5) - caDiscount + creditAdj).toFixed(2));
  const tenure = prop.category === 'land' ? 84 : 180;
  const emi = calculateMonthlyEmi(loanPrincipal, finalRate, tenure);

  const newLoan: LoanAccount | null =
    loanPrincipal > 0
      ? {
          id: `loan-${Date.now()}`,
          type: prop.category === 'land' ? 'Land Loan' : 'Home Loan',
          principal: loanPrincipal,
          remainingPrincipal: loanPrincipal,
          annualRatePct: finalRate,
          tenureMonths: tenure,
          monthsRemaining: tenure,
          monthlyEmi: emi,
          linkedPropertyId: prop.id,
        }
      : null;

  const updatedProps = state.properties.map((p) =>
    p.id === propertyId
      ? {
          ...p,
          ownerType: 'player' as const,
          ownerName: state.company.founded ? state.company.name : state.character.name,
          listedForSale: false,
          price: agreedPrice,
        }
      : p
  );

  let nextTx = addTransaction(
    state,
    'Property Purchase',
    `Acquired ${prop.title} (${useLoan ? 'Financed' : 'Outright'})`,
    -downPayment,
    'business'
  );
  nextTx = addTransaction(
    { ...state, transactions: nextTx },
    'Stamp Duty & Legal',
    `Stamp Duty & Registration for ${prop.title}`,
    -fees.total,
    'business'
  );

  const nextState: GameState = {
    ...state,
    personalCash: deducted.personalCash,
    businessBalance: deducted.businessBalance,
    properties: updatedProps,
    loans: newLoan ? [...state.loans, newLoan] : state.loans,
    transactions: nextTx,
    company: {
      ...state.company,
      reputation: Math.min(100, state.company.reputation + 2),
    },
  };

  return { nextState: syncMissionsAndLevel(nextState), success: true };
}

export function estimateDesignSpec(
  buildingType: BuildingDesignSpec['buildingType'],
  floors: number,
  bedroomsPerUnit: number,
  bathroomsPerUnit: number,
  balconies: number,
  hasElevator: boolean,
  parkingCapacity: number,
  exteriorStyle: BuildingDesignSpec['exteriorStyle'],
  interiorStyle: BuildingDesignSpec['interiorStyle'],
  landscapingTier: BuildingDesignSpec['landscapingTier'],
  neighbourhoodRateSqFt: number,
  hasArchitect: boolean
): BuildingDesignSpec {
  const baseAreaPerFloor =
    buildingType === 'Independent House' || buildingType === 'Luxury Villa'
      ? 1600
      : buildingType === 'Warehouse'
        ? 4500
        : buildingType === 'Commercial Tower'
          ? 3800
          : 2600;

  const builtUpSqFt = baseAreaPerFloor * floors;
  const costPerSqFt =
    buildingType === 'Warehouse'
      ? 1450
      : buildingType === 'Luxury Villa'
        ? 3150
        : buildingType === 'Commercial Tower'
          ? 3400
          : 2350;

  const finishMult =
    (exteriorStyle === 'glass_curtain' ? 1.15 : exteriorStyle === 'travertine' ? 1.1 : 1.0) *
    (interiorStyle === 'italian_luxury' ? 1.18 : interiorStyle === 'warm_teak' ? 1.08 : 1.0);

  const elevatorCost = hasElevator ? 950_000 + floors * 110_000 : 0;
  const landscapeCost = landscapingTier === 'luxury_resort' ? 850_000 : landscapingTier === 'courtyard' ? 320_000 : 95_000;
  const parkingCost = parkingCapacity * 75_000;
  const estimatedCost = Math.round(builtUpSqFt * costPerSqFt * finishMult + elevatorCost + landscapeCost + parkingCost);

  const archBonus = hasArchitect ? 1.12 : 1.0;
  const qualityMult =
    buildingType === 'Commercial Tower' ? 1.38 : buildingType === 'Luxury Villa' ? 1.34 : buildingType === 'Gated Community' ? 1.36 : 1.28;

  const estimatedMarketValue = Math.round(
    (builtUpSqFt * neighbourhoodRateSqFt * 0.62 + estimatedCost * 0.85) * qualityMult * archBonus * 0.55
  );
  const finalMarketValue = Math.max(Math.round(estimatedCost * 1.32), estimatedMarketValue);
  const rentYieldPct = buildingType === 'Commercial Tower' || buildingType === 'Shopping Complex' ? 0.0075 : 0.0042;
  const estimatedMonthlyRent = Math.round(finalMarketValue * rentYieldPct);
  const durationMonths = Math.max(4, Math.min(24, 3 + floors * 2));

  return {
    projectName: `${buildingType} Project`,
    buildingType,
    floors,
    bedroomsPerUnit,
    bathroomsPerUnit,
    balconies,
    hasElevator,
    parkingCapacity,
    exteriorStyle,
    interiorStyle,
    landscapingTier,
    estimatedCost,
    estimatedMarketValue: finalMarketValue,
    estimatedMonthlyRent,
    durationMonths,
  };
}

export function startConstructionOnLand(
  state: GameState,
  landPropertyId: string,
  spec: BuildingDesignSpec,
  contractorTier: ConstructionProject['contractorTier']
): { nextState: GameState; success: boolean; error?: string } {
  const land = state.properties.find((p) => p.id === landPropertyId);
  if (!land || land.ownerType !== 'player' || land.category !== 'land') {
    return { nextState: state, success: false, error: 'Select an owned vacant land plot to start construction.' };
  }
  if (state.constructions.some((c) => c.landPropertyId === landPropertyId && !c.completed)) {
    return { nextState: state, success: false, error: 'Construction is already active on this plot.' };
  }

  const contractorMult = contractorTier === 'tier1_lnt' ? 1.12 : contractorTier === 'premium_boutique' ? 1.18 : 1.0;
  const totalBudget = Math.round(spec.estimatedCost * contractorMult);
  const mobilizationDeposit = Math.round(totalBudget * 0.22);

  const deducted = deductFunds(state, mobilizationDeposit);
  if (!deducted.ok) {
    return {
      nextState: state,
      success: false,
      error: `Need mobilization deposit of ${mobilizationDeposit.toLocaleString('en-IN')} (22% of budget).`,
    };
  }

  const project: ConstructionProject = {
    id: `const-${Date.now()}`,
    landPropertyId: land.id,
    neighbourhoodId: land.neighbourhoodId,
    spec: { ...spec, estimatedCost: totalBudget },
    currentStageIndex: 0,
    progressPct: 8,
    monthsElapsed: 0,
    totalSpent: mobilizationDeposit,
    qualityScore: contractorTier === 'premium_boutique' ? 96 : contractorTier === 'tier1_lnt' ? 92 : 84,
    architectHired: true,
    permitsApproved: true,
    contractorTier,
    materialsStocked: true,
    completed: false,
    worldPos: { ...land.worldPos },
  };

  const nextTx = addTransaction(
    state,
    'Construction',
    `Mobilization & Permits: ${spec.projectName}`,
    -mobilizationDeposit,
    'business'
  );

  return {
    nextState: {
      ...state,
      personalCash: deducted.personalCash,
      businessBalance: deducted.businessBalance,
      constructions: [...state.constructions, project],
      transactions: nextTx,
    },
    success: true,
  };
}

export function generateTenantApplications(state: GameState): TenantProfile[] {
  const vacantOwned = state.properties.filter(
    (p) => p.ownerType === 'player' && p.category !== 'land' && p.listedForRent && !p.tenantId
  );
  if (vacantOwned.length === 0) return [];

  const marketingBoost =
    state.campaigns.filter((c) => c.active).reduce((s, c) => s + c.leadBoostPct, 0) +
    (state.employees.some((e) => e.hired && e.role === 'Marketing Lead') ? 25 : 0);

  const applicantTemplates: Array<{
    name: string;
    segment: TenantProfile['segment'];
    occupation: string;
    creditScore: number;
    reliability: number;
  }> = [
    { name: 'Siddharth Verma', segment: 'IT Employee', occupation: 'Senior Software Engineer · HITEC', creditScore: 785, reliability: 92 },
    { name: 'Lakshmi & Vivek Nair', segment: 'Family', occupation: 'Healthcare & Banking Couple', creditScore: 810, reliability: 95 },
    { name: 'Riya & Friends', segment: 'Student', occupation: 'ISB / IIIT Postgrad Cohort', creditScore: 710, reliability: 80 },
    { name: 'Deccan Artisan Brews', segment: 'Retail Business', occupation: 'Specialty Cafe & Retail Chain', creditScore: 760, reliability: 88 },
    { name: 'Apex FinTech India Pvt Ltd', segment: 'Corporate Lease', occupation: 'Regional Operations Office', creditScore: 840, reliability: 97 },
  ];

  const apps: TenantProfile[] = [];
  vacantOwned.forEach((prop) => {
    const count = marketingBoost > 40 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const tpl =
        prop.category === 'commercial'
          ? applicantTemplates[3 + (Math.floor(Math.random() * 2) % 2)]
          : applicantTemplates[Math.floor(Math.random() * 3)];

      const offerRatio = 0.92 + Math.random() * 0.14;
      const offeredRent = Math.round((prop.askingRent * offerRatio) / 500) * 500;
      apps.push({
        id: `ten-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: tpl.name,
        segment: tpl.segment,
        occupation: tpl.occupation,
        creditScore: tpl.creditScore,
        monthlyBudget: Math.round(offeredRent * 1.15),
        offeredRent,
        securityDepositMonths: tpl.segment === 'Corporate Lease' ? 6 : 3,
        leaseMonths: tpl.segment === 'Corporate Lease' ? 36 : 11,
        reliability: tpl.reliability,
        propertyId: prop.id,
        monthsActive: 0,
        satisfaction: 90,
        latePaymentMonths: 0,
      });
    }
  });

  return apps.slice(0, 8);
}

export function processAuctionBid(state: GameState, auctionId: string, bidAmount: number): { nextState: GameState; message: string } {
  const auction = state.auctions.find((a) => a.id === auctionId);
  if (!auction || auction.status !== 'live') {
    return { nextState: state, message: 'Auction is no longer live.' };
  }

  let nextState = { ...state };
  if (!auction.playerDepositedEmd) {
    const emd = deductFunds(nextState, auction.emdDeposit);
    if (!emd.ok) {
      return { nextState: state, message: `Insufficient funds for EMD Deposit (${auction.emdDeposit.toLocaleString('en-IN')}).` };
    }
    nextState = {
      ...nextState,
      personalCash: emd.personalCash,
      businessBalance: emd.businessBalance,
      transactions: addTransaction(nextState, 'Auction EMD', `EMD Deposit: ${auction.title}`, -auction.emdDeposit, 'business'),
    };
  }

  const prop = nextState.properties.find((p) => p.id === auction.propertyId);
  const propValuation = prop ? prop.marketValuation : auction.reservePrice * 1.3;

  // Simulate AI Competitor response
  const bidderName = state.company.founded ? state.company.name : state.character.name;
  let highestBid = bidAmount;
  let highestBidder = bidderName;
  const newBids = [...auction.competitorBids];

  const aiMaxWillingness = propValuation * 0.91;
  if (bidAmount < aiMaxWillingness && auction.roundsRemaining > 1 && Math.random() > 0.35) {
    const comp = nextState.competitors[Math.floor(Math.random() * nextState.competitors.length)];
    const aiCounter = Math.round((bidAmount + Math.max(150_000, auction.reservePrice * 0.03)) / 10_000) * 10_000;
    if (aiCounter <= aiMaxWillingness) {
      highestBid = aiCounter;
      highestBidder = comp.name;
      newBids.push({ company: comp.name, amount: aiCounter });
    }
  }

  const nextRounds = auction.roundsRemaining - 1;
  let status: AuctionItem['status'] = 'live';
  let resultMessage =
    highestBidder === bidderName
      ? `You hold the leading bid at ₹${highestBid.toLocaleString('en-IN')} (${nextRounds} rounds left).`
      : `${highestBidder} outbid you at ₹${highestBid.toLocaleString('en-IN')}!`;

  if (nextRounds <= 0) {
    if (highestBidder === bidderName) {
      const balanceDue = Math.max(0, highestBid - auction.emdDeposit);
      const paid = deductFunds(nextState, balanceDue);
      if (paid.ok) {
        status = 'won';
        nextState = {
          ...nextState,
          personalCash: paid.personalCash,
          businessBalance: paid.businessBalance,
          properties: nextState.properties.map((p) =>
            p.id === auction.propertyId
              ? { ...p, ownerType: 'player', ownerName: bidderName, price: highestBid, listedForSale: false }
              : p
          ),
          transactions: addTransaction(nextState, 'Property Purchase', `Auction Won: ${auction.title}`, -balanceDue, 'business'),
          company: { ...nextState.company, reputation: Math.min(100, nextState.company.reputation + 5) },
        };
        resultMessage = `Auction Won! ${auction.title} transferred to your portfolio for ₹${highestBid.toLocaleString('en-IN')}.`;
      } else {
        status = 'lost';
        resultMessage = `Won bid, but insufficient balance for final settlement! EMD forfeited.`;
      }
    } else {
      status = 'lost';
      // Refund EMD
      nextState = {
        ...nextState,
        businessBalance: nextState.businessBalance + auction.emdDeposit,
        transactions: addTransaction(nextState, 'Auction EMD', `EMD Refunded: ${auction.title}`, auction.emdDeposit, 'business'),
      };
      resultMessage = `Auction closed. ${highestBidder} won; your EMD has been refunded.`;
    }
  }

  const updatedAuctions = nextState.auctions.map((a) =>
    a.id === auctionId
      ? {
          ...a,
          currentBid: highestBid,
          highestBidder,
          playerDepositedEmd: true,
          roundsRemaining: nextRounds,
          status,
          competitorBids: newBids,
        }
      : a
  );

  return {
    nextState: syncMissionsAndLevel({ ...nextState, auctions: updatedAuctions }),
    message: resultMessage,
  };
}

export function advanceMonth(state: GameState): { nextState: GameState; summaryNotes: string[] } {
  const notes: string[] = [];
  let nextMonth = state.month + 1;
  let nextYear = state.year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  let pCash = state.personalCash;
  let bBal = state.businessBalance;
  let txs = [...state.transactions];
  let creditScore = state.creditScore;

  // 1. Collect Rental Income
  const nextTenants: TenantProfile[] = [];
  let totalRentCollected = 0;
  for (const tenant of state.tenants) {
    const prop = state.properties.find((p) => p.id === tenant.propertyId);
    const isLate = Math.random() * 100 > tenant.reliability;
    if (!isLate) {
      totalRentCollected += tenant.offeredRent;
      nextTenants.push({
        ...tenant,
        monthsActive: tenant.monthsActive + 1,
        satisfaction: prop ? Math.max(30, Math.min(100, tenant.satisfaction + (prop.condition > 75 ? 1 : -4))) : tenant.satisfaction,
        activeComplaint:
          prop && prop.condition < 65
            ? 'Tenant complains about wall dampness and plumbing leakage. Maintenance required!'
            : tenant.activeComplaint,
      });
    } else {
      notes.push(`Late rent from ${tenant.name} (will follow up next cycle).`);
      nextTenants.push({
        ...tenant,
        monthsActive: tenant.monthsActive + 1,
        latePaymentMonths: tenant.latePaymentMonths + 1,
      });
    }
  }

  if (totalRentCollected > 0) {
    bBal += totalRentCollected;
    txs = [
      {
        id: `tx-rent-${Date.now()}`,
        month: nextMonth,
        year: nextYear,
        category: 'Rental Income',
        description: `Monthly rent collected from ${nextTenants.length} unit(s)`,
        amount: totalRentCollected,
        account: 'business',
      },
      ...txs,
    ];
    notes.push(`Collected ₹${totalRentCollected.toLocaleString('en-IN')} in monthly rental income.`);
  }

  // 2. Loan EMIs
  const nextLoans: LoanAccount[] = [];
  let totalEmi = 0;
  for (const loan of state.loans) {
    if (loan.monthsRemaining <= 0 || loan.remainingPrincipal <= 0) continue;
    const interest = Math.round((loan.remainingPrincipal * (loan.annualRatePct / 100)) / 12);
    const principalPaid = Math.min(loan.remainingPrincipal, Math.max(0, loan.monthlyEmi - interest));
    const paid = Math.min(loan.monthlyEmi, loan.remainingPrincipal + interest);

    if (bBal + pCash >= paid) {
      totalEmi += paid;
      if (bBal >= paid) bBal -= paid;
      else {
        const rem = paid - bBal;
        bBal = 0;
        pCash -= rem;
      }
      creditScore = Math.min(890, creditScore + 1);
      const remPrincipal = Math.max(0, loan.remainingPrincipal - principalPaid);
      if (remPrincipal > 0 && loan.monthsRemaining - 1 > 0) {
        nextLoans.push({
          ...loan,
          remainingPrincipal: remPrincipal,
          monthsRemaining: loan.monthsRemaining - 1,
        });
      }
    } else {
      creditScore = Math.max(500, creditScore - 18);
      notes.push(`Missed EMI on ${loan.type}! Credit score impacted.`);
      nextLoans.push(loan);
    }
  }
  if (totalEmi > 0) {
    txs = [
      {
        id: `tx-emi-${Date.now()}`,
        month: nextMonth,
        year: nextYear,
        category: 'Loan EMI',
        description: `Bank EMI auto-debit across ${nextLoans.length || state.loans.length} loan(s)`,
        amount: -totalEmi,
        account: 'business',
      },
      ...txs,
    ];
  }

  // 3. Salaries & Marketing & Office Upkeep
  const salaries = state.employees.filter((e) => e.hired).reduce((s, e) => s + e.monthlySalary, 0);
  const mktCost = state.campaigns.filter((c) => c.active).reduce((s, c) => s + c.monthlyCost, 0);
  const officeCost =
    state.company.officeTier === 'Signature HQ Tower'
      ? 180_000
      : state.company.officeTier === 'Corporate Floor'
        ? 75_000
        : state.company.officeTier === 'Boutique Studio'
          ? 28_000
          : 8_000;
  const overhead = salaries + mktCost + officeCost;
  if (bBal >= overhead) bBal -= overhead;
  else {
    const rem = overhead - bBal;
    bBal = 0;
    pCash -= rem;
  }
  if (overhead > 0) {
    txs = [
      {
        id: `tx-ovh-${Date.now()}`,
        month: nextMonth,
        year: nextYear,
        category: 'Salaries',
        description: `Payroll, Office & Marketing overhead`,
        amount: -overhead,
        account: 'business',
      },
      ...txs,
    ];
  }

  // 4. Advance Active Construction Projects
  const hasEngineer = state.employees.some((e) => e.hired && e.role === 'Site Engineer');
  const speedMult = hasEngineer ? 1.18 : 1.0;
  let updatedProperties = [...state.properties];
  const nextConstructions: ConstructionProject[] = [];

  for (const proj of state.constructions) {
    if (proj.completed) {
      nextConstructions.push(proj);
      continue;
    }

    const monthlyPctGain = (100 / proj.spec.durationMonths) * speedMult;
    const nextPct = Math.min(100, Math.round(proj.progressPct + monthlyPctGain));
    const stageIdx = Math.min(8, Math.floor((nextPct / 100) * 8.99));

    const remainingBudget = Math.max(0, proj.spec.estimatedCost - proj.totalSpent);
    const installment = Math.min(remainingBudget, Math.round((proj.spec.estimatedCost * 0.78) / proj.spec.durationMonths));

    let paidThisMonth = 0;
    if (bBal + pCash >= installment) {
      paidThisMonth = installment;
      if (bBal >= installment) bBal -= installment;
      else {
        const rem = installment - bBal;
        bBal = 0;
        pCash -= rem;
      }
      if (installment > 0) {
        txs = [
          {
            id: `tx-con-${Date.now()}-${proj.id}`,
            month: nextMonth,
            year: nextYear,
            category: 'Construction',
            description: `Stage ${stageIdx + 1}: ${CONSTRUCTION_STAGES[stageIdx]} (${proj.spec.projectName})`,
            amount: -installment,
            account: 'business',
          },
          ...txs,
        ];
      }
    } else {
      notes.push(`Construction on ${proj.spec.projectName} paused: insufficient funds for contractor draw.`);
      nextConstructions.push(proj);
      continue;
    }

    const completedNow = nextPct >= 100;
    if (completedNow) {
      notes.push(`Completed construction: ${proj.spec.projectName}! Occupancy Certificate issued.`);
      const img =
        proj.spec.buildingType === 'Commercial Tower' || proj.spec.buildingType === 'Shopping Complex'
          ? IMG_COMMERCIAL_IT
          : proj.spec.buildingType === 'Luxury Villa' || proj.spec.buildingType === 'Independent House'
            ? IMG_LUXURY_VILLA
            : IMG_APARTMENT_TOWER;

      const subTypeMap: Record<BuildingDesignSpec['buildingType'], PropertyListing['subType']> = {
        'Independent House': 'Independent House',
        'Apartment Complex': 'Luxury Apartment',
        'Luxury Villa': 'Villa',
        'Commercial Tower': 'Office',
        'Shopping Complex': 'Shopping Complex',
        Warehouse: 'Warehouse',
        'Gated Community': 'Luxury Apartment',
      };

      const isComm =
        proj.spec.buildingType === 'Commercial Tower' ||
        proj.spec.buildingType === 'Shopping Complex' ||
        proj.spec.buildingType === 'Warehouse';

      updatedProperties = updatedProperties.map((p) =>
        p.id === proj.landPropertyId
          ? {
              ...p,
              title: proj.spec.projectName,
              category: isComm ? 'commercial' : 'residential',
              subType: subTypeMap[proj.spec.buildingType],
              price: proj.spec.estimatedMarketValue,
              marketValuation: proj.spec.estimatedMarketValue,
              floors: proj.spec.floors,
              bedrooms: proj.spec.bedroomsPerUnit,
              bathrooms: proj.spec.bathroomsPerUnit,
              balconies: proj.spec.balconies,
              parkingSlots: proj.spec.parkingCapacity,
              condition: proj.qualityScore,
              monthlyRentEstimate: proj.spec.estimatedMonthlyRent,
              askingRent: proj.spec.estimatedMonthlyRent,
              exteriorStyle: proj.spec.exteriorStyle,
              interiorStyle: proj.spec.interiorStyle,
              imageUrl: img,
              isConstructedCustom: true,
              constructionId: proj.id,
              footprint: {
                w: p.footprint.w,
                d: p.footprint.d,
                h: Math.max(10, proj.spec.floors * 3.6),
              },
            }
          : p
      );
    }

    nextConstructions.push({
      ...proj,
      currentStageIndex: stageIdx,
      progressPct: nextPct,
      monthsElapsed: proj.monthsElapsed + 1,
      totalSpent: proj.totalSpent + paidThisMonth,
      completed: completedNow,
    });
  }

  // 5. Property Maintenance Decay & Market Appreciation
  const hasPm = state.employees.some((e) => e.hired && e.role === 'Property Manager');
  let nextNeighbourhoods = state.neighbourhoods.map((n) => ({
    ...n,
    baseRateSqFt: Math.round(n.baseRateSqFt * (1 + 0.004 + Math.random() * 0.006)),
  }));
  const nextEconomyHistory = [...state.economyHistory];

  if ((state.totalMonthsElapsed + 1) % 3 === 0) {
    const evtTemplate = ECONOMY_EVENT_POOL[Math.floor(Math.random() * ECONOMY_EVENT_POOL.length)];
    const evt = {
      ...evtTemplate,
      id: `eco-${Date.now()}`,
      monthTriggered: nextMonth,
      yearTriggered: nextYear,
    };
    nextEconomyHistory.unshift(evt);
    notes.push(`Market Update: ${evt.title}`);
    nextNeighbourhoods = nextNeighbourhoods.map((n) =>
      evt.affectedNeighbourhoods.includes(n.id)
        ? {
            ...n,
            baseRateSqFt: Math.round(n.baseRateSqFt * (1 + evt.priceMultiplierDelta)),
            rentalDemand: Math.max(40, Math.min(100, n.rentalDemand + evt.rentDemandDelta)),
          }
        : n
    );
  }

  updatedProperties = updatedProperties.map((p) => {
    const nb = nextNeighbourhoods.find((n) => n.id === p.neighbourhoodId);
    const prevNb = state.neighbourhoods.find((n) => n.id === p.neighbourhoodId);
    const ratio = nb && prevNb ? nb.baseRateSqFt / prevNb.baseRateSqFt : 1.005;
    const decay = p.ownerType === 'player' && p.category !== 'land' ? (hasPm ? 0.4 : 1.1) : 0;
    const nextCondition = Math.max(45, Math.round((p.condition - decay) * 10) / 10);
    return {
      ...p,
      condition: nextCondition,
      marketValuation: Math.round(p.marketValuation * ratio),
      monthlyRentEstimate: p.category === 'land' ? 0 : Math.round(p.monthlyRentEstimate * ratio),
    };
  });

  // 6. AI Competitor Activity
  const aiActions = [
    'acquired a commercial parcel in Financial District.',
    'completed slab casting on a 14-storey Gachibowli residential tower.',
    'signed a corporate IT lease in HITEC City.',
    'submitted bids for HMDA Outer Ring Road plots.',
  ];
  const nextCompetitors = state.competitors.map((c, idx) => ({
    ...c,
    netWorth: Math.round(c.netWorth * (1 + 0.008 + Math.random() * 0.012)),
    propertiesOwned: c.propertiesOwned + (Math.random() > 0.72 ? 1 : 0),
    lastAction: `${c.name} ${aiActions[(state.totalMonthsElapsed + idx) % aiActions.length]}`,
  }));

  // 7. Marketing Lead Counters & Tenant Applications
  const nextCampaigns = state.campaigns.map((c) =>
    c.active ? { ...c, enquiriesGenerated: c.enquiriesGenerated + Math.round(c.leadBoostPct / 5) } : c
  );

  const interimState: GameState = {
    ...state,
    month: nextMonth,
    year: nextYear,
    totalMonthsElapsed: state.totalMonthsElapsed + 1,
    personalCash: Math.round(pCash),
    businessBalance: Math.round(bBal),
    creditScore,
    neighbourhoods: nextNeighbourhoods,
    properties: updatedProperties,
    tenants: nextTenants,
    constructions: nextConstructions,
    loans: nextLoans,
    transactions: txs.slice(0, 120),
    competitors: nextCompetitors,
    campaigns: nextCampaigns,
    economyHistory: nextEconomyHistory.slice(0, 12),
  };

  interimState.pendingApplications = generateTenantApplications(interimState);

  return {
    nextState: syncMissionsAndLevel(interimState),
    summaryNotes: notes,
  };
}

export function syncMissionsAndLevel(state: GameState): GameState {
  const ownedProps = state.properties.filter((p) => p.ownerType === 'player');
  const completedProjects = state.constructions.filter((c) => c.completed).length;
  const wonAuctions = state.auctions.filter((a) => a.status === 'won').length;
  const hiredStaff = state.employees.filter((e) => e.hired).length;
  const unlockedCities = state.cities.filter((c) => c.unlocked).length;

  let bonusCash = 0;
  let bonusRep = 0;

  const nextMissions = state.missions.map((m) => {
    if (m.completed) return m;
    let done = false;
    let progressText = m.progressText;
    if (m.id === 'mis-1') {
      done = ownedProps.length >= 1;
      progressText = `${ownedProps.length}/1 property owned`;
    } else if (m.id === 'mis-2') {
      done = state.tenants.length >= 1;
      progressText = `${state.tenants.length}/1 active tenant`;
    } else if (m.id === 'mis-3') {
      done = state.company.founded && hiredStaff >= 1;
      progressText = `${state.company.founded ? 'Founded' : 'Not founded'} · ${hiredStaff}/1 staff`;
    } else if (m.id === 'mis-4') {
      done = completedProjects >= 1;
      progressText = `${completedProjects}/1 building completed`;
    } else if (m.id === 'mis-5') {
      done = wonAuctions >= 1;
      progressText = `${wonAuctions}/1 auction won`;
    } else if (m.id === 'mis-6') {
      done = unlockedCities >= 2;
      progressText = `${unlockedCities}/2 cities unlocked`;
    }

    if (done) {
      bonusCash += m.rewardCash;
      bonusRep += m.rewardReputation;
    }
    return { ...m, completed: done, progressText };
  });

  const nextCareerLevel = computeCareerLevel(state);

  return {
    ...state,
    businessBalance: state.businessBalance + bonusCash,
    company: {
      ...state.company,
      reputation: Math.min(100, state.company.reputation + bonusRep),
    },
    careerLevel: Math.max(state.careerLevel, nextCareerLevel),
    missions: nextMissions,
  };
}

// LocalStorage Multi-Slot Save System
const SAVE_INDEX_KEY = 'iree_save_index_v1';
const SAVE_SLOT_PREFIX = 'iree_save_slot_v1_';

export function listSaveSlots(): SaveSlotSummary[] {
  try {
    const raw = localStorage.getItem(SAVE_INDEX_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SaveSlotSummary[];
  } catch {
    return [];
  }
}

export function saveGameToSlot(state: GameState, slotId: string, label: string): SaveSlotSummary {
  const now = new Date().toISOString();
  const payload: GameState = { ...state, lastSavedAt: now };
  localStorage.setItem(`${SAVE_SLOT_PREFIX}${slotId}`, JSON.stringify(payload));

  const summary: SaveSlotSummary = {
    slotId,
    label,
    mode: state.mode,
    companyName: state.company.name,
    careerLevel: state.careerLevel,
    netWorth: calculateNetWorth(state),
    month: state.month,
    year: state.year,
    savedAt: now,
  };

  const existing = listSaveSlots().filter((s) => s.slotId !== slotId);
  const updated = [summary, ...existing].slice(0, 6);
  localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(updated));
  return summary;
}

export function loadGameFromSlot(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: string): void {
  localStorage.removeItem(`${SAVE_SLOT_PREFIX}${slotId}`);
  const remaining = listSaveSlots().filter((s) => s.slotId !== slotId);
  localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(remaining));
}
