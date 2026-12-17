import React, { useMemo, useState } from 'react';
import { CheckCircle2, Hammer, Layers, X } from 'lucide-react';
import {
  BuildingDesignSpec,
  ConstructionProject,
  ExteriorMaterialStyle,
  GameState,
  InteriorFinishStyle,
} from '../types/game';
import { formatINR } from '../utils/formatters';
import { CONSTRUCTION_STAGES, estimateDesignSpec } from '../game/simulationEngine';
import { MiniPreview3D } from './MiniPreview3D';

interface ConstructionDesignerModalProps {
  gameState: GameState;
  onClose: () => void;
  onStartConstruction: (
    landPropertyId: string,
    spec: BuildingDesignSpec,
    contractorTier: ConstructionProject['contractorTier']
  ) => void;
}

export const ConstructionDesignerModal: React.FC<ConstructionDesignerModalProps> = ({
  gameState,
  onClose,
  onStartConstruction,
}) => {
  const ownedPlots = gameState.properties.filter(
    (p) =>
      p.ownerType === 'player' &&
      p.category === 'land' &&
      !gameState.constructions.some((c) => c.landPropertyId === p.id && !c.completed)
  );

  const [tab, setTab] = useState<'designer' | 'sites'>(
    gameState.constructions.some((c) => !c.completed) && ownedPlots.length === 0 ? 'sites' : 'designer'
  );
  const [selectedPlotId, setSelectedPlotId] = useState<string>(ownedPlots[0]?.id ?? '');
  const [projectName, setProjectName] = useState('Deccan Crest Residency');
  const [buildingType, setBuildingType] = useState<BuildingDesignSpec['buildingType']>('Apartment Complex');
  const [floors, setFloors] = useState(5);
  const [bedrooms, setBedrooms] = useState(3);
  const [bathrooms, setBathrooms] = useState(3);
  const [balconies, setBalconies] = useState(2);
  const [hasElevator, setHasElevator] = useState(true);
  const [parking, setParking] = useState(12);
  const [exteriorStyle, setExteriorStyle] = useState<ExteriorMaterialStyle>('travertine');
  const [interiorStyle, setInteriorStyle] = useState<InteriorFinishStyle>('italian_luxury');
  const [landscapingTier, setLandscapingTier] = useState<BuildingDesignSpec['landscapingTier']>('courtyard');
  const [contractorTier, setContractorTier] = useState<ConstructionProject['contractorTier']>('tier1_lnt');

  const selectedPlot = ownedPlots.find((p) => p.id === selectedPlotId) ?? ownedPlots[0];
  const nb = gameState.neighbourhoods.find((n) => n.id === (selectedPlot?.neighbourhoodId ?? 'kondapur'));
  const hasArchitect = gameState.employees.some((e) => e.hired && e.role === 'Chief Architect');

  const spec = useMemo(() => {
    const estimated = estimateDesignSpec(
      buildingType,
      floors,
      bedrooms,
      bathrooms,
      balconies,
      hasElevator,
      parking,
      exteriorStyle,
      interiorStyle,
      landscapingTier,
      nb?.baseRateSqFt ?? 8200,
      hasArchitect
    );
    return { ...estimated, projectName: projectName.trim() || estimated.projectName };
  }, [
    projectName,
    buildingType,
    floors,
    bedrooms,
    bathrooms,
    balconies,
    hasElevator,
    parking,
    exteriorStyle,
    interiorStyle,
    landscapingTier,
    nb?.baseRateSqFt,
    hasArchitect,
  ]);

  const applyTemplate = (tpl: 'villa' | 'apartment' | 'tower' | 'warehouse') => {
    if (tpl === 'villa') {
      setProjectName('Jubilee Signature Villa');
      setBuildingType('Luxury Villa');
      setFloors(2);
      setBedrooms(4);
      setBathrooms(5);
      setHasElevator(false);
      setParking(4);
      setExteriorStyle('travertine');
      setInteriorStyle('italian_luxury');
      setLandscapingTier('luxury_resort');
    } else if (tpl === 'apartment') {
      setProjectName('Kondapur Skyline Apartments');
      setBuildingType('Apartment Complex');
      setFloors(6);
      setBedrooms(3);
      setBathrooms(3);
      setHasElevator(true);
      setParking(16);
      setExteriorStyle('travertine');
      setInteriorStyle('modern_minimal');
      setLandscapingTier('courtyard');
    } else if (tpl === 'tower') {
      setProjectName('Cyberabad Glass Business Tower');
      setBuildingType('Commercial Tower');
      setFloors(12);
      setBedrooms(0);
      setBathrooms(12);
      setHasElevator(true);
      setParking(40);
      setExteriorStyle('glass_curtain');
      setInteriorStyle('executive_slate');
      setLandscapingTier('courtyard');
    } else {
      setProjectName('Uppal Logistics Hub');
      setBuildingType('Warehouse');
      setFloors(1);
      setBedrooms(0);
      setBathrooms(2);
      setHasElevator(false);
      setParking(12);
      setExteriorStyle('exposed_brick');
      setInteriorStyle('executive_slate');
      setLandscapingTier('standard');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-6">
            <h2 className="text-lg font-semibold text-white">3D Building Designer & Construction</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('designer')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'designer' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                3D Architectural Designer
              </button>
              <button
                onClick={() => setTab('sites')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'sites' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <Hammer className="w-3.5 h-3.5" />
                Active Sites ({gameState.constructions.length})
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close construction designer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'designer' ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Live 3D Architectural Preview */}
            <div className="lg:col-span-6 relative bg-slate-950 border-b lg:border-b-0 lg:border-r border-white/10 min-h-[320px]">
              <MiniPreview3D mode="designer" designSpec={spec} />
              <div className="absolute top-3 left-3 px-3 py-2 rounded-lg bg-[#0B0F17]/90 border border-white/10 text-xs">
                <div className="font-semibold text-white">{spec.projectName}</div>
                <div className="text-slate-400">Drag to orbit · Scroll to zoom</div>
              </div>
              <div className="absolute bottom-3 left-3 right-3 grid grid-cols-3 gap-3 p-3 rounded-lg bg-[#0B0F17]/92 border border-white/10 text-xs">
                <div>
                  <div className="text-slate-400">Est. Construction</div>
                  <div className="font-mono tabular-nums font-semibold text-amber-400">
                    {formatINR(spec.estimatedCost, true)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Est. Market Value</div>
                  <div className="font-mono tabular-nums font-semibold text-emerald-400">
                    {formatINR(spec.estimatedMarketValue, true)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Duration</div>
                  <div className="font-mono tabular-nums font-semibold text-white">{spec.durationMonths} Months</div>
                </div>
              </div>
            </div>

            {/* Right Architectural Controls */}
            <div className="lg:col-span-6 p-5 overflow-y-auto space-y-4">
              {/* Ready-made Architectural Templates */}
              <div>
                <div className="text-xs text-slate-400 mb-1.5">Architectural Templates</div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'villa', label: 'Luxury Villa' },
                      { id: 'apartment', label: 'Apartments' },
                      { id: 'tower', label: 'IT Tower' },
                      { id: 'warehouse', label: 'Warehouse' },
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => applyTemplate(tpl.id)}
                      className="py-1.5 px-2 rounded-md bg-slate-900 border border-white/10 text-xs text-slate-200 hover:border-amber-500/60 cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Project Title</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Target Owned Land Plot</label>
                  <select
                    value={selectedPlot?.id ?? ''}
                    onChange={(e) => setSelectedPlotId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    {ownedPlots.length === 0 ? (
                      <option value="">No vacant owned plots (Buy land first)</option>
                    ) : (
                      ownedPlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Building Archetype</label>
                  <select
                    value={buildingType}
                    onChange={(e) => setBuildingType(e.target.value as BuildingDesignSpec['buildingType'])}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Independent House">Independent House</option>
                    <option value="Luxury Villa">Luxury Villa</option>
                    <option value="Apartment Complex">Apartment Complex</option>
                    <option value="Gated Community">Gated Community</option>
                    <option value="Commercial Tower">Commercial Tower</option>
                    <option value="Shopping Complex">Shopping Complex</option>
                    <option value="Warehouse">Industrial Warehouse</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Floors ({floors})
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={18}
                    value={floors}
                    onChange={(e) => setFloors(Number(e.target.value))}
                    className="w-full accent-amber-500 mt-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Exterior Cladding Material</label>
                  <select
                    value={exteriorStyle}
                    onChange={(e) => setExteriorStyle(e.target.value as ExteriorMaterialStyle)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="travertine">Italian Travertine Stone</option>
                    <option value="glass_curtain">Reflective Glass Curtain Wall</option>
                    <option value="exposed_brick">Exposed Terracotta Brick</option>
                    <option value="heritage_plaster">Heritage Textured Plaster</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Interior Design Spec</label>
                  <select
                    value={interiorStyle}
                    onChange={(e) => setInteriorStyle(e.target.value as InteriorFinishStyle)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="modern_minimal">Modern Minimalist</option>
                    <option value="italian_luxury">Italian Marble Luxury</option>
                    <option value="warm_teak">Warm Teak & Brass</option>
                    <option value="executive_slate">Corporate Executive Slate</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Bedrooms/Unit</label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Parking Bays</label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={parking}
                    onChange={(e) => setParking(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Elevator Core</label>
                  <button
                    onClick={() => setHasElevator(!hasElevator)}
                    className="w-full py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white cursor-pointer"
                  >
                    {hasElevator ? 'Included' : 'Stairs Only'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Landscaping</label>
                  <select
                    value={landscapingTier}
                    onChange={(e) =>
                      setLandscapingTier(e.target.value as BuildingDesignSpec['landscapingTier'])
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="standard">Standard Pavement</option>
                    <option value="courtyard">Podium Courtyard Garden</option>
                    <option value="luxury_resort">Luxury Resort Pool & Palms</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Contractor Tier</label>
                  <select
                    value={contractorTier}
                    onChange={(e) =>
                      setContractorTier(e.target.value as ConstructionProject['contractorTier'])
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="standard">Local Civil Contractor (Base Cost)</option>
                    <option value="tier1_lnt">Tier-1 Infrastructure Firm (+12%)</option>
                    <option value="premium_boutique">Boutique Luxury Guild (+18%)</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-between text-xs">
                <div>
                  <div className="text-slate-400">Mobilization Deposit (22%)</div>
                  <div className="font-mono tabular-nums font-bold text-amber-400 text-sm">
                    {formatINR(Math.round(spec.estimatedCost * 0.22))}
                  </div>
                </div>
                <button
                  disabled={!selectedPlot}
                  onClick={() => {
                    if (selectedPlot) {
                      onStartConstruction(selectedPlot.id, spec, contractorTier);
                      setTab('sites');
                    }
                  }}
                  className={`px-5 py-2.5 rounded-lg font-semibold cursor-pointer ${
                    selectedPlot
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {selectedPlot ? 'Approve Permits & Break Ground' : 'Acquire Land First'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Active & Completed Construction Sites */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {gameState.constructions.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="text-sm text-slate-400">
                  No active construction sites yet. Purchase a vacant land plot in the Marketplace and design your building.
                </p>
                <button
                  onClick={() => setTab('designer')}
                  className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Open 3D Building Designer
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {gameState.constructions.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs text-amber-400 font-medium">
                          {proj.spec.buildingType} · {proj.spec.floors} Floors
                        </div>
                        <h3 className="text-base font-semibold text-white mt-0.5">{proj.spec.projectName}</h3>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold ${
                          proj.completed ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {proj.completed ? 'COMPLETED' : `${proj.progressPct}%`}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className={`h-full transition-all ${proj.completed ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${proj.progressPct}%` }}
                      />
                    </div>

                    {/* Stage Checklist */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                      {CONSTRUCTION_STAGES.map((stName, idx) => {
                        const done = proj.completed || idx < proj.currentStageIndex;
                        const active = !proj.completed && idx === proj.currentStageIndex;
                        return (
                          <div
                            key={stName}
                            className={`flex items-center gap-1.5 ${
                              done ? 'text-emerald-400' : active ? 'text-amber-400 font-semibold' : 'text-slate-500'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{stName}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400">Spent</span>
                        <div className="font-mono tabular-nums text-white">{formatINR(proj.totalSpent, true)}</div>
                      </div>
                      <div>
                        <span className="text-slate-400">Quality</span>
                        <div className="font-mono tabular-nums text-emerald-400">{proj.qualityScore}/100</div>
                      </div>
                      <div>
                        <span className="text-slate-400">Est. Value</span>
                        <div className="font-mono tabular-nums text-amber-400">
                          {formatINR(proj.spec.estimatedMarketValue, true)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
