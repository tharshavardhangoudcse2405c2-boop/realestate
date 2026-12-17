import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  HandCoins,
  Navigation,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { GameState, NegotiationState, PropertyListing } from '../types/game';
import { formatArea, formatINR } from '../utils/formatters';
import {
  calculateStampDutyAndReg,
  createInitialNegotiation,
  evaluateNegotiationOffer,
} from '../game/simulationEngine';
import { MiniPreview3D } from './MiniPreview3D';

interface PropertyInspectorModalProps {
  gameState: GameState;
  property: PropertyListing;
  onClose: () => void;
  onRunInspection: (propertyId: string) => void;
  onVerifyLegal: (propertyId: string) => void;
  onPurchase: (propertyId: string, price: number, useLoan: boolean, downPaymentPct: number) => void;
  onRepairIssue: (propertyId: string, issueId: string) => void;
  onDriveToProperty: (property: PropertyListing) => void;
}

export const PropertyInspectorModal: React.FC<PropertyInspectorModalProps> = ({
  gameState,
  property,
  onClose,
  onRunInspection,
  onVerifyLegal,
  onPurchase,
  onRepairIssue,
  onDriveToProperty,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'walkthrough' | 'negotiate'>('overview');
  const [focusSystem, setFocusSystem] = useState<string | null>(null);
  const [negotiation, setNegotiation] = useState<NegotiationState>(() => createInitialNegotiation(property));
  const [offerInput, setOfferInput] = useState<number>(() => Math.round(property.price * 0.9));
  const [paymentTerms, setPaymentTerms] = useState<NegotiationState['paymentTerms']>('full_cash');
  const [useLoan, setUseLoan] = useState(false);
  const [downPaymentPct, setDownPaymentPct] = useState(25);

  const nb = gameState.neighbourhoods.find((n) => n.id === property.neighbourhoodId);
  const hasAccountant = gameState.employees.some((e) => e.hired && e.role === 'Chartered Accountant');
  const hasBroker = gameState.employees.some((e) => e.hired && e.role === 'Property Broker');
  const hasLawyer = gameState.employees.some((e) => e.hired && e.role === 'Corporate Lawyer');

  const effectivePrice =
    negotiation.status === 'accepted' ? negotiation.lastOffer : property.price;
  const fees = useMemo(() => calculateStampDutyAndReg(effectivePrice, hasAccountant), [effectivePrice, hasAccountant]);

  const handleSubmitOffer = () => {
    const next = evaluateNegotiationOffer(negotiation, property, offerInput, paymentTerms, hasBroker);
    setNegotiation(next);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <div className="text-xs text-amber-400 font-medium">
              {nb?.name ?? property.neighbourhoodId} · {property.subType} ·{' '}
              {property.ownerType === 'player' ? 'Owned by You' : property.ownerName}
            </div>
            <h2 className="text-lg font-semibold text-white">{property.title}</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  activeTab === 'overview' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Inspection & Legal
              </button>
              {property.category !== 'land' && (
                <button
                  onClick={() => setActiveTab('walkthrough')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    activeTab === 'walkthrough' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  3D Interior Walkthrough
                </button>
              )}
              {property.ownerType === 'market' && (
                <button
                  onClick={() => setActiveTab('negotiate')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    activeTab === 'negotiate' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  Negotiate Price
                </button>
              )}
            </div>

            <button
              onClick={() => {
                onDriveToProperty(property);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-amber-400" />
              Visit in 3D
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close inspector"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Visual + Key Specs + Legal */}
              <div className="lg:col-span-5 space-y-5">
                <div className="relative h-56 rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                  <img
                    src={property.imageUrl}
                    alt={property.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div>
                      <div className="text-[11px] text-slate-300">Asking Price</div>
                      <div className="text-xl font-bold font-mono tabular-nums text-white">
                        {formatINR(property.price)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-300">Market Valuation</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-emerald-400">
                        {formatINR(property.marketValuation, true)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-lg bg-slate-900 border border-white/10 text-xs">
                  <div>
                    <span className="text-slate-400">Area</span>
                    <div className="font-mono tabular-nums text-white font-medium mt-0.5">
                      {formatArea(property.areaSqFt)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Est. Monthly Rent</span>
                    <div className="font-mono tabular-nums text-emerald-400 font-medium mt-0.5">
                      {property.monthlyRentEstimate > 0 ? `${formatINR(property.monthlyRentEstimate)}/mo` : 'Land Plot'}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Configuration</span>
                    <div className="text-white font-medium mt-0.5">
                      {property.category === 'land'
                        ? `${property.zoning} Zoning`
                        : `${property.floors} Floors · ${property.bedrooms} Bed · ${property.bathrooms} Bath`}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Condition</span>
                    <div className="font-mono tabular-nums text-white font-medium mt-0.5">{property.condition}/100</div>
                  </div>
                </div>

                {/* Indian Legal Verification Box */}
                <div className="p-4 rounded-lg bg-slate-900 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-amber-400" />
                      Legal & Title Records
                    </h3>
                    {!property.inspection.legalVerified && (
                      <button
                        onClick={() => onVerifyLegal(property.id)}
                        className="px-3 py-1 rounded-md bg-slate-800 border border-white/15 text-xs text-amber-400 hover:bg-slate-700 cursor-pointer"
                      >
                        Verify EC & RERA {hasLawyer ? '(Free)' : '(₹15,000)'}
                      </button>
                    )}
                  </div>
                  <div className="text-xs space-y-1.5 text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">RERA / Layout ID</span>
                      <span className="font-mono">{property.reraId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Encumbrance Certificate</span>
                      <span
                        className={
                          property.legalStatus === 'clear_title' ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {property.inspection.legalVerified ? property.ecStatus : 'Click Verify to Inspect EC'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Zoning Classification</span>
                      <span>{property.zoning}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Physical Inspection Report + Acquisition Checkout */}
              <div className="lg:col-span-7 space-y-5">
                <div className="p-5 rounded-lg bg-slate-900 border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        Physical Inspection Report
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Inspect structural, electrical, plumbing, and wall condition before making an offer.
                      </p>
                    </div>
                    {!property.inspection.inspected && (
                      <button
                        onClick={() => onRunInspection(property.id)}
                        className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer shrink-0"
                      >
                        Run Engineer Inspection (₹12,000)
                      </button>
                    )}
                  </div>

                  {property.inspection.inspected ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center">
                        {[
                          { label: 'Structure', val: property.inspection.structuralScore },
                          { label: 'Walls', val: property.inspection.wallCondition },
                          { label: 'Electrical', val: property.inspection.electricalHealth },
                          { label: 'Plumbing', val: property.inspection.plumbingHealth },
                          { label: 'Flooring', val: property.inspection.flooringQuality },
                          { label: 'Exterior', val: property.inspection.exteriorScore },
                        ].map((m) => (
                          <div key={m.label} className="p-2.5 rounded-md bg-slate-950 border border-white/10">
                            <div className="text-[11px] text-slate-400">{m.label}</div>
                            <div
                              className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                                m.val >= 80 ? 'text-emerald-400' : m.val >= 65 ? 'text-amber-400' : 'text-rose-400'
                              }`}
                            >
                              {Math.round(m.val)}%
                            </div>
                          </div>
                        ))}
                      </div>

                      {property.inspection.issues.length === 0 ? (
                        <div className="flex items-center gap-2 text-xs text-emerald-400 py-2">
                          <CheckCircle2 className="w-4 h-4" />
                          No major structural, MEP, or legal defects detected.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="text-xs font-medium text-slate-300">
                            Detected Defects (Negotiation Leverage: {formatINR(property.inspection.estimatedRepairTotal)})
                          </div>
                          {property.inspection.issues.map((iss) => (
                            <div
                              key={iss.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-950 border border-white/10 text-xs"
                            >
                              <div className="flex items-start gap-2.5">
                                <AlertTriangle
                                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                                    iss.repaired
                                      ? 'text-emerald-400'
                                      : iss.severity === 'critical'
                                        ? 'text-rose-400'
                                        : 'text-amber-400'
                                  }`}
                                />
                                <div>
                                  <div className="font-semibold text-white">
                                    {iss.system} · {iss.repaired ? 'Repaired' : iss.severity.toUpperCase()}
                                  </div>
                                  <div className="text-slate-400 mt-0.5">{iss.description}</div>
                                </div>
                              </div>
                              {property.ownerType === 'player' && !iss.repaired ? (
                                <button
                                  onClick={() => onRepairIssue(property.id, iss.id)}
                                  className="px-3 py-1.5 rounded-md bg-emerald-600 text-white font-medium hover:bg-emerald-500 shrink-0 flex items-center gap-1 cursor-pointer"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                  Fix ({formatINR(iss.repairCost, true)})
                                </button>
                              ) : (
                                <span className="font-mono tabular-nums text-amber-400 shrink-0">
                                  {iss.repaired ? 'Cleared' : formatINR(iss.repairCost, true)}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-lg">
                      Inspection not yet conducted. Run Engineer Inspection to uncover hidden seepage, wiring, or title defects.
                    </div>
                  )}
                </div>

                {/* Purchase / Loan Panel */}
                {property.ownerType === 'market' && (
                  <div className="p-5 rounded-lg bg-slate-900 border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <HandCoins className="w-4 h-4 text-amber-400" />
                        Acquisition & Registration Summary
                      </h3>
                      {negotiation.status === 'accepted' && (
                        <span className="text-xs font-semibold text-emerald-400">
                          Negotiated Price Locked: {formatINR(effectivePrice)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="radio"
                          checked={!useLoan}
                          onChange={() => setUseLoan(false)}
                          className="accent-amber-500"
                        />
                        Outright Cash / Bank Balance
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="radio"
                          checked={useLoan}
                          onChange={() => setUseLoan(true)}
                          className="accent-amber-500"
                        />
                        Bank Loan Financing ({downPaymentPct}% Down Payment)
                      </label>
                    </div>

                    {useLoan && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Down Payment Ratio</span>
                          <span className="font-mono tabular-nums text-white">{downPaymentPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={60}
                          step={5}
                          value={downPaymentPct}
                          onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                          className="w-full accent-amber-500"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <div className="text-slate-400">Down Payment / Price</div>
                        <div className="font-mono tabular-nums text-white font-semibold mt-0.5">
                          {formatINR(useLoan ? Math.round(effectivePrice * (downPaymentPct / 100)) : effectivePrice)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Stamp Duty + Reg.</div>
                        <div className="font-mono tabular-nums text-slate-200 font-semibold mt-0.5">
                          {formatINR(fees.total)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Total Upfront Required</div>
                        <div className="font-mono tabular-nums text-amber-400 font-semibold mt-0.5">
                          {formatINR(
                            (useLoan ? Math.round(effectivePrice * (downPaymentPct / 100)) : effectivePrice) + fees.total
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        onClick={() => onPurchase(property.id, effectivePrice, useLoan, downPaymentPct)}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer"
                      >
                        Register Sale Deed & Buy Now
                      </button>
                      <button
                        onClick={() => setActiveTab('negotiate')}
                        className="py-2.5 px-4 rounded-lg bg-slate-800 border border-white/10 text-slate-200 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                      >
                        Negotiate Lower Price
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'walkthrough' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[68vh]">
              <div className="lg:col-span-8 h-full rounded-lg border border-white/10 overflow-hidden bg-slate-950">
                <MiniPreview3D
                  mode="interior"
                  property={property}
                  focusSystem={focusSystem}
                  onSelectHotspot={(sys) => setFocusSystem(sys)}
                />
              </div>
              <div className="lg:col-span-4 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-lg bg-slate-900 border border-white/10">
                  <h3 className="text-sm font-semibold text-white">3D Interior Inspection Controls</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Drag to orbit the interior architecture, scroll to zoom, and click amber hotspots to inspect MEP & finishes.
                  </p>
                </div>

                <div className="space-y-2">
                  {(['Flooring', 'Walls & Paint', 'Electrical', 'Plumbing', 'Structural'] as const).map((sys) => {
                    const score =
                      sys === 'Flooring'
                        ? property.inspection.flooringQuality
                        : sys === 'Walls & Paint'
                          ? property.inspection.wallCondition
                          : sys === 'Electrical'
                            ? property.inspection.electricalHealth
                            : sys === 'Plumbing'
                              ? property.inspection.plumbingHealth
                              : property.inspection.structuralScore;
                    return (
                      <button
                        key={sys}
                        onClick={() => setFocusSystem(sys)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between ${
                          focusSystem === sys
                            ? 'bg-slate-800 border-amber-500 text-white'
                            : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="text-xs font-medium">{sys}</span>
                        <span className="text-xs font-mono tabular-nums text-amber-400">{Math.round(score)}/100</span>
                      </button>
                    );
                  })}
                </div>

                {!property.inspection.inspected && (
                  <button
                    onClick={() => onRunInspection(property.id)}
                    className="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer"
                  >
                    Certify Full Inspection Report (₹12,000)
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'negotiate' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 flex flex-col h-[60vh] rounded-lg bg-slate-900 border border-white/10 overflow-hidden">
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Seller: {negotiation.sellerName} ({negotiation.personality.replace(/_/g, ' ')})
                  </span>
                  <span className="font-mono tabular-nums text-amber-400">
                    Round {negotiation.round}/{negotiation.maxRounds}
                  </span>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3">
                  {negotiation.history.map((msg, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-lg max-w-[85%] text-xs ${
                        msg.sender === 'player'
                          ? 'ml-auto bg-amber-500/15 border border-amber-500/35 text-slate-100'
                          : 'bg-slate-950 border border-white/10 text-slate-200'
                      }`}
                    >
                      <div>{msg.message}</div>
                      {msg.amount && (
                        <div className="font-mono tabular-nums font-semibold text-amber-400 mt-1">
                          {formatINR(msg.amount)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {negotiation.status === 'open' ? (
                  <div className="p-4 border-t border-white/10 space-y-3 bg-slate-950">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Your Offer (INR)</label>
                        <input
                          type="number"
                          step={25000}
                          value={offerInput}
                          onChange={(e) => setOfferInput(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono tabular-nums text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Payment Terms</label>
                        <select
                          value={paymentTerms}
                          onChange={(e) => setPaymentTerms(e.target.value as NegotiationState['paymentTerms'])}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        >
                          <option value="full_cash">Immediate Liquid Settlement (+Leverage)</option>
                          <option value="bank_loan">Bank Loan Sanction (15 Days)</option>
                          <option value="staged_30_70">Staged 30% Token / 70% Registration</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSubmitOffer}
                        className="flex-1 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer"
                      >
                        Submit Offer ({formatINR(offerInput, true)})
                      </button>
                      <button
                        onClick={() => setOfferInput(negotiation.sellerCounter)}
                        className="px-4 py-2.5 rounded-lg bg-slate-800 text-slate-200 text-xs hover:bg-slate-700 cursor-pointer"
                      >
                        Match Counter ({formatINR(negotiation.sellerCounter, true)})
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 border-t border-white/10 bg-slate-950 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Status: {negotiation.status === 'accepted' ? 'Offer Accepted!' : 'Negotiation Closed'}
                    </span>
                    {negotiation.status === 'accepted' ? (
                      <button
                        onClick={() => onPurchase(property.id, negotiation.lastOffer, useLoan, downPaymentPct)}
                        className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 cursor-pointer"
                      >
                        Complete Purchase at {formatINR(negotiation.lastOffer, true)}
                      </button>
                    ) : (
                      <button
                        onClick={() => setNegotiation(createInitialNegotiation(property))}
                        className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-200 cursor-pointer"
                      >
                        Re-open Talks
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-lg bg-slate-900 border border-white/10 space-y-2.5 text-xs">
                  <h4 className="font-semibold text-white">Negotiation Intelligence</h4>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Original Ask</span>
                    <span className="font-mono tabular-nums text-white">{formatINR(property.price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current Seller Counter</span>
                    <span className="font-mono tabular-nums text-amber-400">{formatINR(negotiation.sellerCounter)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Broker Leverage</span>
                    <span className="text-slate-200">{hasBroker ? 'Active (+2.5% Margin)' : 'None (Hire Broker)'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Inspection Defect Leverage</span>
                    <span className="font-mono tabular-nums text-emerald-400">
                      {property.inspection.inspected
                        ? formatINR(Math.round(property.inspection.estimatedRepairTotal * 0.65))
                        : 'Inspect first to unlock'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
