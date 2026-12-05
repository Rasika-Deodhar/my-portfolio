import * as THREE from 'three';
import {
  CERTIFICATIONS,
  CertificationGem,
  ORIGIN_CITIES,
  OriginCity,
  PROJECT_PLANETS,
  ProjectPlanet,
  SIGNAL_NODES,
  SKILL_CATEGORIES,
  SignalNode,
  SkillStar,
  WorldId,
} from '../data/rasikaUniverse';
import {
  createGlowTexture,
  createPlanetTexture,
  createPortalTexture,
  createRingTexture,
} from './proceduralTextures';
import {
  CountryFeature,
  buildAtmosphereHalo,
  buildCountryBordersMesh,
  buildEarthTextures,
} from './earthBuilder';

export type SelectablePayload =
  | { kind: 'city'; data: OriginCity }
  | { kind: 'skill'; data: SkillStar }
  | { kind: 'certification'; data: CertificationGem }
  | { kind: 'planet'; data: ProjectPlanet }
  | { kind: 'signal'; data: SignalNode }
  | { kind: 'beacon' };

export type LabelAnchorKind =
  | 'city'
  | 'arm'
  | 'skill'
  | 'subskill'
  | 'cert'
  | 'sun'
  | 'planet'
  | 'moon'
  | 'portal'
  | 'beacon'
  | 'signal';

export interface LabelAnchor {
  id: string;
  kind: LabelAnchorKind;
  worldIndex: number;
  object3D: THREE.Object3D;
  categoryId?: string;
  parentId?: string;
  hasSubSkills?: boolean;
  priority: number;
}

export const INTERACTIVE_LAYER = 1;

export const WORLD_COORDS: Record<WorldId, THREE.Vector3> = {
  origin: new THREE.Vector3(0, 0, 0),
  galaxy: new THREE.Vector3(24, 2.5, -34),
  projects: new THREE.Vector3(-20, -1.5, -70),
  signal: new THREE.Vector3(4, 1.0, -106),
};

export function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export interface OriginWorldHandle {
  group: THREE.Group;
  earthRadius: number;
  countries: CountryFeature[];
  cityAnchors: Map<string, THREE.Vector3>;
  labelAnchors: LabelAnchor[];
  trailPulses: { curve: THREE.CatmullRomCurve3; mesh: THREE.Mesh; offset: number }[];
  cityRings: THREE.Mesh[];
  disposeTextures: () => void;
  update: (
    elapsed: number,
    delta: number,
    selectedCityId: string | null,
    reducedMotion: boolean
  ) => void;
}

