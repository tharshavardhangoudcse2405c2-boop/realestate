import React from 'react';
import {
  Building2,
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Gavel,
  Hammer,
  Landmark,
  Briefcase,
  Settings,
  Store,
  Footprints,
} from 'lucide-react';
import { GameState } from '../types/game';
import { UI_TRANSLATIONS } from '../utils/formatters';

export type ActivePanelId =
  | null
  | 'map'
  | 'marketplace'
  | 'portfolio'
  | 'construction'
  | 'auctions'
  | 'banking'
  | 'company'
  | 'settings';

interface BottomDockProps {
  gameState: GameState;
  activePanel: ActivePanelId;
  dockCollapsed: boolean;
  speedKmh: number;
  onToggleCollapse: () => void;
  onOpenPanel: (panel: ActivePanelId) => void;
  onToggleDrive: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  gameState,
  activePanel,
  dockCollapsed,
  speedKmh,
  onToggleCollapse,
  onOpenPanel,
  onToggleDrive,
}) => {
  const t = UI_TRANSLATIONS[gameState.settings.language];
  const isDriving = Boolean(gameState.drivingVehicleId);

  const navButtons: Array<{ id: Exclude<ActivePanelId, null>; label: string; icon: React.ReactNode }> = [
    { id: 'map', label: t.map, icon: <Compass className="w-4 h-4" /> },
    { id: 'marketplace', label: t.marketplace, icon: <Store className="w-4 h-4" /> },
    { id: 'portfolio', label: t.portfolio, icon: <Building2 className="w-4 h-4" /> },
    { id: 'construction', label: t.construction, icon: <Hammer className="w-4 h-4" /> },
    { id: 'auctions', label: t.auctions, icon: <Gavel className="w-4 h-4" /> },
    { id: 'banking', label: t.banking, icon: <Landmark className="w-4 h-4" /> },
    { id: 'company', label: t.company, icon: <Briefcase className="w-4 h-4" /> },
    { id: 'settings', label: t.settings, icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[96vw]">
      {/* Collapse / Expand Toggle */}
      <button
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 px-3 py-1 rounded-md bg-[#0B0F17]/92 border border-white/10 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
      >
        {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
      </button>

      {!dockCollapsed && (
        <div className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-xl bg-[#0B0F17]/94 border border-white/12 overflow-x-auto max-w-full">
          {/* Walk / Drive Mode Button */}
          <button
            onClick={onToggleDrive}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isDriving
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
            title="Toggle Walk / Drive (Shortcut: F)"
          >
            {isDriving ? <Car className="w-4 h-4" /> : <Footprints className="w-4 h-4" />}
            <span>{isDriving ? `${speedKmh} km/h` : t.walk}</span>
          </button>

          <div className="h-6 w-px bg-white/10 shrink-0 mx-0.5" />

          {navButtons.map((btn) => {
            const active = activePanel === btn.id;
            return (
              <button
                key={btn.id}
                onClick={() => onOpenPanel(active ? null : btn.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/90'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
