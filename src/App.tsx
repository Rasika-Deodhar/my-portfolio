import { useEffect, useRef, useState } from 'react';
import { BottomWorldMenu } from './components/BottomWorldMenu';
import { DetailSidePanel } from './components/DetailSidePanel';
import { SpaceLabelsOverlay } from './components/SpaceLabelsOverlay';
import { TopHud } from './components/TopHud';
import { WorldContextOverlay } from './components/WorldContextOverlay';
import {
  CertificationGem,
  OriginCity,
  ProjectPlanet,
  SkillStar,
  WORLDS,
  WorldId,
} from './data/rasikaUniverse';
import { UniverseCanvas } from './three/UniverseCanvas';
import { SelectablePayload } from './three/worldBuilders';

const WORLD_PROGRESS_INDEX: Record<WorldId, number> = {
  origin: 0,
  galaxy: 1,
  projects: 2,
  signal: 3,
};

function getSelectionWorldIndex(payload: SelectablePayload): number {
  switch (payload.kind) {
    case 'city':
      return 0;
    case 'skill':
    case 'certification':
      return 1;
    case 'planet':
      return 2;
    case 'signal':
    case 'beacon':
      return 3;
  }
}

export default function App() {
  const [targetProgress, setTargetProgress] = useState(0);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [zoomSignal, setZoomSignal] = useState({ seq: 0, delta: 0 });
  const [selection, setSelection] = useState<SelectablePayload | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [showAllSkillTags, setShowAllSkillTags] = useState<boolean>(true);
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const labelElementsRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === '1') handleWorldChange('origin');
      if (e.key === '2') handleWorldChange('galaxy');
      if (e.key === '3') handleWorldChange('projects');
      if (e.key === '4') handleWorldChange('signal');
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setTargetProgress((p) => Math.min(3, Math.round((p + 0.35) * 100) / 100));
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setTargetProgress((p) => Math.max(0, Math.round((p - 0.35) * 100) / 100));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Automatically dismiss open detail panel if user travels away to another world
  useEffect(() => {
    if (!selection) return;
    const selWorldIdx = getSelectionWorldIndex(selection);
    if (Math.abs(currentProgress - selWorldIdx) > 0.55) {
      setSelection(null);
    }
  }, [currentProgress, selection]);

  const handleWorldChange = (world: WorldId) => {
    setTargetProgress(WORLD_PROGRESS_INDEX[world]);
    setSelection(null);
    setHoverHint(null);
    if (world !== 'galaxy') {
      setActiveCategoryId(null);
    }
  };

  const handleScrubProgress = (next: number) => {
    setTargetProgress(next);
  };

  const handleSelectPayload = (payload: SelectablePayload) => {
    setSelection(payload);
    if (payload.kind === 'skill') {
      setActiveCategoryId(payload.data.categoryId);
    }
    const targetIdx = getSelectionWorldIndex(payload);
    if (Math.abs(targetProgress - targetIdx) > 0.3) {
      setTargetProgress(targetIdx);
    }
  };

  const handleSelectCity = (city: OriginCity) => {
    setTargetProgress(0);
    setSelection({ kind: 'city', data: city });
  };

  const handleSelectSkill = (skill: SkillStar) => {
    setTargetProgress(1);
    setActiveCategoryId(skill.categoryId);
    setSelection({ kind: 'skill', data: skill });
  };

  const handleSelectCert = (cert: CertificationGem) => {
    setTargetProgress(1);
    setSelection({ kind: 'certification', data: cert });
  };

  const handleSelectPlanet = (planet: ProjectPlanet) => {
    setTargetProgress(2);
    setSelection({ kind: 'planet', data: planet });
  };

  const handleSelectBeacon = () => {
    setTargetProgress(3);
    setSelection({ kind: 'beacon' });
  };

  const handleToggleCategory = (catId: string) => {
    setActiveCategoryId((prev) => (prev === catId ? null : catId));
  };

  const selectedCityId = selection?.kind === 'city' ? selection.data.id : null;
  const selectedSkillId = selection?.kind === 'skill' ? selection.data.id : null;
  const selectedPlanetId = selection?.kind === 'planet' ? selection.data.id : null;

  // Keep world index tracking consistent for any UI state
  const nearestWorld = WORLDS[Math.min(3, Math.max(0, Math.round(currentProgress)))].id;
  void nearestWorld;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050814] text-slate-100 select-none">
      <div className="absolute inset-0 z-0">
        <UniverseCanvas
          targetProgress={targetProgress}
          zoomDeltaSignal={zoomSignal}
          selectedCityId={selectedCityId}
          activeCategoryId={activeCategoryId}
          selectedSkillId={selectedSkillId}
          selectedPlanetId={selectedPlanetId}
          showAllSkillTags={showAllSkillTags}
          reducedMotion={reducedMotion}
          labelElementsRef={labelElementsRef}
          onProgressChange={setCurrentProgress}
          onTargetProgressRequest={setTargetProgress}
          onSelect={handleSelectPayload}
          onHoverHint={setHoverHint}
        />
      </div>

      <SpaceLabelsOverlay
        labelElementsRef={labelElementsRef}
        activeCategoryId={activeCategoryId}
        selectedCityId={selectedCityId}
        selectedSkillId={selectedSkillId}
        selectedPlanetId={selectedPlanetId}
        onSelect={handleSelectPayload}
        onToggleCategory={handleToggleCategory}
      />

      <TopHud
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((prev) => !prev)}
        hoverHint={hoverHint}
      />

      <WorldContextOverlay
        currentProgress={currentProgress}
        selectedCityId={selectedCityId}
        activeCategoryId={activeCategoryId}
        selectedPlanetId={selectedPlanetId}
        onSelectCity={handleSelectCity}
        onSelectCategory={setActiveCategoryId}
        onSelectSkill={handleSelectSkill}
        onSelectCert={handleSelectCert}
        onSelectPlanet={handleSelectPlanet}
        onSelectBeacon={handleSelectBeacon}
      />

      <DetailSidePanel
        selection={selection}
        onClose={() => setSelection(null)}
        onSelectCategory={(catId) => setActiveCategoryId(catId)}
      />

      <BottomWorldMenu
        currentProgress={currentProgress}
        targetProgress={targetProgress}
        activeCategoryId={activeCategoryId}
        showAllSkillTags={showAllSkillTags}
        onScrubProgress={handleScrubProgress}
        onSelectWorld={handleWorldChange}
        onSelectCategory={setActiveCategoryId}
        onToggleShowAllSkillTags={() => setShowAllSkillTags((prev) => !prev)}
        onZoomStep={(delta) => setZoomSignal((prev) => ({ seq: prev.seq + 1, delta }))}
      />
    </div>
  );
}