export function buildOriginWorld(
  glowTex: THREE.Texture,
  maxAnisotropy = 4
): OriginWorldHandle {
  const group = new THREE.Group();
  const radius = 2.65;

  const earthTex = buildEarthTextures(maxAnisotropy);

  // Google Earth-style textured globe with bathymetric oceans, biomes, and mountain relief
  const earthGeo = new THREE.SphereGeometry(radius, 96, 64);
  const earthMat = new THREE.MeshStandardMaterial({
    map: earthTex.albedoMap,
    bumpMap: earthTex.bumpMap,
    bumpScale: 0.055,
    roughnessMap: earthTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.08,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthMesh.layers.enable(INTERACTIVE_LAYER);
  earthMesh.userData.isEarthSurface = true;
  group.add(earthMesh);

  // Crisp 3D country borders slightly above surface
  const bordersMesh = buildCountryBordersMesh(earthTex.countries, radius * 1.0025);
  group.add(bordersMesh);

  // Translucent drifting cloud cover layer
  const cloudGeo = new THREE.SphereGeometry(radius * 1.016, 64, 48);
  const cloudMat = new THREE.MeshStandardMaterial({
    map: earthTex.cloudsMap,
    transparent: true,
    opacity: 0.48,
    roughness: 0.95,
    metalness: 0,
    depthWrite: false,
  });
  const cloudsMesh = new THREE.Mesh(cloudGeo, cloudMat);
  group.add(cloudsMesh);

  // Atmospheric Fresnel rim glow
  group.add(buildAtmosphereHalo(radius * 1.075));

  const cityAnchors = new Map<string, THREE.Vector3>();
  const labelAnchors: LabelAnchor[] = [];
  const cityRings: THREE.Mesh[] = [];
  const cityPoints: THREE.Vector3[] = [];

  for (const city of ORIGIN_CITIES) {
    const pos = latLonToVector3(city.displayLat, city.displayLon, radius);
    cityAnchors.set(city.id, pos.clone());
    cityPoints.push(pos.clone());

    const normal = pos.clone().normalize();
    const markerGroup = new THREE.Group();
    markerGroup.position.copy(pos);
    markerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.135, 24),
      new THREE.MeshBasicMaterial({
        color: city.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.02;
    baseRing.userData.cityId = city.id;
    cityRings.push(baseRing);
    markerGroup.add(baseRing);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.025, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: city.color,
        emissive: city.color,
        emissiveIntensity: 0.95,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    stem.position.y = 0.14;
    markerGroup.add(stem);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      new THREE.MeshPhysicalMaterial({
        color: city.color,
        emissive: city.color,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.2,
        clearcoat: 1,
      })
    );
    crystal.position.y = 0.33;
    markerGroup.add(crystal);

    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: city.color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(0.48, 0.48, 1);
    sprite.position.y = 0.32;
    markerGroup.add(sprite);

    const labelPin = new THREE.Object3D();
    labelPin.position.y = 0.48;
    markerGroup.add(labelPin);
    labelAnchors.push({
      id: `city:${city.id}`,
      kind: 'city',
      worldIndex: 0,
      object3D: labelPin,
      priority: 100,
    });

    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 0.22;
    hitProxy.layers.set(INTERACTIVE_LAYER);
    hitProxy.userData.payload = { kind: 'city', data: city } satisfies SelectablePayload;
    markerGroup.add(hitProxy);

    group.add(markerGroup);
  }

  const trailPulses: { curve: THREE.CatmullRomCurve3; mesh: THREE.Mesh; offset: number }[] = [];

  for (let i = 0; i < cityPoints.length - 1; i++) {
    const start = cityPoints[i];
    const end = cityPoints[i + 1];
    const dist = start.distanceTo(end);
    const arcHeight = Math.min(1.45, Math.max(0.28, dist * 0.34));

    const mid1 = start.clone().lerp(end, 0.33).normalize().multiplyScalar(radius + arcHeight);
    const mid2 = start.clone().lerp(end, 0.67).normalize().multiplyScalar(radius + arcHeight);

    const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
    const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.018, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: ORIGIN_CITIES[i + 1].color,
      transparent: true,
      opacity: 0.82,
    });
    group.add(new THREE.Mesh(tubeGeo, tubeMat));

    const pulseMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    group.add(pulseMesh);
    trailPulses.push({ curve, mesh: pulseMesh, offset: i * 0.28 });
  }

  const _tempPos = new THREE.Vector3();

  return {
    group,
    earthRadius: radius,
    countries: earthTex.countries,
    cityAnchors,
    labelAnchors,
    trailPulses,
    cityRings,
    disposeTextures: () => {
      earthTex.albedoMap.dispose();
      earthTex.bumpMap.dispose();
      earthTex.roughnessMap.dispose();
      earthTex.cloudsMap.dispose();
    },
    update: (elapsed, delta, selectedCityId, reducedMotion) => {
      if (!reducedMotion) {
        cloudsMesh.rotation.y += delta * 0.009;
      }

      for (const pulse of trailPulses) {
        const t = reducedMotion ? 0.5 : (elapsed * 0.28 + pulse.offset) % 1;
        pulse.curve.getPointAt(t, _tempPos);
        pulse.mesh.position.copy(_tempPos);
      }

      for (const ring of cityRings) {
        const isSelected = ring.userData.cityId === selectedCityId;
        const scale = isSelected
          ? 1.5 + (reducedMotion ? 0 : Math.sin(elapsed * 3) * 0.12)
          : 1.0;
        ring.scale.set(scale, scale, 1);
      }
    },
  };
}

export interface GalaxyWorldHandle {
  group: THREE.Group;
  labelAnchors: LabelAnchor[];
  update: (
    elapsed: number,
    delta: number,
    activeCategoryId: string | null,
    selectedSkillId: string | null,
    reducedMotion: boolean
  ) => void;
}

