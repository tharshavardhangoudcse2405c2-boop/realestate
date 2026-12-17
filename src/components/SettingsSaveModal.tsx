import React, { useState } from 'react';
import { LogOut, Save, Trash2, Volume2, X } from 'lucide-react';
import { GameSettings, GameState, SaveSlotSummary } from '../types/game';
import { formatGameDate, formatINR } from '../utils/formatters';

interface SettingsSaveModalProps {
  gameState: GameState;
  saveSlots: SaveSlotSummary[];
  onClose: () => void;
  onUpdateSettings: (settings: GameSettings) => void;
  onSaveToSlot: (slotId: string, label: string) => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onExitToMenu: () => void;
}

export const SettingsSaveModal: React.FC<SettingsSaveModalProps> = ({
  gameState,
  saveSlots,
  onClose,
  onUpdateSettings,
  onSaveToSlot,
  onLoadSlot,
  onDeleteSlot,
  onExitToMenu,
}) => {
  const [slotLabel, setSlotLabel] = useState(
    `${gameState.company.name} · ${formatGameDate(gameState.month, gameState.year)}`
  );

  const s = gameState.settings;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] rounded-xl bg-[#0F1623] border border-white/12 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white">Settings, Environment & Save Slots</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Graphics, Environment & Audio */}
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">Graphics Quality Preset</div>
              <div className="grid grid-cols-4 gap-2">
                {(['ultra', 'high', 'medium', 'low'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => onUpdateSettings({ ...s, graphicsQuality: q })}
                    className={`py-2 rounded-lg text-xs capitalize border cursor-pointer ${
                      s.graphicsQuality === q
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Time of Day</label>
                <select
                  value={s.timeOfDay}
                  onChange={(e) => onUpdateSettings({ ...s, timeOfDay: e.target.value as GameSettings['timeOfDay'] })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="morning">Morning Daylight</option>
                  <option value="afternoon">Clear Afternoon</option>
                  <option value="golden_hour">Golden Hour</option>
                  <option value="night">Night Illumination</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Weather</label>
                <select
                  value={s.weather}
                  onChange={(e) => onUpdateSettings({ ...s, weather: e.target.value as GameSettings['weather'] })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="clear">Clear Sky</option>
                  <option value="overcast">Overcast</option>
                  <option value="monsoon_rain">Hyderabad Monsoon Rain</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Language</label>
                <select
                  value={s.language}
                  onChange={(e) => onUpdateSettings({ ...s, language: e.target.value as GameSettings['language'] })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="te">తెలుగు (Telugu)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5" />
                  Audio ({s.audioEnabled ? `${Math.round(s.audioVolume * 100)}%` : 'Muted'})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUpdateSettings({ ...s, audioEnabled: !s.audioEnabled })}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white cursor-pointer"
                  >
                    {s.audioEnabled ? 'On' : 'Mute'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={s.audioVolume}
                    onChange={(e) => onUpdateSettings({ ...s, audioVolume: Number(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <button
                onClick={onExitToMenu}
                className="w-full py-2.5 rounded-lg bg-slate-900 border border-rose-500/40 text-rose-300 text-xs font-semibold hover:bg-rose-950/40 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Return to Main Menu
              </button>
            </div>
          </div>

          {/* Save & Load Slots */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-3">
              <div className="text-xs font-semibold text-white">Create Manual Save</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={slotLabel}
                  onChange={(e) => setSlotLabel(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  onClick={() => onSaveToSlot(`slot-${Date.now()}`, slotLabel.trim() || 'Manual Save')}
                  className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">Saved Games ({saveSlots.length})</div>
              {saveSlots.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-400 text-center">
                  No saves recorded yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {saveSlots.map((slot) => (
                    <div
                      key={slot.slotId}
                      className="p-3 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{slot.label}</div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {formatGameDate(slot.month, slot.year)} · {formatINR(slot.netWorth, true)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            onLoadSlot(slot.slotId);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-md bg-slate-800 text-amber-400 hover:bg-slate-700 cursor-pointer"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => onDeleteSlot(slot.slotId)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 cursor-pointer"
                          aria-label="Delete slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
