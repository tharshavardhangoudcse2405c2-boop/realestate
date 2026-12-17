import React, { useCallback, useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { createInitialGameState } from './data/hyderabadData';
import { soundEngine } from './engine/audio';
import {
  addTransaction,
  advanceMonth,
  calculateMonthlyEmi,
  calculateNetWorth,
  deductFunds,
  deleteSaveSlot,
  executePropertyPurchase,
  listSaveSlots,
  loadGameFromSlot,
  processAuctionBid,
  saveGameToSlot,
  startConstructionOnLand,
  syncMissionsAndLevel,
} from './game/simulationEngine';
import {
  BuildingDesignSpec,
  CharacterConfig,
  CompanyProfile,
  ConstructionProject,
  GameMode,
  GameSettings,
  GameState,
  LoanAccount,
  NeighbourhoodId,
  PropertyListing,
  SaveSlotSummary,
  TenantProfile,
} from './types/game';
import { formatINR } from './utils/formatters';
import { MainMenu } from './components/MainMenu';
import { CityViewport3D } from './components/CityViewport3D';
import { TopHud } from './components/TopHud';
import { ActivePanelId, BottomDock } from './components/BottomDock';
import { InteractiveMapModal } from './components/InteractiveMapModal';
import { PropertyInspectorModal } from './components/PropertyInspectorModal';
import { MarketplaceModal } from './components/MarketplaceModal';
import { ConstructionDesignerModal } from './components/ConstructionDesignerModal';
import { PortfolioRentalsModal } from './components/PortfolioRentalsModal';
import { BankingCompanyModal } from './components/BankingCompanyModal';
import { SettingsSaveModal } from './components/SettingsSaveModal';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState('career'));
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => listSaveSlots());
  const [activePanel, setActivePanel] = useState<ActivePanelId>(null);
  const [inspectedPropertyId, setInspectedPropertyId] = useState<string | null>(null);
  const [nearProperty, setNearProperty] = useState<PropertyListing | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<{ x: number; z: number; nonce: number } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string; tone: 'success' | 'info' | 'error' } | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    soundEngine.setConfig(gameState.settings.audioEnabled, gameState.settings.audioVolume);
  }, [gameState.settings.audioEnabled, gameState.settings.audioVolume]);

  const refreshSlots = useCallback(() => {
    setSaveSlots(listSaveSlots());
  }, []);

  const handleStartNewGame = (
    mode: GameMode,
    character: CharacterConfig,
    companyName: string,
    settings: GameSettings
  ) => {
    soundEngine.init();
    const fresh = createInitialGameState(mode);
    fresh.started = true;
    fresh.character = character;
    fresh.settings = settings;
    fresh.company = {
      ...fresh.company,
      name: companyName,
    };
    saveGameToSlot(fresh, 'autosave', 'Autosave');
    refreshSlots();
    setGameState(fresh);
    setActivePanel(null);
    setInspectedPropertyId(null);
    notify(`Welcome to Hyderabad, ${character.name}! Explore the city or open Marketplace to begin.`, 'success');
  };

  const handleLoadSlot = (slotId: string) => {
    const loaded = loadGameFromSlot(slotId);
    if (!loaded) {
      notify('Could not read save slot.', 'error');
      return;
    }
    soundEngine.init();
    loaded.started = true;
    setGameState(loaded);
    setTeleportTarget({ x: loaded.playerPos.x, z: loaded.playerPos.z, nonce: Date.now() });
    notify(`Loaded ${loaded.company.name}`, 'success');
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSaveSlot(slotId);
    refreshSlots();
  };

  const handleSaveToSlot = (slotId: string, label: string) => {
    saveGameToSlot(gameState, slotId, label);
    refreshSlots();
    notify(`Saved game: ${label}`, 'success');
  };

  const handleToggleDrive = useCallback(() => {
    setGameState((prev) => {
      if (prev.drivingVehicleId) {
        return { ...prev, drivingVehicleId: null };
      }
      const owned = prev.vehicles.find((v) => v.owned);
      if (!owned) {
        notify('You do not own a vehicle yet. Buy one under My Properties > Vehicles.', 'error');
        return prev;
      }
      return { ...prev, drivingVehicleId: owned.id };
    });
  }, [notify]);

  const handleAdvanceMonth = () => {
    setGameState((prev) => {
      const { nextState, summaryNotes } = advanceMonth(prev);
      saveGameToSlot(nextState, 'autosave', 'Autosave');
      refreshSlots();
      const firstNote = summaryNotes[0] ?? 'Month closed. Market valuations & rents updated.';
      notify(firstNote, 'info');
      return nextState;
    });
  };

  const handleFastTravel = (x: number, z: number, label: string) => {
    setTeleportTarget({ x, z: z + 14, nonce: Date.now() });
    setGameState((prev) => ({
      ...prev,
      playerPos: { ...prev.playerPos, x, z: z + 14 },
    }));
    notify(`Traveled to ${label}`, 'info');
  };

  const handleRunInspection = (propertyId: string) => {
    setGameState((prev) => {
      const prop = prev.properties.find((p) => p.id === propertyId);
      if (!prop || prop.inspection.inspected) return prev;
      const paid = deductFunds(prev, 12_000);
      if (!paid.ok) {
        notify('Insufficient funds for Engineer Inspection (₹12,000).', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        properties: prev.properties.map((p) =>
          p.id === propertyId ? { ...p, inspection: { ...p.inspection, inspected: true } } : p
        ),
        transactions: addTransaction(prev, 'Maintenance', `Physical Inspection: ${prop.title}`, -12_000, 'business'),
      };
    });
    notify('Physical inspection report completed!', 'success');
  };

  const handleVerifyLegal = (propertyId: string) => {
    setGameState((prev) => {
      const hasLawyer = prev.employees.some((e) => e.hired && e.role === 'Corporate Lawyer');
      const fee = hasLawyer ? 0 : 15_000;
      const paid = deductFunds(prev, fee);
      if (!paid.ok) {
        notify('Need ₹15,000 for Sub-Registrar EC & RERA verification.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        properties: prev.properties.map((p) =>
          p.id === propertyId ? { ...p, inspection: { ...p.inspection, legalVerified: true } } : p
        ),
        transactions:
          fee > 0
            ? addTransaction(prev, 'Stamp Duty & Legal', 'EC & RERA Legal Verification', -fee, 'business')
            : prev.transactions,
      };
    });
    notify('Encumbrance Certificate & RERA status verified.', 'success');
  };

  const handlePurchaseProperty = (propertyId: string, price: number, useLoan: boolean, downPaymentPct: number) => {
    const res = executePropertyPurchase(gameState, propertyId, price, useLoan, downPaymentPct);
    if (!res.success) {
      notify(res.error ?? 'Purchase failed.', 'error');
      return;
    }
    soundEngine.playCashChime();
    setGameState(res.nextState);
    saveGameToSlot(res.nextState, 'autosave', 'Autosave');
    refreshSlots();
    notify('Sale Deed registered! Property added to your portfolio.', 'success');
  };

  const handleRepairIssue = (propertyId: string, issueId: string) => {
    setGameState((prev) => {
      const prop = prev.properties.find((p) => p.id === propertyId);
      const iss = prop?.inspection.issues.find((i) => i.id === issueId);
      if (!prop || !iss || iss.repaired) return prev;
      const paid = deductFunds(prev, iss.repairCost);
      if (!paid.ok) {
        notify('Insufficient funds for repair.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        properties: prev.properties.map((p) =>
          p.id === propertyId
            ? {
                ...p,
                condition: Math.min(100, p.condition + 10),
                legalStatus: iss.system === 'Legal Due Diligence' ? 'clear_title' : p.legalStatus,
                inspection: {
                  ...p.inspection,
                  issues: p.inspection.issues.map((item) => (item.id === issueId ? { ...item, repaired: true } : item)),
                },
              }
            : p
        ),
        transactions: addTransaction(prev, 'Maintenance', `Resolved ${iss.system}: ${prop.title}`, -iss.repairCost, 'business'),
      };
    });
    notify('Defect repaired and property condition improved!', 'success');
  };

  const handleStartConstruction = (
    landPropertyId: string,
    spec: BuildingDesignSpec,
    contractorTier: ConstructionProject['contractorTier']
  ) => {
    const res = startConstructionOnLand(gameState, landPropertyId, spec, contractorTier);
    if (!res.success) {
      notify(res.error ?? 'Could not launch construction.', 'error');
      return;
    }
    soundEngine.playCashChime();
    setGameState(res.nextState);
    notify(`Construction started: ${spec.projectName}! Watch the 3D tower crane on your plot.`, 'success');
  };

  const handlePlaceAuctionBid = (auctionId: string, bidAmount: number) => {
    const res = processAuctionBid(gameState, auctionId, bidAmount);
    setGameState(res.nextState);
    if (res.message.includes('Won')) soundEngine.playCashChime();
    notify(res.message, res.message.includes('Insufficient') ? 'error' : 'info');
  };

  const handleToggleListForRent = (propertyId: string, askingRent: number) => {
    setGameState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.id === propertyId ? { ...p, listedForRent: !p.listedForRent, askingRent } : p
      ),
    }));
    notify('Updated rental listing status. Advance a month to receive tenant applications.', 'info');
  };

  const handleAcceptTenant = (app: TenantProfile) => {
    setGameState((prev) => {
      const deposit = app.offeredRent * app.securityDepositMonths;
      const next: GameState = {
        ...prev,
        businessBalance: prev.businessBalance + deposit,
        tenants: [...prev.tenants, app],
        pendingApplications: prev.pendingApplications.filter((a) => a.id !== app.id && a.propertyId !== app.propertyId),
        properties: prev.properties.map((p) =>
          p.id === app.propertyId ? { ...p, tenantId: app.id, listedForRent: false } : p
        ),
        transactions: addTransaction(
          prev,
          'Rental Income',
          `Security Deposit (${app.securityDepositMonths} mo): ${app.name}`,
          deposit,
          'business'
        ),
      };
      return syncMissionsAndLevel(next);
    });
    soundEngine.playCashChime();
    notify(`Lease signed with ${app.name}! Security deposit credited.`, 'success');
  };

  const handleTerminateLease = (tenantId: string) => {
    setGameState((prev) => {
      const ten = prev.tenants.find((t) => t.id === tenantId);
      if (!ten) return prev;
      return {
        ...prev,
        tenants: prev.tenants.filter((t) => t.id !== tenantId),
        properties: prev.properties.map((p) => (p.id === ten.propertyId ? { ...p, tenantId: undefined } : p)),
      };
    });
    notify('Rental lease terminated.', 'info');
  };

  const handleMaintainProperty = (propertyId: string, cost: number) => {
    setGameState((prev) => {
      const paid = deductFunds(prev, cost);
      if (!paid.ok) {
        notify('Insufficient funds for maintenance.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        properties: prev.properties.map((p) =>
          p.id === propertyId ? { ...p, condition: 100 } : p
        ),
        tenants: prev.tenants.map((t) =>
          t.propertyId === propertyId ? { ...t, satisfaction: 96, activeComplaint: undefined } : t
        ),
        transactions: addTransaction(prev, 'Maintenance', 'Full Property Renovation & Painting', -cost, 'business'),
      };
    });
    notify('Property restored to 100% condition!', 'success');
  };

  const handleSellProperty = (propertyId: string) => {
    setGameState((prev) => {
      const prop = prev.properties.find((p) => p.id === propertyId);
      if (!prop || prop.ownerType !== 'player') return prev;
      const saleNet = Math.round(prop.marketValuation * 0.96);
      const next: GameState = {
        ...prev,
        businessBalance: prev.businessBalance + saleNet,
        tenants: prev.tenants.filter((t) => t.propertyId !== propertyId),
        properties: prev.properties.map((p) =>
          p.id === propertyId
            ? {
                ...p,
                ownerType: 'market',
                ownerName: 'Secondary Market',
                listedForSale: true,
                listedForRent: false,
                tenantId: undefined,
                price: prop.marketValuation,
              }
            : p
        ),
        transactions: addTransaction(prev, 'Property Sale', `Sold ${prop.title}`, saleNet, 'business'),
      };
      return syncMissionsAndLevel(next);
    });
    soundEngine.playCashChime();
    notify('Property sold! Proceeds credited to Business Bank.', 'success');
  };

  const handleBuyVehicle = (vehicleId: string) => {
    setGameState((prev) => {
      const veh = prev.vehicles.find((v) => v.id === vehicleId);
      if (!veh || veh.owned) return prev;
      const paid = deductFunds(prev, veh.price);
      if (!paid.ok) {
        notify(`Insufficient funds for ${veh.name}.`, 'error');
        return prev;
      }
      soundEngine.playCashChime();
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        drivingVehicleId: veh.id,
        vehicles: prev.vehicles.map((v) => (v.id === vehicleId ? { ...v, owned: true } : v)),
        transactions: addTransaction(prev, 'Property Purchase', `Vehicle Acquired: ${veh.name}`, -veh.price, 'personal'),
      };
    });
    notify('Vehicle keys handed over! Ready to drive.', 'success');
  };

  const handleRefuelVehicle = (vehicleId: string) => {
    setGameState((prev) => {
      const paid = deductFunds(prev, 2_500);
      if (!paid.ok) {
        notify('Need ₹2,500 for full tank.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        vehicles: prev.vehicles.map((v) => (v.id === vehicleId ? { ...v, fuelLevelPct: 100, conditionPct: 100 } : v)),
      };
    });
    notify('Vehicle refueled & serviced.', 'success');
  };

  const handleTakeLoan = (type: LoanAccount['type'], amount: number, tenureMonths: number) => {
    setGameState((prev) => {
      const maxLimit = Math.max(2_500_000, Math.round(calculateNetWorth(prev) * 1.8));
      const existingDebt = prev.loans.reduce((s, l) => s + l.remainingPrincipal, 0);
      if (existingDebt + amount > maxLimit * 1.5) {
        notify('Total debt exceeds bank sanction ceiling.', 'error');
        return prev;
      }
      const rate = type === 'Construction Loan' ? +(prev.repoRatePct + 3.2).toFixed(2) : +(prev.repoRatePct + 3.8).toFixed(2);
      const emi = calculateMonthlyEmi(amount, rate, tenureMonths);
      const loan: LoanAccount = {
        id: `loan-${Date.now()}`,
        type,
        principal: amount,
        remainingPrincipal: amount,
        annualRatePct: rate,
        tenureMonths,
        monthsRemaining: tenureMonths,
        monthlyEmi: emi,
      };
      soundEngine.playCashChime();
      return {
        ...prev,
        businessBalance: prev.businessBalance + amount,
        loans: [...prev.loans, loan],
        transactions: addTransaction(prev, 'Loan Disbursal', `${type} Disbursed`, amount, 'business'),
      };
    });
    notify(`Loan of ${formatINR(amount, true)} disbursed to Business Bank.`, 'success');
  };

  const handleRepayLoan = (loanId: string) => {
    setGameState((prev) => {
      const loan = prev.loans.find((l) => l.id === loanId);
      if (!loan) return prev;
      const paid = deductFunds(prev, loan.remainingPrincipal);
      if (!paid.ok) {
        notify('Insufficient funds to prepay loan.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        creditScore: Math.min(895, prev.creditScore + 12),
        loans: prev.loans.filter((l) => l.id !== loanId),
        transactions: addTransaction(prev, 'Loan EMI', `Prepaid ${loan.type}`, -loan.remainingPrincipal, 'business'),
      };
    });
    notify('Loan prepaid in full! CIBIL Credit Score improved.', 'success');
  };

  const handleTransferFunds = (direction: 'to_business' | 'to_personal', amount: number) => {
    if (amount <= 0) return;
    setGameState((prev) => {
      if (direction === 'to_business') {
        if (prev.personalCash < amount) {
          notify('Insufficient Personal Cash.', 'error');
          return prev;
        }
        return { ...prev, personalCash: prev.personalCash - amount, businessBalance: prev.businessBalance + amount };
      } else {
        if (prev.businessBalance < amount) {
          notify('Insufficient Business Bank Balance.', 'error');
          return prev;
        }
        return { ...prev, businessBalance: prev.businessBalance - amount, personalCash: prev.personalCash + amount };
      }
    });
  };

  const handleFoundOrUpdateCompany = (name: string, emblem: CompanyProfile['emblem']) => {
    setGameState((prev) => {
      const next: GameState = {
        ...prev,
        company: { ...prev.company, founded: true, name: name.trim() || prev.company.name, emblem },
      };
      return syncMissionsAndLevel(next);
    });
    notify(`Company identity registered: ${name}`, 'success');
  };

  const handleUpgradeOffice = (tier: CompanyProfile['officeTier'], cost: number) => {
    setGameState((prev) => {
      const paid = deductFunds(prev, cost);
      if (!paid.ok) {
        notify('Insufficient funds for office upgrade.', 'error');
        return prev;
      }
      return {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        company: {
          ...prev.company,
          officeTier: tier,
          reputation: Math.min(100, prev.company.reputation + 10),
        },
        transactions: cost > 0 ? addTransaction(prev, 'Property Purchase', `Office Upgrade: ${tier}`, -cost, 'business') : prev.transactions,
      };
    });
    notify(`Upgraded corporate office to ${tier}!`, 'success');
  };

  const handleHireEmployee = (employeeId: string) => {
    setGameState((prev) => {
      const next: GameState = {
        ...prev,
        employees: prev.employees.map((e) => (e.id === employeeId ? { ...e, hired: true } : e)),
      };
      return syncMissionsAndLevel(next);
    });
    notify('Specialist hired into your company!', 'success');
  };

  const handleFireEmployee = (employeeId: string) => {
    setGameState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === employeeId ? { ...e, hired: false } : e)),
    }));
  };

  const handleToggleCampaign = (campaignId: string) => {
    setGameState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === campaignId ? { ...c, active: !c.active } : c)),
    }));
  };

  const handleUnlockCity = (cityId: string) => {
    setGameState((prev) => {
      const city = prev.cities.find((c) => c.id === cityId);
      if (!city || city.unlocked) return prev;
      const paid = deductFunds(prev, city.expansionCost);
      if (!paid.ok) {
        notify(`Insufficient funds to expand to ${city.name}.`, 'error');
        return prev;
      }
      soundEngine.playCashChime();
      const next: GameState = {
        ...prev,
        personalCash: paid.personalCash,
        businessBalance: paid.businessBalance,
        cities: prev.cities.map((c) => (c.id === cityId ? { ...c, unlocked: true } : c)),
        transactions: addTransaction(prev, 'Property Purchase', `Expanded Regional HQ to ${city.name}`, -city.expansionCost, 'business'),
      };
      return syncMissionsAndLevel(next);
    });
    notify('Regional expansion complete!', 'success');
  };

  if (!gameState.started) {
    return (
      <MainMenu
        saveSlots={saveSlots}
        initialCharacter={gameState.character}
        initialSettings={gameState.settings}
        onStartNewGame={handleStartNewGame}
        onLoadSlot={handleLoadSlot}
        onDeleteSlot={handleDeleteSlot}
      />
    );
  }

  const inspectedProperty = gameState.properties.find((p) => p.id === inspectedPropertyId) ?? null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0F17] select-none">
      {/* Live 3D Hyderabad Open-World Viewport */}
      <CityViewport3D
        gameState={gameState}
        teleportTarget={teleportTarget}
        onSelectProperty={(prop) => setInspectedPropertyId(prop.id)}
        onNearPropertyChange={(prop) => setNearProperty(prop)}
        onNeighbourhoodChange={(nbId: NeighbourhoodId) =>
          setGameState((prev) => (prev.currentNeighbourhood === nbId ? prev : { ...prev, currentNeighbourhood: nbId }))
        }
        onToggleDrive={handleToggleDrive}
        onSpeedChange={setSpeedKmh}
      />

      {/* Top HUD Overlay */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex flex-col items-center">
        <TopHud
          gameState={gameState}
          onAdvanceMonth={handleAdvanceMonth}
          onOpenBanking={() => setActivePanel('banking')}
        />
      </div>

      {/* Controls Quick Hint (Bottom-Right unobtrusive) */}
      {gameState.settings.showControlsHint && !activePanel && !inspectedProperty && (
        <div className="hidden lg:flex fixed bottom-24 right-4 z-20 items-center gap-3 px-3.5 py-2 rounded-lg bg-[#0B0F17]/90 border border-white/10 text-[11px] text-slate-300">
          <span>WASD Move · Shift Sprint · Drag Orbit · F Walk/Drive · E Inspect Building</span>
          <button
            onClick={() =>
              setGameState((prev) => ({
                ...prev,
                settings: { ...prev.settings, showControlsHint: false },
              }))
            }
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Hide controls hint"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Proximity Property Prompt */}
      {nearProperty && !activePanel && !inspectedProperty && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-4 px-4 py-2.5 rounded-xl bg-[#0B0F17]/95 border border-amber-500/50 shadow-xl">
          <div>
            <div className="text-xs font-semibold text-white">{nearProperty.title}</div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
              {nearProperty.subType} · {formatINR(nearProperty.price, true)}
            </div>
          </div>
          <button
            onClick={() => setInspectedPropertyId(nearProperty.id)}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Inspect (E)
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 max-w-sm px-4 py-3 rounded-lg border text-xs font-medium shadow-lg ${
            toast.tone === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : toast.tone === 'error'
                ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
                : 'bg-[#0F1623]/95 border-amber-500/40 text-slate-100'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Unified Collapsible Bottom Dock */}
      <BottomDock
        gameState={gameState}
        activePanel={activePanel}
        dockCollapsed={dockCollapsed}
        speedKmh={speedKmh}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onOpenPanel={(panel) => setActivePanel(panel)}
        onToggleDrive={handleToggleDrive}
      />

      {/* Modals */}
      {activePanel === 'map' && (
        <InteractiveMapModal
          gameState={gameState}
          onClose={() => setActivePanel(null)}
          onFastTravel={handleFastTravel}
          onSelectProperty={(p) => {
            setActivePanel(null);
            setInspectedPropertyId(p.id);
          }}
          onUnlockCity={handleUnlockCity}
        />
      )}

      {(activePanel === 'marketplace' || activePanel === 'auctions') && (
        <MarketplaceModal
          gameState={gameState}
          initialTab={activePanel === 'auctions' ? 'auctions' : 'listings'}
          onClose={() => setActivePanel(null)}
          onSelectProperty={(p) => {
            setActivePanel(null);
            setInspectedPropertyId(p.id);
          }}
          onPlaceAuctionBid={handlePlaceAuctionBid}
        />
      )}

      {activePanel === 'portfolio' && (
        <PortfolioRentalsModal
          gameState={gameState}
          onClose={() => setActivePanel(null)}
          onSelectProperty={(p) => {
            setActivePanel(null);
            setInspectedPropertyId(p.id);
          }}
          onToggleListForRent={handleToggleListForRent}
          onAcceptTenant={handleAcceptTenant}
          onTerminateLease={handleTerminateLease}
          onMaintainProperty={handleMaintainProperty}
          onSellProperty={handleSellProperty}
          onBuyVehicle={handleBuyVehicle}
          onDriveVehicle={(vid) => setGameState((prev) => ({ ...prev, drivingVehicleId: vid }))}
          onRefuelVehicle={handleRefuelVehicle}
        />
      )}

      {activePanel === 'construction' && (
        <ConstructionDesignerModal
          gameState={gameState}
          onClose={() => setActivePanel(null)}
          onStartConstruction={handleStartConstruction}
        />
      )}

      {(activePanel === 'banking' || activePanel === 'company') && (
        <BankingCompanyModal
          gameState={gameState}
          initialSection={activePanel === 'company' ? 'company' : 'banking'}
          onClose={() => setActivePanel(null)}
          onTakeLoan={handleTakeLoan}
          onRepayLoan={handleRepayLoan}
          onTransferFunds={handleTransferFunds}
          onFoundOrUpdateCompany={handleFoundOrUpdateCompany}
          onUpgradeOffice={handleUpgradeOffice}
          onHireEmployee={handleHireEmployee}
          onFireEmployee={handleFireEmployee}
          onToggleCampaign={handleToggleCampaign}
        />
      )}

      {activePanel === 'settings' && (
        <SettingsSaveModal
          gameState={gameState}
          saveSlots={saveSlots}
          onClose={() => setActivePanel(null)}
          onUpdateSettings={(nextSettings) => setGameState((prev) => ({ ...prev, settings: nextSettings }))}
          onSaveToSlot={handleSaveToSlot}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          onExitToMenu={() => {
            setActivePanel(null);
            setGameState((prev) => ({ ...prev, started: false, drivingVehicleId: null }));
          }}
        />
      )}

      {inspectedProperty && (
        <PropertyInspectorModal
          gameState={gameState}
          property={inspectedProperty}
          onClose={() => setInspectedPropertyId(null)}
          onRunInspection={handleRunInspection}
          onVerifyLegal={handleVerifyLegal}
          onPurchase={handlePurchaseProperty}
          onRepairIssue={handleRepairIssue}
          onDriveToProperty={(prop) => handleFastTravel(prop.worldPos.x, prop.worldPos.z, prop.title)}
        />
      )}
    </div>
  );
}
