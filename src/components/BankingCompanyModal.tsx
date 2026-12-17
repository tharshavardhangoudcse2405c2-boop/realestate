import React, { useState } from 'react';
import { Award, Briefcase, Building, CheckCircle2, Landmark, Megaphone, TrendingUp, Users, X } from 'lucide-react';
import { CompanyProfile, GameState, LoanAccount } from '../types/game';
import { formatGameDate, formatINR } from '../utils/formatters';
import {
  calculateMonthlyEmi,
  calculateMonthlyExpenses,
  calculateMonthlyRentIncome,
  calculateNetWorth,
} from '../game/simulationEngine';

interface BankingCompanyModalProps {
  gameState: GameState;
  initialSection?: 'banking' | 'company';
  onClose: () => void;
  onTakeLoan: (type: LoanAccount['type'], amount: number, tenureMonths: number) => void;
  onRepayLoan: (loanId: string) => void;
  onTransferFunds: (direction: 'to_business' | 'to_personal', amount: number) => void;
  onFoundOrUpdateCompany: (name: string, emblem: CompanyProfile['emblem']) => void;
  onUpgradeOffice: (tier: CompanyProfile['officeTier'], cost: number) => void;
  onHireEmployee: (employeeId: string) => void;
  onFireEmployee: (employeeId: string) => void;
  onToggleCampaign: (campaignId: string) => void;
}

