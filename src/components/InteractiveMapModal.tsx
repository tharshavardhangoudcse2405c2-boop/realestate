import React, { useState } from 'react';
import { MapPin, Navigation, X, Lock, CheckCircle2 } from 'lucide-react';
import { GameState, Neighbourhood, PropertyListing } from '../types/game';
import { formatINR } from '../utils/formatters';

interface InteractiveMapModalProps {
  gameState: GameState;
  onClose: () => void;
  onFastTravel: (x: number, z: number, label: string) => void;
  onSelectProperty: (prop: PropertyListing) => void;
  onUnlockCity: (cityId: string) => void;
}

export const InteractiveMapModal: React.FC<InteractiveMapModalProps> = ({
  gameState,
  onClose,
  onFastTravel,
  onSelectProperty,
  onUnlockCity,
}) => {
  const [selectedNb, setSelectedNb] = useState<Neighbourhood>(
    gameState.neighbourhoods.find((n) => n.id === gameState.currentNeighbourhood) ?? gameState.neighbourhoods[0]
  );
  const [tab, setTab] = useState<'hyderabad' | 'india'>('hyderabad');

  const toPct = (coord: number) => ((coord + 270) / 540) * 100;
  const nbProps = gameState.properties.filter((p) => p.neighbourhoodId === selectedNb.id);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-6">
            <h2 className="text-lg font-semibold text-white">Interactive Real Estate Map</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('hyderabad')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  tab === 'hyderabad' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Hyderabad (Open World)
              </button>
              <button
                onClick={() => setTab('india')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  tab === 'india' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Pan-India Cities
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close map"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'hyderabad' ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Spatial Map Canvas */}
            <div className="lg:col-span-8 relative bg-[#0A0E17] border-b lg:border-b-0 lg:border-r border-white/10 overflow-hidden min-h-[340px]">
              {/* Grid Lines */}
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)',
                  backgroundSize: '12.5% 12.5%',
                }}
              />

              {/* Durgam Cheruvu Lake Representation */}
              <div
                className="absolute rounded-xl bg-cyan-950/70 border border-cyan-700/40 flex items-center justify-center text-[10px] text-cyan-300/80 font-medium"
                style={{ left: '52%', top: '37%', width: '11%', height: '25%' }}
              >
                Durgam Cheruvu
              </div>

              {/* Elevated Metro Corridor */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-sky-500/45"
                style={{ left: `${toPct(-74)}%` }}
                title="Hyderabad Metro Corridor"
              />

              {/* Neighbourhood Zones */}
              {gameState.neighbourhoods.map((nb) => {
                const isSelected = nb.id === selectedNb.id;
                return (
                  <button
                    key={nb.id}
                    onClick={() => setSelectedNb(nb)}
                    style={{ left: `${toPct(nb.worldX)}%`, top: `${toPct(nb.worldZ)}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold z-20'
                        : 'bg-slate-900/90 text-slate-200 border-white/15 hover:border-amber-400/60 z-10'
                    }`}
                  >
                    {nb.name}
                  </button>
                );
              })}

              {/* Property Markers */}
              {gameState.properties.map((p) => {
                const colorClass =
                  p.ownerType === 'player'
                    ? 'bg-emerald-400 border-emerald-200'
                    : p.ownerType === 'bank_auction'
                      ? 'bg-amber-400 border-amber-200'
                      : 'bg-sky-400 border-sky-200';
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      onSelectProperty(p);
                    }}
                    title={`${p.title} (${formatINR(p.price, true)})`}
                    style={{ left: `${toPct(p.worldPos.x)}%`, top: `${toPct(p.worldPos.z)}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border ${colorClass} hover:scale-150 transition-transform cursor-pointer z-10`}
                  />
                );
              })}

              {/* Legend */}
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-4 px-3 py-2 rounded-lg bg-[#0B0F17]/90 border border-white/10 text-[11px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Owned
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> For Sale
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Auction
                </span>
              </div>
            </div>

            {/* Right Neighbourhood Dossier & Fast Travel */}
            <div className="lg:col-span-4 p-5 overflow-y-auto space-y-5">
              <div>
                <div className="text-xs text-amber-400 font-medium">{selectedNb.zoneType}</div>
                <h3 className="text-xl font-semibold text-white mt-0.5">{selectedNb.name}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{selectedNb.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                <div>
                  <div className="text-[11px] text-slate-400">Avg. Rate / sq.ft</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-white">
                    {formatINR(selectedNb.baseRateSqFt)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Rental Demand</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-emerald-400">
                    {selectedNb.rentalDemand}/100
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Infrastructure</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-200">
                    {selectedNb.infrastructureScore}/100
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Metro Connectivity</div>
                  <div className="text-sm font-semibold text-slate-200">
                    {selectedNb.metroConnected ? 'Connected' : 'Bus / ORR'}
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  onFastTravel(selectedNb.worldX, selectedNb.worldZ, selectedNb.name);
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                Fast Travel to {selectedNb.name}
              </button>

              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="text-xs font-medium text-slate-300">
                  Listings in {selectedNb.name} ({nbProps.length})
                </div>
                {nbProps.map((prop) => (
                  <button
                    key={prop.id}
                    onClick={() => onSelectProperty(prop)}
                    className="w-full text-left p-3 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-500/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">{prop.title}</span>
                      <span className="text-xs font-mono tabular-nums text-amber-400 shrink-0">
                        {formatINR(prop.price, true)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {prop.subType} · {prop.ownerType === 'player' ? 'Owned by You' : prop.ownerName}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {gameState.cities.map((city) => {
                const canUnlock = gameState.careerLevel >= city.unlockLevel;
                return (
                  <div
                    key={city.id}
                    className="p-5 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-amber-400 font-medium">{city.state}</span>
                        {city.unlocked ? (
                          <span className="text-xs text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active Operations
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" /> Requires Level {city.unlockLevel}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-white mt-1 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-amber-400" />
                        {city.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">{city.tagline}</p>
                      <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/10 text-xs">
                        <div>
                          <div className="text-slate-400">Avg. Rate/sq.ft</div>
                          <div className="font-mono tabular-nums text-white font-semibold">
                            {formatINR(city.avgRateSqFt)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Annual Growth</div>
                          <div className="font-mono tabular-nums text-emerald-400 font-semibold">
                            +{city.growthRate}%
                          </div>
                        </div>
                      </div>
                    </div>

                    {city.unlocked ? (
                      <button
                        onClick={() => {
                          if (city.id === 'hyderabad') onClose();
                        }}
                        className="w-full py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                      >
                        {city.id === 'hyderabad' ? 'Return to Hyderabad 3D World' : 'Regional Branch Active (+Passive Revenue)'}
                      </button>
                    ) : (
                      <button
                        disabled={!canUnlock}
                        onClick={() => onUnlockCity(city.id)}
                        className={`w-full py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          canUnlock
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Expand Regional Office ({formatINR(city.expansionCost, true)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
