import React, { useState } from 'react';
import { Building2, Play, FolderOpen, Settings, Trash2, User } from 'lucide-react';
import { IMG_HERO_SKYLINE } from '../data/hyderabadData';
import { formatGameDate, formatINR, CAREER_TITLES } from '../utils/formatters';
import { CharacterConfig, GameMode, GameSettings, SaveSlotSummary } from '../types/game';

interface MainMenuProps {
  saveSlots: SaveSlotSummary[];
  initialCharacter: CharacterConfig;
  initialSettings: GameSettings;
  onStartNewGame: (mode: GameMode, character: CharacterConfig, companyName: string, settings: GameSettings) => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveSlots,
  initialCharacter,
  initialSettings,
  onStartNewGame,
  onLoadSlot,
  onDeleteSlot,
}) => {
  const [panel, setPanel] = useState<'home' | 'new_game' | 'load' | 'settings'>('home');
  const [mode, setMode] = useState<GameMode>('career');
  const [character, setCharacter] = useState<CharacterConfig>(initialCharacter);
  const [companyName, setCompanyName] = useState('Deccan Crest Realty');
  const [settings, setSettings] = useState<GameSettings>(initialSettings);

  const latestSlot = saveSlots[0] ?? null;

  return (
    <div className="relative w-full h-full flex items-center justify-between overflow-hidden bg-[#0B0F17]">
      {/* Photorealistic Hyderabad Hero Backdrop */}
      <img
        src={IMG_HERO_SKYLINE}
        alt="Hyderabad Financial District and Durgam Cheruvu golden hour skyline"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F17] via-[#0B0F17]/85 to-[#0B0F17]/40" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-12 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial Brand & Mode Selection */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-widest uppercase text-amber-400">
              Hyderabad Open-World Business Simulation
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight text-balance">
              Indian Real Estate Empire
            </h1>
            <p className="text-base text-slate-300 max-w-lg">
              Dream Small. Build Big. Own India. Start with ₹10,00,000 in Hyderabad, inspect physical properties,
              win auctions, construct landmarks, and scale nationwide.
            </p>
          </div>

          {panel === 'home' && (
            <div className="flex flex-col gap-3 max-w-sm pt-2">
              {latestSlot && (
                <button
                  onClick={() => onLoadSlot(latestSlot.slotId)}
                  className="flex items-center justify-between px-5 py-3.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Play className="w-4 h-4" />
                    Continue Empire
                  </span>
                  <span className="text-xs font-mono tabular-nums">
                    {formatGameDate(latestSlot.month, latestSlot.year)} · {formatINR(latestSlot.netWorth, true)}
                  </span>
                </button>
              )}

              <button
                onClick={() => setPanel('new_game')}
                className="flex items-center justify-between px-5 py-3.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold hover:border-amber-500/60 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  New Game & Character Setup
                </span>
                <span className="text-xs text-slate-400">₹10 Lakh Start</span>
              </button>

              <button
                onClick={() => setPanel('load')}
                className="flex items-center justify-between px-5 py-3 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 font-medium hover:border-slate-600 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <FolderOpen className="w-4 h-4 text-slate-400" />
                  Load Saved Empire
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">{saveSlots.length} Slots</span>
              </button>

              <button
                onClick={() => setPanel('settings')}
                className="flex items-center justify-between px-5 py-3 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 font-medium hover:border-slate-600 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-slate-400" />
                  Graphics, Audio & Language
                </span>
                <span className="text-xs text-slate-400 uppercase">{settings.graphicsQuality}</span>
              </button>
            </div>
          )}

          {/* Mode Quick Summary Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
            <span>12 Hyderabad Neighbourhoods</span>
            <span aria-hidden="true">·</span>
            <span>34 Interactive Properties & Plots</span>
            <span aria-hidden="true">·</span>
            <span>3D Walking, Driving & Building Designer</span>
          </div>
        </div>

        {/* Right Interactive Setup Card */}
        <div className="lg:col-span-6">
          {panel === 'home' && (
            <div className="rounded-xl bg-[#0F1623]/95 border border-white/10 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-semibold text-white">Select Game Mode</h2>
                <span className="text-xs text-amber-400 font-medium">Hyderabad Edition</span>
              </div>

              <div className="space-y-3">
                {(
                  [
                    {
                      id: 'career' as const,
                      title: 'Career Mode (Recommended)',
                      desc: 'Begin with ₹10,00,000, a small office desk, and build your reputation from Level 1 to National Tycoon.',
                    },
                    {
                      id: 'sandbox' as const,
                      title: 'Sandbox Mode',
                      desc: 'Start with ₹35 Cr capital and all 6 Indian cities unlocked to test mega-developments freely.',
                    },
                    {
                      id: 'challenge' as const,
                      title: 'Challenge Mode',
                      desc: '₹10,00,000 seed capital with strict market competition and rapid auction cycles.',
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setMode(item.id);
                      setPanel('new_game');
                    }}
                    className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      mode === item.id
                        ? 'bg-slate-800/90 border-amber-500/70'
                        : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {panel === 'new_game' && (
            <div className="rounded-xl bg-[#0F1623]/95 border border-white/10 p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-amber-400" />
                  Developer Profile & Character
                </h2>
                <button
                  onClick={() => setPanel('home')}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Founder Name</label>
                  <input
                    type="text"
                    value={character.name}
                    onChange={(e) => setCharacter({ ...character, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Firm / Desk Name</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['career', 'sandbox', 'challenge'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                      mode === m
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Outfit Style</label>
                  <select
                    value={character.outfit}
                    onChange={(e) => setCharacter({ ...character, outfit: e.target.value as CharacterConfig['outfit'] })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value="formal_suit">Formal Business Suit</option>
                    <option value="smart_casual">Smart Casual Linen</option>
                    <option value="site_engineer">Site Engineer & Helmet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Hairstyle</label>
                  <select
                    value={character.hairStyle}
                    onChange={(e) =>
                      setCharacter({ ...character, hairStyle: e.target.value as CharacterConfig['hairStyle'] })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value="executive">Executive Cut</option>
                    <option value="classic_part">Classic Side Part</option>
                    <option value="cropped">Modern Cropped</option>
                    <option value="bun">Signature Bun</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Suit / Blazer Tone</label>
                  <div className="flex gap-2">
                    {['#1E293B', '#0F172A', '#3F2E26', '#1E3A5F', '#475569'].map((col) => (
                      <button
                        key={col}
                        onClick={() => setCharacter({ ...character, suitColor: col })}
                        className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                          character.suitColor === col ? 'border-amber-400 scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: col }}
                        aria-label={`Select suit color ${col}`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Eyewear</label>
                  <button
                    onClick={() => setCharacter({ ...character, glasses: !character.glasses })}
                    className="px-4 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    {character.glasses ? 'Designer Glasses: On' : 'Designer Glasses: Off'}
                  </button>
                </div>
              </div>

              <button
                onClick={() => onStartNewGame(mode, character, companyName.trim() || 'Deccan Realty', settings)}
                className="w-full py-3 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Enter Hyderabad Open World
              </button>
            </div>
          )}

          {panel === 'load' && (
            <div className="rounded-xl bg-[#0F1623]/95 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-semibold text-white">Saved Empires</h2>
                <button onClick={() => setPanel('home')} className="text-xs text-slate-400 hover:text-white cursor-pointer">
                  Back
                </button>
              </div>
              {saveSlots.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  No local save slots found yet. Start a New Game to create your empire.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {saveSlots.map((slot) => (
                    <div
                      key={slot.slotId}
                      className="flex items-center justify-between p-3.5 rounded-lg bg-slate-900 border border-white/10"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{slot.label}</div>
                        <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                          {slot.companyName} · {CAREER_TITLES[slot.careerLevel - 1] ?? `Level ${slot.careerLevel}`} ·{' '}
                          {formatINR(slot.netWorth, true)} · {formatGameDate(slot.month, slot.year)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onLoadSlot(slot.slotId)}
                          className="px-3.5 py-1.5 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => onDeleteSlot(slot.slotId)}
                          className="p-1.5 rounded-md bg-slate-800 text-slate-400 hover:text-red-400 cursor-pointer"
                          aria-label="Delete save slot"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {panel === 'settings' && (
            <div className="rounded-xl bg-[#0F1623]/95 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-semibold text-white">Graphics, Audio & Language</h2>
                <button onClick={() => setPanel('home')} className="text-xs text-slate-400 hover:text-white cursor-pointer">
                  Done
                </button>
              </div>
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Visual Preset</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['ultra', 'high', 'medium', 'low'] as const).map((q) => (
                      <button
                        key={q}
                        onClick={() => setSettings({ ...settings, graphicsQuality: q })}
                        className={`py-2 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                          settings.graphicsQuality === q
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                            : 'bg-slate-900 text-slate-300 border-slate-800'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Lighting Time</label>
                    <select
                      value={settings.timeOfDay}
                      onChange={(e) => setSettings({ ...settings, timeOfDay: e.target.value as GameSettings['timeOfDay'] })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="morning">Morning Daylight</option>
                      <option value="afternoon">Clear Afternoon</option>
                      <option value="golden_hour">Golden Hour</option>
                      <option value="night">Illuminated Night</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">UI Language</label>
                    <select
                      value={settings.language}
                      onChange={(e) => setSettings({ ...settings, language: e.target.value as GameSettings['language'] })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="en">English</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="te">తెలుగు (Telugu)</option>
                    </select>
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
