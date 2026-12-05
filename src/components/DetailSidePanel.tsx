import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, FileText, X } from 'lucide-react';
import {
  RESUME_PROFILE,
  SIGNAL_NODES,
  SKILL_CATEGORIES,
} from '../data/rasikaUniverse';
import { SelectablePayload } from '../three/worldBuilders';
import { DraggablePanel } from './DraggablePanel';

interface DetailSidePanelProps {
  selection: SelectablePayload | null;
  onClose: () => void;
  onSelectCategory?: (categoryId: string) => void;
}

export function DetailSidePanel({
  selection,
  onClose,
  onSelectCategory,
}: DetailSidePanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!selection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, onClose]);

  if (!selection) return null;

  const initialX =
    typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 424) : 900;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <DraggablePanel
      initialPosition={{ x: initialX, y: 68 }}
      widthClass="w-[calc(100vw-2rem)] sm:w-[400px]"
      maxHeightClass="max-h-[calc(100vh-11rem)]"
      zIndexClass="z-30"
      role="dialog"
      ariaLabel="Details panel"
      headerLeft={
        <span className="font-mono text-xs text-sky-300">
          {selection.kind === 'city' && `Origin Stop 0${selection.data.order} · ${selection.data.period}`}
          {selection.kind === 'skill' && `Skill Star · ${selection.data.categoryName}`}
          {selection.kind === 'certification' && 'Verified Certification'}
          {selection.kind === 'planet' && `${selection.data.organization} · ${selection.data.period}`}
          {selection.kind === 'signal' && `Signal Link · ${selection.data.label}`}
          {selection.kind === 'beacon' && 'Availability Beacon'}
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details panel"
          className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      }
    >
      <div className="p-5 overflow-y-auto cosmic-scroll space-y-5 flex-1">
        {selection.kind === 'city' && (
          <>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {selection.data.name}, {selection.data.region}
              </h2>
              <p className="mt-1 text-sm font-medium text-sky-300">
                {selection.data.headline}
              </p>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                {selection.data.summary}
              </p>
            </div>

            <div className="space-y-5 pt-3 border-t border-slate-800">
              {selection.data.chapters.map((chapter) => (
                <div key={`${chapter.organization}-${chapter.role}`} className="space-y-3">
                  <div>
                    <div className="font-mono text-xs text-slate-400">
                      {chapter.period}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-white">
                      {chapter.role}
                    </h3>
                    <div className="text-xs font-medium text-sky-300">
                      {chapter.organization}
                    </div>
                  </div>

                  {chapter.metrics.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {chapter.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800"
                        >
                          <div className="font-mono tabular-nums text-base font-semibold text-white">
                            {m.value}
                          </div>
                          <div className="text-[11px] text-slate-400">{m.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                    {chapter.bullets.map((b) => (
                      <li key={b} className="pl-3 border-l border-slate-700">
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}

        {selection.kind === 'skill' && (
          <>
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: selection.data.color }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-slate-300">
                  {selection.data.categoryName} Arm
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {selection.data.name}
              </h2>
              {selection.data.subSkills && selection.data.subSkills.length > 0 && (
                <div className="mt-3">
                  <div className="text-[11px] font-mono text-slate-400 mb-1.5">
                    Orbiting Sub-Skills:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selection.data.subSkills.map((sub) => {
                      const isFocused = selection.data.focusedSubSkill === sub;
                      return (
                        <span
                          key={sub}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono border ${
                            isFocused
                              ? 'bg-sky-400/25 border-sky-300 text-white font-semibold'
                              : 'bg-slate-900 border-slate-700 text-sky-200'
                          }`}
                        >
                          {sub}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                {selection.data.highlightNote}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <div className="text-xs font-medium text-slate-400 mb-2.5">
                All skills in {selection.data.categoryName}:
              </div>
              <div className="space-y-1.5">
                {SKILL_CATEGORIES.find((c) => c.id === selection.data.categoryId)?.skills.map(
                  (skill) => {
                    const isCurrent = skill.name === selection.data.name;
                    const dotColor = skill.tint ?? selection.data.color;
                    return (
                      <div
                        key={skill.name}
                        className={`px-3 py-2 rounded-lg text-xs border ${
                          isCurrent
                            ? 'bg-sky-500/20 border-sky-400/60 text-white font-medium'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                            aria-hidden="true"
                          />
                          <span>{skill.name}</span>
                        </div>
                        {skill.subSkills && skill.subSkills.length > 0 && (
                          <div className="mt-1.5 pl-4 flex flex-wrap gap-1">
                            {skill.subSkills.map((sub) => (
                              <span
                                key={sub}
                                className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/80 text-[10px] font-mono text-sky-200"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>

              {onSelectCategory && (
                <button
                  type="button"
                  onClick={() => onSelectCategory(selection.data.categoryId)}
                  className="mt-4 w-full py-2.5 px-3 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                >
                  Highlight {selection.data.categoryName} Arm
                </button>
              )}
            </div>
          </>
        )}

        {selection.kind === 'certification' && (
          <>
            <div>
              <div
                className="w-8 h-1 rounded-full mb-3"
                style={{ backgroundColor: selection.data.color }}
                aria-hidden="true"
              />
              <h2 className="font-display text-2xl font-bold text-white">
                {selection.data.name}
              </h2>
              <p className="mt-1 text-sm text-sky-300">
                Issued by {selection.data.issuer}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">Valid Until</span>
              <span className="font-mono text-sm font-medium text-white">
                {selection.data.validUntil}
              </span>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {selection.data.note}
            </p>
          </>
        )}

        {selection.kind === 'planet' && (
          <>
            <div>
              {selection.data.isForming && (
                <div className="inline-block mb-2 text-[11px] font-mono text-amber-300">
                  Protoplanet · Active Development (June 2026 – Present)
                </div>
              )}
              <h2 className="font-display text-2xl font-bold text-white leading-snug">
                {selection.data.title}
              </h2>
              <div className="mt-1 text-xs text-slate-400 font-mono">
                {selection.data.organization} · {selection.data.location}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {selection.data.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800"
                >
                  <div className="font-mono tabular-nums text-sm font-semibold text-white">
                    {m.value}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{m.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
              {selection.data.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            {selection.data.moons.length > 0 && (
              <div className="pt-3 border-t border-slate-800">
                <div className="text-xs font-medium text-slate-400 mb-1.5">
                  Orbiting Deliverables ({selection.data.moons.length}):
                </div>
                <div className="text-xs text-slate-200 font-mono">
                  {selection.data.moons.join(' · ')}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-800">
              <div className="text-xs font-medium text-slate-400 mb-1.5">
                Core Stack:
              </div>
              <div className="text-xs text-sky-200 font-mono leading-relaxed">
                {selection.data.stack.join(' · ')}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-400/30">
              <p className="font-display text-sm font-medium text-sky-100 leading-relaxed italic">
                “{selection.data.closingLine}”
              </p>
            </div>
          </>
        )}

        {selection.kind === 'signal' && (
          <>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {selection.data.label}
              </h2>
              <p className="mt-1 font-mono text-sm text-sky-300 break-all">
                {selection.data.value}
              </p>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                {selection.data.detail}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              {(selection.data.actionType === 'copy-email' ||
                selection.data.actionType === 'copy-phone') && (
                <button
                  type="button"
                  onClick={() => handleCopy(selection.data.id, selection.data.value)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors cursor-pointer"
                >
                  {copiedId === selection.data.id ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy {selection.data.label}</span>
                    </>
                  )}
                </button>
              )}

              <a
                href={selection.data.href}
                target={
                  selection.data.actionType === 'external' ||
                  selection.data.actionType === 'pdf'
                    ? '_blank'
                    : undefined
                }
                rel={
                  selection.data.actionType === 'external' ||
                  selection.data.actionType === 'pdf'
                    ? 'noopener noreferrer'
                    : undefined
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-slate-800 border border-slate-700 text-white hover:border-slate-500 transition-colors"
              >
                {selection.data.actionType === 'pdf' ? (
                  <FileText className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Open {selection.data.label}</span>
              </a>
            </div>
          </>
        )}

        {selection.kind === 'beacon' && (
          <>
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40">
              <div className="text-xs font-mono text-emerald-300">
                Active Status Beacon
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                {RESUME_PROFILE.beaconStatus}
              </h2>
              <p className="mt-2 text-xs text-slate-200 leading-relaxed">
                {RESUME_PROFILE.workAuthorization} · Master’s in Engineering Management (4.0 GPA, St. Cloud State University, Expected April 2027) · 4 years software &amp; Generative AI engineering experience.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-xs font-medium text-slate-400 mb-2">
                Direct Channels
              </div>
              {SIGNAL_NODES.map((node) => (
                <div
                  key={node.id}
                  className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white">{node.label}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {node.value}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(node.actionType === 'copy-email' || node.actionType === 'copy-phone') && (
                      <button
                        type="button"
                        onClick={() => handleCopy(node.id, node.value)}
                        aria-label={`Copy ${node.label}`}
                        className="px-2.5 py-1.5 text-[11px] font-medium rounded bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        {copiedId === node.id ? 'Copied' : 'Copy'}
                      </button>
                    )}
                    <a
                      href={node.href}
                      target={
                        node.actionType === 'external' || node.actionType === 'pdf'
                          ? '_blank'
                          : undefined
                      }
                      rel={
                        node.actionType === 'external' || node.actionType === 'pdf'
                          ? 'noopener noreferrer'
                          : undefined
                      }
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded bg-sky-400 text-slate-950 hover:bg-sky-300"
                    >
                      Open
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DraggablePanel>
  );
}
