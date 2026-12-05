import { MutableRefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGlowTexture } from './proceduralTextures';
import { findCountryAtLatLon } from './earthBuilder';
import {
  INTERACTIVE_LAYER,
  LabelAnchor,
  SelectablePayload,
  WORLD_COORDS,
  buildCosmicPathway,
  buildGalaxyWorld,
  buildHyperspaceField,
  buildOriginWorld,
  buildProjectSystemWorld,
  buildSignalWorld,
} from './worldBuilders';

interface UniverseCanvasProps {
  /** Target journey progress from 0 (Origin) to 3 (Signal Station) */
  targetProgress: number;
  zoomDeltaSignal: { seq: number; delta: number };
  selectedCityId: string | null;
  activeCategoryId: string | null;
  selectedSkillId: string | null;
  selectedPlanetId: string | null;
  showAllSkillTags: boolean;
  reducedMotion: boolean;
  labelElementsRef: MutableRefObject<Map<string, HTMLButtonElement>>;
  onProgressChange: (progress: number) => void;
  onTargetProgressRequest: (nextTarget: number) => void;
  onSelect: (payload: SelectablePayload) => void;
  onHoverHint: (label: string | null) => void;
}

const IDEAL_DISTANCES = [7.6, 13.8, 18.2, 11.2];
const IDEAL_ELEVATIONS = [0.22, 0.56, 0.42, 0.16];

function sampleCatmullScalar(values: number[], progress: number): number {
  const clamped = THREE.MathUtils.clamp(progress, 0, values.length - 1);
  const idx = Math.min(values.length - 2, Math.floor(clamped));
  const localT = clamped - idx;
  const smoothT = localT * localT * (3 - 2 * localT);
  return THREE.MathUtils.lerp(values[idx], values[idx + 1], smoothT);
}

// Reusable module-scope helpers (zero GC inside animation loop)
const _prevFocus = new THREE.Vector3();
const _nextFocus = new THREE.Vector3();
const _focusDelta = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _desiredCamPos = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _localHit = new THREE.Vector3();
const _projWorldPos = new THREE.Vector3();
const _projNdc = new THREE.Vector3();
const _earthToCity = new THREE.Vector3();
const _earthToCam = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getPayloadLabel(payload: SelectablePayload): string {
  switch (payload.kind) {
    case 'city':
      return `${payload.data.name} · ${payload.data.period}`;
    case 'skill':
      return `${payload.data.name} (${payload.data.categoryName})`;
    case 'certification':
      return `${payload.data.name} · ${payload.data.issuer}`;
    case 'planet':
      return `${payload.data.title} · ${payload.data.organization}`;
    case 'signal':
      return `${payload.data.label} · ${payload.data.value}`;
    case 'beacon':
      return 'Open to New Roles Beacon';
  }
}