export const BankingCompanyModal: React.FC<BankingCompanyModalProps> = ({
  gameState,
  initialSection = 'banking',
  onClose,
  onTakeLoan,
  onRepayLoan,
  onTransferFunds,
  onFoundOrUpdateCompany,
  onUpgradeOffice,
  onHireEmployee,
  onFireEmployee,
  onToggleCampaign,
}) => {
  const [tab, setTab] = useState<'banking' | 'company' | 'marketing' | 'market' | 'missions'>(initialSection);
  const [loanType, setLoanType] = useState<LoanAccount['type']>('Business Line');
  const [loanAmount, setLoanAmount] = useState<number>(2_000_000);
  const [loanTenure, setLoanTenure] = useState<number>(60);
  const [transferAmt, setTransferAmt] = useState<number>(250_000);
  const [compNameInput, setCompNameInput] = useState(gameState.company.name);
  const [compEmblem, setCompEmblem] = useState<CompanyProfile['emblem']>(gameState.company.emblem);

  const netWorth = calculateNetWorth(gameState);
  const monthlyRent = calculateMonthlyRentIncome(gameState);
  const monthlyExp = calculateMonthlyExpenses(gameState);
  const maxCreditLimit = Math.max(2_500_000, Math.round(netWorth * 1.8));
  const estRate =
    loanType === 'Construction Loan'
      ? +(gameState.repoRatePct + 3.2).toFixed(2)
      : loanType === 'Business Line'
        ? +(gameState.repoRatePct + 3.8).toFixed(2)
        : +(gameState.repoRatePct + 2.25).toFixed(2);
  const estEmi = calculateMonthlyEmi(loanAmount, estRate, loanTenure);

  const officeTiers: Array<{ tier: CompanyProfile['officeTier']; cost: number; desc: string }> = [
    { tier: 'Small Cubicle', cost: 0, desc: 'Starter solo desk · ₹8,000/mo upkeep' },
    { tier: 'Boutique Studio', cost: 850_000, desc: 'Jubilee Hills client lounge · +6 Reputation · ₹28,000/mo' },
    { tier: 'Corporate Floor', cost: 4_500_000, desc: 'HITEC Grade-A Wing · +14 Reputation · ₹75,000/mo' },
    { tier: 'Signature HQ Tower', cost: 22_000_000, desc: 'Financial District Flagship · +25 Reputation · ₹1.8L/mo' },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-lg font-semibold text-white">Banking, Company & Market Intelligence</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10 overflow-x-auto">
              {(
                [
                  { id: 'banking', label: 'Banking & Loans', icon: <Landmark className="w-3.5 h-3.5" /> },
                  { id: 'company', label: 'Company & HR', icon: <Briefcase className="w-3.5 h-3.5" /> },
                  { id: 'marketing', label: 'Marketing', icon: <Megaphone className="w-3.5 h-3.5" /> },
                  { id: 'market', label: 'AI Rivals & Economy', icon: <TrendingUp className="w-3.5 h-3.5" /> },
                  { id: 'missions', label: 'Missions', icon: <Award className="w-3.5 h-3.5" /> },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    tab === t.id ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close banking and company"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'banking' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-5">
                {/* Account Balances */}
                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-slate-400">Personal Savings</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-amber-400 mt-0.5">
                        {formatINR(gameState.personalCash)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Business Current A/c</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">
                        {formatINR(gameState.businessBalance)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">CIBIL Credit Score</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-emerald-400 mt-0.5">
                        {gameState.creditScore} / 900
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Monthly Cashflow</div>
                      <div
                        className={`text-sm font-semibold font-mono tabular-nums mt-0.5 ${
                          monthlyRent - monthlyExp >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatINR(monthlyRent - monthlyExp)}/mo
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <div className="text-xs text-slate-400">Account Funds Transfer (INR)</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step={50000}
                        value={transferAmt}
                        onChange={(e) => setTransferAmt(Number(e.target.value))}
                        className="w-32 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                      />
                      <button
                        onClick={() => onTransferFunds('to_business', transferAmt)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        To Business
                      </button>
                      <button
                        onClick={() => onTransferFunds('to_personal', transferAmt)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        To Personal
                      </button>
                    </div>
                  </div>
                </div>

                {/* Loan Origination */}
                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Apply for Credit Facility</h3>
                    <span className="font-mono tabular-nums text-slate-400">
                      Max: {formatINR(maxCreditLimit, true)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Facility Type</label>
                      <select
                        value={loanType}
                        onChange={(e) => setLoanType(e.target.value as LoanAccount['type'])}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="Business Line">Business Working Capital</option>
                        <option value="Construction Loan">Construction Project Loan</option>
                        <option value="Land Loan">Land Acquisition Loan</option>
                        <option value="Home Loan">Mortgage / Home Loan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Tenure (Months)</label>
                      <select
                        value={loanTenure}
                        onChange={(e) => setLoanTenure(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                      >
                        <option value={36}>36 Months (3 Yrs)</option>
                        <option value={60}>60 Months (5 Yrs)</option>
                        <option value={120}>120 Months (10 Yrs)</option>
                        <option value={180}>180 Months (15 Yrs)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-400 mb-1">
                      <span>Principal Amount</span>
                      <span className="font-mono tabular-nums text-amber-400 font-semibold">
                        {formatINR(loanAmount)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={500_000}
                      max={Math.max(1_000_000, maxCreditLimit)}
                      step={250_000}
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div className="flex justify-between pt-1 text-slate-300 font-mono tabular-nums">
                    <span>Rate: {estRate}% p.a.</span>
                    <span>Monthly EMI: {formatINR(estEmi)}</span>
                  </div>
                  <button
                    onClick={() => onTakeLoan(loanType, loanAmount, loanTenure)}
                    className="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 cursor-pointer"
                  >
                    Sanction & Disburse to Business Bank
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                {/* Active Loans */}
                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Active Loans ({gameState.loans.length})</h3>
                  {gameState.loans.length === 0 ? (
                    <div className="text-xs text-slate-400 py-3">Debt-free balance sheet.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {gameState.loans.map((loan) => (
                        <div
                          key={loan.id}
                          className="p-3 rounded-lg bg-slate-950 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white">
                              {loan.type} · {loan.annualRatePct}% p.a.
                            </div>
                            <div className="text-slate-400 font-mono tabular-nums mt-0.5">
                              Outstanding: {formatINR(loan.remainingPrincipal)} · EMI: {formatINR(loan.monthlyEmi)}/mo ·{' '}
                              {loan.monthsRemaining} mo left
                            </div>
                          </div>
                          <button
                            onClick={() => onRepayLoan(loan.id)}
                            className="px-3 py-1.5 rounded-md bg-emerald-600 text-white font-medium hover:bg-emerald-500 cursor-pointer"
                          >
                            Prepay Full ({formatINR(loan.remainingPrincipal, true)})
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Transaction Ledger */}
                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Financial Ledger</h3>
                  <div className="max-h-72 overflow-y-auto divide-y divide-white/5 text-xs">
                    {gameState.transactions.map((tx) => (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-slate-200 font-medium">{tx.description}</div>
                          <div className="text-[11px] text-slate-500">
                            {formatGameDate(tx.month, tx.year)} · {tx.category}
                          </div>
                        </div>
                        <span
                          className={`font-mono tabular-nums font-semibold shrink-0 ${
                            tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.amount >= 0 ? '+' : ''}
                          {formatINR(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'company' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-5">
                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-4">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Building className="w-4 h-4 text-amber-400" />
                    Corporate Identity & Office Tier
                  </h3>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Registered Company Name</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={compNameInput}
                        onChange={(e) => setCompNameInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                      <button
                        onClick={() => onFoundOrUpdateCompany(compNameInput, compEmblem)}
                        className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer"
                      >
                        {gameState.company.founded ? 'Update' : 'Incorporate'}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {(['compass', 'tower', 'crown', 'arch'] as const).map((emb) => (
                      <button
                        key={emb}
                        onClick={() => setCompEmblem(emb)}
                        className={`flex-1 py-1.5 rounded-md text-xs capitalize border cursor-pointer ${
                          compEmblem === emb
                            ? 'bg-slate-800 border-amber-500 text-amber-400'
                            : 'bg-slate-950 border-white/10 text-slate-400'
                        }`}
                      >
                        {emb}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs text-slate-400 flex justify-between pt-2 border-t border-white/10">
                    <span>Brand Reputation</span>
                    <span className="font-mono tabular-nums text-amber-400 font-semibold">
                      {gameState.company.reputation}/100
                    </span>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-900 border border-white/10 space-y-2.5">
                  <h4 className="text-xs font-semibold text-slate-300">Upgrade Company Office</h4>
                  {officeTiers.map((ot) => {
                    const isCurrent = gameState.company.officeTier === ot.tier;
                    return (
                      <div
                        key={ot.tier}
                        className="p-3 rounded-lg bg-slate-950 border border-white/10 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{ot.tier}</div>
                          <div className="text-[11px] text-slate-400">{ot.desc}</div>
                        </div>
                        {isCurrent ? (
                          <span className="text-emerald-400 font-semibold shrink-0">Active</span>
                        ) : (
                          <button
                            onClick={() => onUpgradeOffice(ot.tier, ot.cost)}
                            className="px-3 py-1.5 rounded-md bg-slate-800 text-amber-400 hover:bg-slate-700 shrink-0 cursor-pointer"
                          >
                            {ot.cost === 0 ? 'Select' : formatINR(ot.cost, true)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* HR Department */}
              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  Executive & Specialist Staff ({gameState.employees.filter((e) => e.hired).length} Hired)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {gameState.employees.map((emp) => (
                    <div
                      key={emp.id}
                      className="p-4 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-amber-400 font-medium">{emp.department}</span>
                          <span className="font-mono tabular-nums text-slate-400">Skill {emp.skillRating}</span>
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5">{emp.name}</div>
                        <div className="text-slate-300">{emp.role}</div>
                        <div className="text-[11px] text-slate-400 mt-1.5">{emp.productivityBonus}</div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <span className="font-mono tabular-nums text-slate-200">
                          {formatINR(emp.monthlySalary)}/mo
                        </span>
                        {emp.hired ? (
                          <button
                            onClick={() => onFireEmployee(emp.id)}
                            className="px-3 py-1.5 rounded-md bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          >
                            Release
                          </button>
                        ) : (
                          <button
                            onClick={() => onHireEmployee(emp.id)}
                            className="px-3 py-1.5 rounded-md bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 cursor-pointer"
                          >
                            Hire Specialist
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'marketing' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-300">
                Active advertising campaigns boost monthly tenant applications and buyer enquiries across Hyderabad.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gameState.campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="p-5 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="text-amber-400 font-medium">+{camp.leadBoostPct}% Lead Velocity</div>
                      <h3 className="text-base font-semibold text-white">{camp.channel}</h3>
                      <div className="text-slate-400 font-mono tabular-nums">
                        Cost: {formatINR(camp.monthlyCost)}/mo · Leads Generated: {camp.enquiriesGenerated}
                      </div>
                    </div>
                    <button
                      onClick={() => onToggleCampaign(camp.id)}
                      className={`w-full py-2 rounded-lg font-semibold cursor-pointer ${
                        camp.active
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      }`}
                    >
                      {camp.active ? 'Campaign Running (Pause)' : 'Launch Campaign'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'market' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-sm font-semibold text-white">AI Competitor Real Estate Developers</h3>
                {gameState.competitors.map((comp) => (
                  <div key={comp.id} className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{comp.name}</span>
                      <span className="font-mono tabular-nums text-amber-400 font-semibold">
                        {formatINR(comp.netWorth, true)}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      Strategy: {comp.strategy} · Assets: {comp.propertiesOwned} · Projects: {comp.activeConstructions}
                    </div>
                    <div className="text-slate-300 pt-1 border-t border-white/10">{comp.lastAction}</div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Dynamic Economy & Infrastructure Feed · Cycle: {gameState.marketCycle} (RBI Repo {gameState.repoRatePct}%)
                </h3>
                {gameState.economyHistory.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                    Market stable. Advance months to observe Metro extensions, IT GCC expansions, and interest rate shifts.
                  </div>
                ) : (
                  gameState.economyHistory.map((evt) => (
                    <div key={evt.id} className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-amber-400">{evt.title}</span>
                        <span className="font-mono text-slate-400">
                          {formatGameDate(evt.monthTriggered, evt.yearTriggered)}
                        </span>
                      </div>
                      <p className="text-slate-300">{evt.description}</p>
                      <div className="text-emerald-400 font-medium">{evt.impactSummary}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'missions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gameState.missions.map((mis) => (
                <div
                  key={mis.id}
                  className={`p-5 rounded-xl border space-y-2 ${
                    mis.completed ? 'bg-emerald-950/25 border-emerald-500/40' : 'bg-slate-900 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={mis.completed ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-medium'}>
                      {mis.completed ? 'COMPLETED' : mis.progressText}
                    </span>
                    <span className="font-mono tabular-nums text-slate-300">
                      Reward: {formatINR(mis.rewardCash, true)} · +{mis.rewardReputation} Rep
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <CheckCircle2 className={`w-4 h-4 ${mis.completed ? 'text-emerald-400' : 'text-slate-600'}`} />
                    {mis.title}
                  </h3>
                  <p className="text-xs text-slate-400">{mis.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
