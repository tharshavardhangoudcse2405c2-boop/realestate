import React, { useState } from 'react';
import { Car, Check, Home, KeyRound, Wrench, X } from 'lucide-react';
import { GameState, PropertyListing, TenantProfile } from '../types/game';
import { formatArea, formatINR } from '../utils/formatters';

interface PortfolioRentalsModalProps {
  gameState: GameState;
  onClose: () => void;
  onSelectProperty: (prop: PropertyListing) => void;
  onToggleListForRent: (propertyId: string, askingRent: number) => void;
  onAcceptTenant: (application: TenantProfile) => void;
  onTerminateLease: (tenantId: string) => void;
  onMaintainProperty: (propertyId: string, cost: number) => void;
  onSellProperty: (propertyId: string) => void;
  onBuyVehicle: (vehicleId: string) => void;
  onDriveVehicle: (vehicleId: string) => void;
  onRefuelVehicle: (vehicleId: string) => void;
}

export const PortfolioRentalsModal: React.FC<PortfolioRentalsModalProps> = ({
  gameState,
  onClose,
  onSelectProperty,
  onToggleListForRent,
  onAcceptTenant,
  onTerminateLease,
  onMaintainProperty,
  onSellProperty,
  onBuyVehicle,
  onDriveVehicle,
  onRefuelVehicle,
}) => {
  const [tab, setTab] = useState<'properties' | 'rentals' | 'vehicles'>('properties');
  const ownedProps = gameState.properties.filter((p) => p.ownerType === 'player');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-6">
            <h2 className="text-lg font-semibold text-white">Portfolio, Rentals & Fleet</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('properties')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'properties' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                My Properties ({ownedProps.length})
              </button>
              <button
                onClick={() => setTab('rentals')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'rentals' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Rentals & Tenants ({gameState.tenants.length})
              </button>
              <button
                onClick={() => setTab('vehicles')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'vehicles' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                Vehicles ({gameState.vehicles.filter((v) => v.owned).length})
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close portfolio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'properties' && (
            <>
              {ownedProps.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  You do not own any properties yet. Visit the Marketplace or drive around Hyderabad to acquire your first plot or flat.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {ownedProps.map((prop) => {
                    const nb = gameState.neighbourhoods.find((n) => n.id === prop.neighbourhoodId);
                    const tenant = gameState.tenants.find((t) => t.id === prop.tenantId);
                    const repairNeeded = Math.max(0, Math.round((100 - prop.condition) * 1800));

                    return (
                      <div
                        key={prop.id}
                        className="rounded-xl bg-slate-900 border border-white/10 overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-36 bg-slate-950">
                            <img
                              src={prop.imageUrl}
                              alt={prop.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                            <div className="absolute bottom-2.5 left-3 right-3 flex justify-between text-xs">
                              <span className="text-slate-200">{nb?.name}</span>
                              <span className="font-mono tabular-nums font-semibold text-emerald-400">
                                {formatINR(prop.marketValuation, true)}
                              </span>
                            </div>
                          </div>
                          <div className="p-4 space-y-2 text-xs">
                            <h3 className="text-sm font-semibold text-white">{prop.title}</h3>
                            <div className="text-slate-400 font-mono tabular-nums">
                              {prop.subType} · {formatArea(prop.areaSqFt)}
                            </div>
                            <div className="flex justify-between pt-1">
                              <span className="text-slate-400">Condition</span>
                              <span className="font-mono tabular-nums text-white">{prop.condition}/100</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Occupancy</span>
                              <span className={tenant ? 'text-emerald-400' : 'text-amber-400'}>
                                {prop.category === 'land'
                                  ? 'Vacant Land'
                                  : tenant
                                    ? `${tenant.name} (${formatINR(tenant.offeredRent)}/mo)`
                                    : prop.listedForRent
                                      ? 'Listed for Rent'
                                      : 'Vacant'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="px-4 pb-4 space-y-2">
                          <div className="flex gap-2">
                            <button
                              onClick={() => onSelectProperty(prop)}
                              className="flex-1 py-2 rounded-lg bg-slate-800 text-xs text-white hover:bg-slate-700 cursor-pointer"
                            >
                              Inspect 3D
                            </button>
                            {prop.category !== 'land' && !tenant && (
                              <button
                                onClick={() => onToggleListForRent(prop.id, prop.monthlyRentEstimate)}
                                className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                                  prop.listedForRent
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                }`}
                              >
                                {prop.listedForRent ? 'Unlist Rent' : 'List for Rent'}
                              </button>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {prop.category !== 'land' && prop.condition < 96 && (
                              <button
                                onClick={() => onMaintainProperty(prop.id, repairNeeded)}
                                className="flex-1 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-[11px] text-slate-200 hover:border-amber-500/50 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Wrench className="w-3 h-3 text-amber-400" />
                                Maintain ({formatINR(repairNeeded, true)})
                              </button>
                            )}
                            <button
                              onClick={() => onSellProperty(prop.id)}
                              className="flex-1 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-[11px] text-rose-300 hover:border-rose-500/50 cursor-pointer"
                            >
                              Sell ({formatINR(Math.round(prop.marketValuation * 0.96), true)})
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'rentals' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pending Tenant Applications */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Incoming Tenant Applications ({gameState.pendingApplications.length})
                </h3>
                {gameState.pendingApplications.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                    List a vacant residential or commercial property for rent and advance a month to receive verified tenant applications.
                  </div>
                ) : (
                  gameState.pendingApplications.map((app) => {
                    const prop = gameState.properties.find((p) => p.id === app.propertyId);
                    return (
                      <div
                        key={app.id}
                        className="p-4 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="font-semibold text-white">
                            {app.name} · <span className="text-amber-400">{app.segment}</span>
                          </div>
                          <div className="text-slate-400">{app.occupation}</div>
                          <div className="text-slate-300 font-mono tabular-nums">
                            Property: {prop?.title} · Offer: {formatINR(app.offeredRent)}/mo · Deposit:{' '}
                            {app.securityDepositMonths} mo · CIBIL {app.creditScore}
                          </div>
                        </div>
                        <button
                          onClick={() => onAcceptTenant(app)}
                          className="px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Sign Lease
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Active Tenants */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Active Leases ({gameState.tenants.length})
                </h3>
                {gameState.tenants.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                    No active rental leases yet.
                  </div>
                ) : (
                  gameState.tenants.map((ten) => {
                    const prop = gameState.properties.find((p) => p.id === ten.propertyId);
                    return (
                      <div key={ten.id} className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">
                            {ten.name} ({ten.segment})
                          </span>
                          <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                            {formatINR(ten.offeredRent)}/mo
                          </span>
                        </div>
                        <div className="text-slate-400">
                          {prop?.title} · Satisfaction {ten.satisfaction}% · Active {ten.monthsActive} mo
                        </div>
                        {ten.activeComplaint && (
                          <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300">
                            {ten.activeComplaint}
                          </div>
                        )}
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            onClick={() => onTerminateLease(ten.id)}
                            className="px-3 py-1.5 rounded-md bg-slate-800 text-rose-300 hover:bg-slate-700 cursor-pointer"
                          >
                            End Lease
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {tab === 'vehicles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {gameState.vehicles.map((v) => {
                const isDrivingThis = gameState.drivingVehicleId === v.id;
                return (
                  <div
                    key={v.id}
                    className="p-5 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-400 font-medium">{v.category}</span>
                        <span className="font-mono tabular-nums text-slate-400">{v.topSpeedKmh} km/h</span>
                      </div>
                      <h3 className="text-base font-semibold text-white flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/25 inline-block"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        {v.name}
                      </h3>
                      <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-300 font-mono tabular-nums">
                        <div>Fuel: {v.fuelLevelPct}%</div>
                        <div>Condition: {v.conditionPct}%</div>
                      </div>
                    </div>

                    {v.owned ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onDriveVehicle(v.id);
                            onClose();
                          }}
                          className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                            isDrivingThis
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          }`}
                        >
                          {isDrivingThis ? 'Currently Driving' : 'Drive in City'}
                        </button>
                        <button
                          onClick={() => onRefuelVehicle(v.id)}
                          className="px-3 py-2 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          Refuel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onBuyVehicle(v.id)}
                        className="w-full py-2 rounded-lg bg-slate-800 border border-amber-500/40 text-amber-400 text-xs font-semibold hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        Purchase Vehicle ({formatINR(v.price)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