export function UniverseCanvas({
  targetProgress,
  zoomDeltaSignal,
  selectedCityId,
  activeCategoryId,
  selectedSkillId,
  selectedPlanetId,
  showAllSkillTags,
  reducedMotion,
  labelElementsRef,
  onProgressChange,
  onTargetProgressRequest,
  onSelect,
  onHoverHint,
}: UniverseCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    targetProgress,
    selectedCityId,
    activeCategoryId,
    selectedSkillId,
    selectedPlanetId,
    showAllSkillTags,
    reducedMotion,
    onProgressChange,
    onTargetProgressRequest,
    onSelect,
    onHoverHint,
  });

  stateRef.current = {
    targetProgress,
    selectedCityId,
    activeCategoryId,
    selectedSkillId,
    selectedPlanetId,
    showAllSkillTags,
    reducedMotion,
    onProgressChange,
    onTargetProgressRequest,
    onSelect,
    onHoverHint,
  };

  const cityAnchorsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const cameraFlightRef = useRef<{
    active: boolean;
    desiredOffset: THREE.Vector3;
    zoomOffset: number;
  }>({
    active: false,
    desiredOffset: new THREE.Vector3(0, 1.3, 7.6),
    zoomOffset: 0,
  });

  const prevCityRef = useRef<string | null>(selectedCityId);
  useEffect(() => {
    if (selectedCityId && prevCityRef.current !== selectedCityId) {
      prevCityRef.current = selectedCityId;
      const anchor = cityAnchorsRef.current.get(selectedCityId);
      if (anchor) {
        const dir = anchor.clone().normalize().multiplyScalar(7.2);
        dir.y += 0.9;
        cameraFlightRef.current.desiredOffset.copy(dir);
        cameraFlightRef.current.active = true;
      }
    } else if (!selectedCityId) {
      prevCityRef.current = null;
    }
  }, [selectedCityId]);

  const prevZoomSeqRef = useRef(zoomDeltaSignal.seq);
  useEffect(() => {
    if (zoomDeltaSignal.seq !== prevZoomSeqRef.current) {
      prevZoomSeqRef.current = zoomDeltaSignal.seq;
      cameraFlightRef.current.zoomOffset = THREE.MathUtils.clamp(
        cameraFlightRef.current.zoomOffset + zoomDeltaSignal.delta,
        -4.2,
        10
      );
    }
  }, [zoomDeltaSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050814);
    scene.fog = new THREE.FogExp2(0x050814, 0.0095);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      50,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      240
    );

    // 4-world continuous travel spline
    const focusCurve = new THREE.CatmullRomCurve3([
      WORLD_COORDS.origin,
      WORLD_COORDS.galaxy,
      WORLD_COORDS.projects,
      WORLD_COORDS.signal,
    ]);

    let smoothProgress = stateRef.current.targetProgress;
    let lastReportedProgress = smoothProgress;
    focusCurve.getPointAt(smoothProgress / 3, _prevFocus);

    camera.position.set(_prevFocus.x, _prevFocus.y + 1.4, _prevFocus.z + IDEAL_DISTANCES[0]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Handled via pinch/Ctrl+wheel/+/- so wheel propels single-pass flight
    controls.rotateSpeed = 0.72;
    controls.target.copy(_prevFocus);
    controls.update();

    // Lighting rig
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85));

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(16, 22, 14);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-18, -6, -40);
    scene.add(rimLight);

    const glowTex = createGlowTexture('#38bdf8');
    const hyperspace = buildHyperspaceField();
    scene.add(hyperspace.ambientStars);
    scene.add(hyperspace.streakGroup);
    scene.add(buildCosmicPathway());

    const originWorld = buildOriginWorld(
      glowTex,
      renderer.capabilities.getMaxAnisotropy()
    );
    originWorld.group.position.copy(WORLD_COORDS.origin);
    scene.add(originWorld.group);

    const galaxyWorld = buildGalaxyWorld(glowTex);
    galaxyWorld.group.position.copy(WORLD_COORDS.galaxy);
    scene.add(galaxyWorld.group);

    const projectWorld = buildProjectSystemWorld(glowTex);
    projectWorld.group.position.copy(WORLD_COORDS.projects);
    scene.add(projectWorld.group);

    const signalWorld = buildSignalWorld(glowTex);
    signalWorld.group.position.copy(WORLD_COORDS.signal);
    scene.add(signalWorld.group);

    cityAnchorsRef.current = originWorld.cityAnchors;

    const allWorlds = [
      originWorld.group,
      galaxyWorld.group,
      projectWorld.group,
      signalWorld.group,
    ];

    const allLabelAnchors: LabelAnchor[] = [
      ...originWorld.labelAnchors,
      ...galaxyWorld.labelAnchors,
      ...projectWorld.labelAnchors,
      ...signalWorld.labelAnchors,
    ].sort((a, b) => b.priority - a.priority);

    const occupiedBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(INTERACTIVE_LAYER);

    let hoveredPlanetId: string | null = null;
    let hoveredSignalId: string | null = null;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let userDragging = false;
    let lastIdleTime = performance.now();
    let lastHoverCheck = 0;
    let warpIntensity = 0;

    const onControlsStart = () => {
      userDragging = true;
      cameraFlightRef.current.active = false;
      lastIdleTime = performance.now();
    };

    const onControlsEnd = () => {
      userDragging = false;
      lastIdleTime = performance.now();
    };

    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    // Wheel propels single-pass travel along the 4-world spline; Ctrl/pinch zooms
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        cameraFlightRef.current.zoomOffset = THREE.MathUtils.clamp(
          cameraFlightRef.current.zoomOffset + e.deltaY * 0.015,
          -4.2,
          10
        );
        return;
      }
      const step = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const next = THREE.MathUtils.clamp(
        stateRef.current.targetProgress + step * 0.0014,
        0,
        3
      );
      stateRef.current.onTargetProgressRequest(next);
      lastIdleTime = performance.now();
    };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getActiveHit = (): { payload: SelectablePayload | null; countryName: string | null } => {
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(allWorlds, true);
      let hoveredEarthPoint: THREE.Vector3 | null = null;

      for (const hit of hits) {
        const payload = hit.object.userData.payload as SelectablePayload | undefined;
        if (payload) {
          return { payload, countryName: null };
        }
        if (hit.object.userData.isEarthSurface && !hoveredEarthPoint) {
          hoveredEarthPoint = hit.point;
        }
      }

      if (hoveredEarthPoint) {
        _localHit.copy(hoveredEarthPoint);
        originWorld.group.worldToLocal(_localHit);
        const r = originWorld.earthRadius;
        const lat = 90 - Math.acos(THREE.MathUtils.clamp(_localHit.y / r, -1, 1)) * (180 / Math.PI);
        const lon =
          ((Math.atan2(_localHit.z, -_localHit.x) * 180) / Math.PI + 540) % 360 - 180;
        const country = findCountryAtLatLon(originWorld.countries, lat, lon);
        return { payload: null, countryName: country || 'Ocean' };
      }

      return { payload: null, countryName: null };
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      const { payload, countryName } = getActiveHit();

      if (payload) {
        renderer.domElement.style.cursor = 'pointer';
        stateRef.current.onHoverHint(getPayloadLabel(payload));
        hoveredPlanetId = payload.kind === 'planet' ? payload.data.id : null;
        hoveredSignalId = payload.kind === 'signal' ? payload.data.id : null;
      } else if (countryName) {
        renderer.domElement.style.cursor = userDragging ? 'grabbing' : 'grab';
        stateRef.current.onHoverHint(countryName);
        hoveredPlanetId = null;
        hoveredSignalId = null;
      } else {
        renderer.domElement.style.cursor = userDragging ? 'grabbing' : 'grab';
        stateRef.current.onHoverHint(null);
        hoveredPlanetId = null;
        hoveredSignalId = null;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 7) return;

      updateNdc(e.clientX, e.clientY);
      const { payload } = getActiveHit();
      if (payload) {
        stateRef.current.onSelect(payload);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.08, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      const {
        targetProgress: desiredProgress,
        selectedCityId: cityId,
        activeCategoryId: categoryId,
        selectedSkillId: skillId,
        selectedPlanetId: planetId,
        showAllSkillTags: allSkillTags,
        reducedMotion: reduce,
      } = stateRef.current;

      const prevProg = smoothProgress;
      if (reduce) {
        smoothProgress = desiredProgress;
      } else {
        smoothProgress = THREE.MathUtils.damp(smoothProgress, desiredProgress, 4.5, delta);
      }

      if (Math.abs(smoothProgress - lastReportedProgress) > 0.012) {
        lastReportedProgress = smoothProgress;
        stateRef.current.onProgressChange(smoothProgress);
      }

      const progressVelocity = delta > 0 ? Math.abs(smoothProgress - prevProg) / delta : 0;

      // Hyperspace warp scales dynamically with single-pass travel speed
      if (reduce) {
        warpIntensity = 0;
        if (Math.abs(camera.fov - 50) > 0.05) {
          camera.fov = 50;
          camera.updateProjectionMatrix();
        }
      } else {
        const targetWarp = THREE.MathUtils.clamp((progressVelocity - 0.12) * 1.15, 0, 1);
        warpIntensity = THREE.MathUtils.damp(warpIntensity, targetWarp, 6, delta);
        const desiredFov = 50 + warpIntensity * 16;
        if (Math.abs(camera.fov - desiredFov) > 0.02) {
          camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7, delta);
          camera.updateProjectionMatrix();
        }
      }

      // Translate camera & OrbitControls target cleanly along the 4-world curve
      focusCurve.getPointAt(THREE.MathUtils.clamp(smoothProgress / 3, 0, 1), _nextFocus);
      _focusDelta.subVectors(_nextFocus, _prevFocus);
      camera.position.add(_focusDelta);
      controls.target.copy(_nextFocus);
      _prevFocus.copy(_nextFocus);

      // Adjust radial distance & elevation gently toward the current world's ideal framing
      const baseIdealDist = sampleCatmullScalar(IDEAL_DISTANCES, smoothProgress);
      const targetDist = THREE.MathUtils.clamp(
        baseIdealDist + cameraFlightRef.current.zoomOffset,
        3.4,
        28
      );

      if (cameraFlightRef.current.active && !userDragging) {
        _desiredCamPos.copy(_nextFocus).add(cameraFlightRef.current.desiredOffset);
        if (reduce) {
          camera.position.copy(_desiredCamPos);
          cameraFlightRef.current.active = false;
        } else {
          camera.position.lerp(_desiredCamPos, 1 - Math.exp(-5 * delta));
          if (camera.position.distanceTo(_desiredCamPos) < 0.08) {
            cameraFlightRef.current.active = false;
          }
        }
      } else if (!userDragging) {
        _camOffset.subVectors(camera.position, _nextFocus);
        _spherical.setFromVector3(_camOffset);

        const distDamp = reduce ? targetDist : THREE.MathUtils.damp(_spherical.radius, targetDist, 4.5, delta);
        _spherical.radius = distDamp;

        // When moving rapidly between worlds, subtly guide vertical angle toward ideal elevation
        if (progressVelocity > 0.15 && !reduce) {
          const idealPhi = Math.PI / 2 - sampleCatmullScalar(IDEAL_ELEVATIONS, smoothProgress);
          _spherical.phi = THREE.MathUtils.damp(_spherical.phi, idealPhi, 2.5, delta);
        }

        _camOffset.setFromSpherical(_spherical);
        camera.position.copy(_nextFocus).add(_camOffset);
      }

      // Gentle idle drift when visitor pauses to admire a world
      const idleMs = performance.now() - lastIdleTime;
      const shouldAutoDrift =
        !reduce &&
        !isSoftwareGl &&
        !userDragging &&
        !cameraFlightRef.current.active &&
        !hoveredPlanetId &&
        !hoveredSignalId &&
        progressVelocity < 0.04 &&
        idleMs > 1600;

      controls.autoRotate = shouldAutoDrift;
      controls.autoRotateSpeed = smoothProgress < 0.5 ? 0.35 : 0.24;
      controls.update();

      // Update world animations
      hyperspace.update(camera, delta, warpIntensity, reduce);
      originWorld.update(elapsed, delta, cityId, reduce);
      galaxyWorld.update(elapsed, delta, categoryId, skillId, reduce);
      projectWorld.update(elapsed, delta, hoveredPlanetId, planetId, reduce);
      signalWorld.update(elapsed, delta, hoveredSignalId, reduce);

      renderer.render(scene, camera);

      // Project 3D anchors onto semantic DOM tags with zero React allocations
      const viewW = container.clientWidth;
      const viewH = container.clientHeight;
      const labelMap = labelElementsRef.current;
      const camDist = camera.position.distanceTo(_nextFocus);
      occupiedBoxes.length = 0;

      _earthToCam.subVectors(camera.position, WORLD_COORDS.origin).normalize();

      for (let i = 0; i < allLabelAnchors.length; i++) {
        const anchor = allLabelAnchors[i];
        const el = labelMap.get(anchor.id);
        if (!el) continue;

        const worldDist = Math.abs(smoothProgress - anchor.worldIndex);
        if (worldDist > 0.62) {
          el.style.display = 'none';
          continue;
        }

        anchor.object3D.getWorldPosition(_projWorldPos);
        _projNdc.copy(_projWorldPos).project(camera);

        if (_projNdc.z >= 1 || _projNdc.z < -1) {
          el.style.display = 'none';
          continue;
        }

        const sx = (_projNdc.x * 0.5 + 0.5) * viewW;
        const sy = (-_projNdc.y * 0.5 + 0.5) * viewH;

        if (sx < -40 || sx > viewW + 40 || sy < -20 || sy > viewH + 20) {
          el.style.display = 'none';
          continue;
        }

        const worldFade = THREE.MathUtils.clamp(1 - Math.max(0, worldDist - 0.34) / 0.28, 0, 1);
        let alpha = worldFade;

        if (anchor.kind === 'city') {
          _earthToCity.subVectors(_projWorldPos, WORLD_COORDS.origin).normalize();
          const facing = _earthToCity.dot(_earthToCam);
          if (facing < -0.15) {
            alpha *= 0.25;
          }
        } else if (anchor.worldIndex === 1) {
          if (categoryId) {
            if (anchor.categoryId && anchor.categoryId !== categoryId) {
              alpha *= 0.08;
            }
          } else if (!allSkillTags && camDist > 10.5 && anchor.kind === 'skill' && !anchor.hasSubSkills) {
            alpha *= 0.22;
          }
        } else if (anchor.kind === 'moon') {
          const parentHighlighted =
            hoveredPlanetId === anchor.parentId || planetId === anchor.parentId;
          if (!parentHighlighted && camDist > 15.5) {
            alpha *= 0.68;
          }
        }

        // Light overlap culling on low-alpha or dense overview skill tags so labels stay readable
        const isHighPriority =
          anchor.kind === 'city' ||
          anchor.kind === 'arm' ||
          anchor.kind === 'cert' ||
          anchor.kind === 'planet' ||
          anchor.kind === 'beacon' ||
          anchor.kind === 'signal' ||
          anchor.kind === 'sun' ||
          anchor.kind === 'portal' ||
          anchor.kind === 'subskill' ||
          Boolean(anchor.hasSubSkills) ||
          (categoryId !== null && anchor.categoryId === categoryId);

        if (alpha < 0.05) {
          el.style.display = 'none';
          continue;
        }

        const estW = isHighPriority ? 112 : 76;
        const estH = isHighPriority ? 26 : 19;
        const x1 = sx - estW * 0.5;
        const y1 = sy - estH;
        const x2 = sx + estW * 0.5;
        const y2 = sy;

        if (!isHighPriority && !allSkillTags) {
          let overlaps = false;
          for (let b = 0; b < occupiedBoxes.length; b++) {
            const box = occupiedBoxes[b];
            if (x1 < box.x2 && x2 > box.x1 && y1 < box.y2 && y2 > box.y1) {
              overlaps = true;
              break;
            }
          }
          if (overlaps) {
            el.style.display = 'none';
            continue;
          }
        }

        occupiedBoxes.push({ x1, y1, x2, y2 });

        el.style.display = 'block';
        el.style.opacity = alpha.toFixed(2);
        el.style.pointerEvents = alpha < 0.2 ? 'none' : 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      glowTex.dispose();
      originWorld.disposeTextures();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#050814] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            3D Viewport Unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            WebGL context could not be initialized on this device. Use the travel bar below to explore Rasika Deodhar’s journey, skills, projects, and contact details.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full touch-none" />;
}