export function buildGalaxyWorld(glowTex: THREE.Texture): GalaxyWorldHandle {
  const group = new THREE.Group();
  const labelAnchors: LabelAnchor[] = [];

  const coreGroup = new THREE.Group();
  const coreSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  coreGroup.add(coreSphere);

  const coreHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreHalo.scale.set(3.8, 3.8, 1);
  coreGroup.add(coreHalo);
  group.add(coreGroup);

  const armCount = SKILL_CATEGORIES.length;

  interface MoonletRuntime {
    pivot: THREE.Group;
    speed: number;
    mat: THREE.MeshStandardMaterial;
    spriteMat: THREE.SpriteMaterial;
  }

  interface ArmVisual {
    categoryId: string;
    dustMat: THREE.PointsMaterial;
    starMats: {
      mat: THREE.MeshStandardMaterial;
      ringMat: THREE.MeshBasicMaterial;
      spriteMat: THREE.SpriteMaterial;
      mesh: THREE.Group;
      skillId: string;
      moonlets: MoonletRuntime[];
    }[];
  }

  const arms: ArmVisual[] = [];

  for (const cat of SKILL_CATEGORIES) {
    const armAngleOffset = (cat.armIndex / armCount) * Math.PI * 2;
    const armColor = new THREE.Color(cat.color);

    const dustCount = 360;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);

    for (let i = 0; i < dustCount; i++) {
      const t = i / dustCount;
      const r = 1.0 + t * 9.8;
      const spin = r * 0.4;
      const scatter = (1 - t * 0.4) * 0.68;
      const angle = armAngleOffset + spin + (Math.random() - 0.5) * 0.36;

      dustPositions[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * scatter;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.52 * (1 - t * 0.5);
      dustPositions[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * scatter;

      // Blend category dust with nearby skill hues so each arm radiates color depth
      const sampleSkill = cat.skills[i % cat.skills.length];
      const skillTint = new THREE.Color(sampleSkill.tint ?? cat.color);
      const c = armColor.clone().lerp(skillTint, 0.55).lerp(new THREE.Color('#ffffff'), Math.random() * 0.22);
      dustColors[i * 3] = c.r;
      dustColors[i * 3 + 1] = c.g;
      dustColors[i * 3 + 2] = c.b;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

    const dustMat = new THREE.PointsMaterial({
      size: 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Points(dustGeo, dustMat));

    // Arm tip anchor for category banner label
    const tipR = 10.6;
    const tipAngle = armAngleOffset + tipR * 0.4;
    const armTipAnchor = new THREE.Object3D();
    armTipAnchor.position.set(Math.cos(tipAngle) * tipR, 0.55, Math.sin(tipAngle) * tipR);
    group.add(armTipAnchor);
    labelAnchors.push({
      id: `arm:${cat.id}`,
      kind: 'arm',
      worldIndex: 1,
      object3D: armTipAnchor,
      categoryId: cat.id,
      priority: 95,
    });

    const starMats: ArmVisual['starMats'] = [];

    cat.skills.forEach((skill, idx) => {
      const t = (idx + 0.75) / (cat.skills.length + 0.75);
      const r = 1.85 + t * 8.15;
      const angle = armAngleOffset + r * 0.4;
      const yOffset = Math.sin(idx * 1.9) * 0.34;
      const skillColor = skill.tint ?? cat.color;

      const starGroup = new THREE.Group();
      starGroup.position.set(Math.cos(angle) * r, yOffset, Math.sin(angle) * r);

      const starMat = new THREE.MeshStandardMaterial({
        color: skillColor,
        emissive: skillColor,
        emissiveIntensity: 1.05,
        roughness: 0.22,
        metalness: 0.12,
        transparent: true,
        opacity: 1,
      });
      starGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), starMat));

      const ringMat = new THREE.MeshBasicMaterial({
        color: skillColor,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      });
      const starRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.285, 24), ringMat);
      starRing.rotation.x = Math.PI / 2.2;
      starGroup.add(starRing);

      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: skillColor,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glow = new THREE.Sprite(spriteMat);
      glow.scale.set(0.84, 0.84, 1);
      starGroup.add(glow);

      const skillId = `${cat.id}::${skill.name}`;
      const skillPayload: SkillStar = {
        id: skillId,
        name: skill.name,
        subSkills: skill.subSkills,
        categoryId: cat.id,
        categoryName: cat.name,
        color: skillColor,
        highlightNote: cat.summary,
      };

      const starLabelAnchor = new THREE.Object3D();
      starLabelAnchor.position.set(0, 0.32, 0);
      starGroup.add(starLabelAnchor);
      labelAnchors.push({
        id: `skill:${skillId}`,
        kind: 'skill',
        worldIndex: 1,
        object3D: starLabelAnchor,
        categoryId: cat.id,
        hasSubSkills: Boolean(skill.subSkills && skill.subSkills.length > 0),
        priority: skill.subSkills && skill.subSkills.length > 0 ? 82 : 55,
      });

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.layers.set(INTERACTIVE_LAYER);
      hitProxy.userData.payload = { kind: 'skill', data: skillPayload } satisfies SelectablePayload;
      starGroup.add(hitProxy);

      // Orbiting 3D Sub-Skill Moonlets when skill has explicit sub-skills
      const moonlets: MoonletRuntime[] = [];
      if (skill.subSkills && skill.subSkills.length > 0) {
        const subCount = skill.subSkills.length;
        const orbitR = 0.56;
        const subOrbitPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 32; k++) {
          const a = (k / 32) * Math.PI * 2;
          subOrbitPts.push(new THREE.Vector3(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR));
        }
        starGroup.add(
          new THREE.LineLoop(
            new THREE.BufferGeometry().setFromPoints(subOrbitPts),
            new THREE.LineBasicMaterial({
              color: skillColor,
              transparent: true,
              opacity: 0.45,
            })
          )
        );

        skill.subSkills.forEach((subName, sIdx) => {
          const subPivot = new THREE.Group();
          subPivot.rotation.y = (sIdx / subCount) * Math.PI * 2;
          subPivot.rotation.z = (sIdx % 2 === 0 ? 1 : -1) * 0.22;

          // Distinct complementary hue per sub-skill
          const hueShift = ((sIdx + 1) / (subCount + 1)) * 0.14;
          const subColor = new THREE.Color(skillColor).offsetHSL(hueShift, 0.08, 0.12);

          const moonletMesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.085, 1),
            new THREE.MeshStandardMaterial({
              color: subColor,
              emissive: subColor,
              emissiveIntensity: 0.95,
              roughness: 0.2,
              metalness: 0.2,
              transparent: true,
              opacity: 1,
            })
          );
          moonletMesh.position.set(orbitR, 0, 0);

          const moonGlowMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: subColor,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const moonGlow = new THREE.Sprite(moonGlowMat);
          moonGlow.scale.set(0.36, 0.36, 1);
          moonletMesh.add(moonGlow);

          const moonHit = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 8, 8),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          moonHit.layers.set(INTERACTIVE_LAYER);
          moonHit.userData.payload = {
            kind: 'skill',
            data: { ...skillPayload, focusedSubSkill: subName },
          } satisfies SelectablePayload;
          moonletMesh.add(moonHit);

          const subAnchor = new THREE.Object3D();
          subAnchor.position.set(0, 0.16, 0);
          moonletMesh.add(subAnchor);
          labelAnchors.push({
            id: `subskill:${skillId}::${subName}`,
            kind: 'subskill',
            worldIndex: 1,
            object3D: subAnchor,
            categoryId: cat.id,
            parentId: skillId,
            priority: 76,
          });

          subPivot.add(moonletMesh);
          starGroup.add(subPivot);
          moonlets.push({
            pivot: subPivot,
            speed: 0.55 + sIdx * 0.12,
            mat: moonletMesh.material as THREE.MeshStandardMaterial,
            spriteMat: moonGlowMat,
          });
        });
      }

      group.add(starGroup);
      starMats.push({ mat: starMat, ringMat, spriteMat, mesh: starGroup, skillId, moonlets });
    });

    arms.push({
      categoryId: cat.id,
      dustMat,
      starMats,
    });
  }

  const certGems: { group: THREE.Group; baseY: number; phase: number }[] = [];

  CERTIFICATIONS.forEach((cert, idx) => {
    const angle = (idx / CERTIFICATIONS.length) * Math.PI * 2 + 0.4;
    const rad = 3.2;
    const baseY = 3.25;

    const gemGroup = new THREE.Group();
    gemGroup.position.set(Math.cos(angle) * rad, baseY, Math.sin(angle) * rad);

    const outerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshPhysicalMaterial({
        color: cert.color,
        emissive: cert.color,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.35,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
      })
    );
    outerCrystal.scale.set(0.9, 1.28, 0.9);
    gemGroup.add(outerCrystal);

    gemGroup.add(
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      )
    );

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.018, 12, 48),
      new THREE.MeshStandardMaterial({
        color: cert.color,
        emissive: cert.color,
        emissiveIntensity: 0.6,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    haloRing.rotation.x = Math.PI / 2.6;
    gemGroup.add(haloRing);

    const gemGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: cert.color,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    gemGlow.scale.set(1.6, 1.6, 1);
    gemGroup.add(gemGlow);

    const certPin = new THREE.Object3D();
    certPin.position.set(0, 0.68, 0);
    gemGroup.add(certPin);
    labelAnchors.push({
      id: `cert:${cert.id}`,
      kind: 'cert',
      worldIndex: 1,
      object3D: certPin,
      priority: 96,
    });

    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.layers.set(INTERACTIVE_LAYER);
    hitProxy.userData.payload = { kind: 'certification', data: cert } satisfies SelectablePayload;
    gemGroup.add(hitProxy);

    group.add(gemGroup);
    certGems.push({ group: gemGroup, baseY, phase: idx * 2.1 });
  });

  return {
    group,
    labelAnchors,
    update: (elapsed, delta, activeCategoryId, selectedSkillId, reducedMotion) => {
      if (!reducedMotion) {
        group.rotation.y += delta * 0.032;
      }

      for (const arm of arms) {
        const isHighlighted = !activeCategoryId || activeCategoryId === arm.categoryId;
        const targetDust = isHighlighted ? 0.8 : 0.11;
        const targetStar = isHighlighted ? 1.0 : 0.16;

        arm.dustMat.opacity = THREE.MathUtils.damp(arm.dustMat.opacity, targetDust, 6, delta);

        for (const s of arm.starMats) {
          const isSelectedStar = s.skillId === selectedSkillId;
          const starScale = isSelectedStar ? 1.5 : isHighlighted ? 1.05 : 0.72;
          const nextScale = THREE.MathUtils.damp(s.mesh.scale.x, starScale, 8, delta);
          s.mesh.scale.setScalar(nextScale);
          s.mat.opacity = THREE.MathUtils.damp(s.mat.opacity, targetStar, 6, delta);
          s.ringMat.opacity = THREE.MathUtils.damp(s.ringMat.opacity, isHighlighted ? 0.85 : 0.1, 6, delta);
          s.spriteMat.opacity = THREE.MathUtils.damp(
            s.spriteMat.opacity,
            isHighlighted ? 0.94 : 0.12,
            6,
            delta
          );

          for (const m of s.moonlets) {
            if (!reducedMotion) {
              m.pivot.rotation.y += delta * m.speed;
            }
            m.mat.opacity = THREE.MathUtils.damp(m.mat.opacity, targetStar, 6, delta);
            m.spriteMat.opacity = THREE.MathUtils.damp(
              m.spriteMat.opacity,
              isHighlighted ? 0.85 : 0.1,
              6,
              delta
            );
          }
        }
      }

      for (const gem of certGems) {
        if (!reducedMotion) {
          gem.group.rotation.y += delta * 0.65;
          gem.group.position.y = gem.baseY + Math.sin(elapsed * 1.4 + gem.phase) * 0.16;
        }
      }
    },
  };
}

