import { FileText, Sparkles } from 'lucide-react';
import { RESUME_PROFILE } from '../data/rasikaUniverse';

interface TopHudProps {
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  hoverHint: string | null;
}

export function TopHud({
  reducedMotion,
  onToggleReducedMotion,
  hoverHint,
}: TopHudProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-20 pointer-events-none">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-4 min-w-0">
          <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
            {RESUME_PROFILE.name}
          </span>
        </div>

        {hoverHint && (
          <div className="hidden lg:flex items-center px-3.5 py-1.5 rounded-lg bg-[#080d1e]/95 border border-sky-400/30 text-xs font-mono text-sky-200 whitespace-nowrap">
            {hoverHint}
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleReducedMotion}
            aria-pressed={reducedMotion}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
              reducedMotion
                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                : 'bg-[#080d1e]/92 border-slate-700/70 text-slate-300 hover:text-white hover:border-slate-500'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{reducedMotion ? 'Motion Reduced' : 'Reduce Motion'}</span>
          </button>

          <a
            href={RESUME_PROFILE.resumePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Resume PDF</span>
          </a>
        </div>
      </div>
    </header>
  );
}
