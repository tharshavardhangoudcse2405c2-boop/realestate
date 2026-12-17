import React from 'react';
import { Calendar, FastForward } from 'lucide-react';
import { GameState } from '../types/game';
import { CAREER_TITLES, formatGameDate, formatINR, UI_TRANSLATIONS } from '../utils/formatters';
import { calculateMonthlyExpenses, calculateMonthlyRentIncome, calculateNetWorth } from '../game/simulationEngine';

interface TopHudProps {
  gameState: GameState;
  onAdvanceMonth: () => void;
  onOpenBanking: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({ gameState, onAdvanceMonth, onOpenBanking }) => {
  const t = UI_TRANSLATIONS[gameState.settings.language];
  const nb = gameState.neighbourhoods.find((n) => n.id === gameState.currentNeighbourhood);
  const netWorth = calculateNetWorth(gameState);
  const monthlyRent = calculateMonthlyRentIncome(gameState);
  const monthlyExp = calculateMonthlyExpenses(gameState);
  const netCashflow = monthlyRent - monthlyExp;

  return (
    <header className="pointer-events-auto w-full px-4 pt-3 flex flex-wrap items-center justify-between gap-3 z-20">
      {/* Left: Brand & Current Neighbourhood / Career Level */}
      <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-[#0B0F17]/92 border border-white/10">
        <div>
          <div className="text-sm font-semibold text-white whitespace-nowrap">{gameState.company.name}</div>
          <div className="text-xs text-slate-400 whitespace-nowrap">
            {nb ? `${nb.name}, Hyderabad` : 'Hyderabad'} · {CAREER_TITLES[gameState.careerLevel - 1] ?? `Level ${gameState.careerLevel}`}
          </div>
        </div>
      </div>

      {/* Center: Tabular Financials Strip */}
      <button
        onClick={onOpenBanking}
        className="flex items-center gap-5 px-4 py-2 rounded-lg bg-[#0B0F17]/92 border border-white/10 hover:border-amber-500/40 transition-colors cursor-pointer text-left"
      >
        <div>
          <div className="text-[11px] text-slate-400 whitespace-nowrap">{t.cash}</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-amber-400 whitespace-nowrap">
            {formatINR(gameState.personalCash, true)}
          </div>
        </div>
        <div className="h-6 w-px bg-white/10" />
        <div>
          <div className="text-[11px] text-slate-400 whitespace-nowrap">{t.bank}</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-slate-100 whitespace-nowrap">
            {formatINR(gameState.businessBalance, true)}
          </div>
        </div>
        <div className="hidden sm:block h-6 w-px bg-white/10" />
        <div className="hidden sm:block">
          <div className="text-[11px] text-slate-400 whitespace-nowrap">{t.netWorth}</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-emerald-400 whitespace-nowrap">
            {formatINR(netWorth, true)}
          </div>
        </div>
        <div className="hidden lg:block h-6 w-px bg-white/10" />
        <div className="hidden lg:block">
          <div className="text-[11px] text-slate-400 whitespace-nowrap">Monthly Net</div>
          <div
            className={`text-sm font-semibold font-mono tabular-nums whitespace-nowrap ${
              netCashflow >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {netCashflow >= 0 ? '+' : ''}
            {formatINR(netCashflow, true)}/mo
          </div>
        </div>
      </button>

      {/* Right: Calendar & Advance Month */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0F17]/92 border border-white/10">
        <div className="flex items-center gap-2 px-2 text-xs font-mono tabular-nums text-slate-200 whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5 text-amber-400" />
          {formatGameDate(gameState.month, gameState.year)}
        </div>
        <button
          onClick={onAdvanceMonth}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
          {t.nextMonth}
        </button>
      </div>
    </header>
  );
};
