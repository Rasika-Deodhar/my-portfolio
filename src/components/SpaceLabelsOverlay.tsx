import { MutableRefObject } from 'react';
import {
  CERTIFICATIONS,
  ORIGIN_CITIES,
  PROJECT_PLANETS,
  SIGNAL_NODES,
  SKILL_CATEGORIES,
} from '../data/rasikaUniverse';
import { SelectablePayload } from '../three/worldBuilders';

interface SpaceLabelSpec {
  id: string;
  label: string;
  subLabel?: string;
  color: string;
  variant: 'major' | 'skill' | 'subskill' | 'moon' | 'arm' | 'beacon';
  onClick?: () => void;
}

interface SpaceLabelsOverlayProps {
  labelElementsRef: MutableRefObject<Map<string, HTMLButtonElement>>;
  activeCategoryId: string | null;
  selectedCityId: string | null;
  selectedSkillId: string | null;
  selectedPlanetId: string | null;
  onSelect: (payload: SelectablePayload) => void;
  onToggleCategory: (categoryId: string) => void;
}

export function SpaceLabelsOverlay({
  labelElementsRef,
  activeCategoryId,
  selectedCityId,
  selectedSkillId,
  selectedPlanetId,
  onSelect,
  onToggleCategory,
}: SpaceLabelsOverlayProps) {
  const registerEl = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      labelElementsRef.current.set(id, el);
    } else {
      labelElementsRef.current.delete(id);
    }
  };

  const specs: SpaceLabelSpec[] = [];

  // World 0: Origin Cities
  for (const city of ORIGIN_CITIES) {
    specs.push({
      id: `city:${city.id}`,
      label: city.name,
      subLabel: city.period,
      color: city.color,
      variant: 'major',
      onClick: () => onSelect({ kind: 'city', data: city }),
    });
  }

  // World 1: Skill Galaxy (Arms, Skill Stars, Sub-skill Moonlets, Certification Gems)
  for (const cat of SKILL_CATEGORIES) {
    specs.push({
      id: `arm:${cat.id}`,
      label: cat.name,
      subLabel: `${cat.skills.length} skills`,
      color: cat.color,
      variant: 'arm',
      onClick: () => onToggleCategory(cat.id),
    });

    for (const skill of cat.skills) {
      const skillColor = skill.tint ?? cat.color;
      const skillId = `${cat.id}::${skill.name}`;
      const payloadData = {
        id: skillId,
        name: skill.name,
        subSkills: skill.subSkills,
        categoryId: cat.id,
        categoryName: cat.name,
        color: skillColor,
        highlightNote: cat.summary,
      };

      specs.push({
        id: `skill:${skillId}`,
        label: skill.name,
        subLabel:
          skill.subSkills && skill.subSkills.length > 0
            ? `${skill.subSkills.length} sub-skills`
            : undefined,
        color: skillColor,
        variant: 'skill',
        onClick: () => onSelect({ kind: 'skill', data: payloadData }),
      });

      if (skill.subSkills) {
        for (const sub of skill.subSkills) {
          specs.push({
            id: `subskill:${skillId}::${sub}`,
            label: sub,
            subLabel: skill.name,
            color: skillColor,
            variant: 'subskill',
            onClick: () =>
              onSelect({
                kind: 'skill',
                data: { ...payloadData, focusedSubSkill: sub },
              }),
          });
        }
      }
    }
  }

  for (const cert of CERTIFICATIONS) {
    specs.push({
      id: `cert:${cert.id}`,
      label: cert.name,
      subLabel: `${cert.issuer} · ${cert.validUntil}`,
      color: cert.color,
      variant: 'major',
      onClick: () => onSelect({ kind: 'certification', data: cert }),
    });
  }

  // World 2: Project System (Sun, Planets, Moons)
  specs.push({
    id: 'sun:career-core',
    label: 'Career Core',
    subLabel: '4 Yrs Engineering',
    color: '#FBBF24',
    variant: 'major',
  });

  for (const planet of PROJECT_PLANETS) {
    specs.push({
      id: `planet:${planet.id}`,
      label: planet.isForming ? `${planet.organization} (Forming)` : planet.organization,
      subLabel: planet.title,
      color: planet.color,
      variant: 'major',
      onClick: () => onSelect({ kind: 'planet', data: planet }),
    });

    planet.moons.forEach((moonName, mIdx) => {
      specs.push({
        id: `moon:${planet.id}::${mIdx}`,
        label: moonName,
        subLabel: `${planet.organization} Moon`,
        color: planet.accentColor,
        variant: 'moon',
        onClick: () => onSelect({ kind: 'planet', data: planet }),
      });
    });
  }

  // World 3: Signal Station (Beacon, Portal, Contact Satellites)
  specs.push({
    id: 'beacon:open-roles',
    label: 'Open to New Roles',
    subLabel: 'CPT · OPT · STEM OPT',
    color: '#34D399',
    variant: 'beacon',
    onClick: () => onSelect({ kind: 'beacon' }),
  });

  specs.push({
    id: 'portal:signal-core',
    label: 'Signal Portal',
    subLabel: 'Connect & Resume',
    color: '#38BDF8',
    variant: 'major',
    onClick: () => onSelect({ kind: 'beacon' }),
  });

  for (const node of SIGNAL_NODES) {
    specs.push({
      id: `signal:${node.id}`,
      label: node.label,
      subLabel: node.value,
      color: node.color,
      variant: 'major',
      onClick: () => onSelect({ kind: 'signal', data: node }),
    });
  }

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none overflow-hidden"
      aria-label="Space object labels"
    >
      {specs.map((spec) => {
        const isSelected =
          (spec.id.startsWith('city:') && spec.id === `city:${selectedCityId}`) ||
          (spec.id.startsWith('skill:') && spec.id === `skill:${selectedSkillId}`) ||
          (spec.id.startsWith('planet:') && spec.id === `planet:${selectedPlanetId}`) ||
          (spec.id.startsWith('arm:') && spec.id === `arm:${activeCategoryId}`);

        const isCompact =
          spec.variant === 'skill' || spec.variant === 'subskill' || spec.variant === 'moon';

        return (
          <button
            key={spec.id}
            ref={registerEl(spec.id)}
            type="button"
            onClick={spec.onClick}
            style={{
              display: 'none',
              borderColor: isSelected ? spec.color : `${spec.color}66`,
              willChange: 'transform, opacity',
            }}
            className={`absolute top-0 left-0 pointer-events-auto text-left rounded-md border transition-colors cursor-pointer whitespace-nowrap shadow-md ${
              spec.variant === 'beacon'
                ? 'bg-emerald-950/95 px-2.5 py-1 text-emerald-100 hover:bg-emerald-900'
                : spec.variant === 'arm'
                  ? 'bg-[#081026]/95 px-2.5 py-1 text-white hover:bg-[#0f1a38]'
                  : spec.variant === 'subskill'
                    ? 'bg-[#0b132b]/95 px-1.5 py-0.5 text-sky-100 hover:bg-slate-800 border-dashed'
                    : isCompact
                      ? 'bg-[#060b19]/92 px-1.5 py-0.5 text-slate-100 hover:bg-slate-800'
                      : 'bg-[#060b19]/92 px-2.5 py-1 text-slate-100 hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span
                className={`rounded-full shrink-0 ${isCompact ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
                style={{ backgroundColor: spec.color }}
                aria-hidden="true"
              />
              <span
                className={`font-medium leading-tight ${
                  spec.variant === 'arm'
                    ? 'font-display text-[11px] font-semibold tracking-wide'
                    : isCompact
                      ? 'text-[10px]'
                      : 'font-display text-[11px] font-semibold'
                }`}
              >
                {spec.label}
              </span>
              {spec.subLabel && spec.variant === 'skill' && (
                <span
                  className="text-[9px] font-mono px-1 rounded"
                  style={{
                    backgroundColor: `${spec.color}26`,
                    color: spec.color,
                  }}
                >
                  {spec.subLabel}
                </span>
              )}
              {spec.subLabel && spec.variant === 'subskill' && (
                <span className="text-[9px] font-mono text-slate-400">
                  · {spec.subLabel}
                </span>
              )}
            </span>
            {spec.subLabel && !isCompact && (
              <span className="block pl-3.5 text-[9px] font-mono text-slate-300/90 max-w-[175px] truncate leading-tight">
                {spec.subLabel}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