export interface ProjectSystemHandle {
  group: THREE.Group;
  labelAnchors: LabelAnchor[];
  update: (
    elapsed: number,
    delta: number,
    hoveredPlanetId: string | null,
    selectedPlanetId: string | null,
    reducedMotion: boolean
  ) => void;
}

export function buildProjectSystemWorld(glowTex: THREE.Texture): ProjectSystemHandle {
  const group = new THREE.Group();
  const labelAnchors: LabelAnchor[] = [];

  const sunGroup = new THREE.Group();
  const sunTex = createPlanetTexture('#fde68a', '#f59e0b', false);
  sunGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 36, 36),
      new THREE.MeshBasicMaterial({ map: sunTex })
    )
  );

  const sunCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sunCorona.scale.set(6.2, 6.2, 1);
  sunGroup.add(sunCorona);

  const sunPin = new THREE.Object3D();
  sunPin.position.set(0, 1.95, 0);
  sunGroup.add(sunPin);
  labelAnchors.push({
    id: 'sun:career-core',
    kind: 'sun',
    worldIndex: 2,
    object3D: sunPin,
    priority: 92,
  });

  sunGroup.add(new THREE.PointLight(0xfff1d6, 3.2, 55, 0.8));
  group.add(sunGroup);

  interface PlanetRuntime {
    data: ProjectPlanet;
    pivot: THREE.Group;
    planetGroup: THREE.Group;
    orbitLineMat: THREE.LineBasicMaterial;
    moonPivots: { pivot: THREE.Group; speed: number }[];
    accretionDisk?: THREE.Group;
    currentSpeedFactor: number;
    angle: number;
  }

  const planets: PlanetRuntime[] = [];

  for (const planet of PROJECT_PLANETS) {
    const orbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      orbitPts.push(
        new THREE.Vector3(Math.cos(a) * planet.orbitRadius, 0, Math.sin(a) * planet.orbitRadius)
      );
    }
    const orbitLineMat = new THREE.LineBasicMaterial({
      color: planet.color,
      transparent: true,
      opacity: 0.24,
    });
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(orbitPts), orbitLineMat));

    const pivot = new THREE.Group();
    pivot.rotation.y = planet.initialAngle;

    const planetGroup = new THREE.Group();
    planetGroup.position.set(planet.orbitRadius, 0, 0);

    const surfaceTex = createPlanetTexture(
      planet.color,
      planet.accentColor,
      Boolean(planet.isForming)
    );
    const bodyMat = new THREE.MeshStandardMaterial({
      map: surfaceTex,
      roughness: planet.isForming ? 0.55 : 0.42,
      metalness: planet.isForming ? 0.25 : 0.15,
      emissive: planet.isForming ? '#ea580c' : planet.color,
      emissiveIntensity: planet.isForming ? 0.55 : 0.14,
    });
    planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(planet.radius, 36, 36), bodyMat));

    planetGroup.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(planet.radius * 1.08, 32, 32),
        new THREE.MeshBasicMaterial({
          color: planet.isForming ? '#fb923c' : planet.color,
          transparent: true,
          opacity: planet.isForming ? 0.18 : 0.11,
          side: THREE.BackSide,
          depthWrite: false,
        })
      )
    );

    let accretionDisk: THREE.Group | undefined;

    if (planet.isForming) {
      accretionDisk = new THREE.Group();
      accretionDisk.rotation.z = 0.28;
      accretionDisk.rotation.x = 0.16;

      const fragGeo = new THREE.DodecahedronGeometry(0.085, 0);
      const fragMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0xf97316,
        emissiveIntensity: 0.45,
        roughness: 0.75,
        metalness: 0.3,
      });

      const fragCount = 26;
      for (let f = 0; f < fragCount; f++) {
        const angle = (f / fragCount) * Math.PI * 2 + (f % 3) * 0.2;
        const dist = planet.radius * 1.42 + (f % 5) * 0.14;
        const shard = new THREE.Mesh(fragGeo, fragMat);
        shard.position.set(
          Math.cos(angle) * dist,
          ((f % 3) - 1) * 0.08,
          Math.sin(angle) * dist
        );
        shard.rotation.set(f * 0.8, f * 1.1, 0);
        const s = 0.65 + (f % 4) * 0.28;
        shard.scale.set(s, s * 0.7, s * 1.1);
        accretionDisk.add(shard);
      }

      planetGroup.add(accretionDisk);
    }

    if (planet.hasRings) {
      const ringGeo = new THREE.RingGeometry(planet.radius * 1.38, planet.radius * 2.25, 64);
      const posAttr = ringGeo.attributes.position;
      const uvAttr = ringGeo.attributes.uv;
      const v = new THREE.Vector3();
      const innerR = planet.radius * 1.38;
      const outerR = planet.radius * 2.25;
      for (let idx = 0; idx < posAttr.count; idx++) {
        v.fromBufferAttribute(posAttr, idx);
        const r = v.length();
        uvAttr.setXY(idx, (r - innerR) / (outerR - innerR), 0.5);
      }
      const ringMat = new THREE.MeshBasicMaterial({
        map: createRingTexture(planet.color),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2.4;
      ringMesh.rotation.y = 0.22;
      planetGroup.add(ringMesh);
    }

    const moonPivots: { pivot: THREE.Group; speed: number }[] = [];
    planet.moons.forEach((_moonName, mIdx) => {
      const mPivot = new THREE.Group();
      mPivot.rotation.y = (mIdx / Math.max(1, planet.moons.length)) * Math.PI * 2;
      mPivot.rotation.z = (mIdx % 2 === 0 ? 1 : -1) * 0.14;

      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.6,
          metalness: 0.2,
          emissive: planet.accentColor,
          emissiveIntensity: 0.22,
        })
      );
      moonMesh.position.set(
        planet.radius * (1.7 + mIdx * 0.45) + (planet.hasRings ? 0.6 : 0),
        0,
        0
      );
      const moonPin = new THREE.Object3D();
      moonPin.position.set(0, 0.24, 0);
      moonMesh.add(moonPin);
      labelAnchors.push({
        id: `moon:${planet.id}::${mIdx}`,
        kind: 'moon',
        worldIndex: 2,
        object3D: moonPin,
        parentId: planet.id,
        priority: 64,
      });

      mPivot.add(moonMesh);
      planetGroup.add(mPivot);
      moonPivots.push({ pivot: mPivot, speed: 0.9 - mIdx * 0.18 });
    });

    const planetPin = new THREE.Object3D();
    planetPin.position.set(0, planet.radius + 0.48, 0);
    planetGroup.add(planetPin);
    labelAnchors.push({
      id: `planet:${planet.id}`,
      kind: 'planet',
      worldIndex: 2,
      object3D: planetPin,
      priority: 98,
    });

    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(1.1, planet.radius * 1.48), 14, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.layers.set(INTERACTIVE_LAYER);
    hitProxy.userData.payload = { kind: 'planet', data: planet } satisfies SelectablePayload;
    hitProxy.userData.planetId = planet.id;
    planetGroup.add(hitProxy);

    pivot.add(planetGroup);
    group.add(pivot);

    planets.push({
      data: planet,
      pivot,
      planetGroup,
      orbitLineMat,
      moonPivots,
      accretionDisk,
      currentSpeedFactor: 1,
      angle: planet.initialAngle,
    });
  }

  return {
    group,
    labelAnchors,
    update: (_elapsed, delta, hoveredPlanetId, selectedPlanetId, reducedMotion) => {
      for (const p of planets) {
        const isHovered = hoveredPlanetId === p.data.id;
        const isSelected = selectedPlanetId === p.data.id;

        const targetSpeedFactor = reducedMotion ? 0 : isHovered ? 0.05 : 1;
        p.currentSpeedFactor = THREE.MathUtils.damp(
          p.currentSpeedFactor,
          targetSpeedFactor,
          8,
          delta
        );

        p.angle += delta * p.data.orbitSpeed * p.currentSpeedFactor;
        p.pivot.rotation.y = p.angle;

        if (!reducedMotion) {
          p.planetGroup.rotation.y += delta * 0.22;
          if (p.accretionDisk) {
            p.accretionDisk.rotation.y += delta * (isHovered ? 0.2 : 0.75);
          }
          for (const m of p.moonPivots) {
            m.pivot.rotation.y += delta * m.speed * (isHovered ? 0.25 : 1);
          }
        }

        const targetLineOpacity = isHovered || isSelected ? 0.78 : 0.24;
        p.orbitLineMat.opacity = THREE.MathUtils.damp(
          p.orbitLineMat.opacity,
          targetLineOpacity,
          8,
          delta
        );
      }
    },
  };
}

