import React, { useMemo, useState } from 'react';
import { Gavel, Search, X } from 'lucide-react';
import { GameState, PropertyCategory, PropertyListing } from '../types/game';
import { formatArea, formatINR } from '../utils/formatters';

interface MarketplaceModalProps {
  gameState: GameState;
  initialTab?: 'listings' | 'auctions';
  onClose: () => void;
  onSelectProperty: (prop: PropertyListing) => void;
  onPlaceAuctionBid: (auctionId: string, bidAmount: number) => void;
}

export const MarketplaceModal: React.FC<MarketplaceModalProps> = ({
  gameState,
  initialTab = 'listings',
  onClose,
  onSelectProperty,
  onPlaceAuctionBid,
}) => {
  const [tab, setTab] = useState<'listings' | 'auctions'>(initialTab);
  const [category, setCategory] = useState<'all' | PropertyCategory>('all');
  const [neighbourhoodFilter, setNeighbourhoodFilter] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(150_000_000);
  const [searchQuery, setSearchQuery] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return gameState.properties.filter((p) => {
      if (p.ownerType !== 'market') return false;
      if (category !== 'all' && p.category !== category) return false;
      if (neighbourhoodFilter !== 'all' && p.neighbourhoodId !== neighbourhoodFilter) return false;
      if (p.price > maxPrice) return false;
      if (
        searchQuery.trim() &&
        !p.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !p.subType.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [gameState.properties, category, neighbourhoodFilter, maxPrice, searchQuery]);

  const comparedProps = gameState.properties.filter((p) => compareIds.includes(p.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-6">
            <h2 className="text-lg font-semibold text-white">Hyderabad Property Exchange</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                onClick={() => setTab('listings')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  tab === 'listings' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Market Listings ({gameState.properties.filter((p) => p.ownerType === 'market').length})
              </button>
              <button
                onClick={() => setTab('auctions')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer flex items-center gap-1.5 ${
                  tab === 'auctions' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <Gavel className="w-3.5 h-3.5" />
                Live Auctions ({gameState.auctions.filter((a) => a.status === 'live').length})
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close marketplace"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'listings' ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Filters Bar */}
            <div className="px-6 py-3 border-b border-white/10 bg-slate-900/60 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search 1 BHK, Villa, Commercial, Plot..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-white/10">
                {(['all', 'residential', 'commercial', 'land'] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`px-2.5 py-1 text-xs rounded-md capitalize cursor-pointer ${
                      category === c ? 'bg-slate-800 text-amber-400 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <select
                value={neighbourhoodFilter}
                onChange={(e) => setNeighbourhoodFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="all">All 12 Neighbourhoods</option>
                {gameState.neighbourhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>

              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value={150_000_000}>Any Budget</option>
                <option value={3_000_000}>Under ₹30 Lakh</option>
                <option value={10_000_000}>Under ₹1 Cr</option>
                <option value={30_000_000}>Under ₹3 Cr</option>
              </select>
            </div>

            {/* Comparison Strip if items selected */}
            {comparedProps.length > 0 && (
              <div className="px-6 py-2.5 border-b border-amber-500/30 bg-amber-500/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-4 overflow-x-auto">
                  <span className="font-semibold text-amber-400 shrink-0">Compare ({comparedProps.length}/3):</span>
                  {comparedProps.map((cp) => (
                    <span key={cp.id} className="text-slate-200 whitespace-nowrap font-mono tabular-nums">
                      {cp.title} · {formatINR(cp.price, true)} ({formatINR(Math.round(cp.price / cp.areaSqFt))}/sq.ft)
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => setCompareIds([])}
                  className="text-slate-300 hover:text-white underline cursor-pointer shrink-0"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Listings Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              {filtered.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  No properties match the active filter criteria.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filtered.map((prop) => {
                    const nb = gameState.neighbourhoods.find((n) => n.id === prop.neighbourhoodId);
                    const yieldPct =
                      prop.monthlyRentEstimate > 0
                        ? (((prop.monthlyRentEstimate * 12) / prop.price) * 100).toFixed(1)
                        : null;
                    const isCompared = compareIds.includes(prop.id);

                    return (
                      <div
                        key={prop.id}
                        className="rounded-xl bg-slate-900 border border-white/10 overflow-hidden flex flex-col justify-between hover:border-amber-500/45 transition-colors"
                      >
                        <div>
                          <div className="relative h-40 bg-slate-950">
                            <img
                              src={prop.imageUrl}
                              alt={prop.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs">
                              <span className="text-slate-200 font-medium">{nb?.name}</span>
                              <span className="font-mono tabular-nums font-bold text-amber-400">
                                {formatINR(prop.price, true)}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 space-y-2">
                            <div className="text-xs text-slate-400">
                              {prop.subType} · {prop.zoning} · Condition {prop.condition}%
                            </div>
                            <h3 className="text-sm font-semibold text-white leading-snug">{prop.title}</h3>
                            <div className="text-xs text-slate-400 font-mono tabular-nums">
                              {formatArea(prop.areaSqFt)}
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                              <span className="text-slate-400">
                                Val: <span className="text-slate-200 font-mono tabular-nums">{formatINR(prop.marketValuation, true)}</span>
                              </span>
                              {yieldPct ? (
                                <span className="text-emerald-400 font-mono tabular-nums">~{yieldPct}% Yield</span>
                              ) : (
                                <span className="text-sky-400">Buildable Plot</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="px-4 pb-4 flex items-center gap-2">
                          <button
                            onClick={() => onSelectProperty(prop)}
                            className="flex-1 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer"
                          >
                            Inspect & Negotiate
                          </button>
                          <button
                            onClick={() => toggleCompare(prop.id)}
                            className={`px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                              isCompared
                                ? 'bg-slate-800 border-amber-500 text-amber-400'
                                : 'bg-slate-950 border-white/10 text-slate-300 hover:text-white'
                            }`}
                          >
                            {isCompared ? 'Compared' : 'Compare'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Live Auctions Tab */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="p-4 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-300">
              Bank SARFAESI & HMDA E-Auctions offer below-market distress assets. Placing your opening bid locks the refundable EMD deposit; outbid AI developer competitors before rounds close.
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {gameState.auctions.map((auc) => {
                const prop = gameState.properties.find((p) => p.id === auc.propertyId);
                const nb = gameState.neighbourhoods.find((n) => n.id === auc.neighbourhoodId);
                const nextBidAmount = Math.round((auc.currentBid + Math.max(150_000, auc.reservePrice * 0.04)) / 10_000) * 10_000;

                return (
                  <div
                    key={auc.id}
                    className="rounded-xl bg-slate-900 border border-white/10 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-400 font-medium">{auc.auctionType}</span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {auc.status === 'live' ? `${auc.roundsRemaining} Rounds Left` : auc.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-white">{auc.title}</h3>
                      <div className="text-xs text-slate-400">
                        {nb?.name} · Market Valuation:{' '}
                        <span className="text-emerald-400 font-mono tabular-nums">
                          {prop ? formatINR(prop.marketValuation, true) : '-'}
                        </span>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-950 border border-white/10 space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Reserve Price</span>
                          <span className="font-mono tabular-nums text-slate-200">{formatINR(auc.reservePrice)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">EMD Deposit</span>
                          <span className="font-mono tabular-nums text-slate-200">{formatINR(auc.emdDeposit)}</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-white/10">
                          <span className="text-slate-400">Current Highest Bid</span>
                          <span className="font-mono tabular-nums font-bold text-amber-400">
                            {formatINR(auc.currentBid)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Leading Bidder</span>
                          <span className="text-white font-medium">{auc.highestBidder}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {prop && (
                        <button
                          onClick={() => onSelectProperty(prop)}
                          className="w-full py-2 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          Inspect Property Dossier
                        </button>
                      )}
                      <button
                        disabled={auc.status !== 'live'}
                        onClick={() => onPlaceAuctionBid(auc.id, nextBidAmount)}
                        className={`w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          auc.status === 'live'
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : auc.status === 'won'
                              ? 'bg-emerald-500/20 text-emerald-400 cursor-default'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {auc.status === 'live'
                          ? `Place Bid: ${formatINR(nextBidAmount, true)}`
                          : auc.status === 'won'
                            ? 'Auction Won · In Portfolio'
                            : 'Auction Closed'}
                      </button>
                    </div>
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
