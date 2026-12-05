import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Gem, Orbit, Radio, X } from 'lucide-react';
import {
  CERTIFICATIONS,
  CertificationGem,
  ORIGIN_CITIES,
  OriginCity,
  PROJECT_PLANETS,
  ProjectPlanet,
  RESUME_PROFILE,
  SKILL_CATEGORIES,
  SkillStar,
  WORLDS,
  WorldId,
} from '../data/rasikaUniverse';
import { DraggablePanel } from './DraggablePanel';

interface WorldContextOverlayProps {
  currentProgress: number;
  selectedCityId: string | null;
  activeCategoryId: string | null;
  selectedPlanetId: string | null;
  onSelectCity: (city: OriginCity) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onSelectSkill: (skill: SkillStar) => void;
  onSelectCert: (cert: CertificationGem) => void;
  onSelectPlanet: (planet: ProjectPlanet) => void;
  onSelectBeacon: () => void;
}

export function WorldContextOverlay({
  currentProgress,
  selectedCityId,
  activeCategoryId,
  selectedPlanetId,
  onSelectCity,
  onSelectCategory,
  onSelectSkill,
  onSelectCert,
  onSelectPlanet,
  onSelectBeacon,
}: WorldContextOverlayProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dismissedWorld, setDismissedWorld] = useState<WorldId | null>(null);

  const nearestIdx = Math.min(WORLDS.length - 1, Math.max(0, Math.round(currentProgress)));
  const nearestWorld = WORLDS[nearestIdx].id;
  const distToWorld = Math.abs(currentProgress - nearestIdx);

  // Dynamic proximity visibility: fades away smoothly while flying through deep space
  const arrivalThreshold = 0.34;
  const rawVisibility = Math.max(0, 1 - distToWorld / arrivalThreshold);
  const visibility = rawVisibility > 0.55 ? 1 : rawVisibility / 0.55;

  // Reset dismissal when arriving at a different world
  useEffect(() => {
    if (distToWorld > 0.38) {
      setDismissedWorld(null);
    }
  }, [distToWorld]);

  if (visibility < 0.04 || dismissedWorld === nearestWorld) {
    return null;
  }

  return (
    <DraggablePanel
      initialPosition={{ x: 20, y: 68 }}
      widthClass="w-[calc(100vw-2.5rem)] sm:w-[348px]"
      zIndexClass="z-20"
      opacity={visibility}
      ariaLabel="Current world guide"
      headerLeft={
        <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
          {nearestWorld === 'origin' && <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          {nearestWorld === 'galaxy' && <Gem className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          {nearestWorld === 'projects' && <Orbit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          {nearestWorld === 'signal' && <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />}
          <span className="truncate">
            {nearestWorld === 'origin' && '01 · Origin & Journey'}
            {nearestWorld === 'galaxy' && '02 · Skill Galaxy'}
            {nearestWorld === 'projects' && '03 · Project System'}
            {nearestWorld === 'signal' && '04 · Signal Station'}
          </span>
        </div>
      }
      headerRight={
        <>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand world overview' : 'Collapse world overview'}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setDismissedWorld(nearestWorld)}
            aria-label="Hide world card"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </>
      }
    >
      {!collapsed && (
        <div className="p-4 space-y-3.5 text-sm overflow-y-auto cosmic-scroll">
          {nearestWorld === 'origin' && (
            <>
              <div>
                <h1 className="font-display text-base sm:text-lg font-semibold text-white leading-snug">
                  {RESUME_PROFILE.headline}
                </h1>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  {RESUME_PROFILE.intro}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <div className="text-[11px] font-mono text-slate-400 mb-2">
                  Click a city marker or jump directly:
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ORIGIN_CITIES.map((city) => {
                    const active = selectedCityId === city.id;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => onSelectCity(city)}
                        className={`px-2.5 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/70 text-white'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: city.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{city.name}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-mono text-slate-400 truncate">
                          {city.period}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {nearestWorld === 'galaxy' && (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every star has a distinct color and orbiting moonlets for sub-skills. Pick an arm to isolate it, or click any tag.
              </p>

              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Spiral Arms ({SKILL_CATEGORIES.length})</span>
                  {activeCategoryId && (
                    <button
                      type="button"
                      onClick={() => onSelectCategory(null)}
                      className="text-sky-300 hover:text-white cursor-pointer"
                    >
                      Show all
                    </button>
                  )}
                </div>

                {SKILL_CATEGORIES.map((cat) => {
                  const isFocused = activeCategoryId === cat.id;
                  const subCount = cat.skills.reduce(
                    (acc, item) => acc + (item.subSkills?.length ?? 0),
                    0
                  );
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-lg border transition-colors ${
                        isFocused
                          ? 'bg-slate-800/90 border-sky-400/70'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCategory(isFocused ? null : cat.id)}
                        className="w-full px-2.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-white truncate">
                            {cat.name}
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {cat.skills.length} stars{subCount > 0 ? ` · ${subCount} sub` : ''}
                        </span>
                      </button>

                      {isFocused && (
                        <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-700/60 flex flex-wrap gap-1.5">
                          {cat.skills.map((skill) => {
                            const skillColor = skill.tint ?? cat.color;
                            return (
                              <button
                                key={skill.name}
                                type="button"
                                onClick={() =>
                                  onSelectSkill({
                                    id: `${cat.id}::${skill.name}`,
                                    name: skill.name,
                                    subSkills: skill.subSkills,
                                    categoryId: cat.id,
                                    categoryName: cat.name,
                                    color: skillColor,
                                    highlightNote: cat.summary,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-950/90 border border-slate-700 hover:border-slate-500 text-[11px] text-slate-200 cursor-pointer"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: skillColor }}
                                  aria-hidden="true"
                                />
                                <span>{skill.name}</span>
                                {skill.subSkills && (
                                  <span className="text-[10px] font-mono text-sky-300">
                                    ({skill.subSkills.join(', ')})
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800">
                <div className="text-[11px] font-mono text-slate-400 mb-2">
                  Floating Certifications:
                </div>
                <div className="space-y-1.5">
                  {CERTIFICATIONS.map((cert) => (
                    <button
                      key={cert.id}
                      type="button"
                      onClick={() => onSelectCert(cert)}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-slate-600 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-100 truncate">
                          {cert.name}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cert.color }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-0.5 text-[11px] font-mono text-slate-400">
                        {cert.issuer} · Until {cert.validUntil}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {nearestWorld === 'projects' && (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                Planet size reflects project scale. Hover any planet to slow its orbit, or pick a project below to read its story.
              </p>

              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                {PROJECT_PLANETS.map((planet) => {
                  const active = selectedPlanetId === planet.id;
                  return (
                    <button
                      key={planet.id}
                      type="button"
                      onClick={() => onSelectPlanet(planet)}
                      className={`w-full px-2.5 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 border-sky-400/70 text-white'
                          : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium truncate">
                          {planet.organization}
                          {planet.isForming ? ' (Forming)' : ''}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: planet.color }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        {planet.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {nearestWorld === 'signal' && (
            <>
              <button
                type="button"
                onClick={onSelectBeacon}
                className="w-full p-3 rounded-lg bg-emerald-500/15 border border-emerald-400/50 hover:border-emerald-300 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-emerald-300">
                  Open to New Roles
                </div>
                <div className="mt-1 text-xs text-slate-200 leading-snug">
                  Seeking AI Engineer &amp; Full-Stack roles · {RESUME_PROFILE.workAuthorization}
                </div>
              </button>

              <p className="text-xs text-slate-300 leading-relaxed">
                Click any orbiting satellite around the portal to copy contact details, open LinkedIn or GitHub, or view the resume PDF.
              </p>
            </>
          )}
        </div>
      )}
    </DraggablePanel>
  );
}