export interface SignalWorldHandle {
  group: THREE.Group;
  labelAnchors: LabelAnchor[];
  update: (
    elapsed: number,
    delta: number,
    hoveredSignalId: string | null,
    reducedMotion: boolean
  ) => void;
}

export function buildSignalWorld(glowTex: THREE.Texture): SignalWorldHandle {
  const group = new THREE.Group();
  const labelAnchors: LabelAnchor[] = [];

  const portalGroup = new THREE.Group();

  portalGroup.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.11, 18, 96),
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.85,
        roughness: 0.2,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.35,
      })
    )
  );

  const ringMid = new THREE.Mesh(
    new THREE.TorusGeometry(2.22, 0.055, 16, 80),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.5,
      roughness: 0.2,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
    })
  );
  portalGroup.add(ringMid);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.86, 0.035, 12, 64),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      metalness: 0.6,
      roughness: 0.2,
      emissive: 0x818cf8,
      emissiveIntensity: 0.8,
    })
  );
  portalGroup.add(ringInner);

  const vortexMat = new THREE.MeshBasicMaterial({
    map: createPortalTexture(),
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const vortexPlane = new THREE.Mesh(new THREE.CircleGeometry(2.18, 64), vortexMat);
  portalGroup.add(vortexPlane);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.48, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.8,
        roughness: 0.25,
      })
    );
    pylon.position.set(Math.cos(a) * 2.65, Math.sin(a) * 2.65, 0);
    pylon.rotation.z = a + Math.PI / 2;
    portalGroup.add(pylon);
  }

  group.add(portalGroup);

  const portalPin = new THREE.Object3D();
  portalPin.position.set(0, -2.95, 0);
  group.add(portalPin);
  labelAnchors.push({
    id: 'portal:signal-core',
    kind: 'portal',
    worldIndex: 3,
    object3D: portalPin,
    priority: 88,
  });

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 3.65, 0);

  const beaconCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.0,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1,
    })
  );
  beaconCrystal.scale.set(0.85, 1.4, 0.85);
  beaconGroup.add(beaconCrystal);

  const beaconGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x34d399,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  beaconGlow.scale.set(2.1, 2.1, 1);
  beaconGroup.add(beaconGlow);

  const beaconPin = new THREE.Object3D();
  beaconPin.position.set(0, 0.68, 0);
  beaconGroup.add(beaconPin);
  labelAnchors.push({
    id: 'beacon:open-roles',
    kind: 'beacon',
    worldIndex: 3,
    object3D: beaconPin,
    priority: 100,
  });

  const beaconHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  beaconHit.layers.set(INTERACTIVE_LAYER);
  beaconHit.userData.payload = { kind: 'beacon' } satisfies SelectablePayload;
  beaconGroup.add(beaconHit);

  group.add(beaconGroup);

  interface SatRuntime {
    data: SignalNode;
    satGroup: THREE.Group;
    angle: number;
    speed: number;
    speedFactor: number;
  }

  const satellites: SatRuntime[] = [];

  SIGNAL_NODES.forEach((node, idx) => {
    const orbitRadius = 4.5 + (idx % 2) * 0.9;
    const pivot = new THREE.Group();
    pivot.rotation.x = ((idx % 3) - 1) * 0.24;
    pivot.rotation.z = (((idx + 1) % 3) - 1) * 0.18;

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius));
    }
    pivot.add(
      new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: node.color,
          transparent: true,
          opacity: 0.22,
        })
      )
    );

    const satGroup = new THREE.Group();
    const initialAngle = (idx / SIGNAL_NODES.length) * Math.PI * 2;
    satGroup.position.set(
      Math.cos(initialAngle) * orbitRadius,
      0,
      Math.sin(initialAngle) * orbitRadius
    );

    satGroup.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.85,
          roughness: 0.25,
        })
      )
    );

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: node.color,
      emissiveIntensity: 0.35,
      metalness: 0.7,
      roughness: 0.2,
    });
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 0.24), wingMat);
    leftWing.position.x = -0.45;
    satGroup.add(leftWing);

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 0.24), wingMat);
    rightWing.position.x = 0.45;
    satGroup.add(rightWing);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 16),
      new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 1.0,
      })
    );
    orb.position.y = 0.25;
    satGroup.add(orb);

    const satGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: node.color,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    satGlow.scale.set(1.15, 1.15, 1);
    satGroup.add(satGlow);

    const satPin = new THREE.Object3D();
    satPin.position.set(0, 0.54, 0);
    satGroup.add(satPin);
    labelAnchors.push({
      id: `signal:${node.id}`,
      kind: 'signal',
      worldIndex: 3,
      object3D: satPin,
      priority: 96,
    });

    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.layers.set(INTERACTIVE_LAYER);
    hitProxy.userData.payload = { kind: 'signal', data: node } satisfies SelectablePayload;
    hitProxy.userData.signalId = node.id;
    satGroup.add(hitProxy);

    pivot.add(satGroup);
    group.add(pivot);

    satellites.push({
      data: node,
      satGroup,
      angle: initialAngle,
      speed: 0.22 + idx * 0.025,
      speedFactor: 1,
    });
  });

  return {
    group,
    labelAnchors,
    update: (elapsed, delta, hoveredSignalId, reducedMotion) => {
      if (!reducedMotion) {
        ringMid.rotation.z += delta * 0.3;
        ringInner.rotation.z -= delta * 0.45;
        vortexPlane.rotation.z += delta * 0.2;
        beaconCrystal.rotation.y += delta * 0.7;
        beaconGroup.position.y = 3.65 + Math.sin(elapsed * 1.6) * 0.12;
      }

      for (const sat of satellites) {
        const isHovered = hoveredSignalId === sat.data.id;
        const targetFactor = reducedMotion ? 0 : isHovered ? 0.06 : 1;
        sat.speedFactor = THREE.MathUtils.damp(sat.speedFactor, targetFactor, 8, delta);
        sat.angle += delta * sat.speed * sat.speedFactor;

        const r = Math.hypot(sat.satGroup.position.x, sat.satGroup.position.z);
        sat.satGroup.position.set(Math.cos(sat.angle) * r, 0, Math.sin(sat.angle) * r);
        sat.satGroup.rotation.y = -sat.angle;
      }
    },
  };
}

