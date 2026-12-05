import { useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Tag } from 'lucide-react';
import { SKILL_CATEGORIES, WORLDS, WorldId } from '../data/rasikaUniverse';

interface BottomWorldMenuProps {
  currentProgress: number;
  targetProgress: number;
  activeCategoryId: string | null;
  showAllSkillTags: boolean;
  onScrubProgress: (progress: number) => void;
  onSelectWorld: (world: WorldId) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onToggleShowAllSkillTags: () => void;
  onZoomStep: (delta: number) => void;
}

export function BottomWorldMenu({
  currentProgress,
  targetProgress,
  activeCategoryId,
  showAllSkillTags,
  onScrubProgress,
  onSelectWorld,
  onSelectCategory,
  onToggleShowAllSkillTags,
  onZoomStep,
}: BottomWorldMenuProps) {
  const [hidden, setHidden] = useState(false);

  const nearestIdx = Math.min(WORLDS.length - 1, Math.max(0, Math.round(currentProgress)));
  const nearGalaxy = Math.abs(currentProgress - 1) < 0.35;
  const fillPercent = Math.min(100, Math.max(0, (currentProgress / 3) * 100));

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,94vw)] pointer-events-none flex flex-col items-center">
      <button
        type="button"
        onClick={() => setHidden((prev) => !prev)}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#080d1e]/95 border border-b-0 border-slate-700/70 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
      >
        {hidden ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Travel Bar</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!hidden && (
        <div className="pointer-events-auto w-full rounded-2xl bg-[#080d1e]/95 border border-slate-700/70 shadow-2xl p-2.5 sm:p-3 space-y-2.5">
          {nearGalaxy && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800/90">
              <button
                type="button"
                onClick={onToggleShowAllSkillTags}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showAllSkillTags
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <Tag className="w-3 h-3" aria-hidden="true" />
                <span>{showAllSkillTags ? 'All Tags On' : 'Smart Tags'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategoryId === null
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-900/90 text-slate-300 hover:text-white'
                }`}
              >
                All Arms
              </button>

              {SKILL_CATEGORIES.map((cat) => {
                const isSelected = activeCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(isSelected ? null : cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800 border-sky-400 text-white'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Single-Pass Cosmic Travel Rail */}
          <div className="flex items-center gap-3 px-1">
            <span className="hidden sm:inline font-mono text-[11px] text-sky-300 whitespace-nowrap shrink-0">
              Flight Path
            </span>

            <div className="relative flex-1 flex items-center h-6">
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400"
                  style={{ width: `${fillPercent}%` }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={3}
                step={0.01}
                value={targetProgress}
                aria-label="Travel continuously across all four worlds"
                onChange={(e) => onScrubProgress(parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-sky-400 shadow"
                style={{ left: `${fillPercent}%` }}
              />
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onZoomStep(-1.6)}
                aria-label="Zoom in"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onZoomStep(1.6)}
                aria-label="Zoom out"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <nav aria-label="Universe worlds" className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {WORLDS.map((world, idx) => {
              const isCurrent = nearestIdx === idx;
              return (
                <button
                  key={world.id}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => onSelectWorld(world.id)}
                  className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-left transition-colors cursor-pointer min-h-[42px] flex flex-col justify-center ${
                    isCurrent
                      ? 'bg-sky-500/20 border border-sky-400/70 text-white'
                      : 'bg-slate-900/70 border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-sky-400 tabular-nums hidden sm:inline">
                      {world.index}
                    </span>
                    <span className="font-display text-xs sm:text-sm font-semibold whitespace-nowrap truncate">
                      <span className="sm:hidden">{world.shortLabel}</span>
                      <span className="hidden sm:inline">{world.label}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span>Scroll or drag flight slider to travel in one pass · Drag canvas to look around</span>
            <span className="font-mono">Drag panels by their header</span>
          </div>
        </div>
      )}
    </div>
  );
}