export function buildCosmicPathway(): THREE.Group {
  const group = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    WORLD_COORDS.origin,
    WORLD_COORDS.galaxy,
    WORLD_COORDS.projects,
    WORLD_COORDS.signal,
  ]);

  const points = curve.getPoints(240);
  const pathGeo = new THREE.BufferGeometry().setFromPoints(points);
  const pathMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
  });
  group.add(new THREE.Line(pathGeo, pathMat));

  // Subtle stardust breadcrumbs along the inter-world flight path
  const crumbCount = 320;
  const crumbPos = new Float32Array(crumbCount * 3);
  const _pt = new THREE.Vector3();
  for (let i = 0; i < crumbCount; i++) {
    const t = i / crumbCount;
    curve.getPointAt(t, _pt);
    crumbPos[i * 3] = _pt.x + (Math.random() - 0.5) * 4.5;
    crumbPos[i * 3 + 1] = _pt.y + (Math.random() - 0.5) * 3.0;
    crumbPos[i * 3 + 2] = _pt.z + (Math.random() - 0.5) * 4.5;
  }
  const crumbGeo = new THREE.BufferGeometry();
  crumbGeo.setAttribute('position', new THREE.BufferAttribute(crumbPos, 3));
  const crumbMat = new THREE.PointsMaterial({
    size: 0.11,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(crumbGeo, crumbMat));

  return group;
}

export interface HyperspaceFieldHandle {
  ambientStars: THREE.Points;
  streakGroup: THREE.Group;
  update: (
    camera: THREE.Camera,
    delta: number,
    warpIntensity: number,
    reducedMotion: boolean
  ) => void;
}

export function buildHyperspaceField(): HyperspaceFieldHandle {
  // Deep-space starfield spanning the entire 4-world flight corridor
  const starCount = 2400;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#e0f2fe'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#c7d2fe'),
    new THREE.Color('#fef3c7'),
  ];

  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 140;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 90;
    starPos[i * 3 + 2] = 40 - Math.random() * 190;

    const c = palette[i % palette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starsMat = new THREE.PointsMaterial({
    size: 0.22,
    vertexColors: true,
    transparent: true,
    opacity: 0.84,
    sizeAttenuation: true,
  });
  const ambientStars = new THREE.Points(starsGeo, starsMat);

  // Camera-locked hyperspace streaks oriented along camera view direction
  const streakGroup = new THREE.Group();
  const streakCount = 220;
  const streakData: { x: number; y: number; z: number; speed: number }[] = [];
  const streakPositions = new Float32Array(streakCount * 6);

  for (let i = 0; i < streakCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 2.0 + Math.random() * 14;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    const z = -Math.random() * 44;
    streakData.push({ x, y, z, speed: 24 + Math.random() * 28 });

    streakPositions[i * 6] = x;
    streakPositions[i * 6 + 1] = y;
    streakPositions[i * 6 + 2] = z;
    streakPositions[i * 6 + 3] = x;
    streakPositions[i * 6 + 4] = y;
    streakPositions[i * 6 + 5] = z - 0.2;
  }

  const streakGeo = new THREE.BufferGeometry();
  const streakAttr = new THREE.BufferAttribute(streakPositions, 3);
  streakGeo.setAttribute('position', streakAttr);

  const streakMat = new THREE.LineBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakLines = new THREE.LineSegments(streakGeo, streakMat);
  streakLines.frustumCulled = false;
  streakGroup.add(streakLines);

  return {
    ambientStars,
    streakGroup,
    update: (camera, delta, warpIntensity, reducedMotion) => {
      if (reducedMotion || warpIntensity < 0.03) {
        streakLines.visible = false;
        streakMat.opacity = 0;
        return;
      }

      streakGroup.position.copy(camera.position);
      streakGroup.quaternion.copy(camera.quaternion);

      streakLines.visible = true;
      streakMat.opacity = Math.min(0.92, warpIntensity * 1.1);
      const streakLength = 0.7 + warpIntensity * 9.5;

      for (let i = 0; i < streakCount; i++) {
        const s = streakData[i];
        s.z += delta * s.speed * (0.5 + warpIntensity * 2.4);
        if (s.z > 2) s.z = -44;

        streakPositions[i * 6] = s.x;
        streakPositions[i * 6 + 1] = s.y;
        streakPositions[i * 6 + 2] = s.z;
        streakPositions[i * 6 + 3] = s.x;
        streakPositions[i * 6 + 4] = s.y;
        streakPositions[i * 6 + 5] = s.z - streakLength;
      }

      streakAttr.needsUpdate = true;
    },
  };
}
