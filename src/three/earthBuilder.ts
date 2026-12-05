import * as THREE from 'three';
import { geoContains, geoEquirectangular, geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import * as topojson from 'topojson-client';
import worldAtlas from 'world-atlas/countries-50m.json';

export interface CountryFeatureProps {
  name?: string;
}

export type CountryFeature = Feature<Geometry, CountryFeatureProps>;

interface EarthTexturesResult {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudsMap: THREE.CanvasTexture;
  countries: CountryFeature[];
  landGeo: FeatureCollection | Feature;
}

// Fast deterministic 2D value noise + fBm for natural mountain ridges, deserts, and clouds
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function mountainElevationAt(lat: number, lon: number): number {
  let peak = 0;
  // Himalayas & Tibetan Plateau
  if (lat > 25 && lat < 42 && lon > 68 && lon < 104) {
    const d = Math.hypot((lat - 32) * 1.4, (lon - 86) * 0.7);
    peak = Math.max(peak, Math.max(0, 1 - d / 16));
  }
  // Andes
  if (lat > -52 && lat < 10 && lon > -78 && lon < -64) {
    const targetLon = -70 - Math.max(0, (lat + 20) * 0.12);
    const d = Math.abs(lon - targetLon);
    peak = Math.max(peak, Math.max(0, 1 - d / 5.5) * 0.9);
  }
  // Rockies & Cascades
  if (lat > 30 && lat < 62 && lon > -126 && lon < -104) {
    const d = Math.abs(lon + 114 - (lat - 40) * 0.28);
    peak = Math.max(peak, Math.max(0, 1 - d / 7) * 0.8);
  }
  // European Alps
  if (lat > 43 && lat < 48.5 && lon > 5 && lon < 16) {
    const d = Math.hypot((lat - 46.2) * 2, lon - 10.5);
    peak = Math.max(peak, Math.max(0, 1 - d / 6.5) * 0.75);
  }
  // East African Highlands
  if (lat > -8 && lat < 15 && lon > 30 && lon < 43) {
    const d = Math.hypot(lat - 7, lon - 38);
    peak = Math.max(peak, Math.max(0, 1 - d / 11) * 0.65);
  }
  return peak;
}

function desertWeightAt(lat: number, lon: number): number {
  let w = 0;
  // Sahara & Sahel
  if (lat > 13 && lat < 33 && lon > -17 && lon < 37) {
    w = Math.max(w, 0.95);
  }
  // Arabian Desert
  if (lat > 13 && lat < 32 && lon >= 36 && lon < 60) {
    w = Math.max(w, 0.95);
  }
  // Central Asian & Gobi Steppe
  if (lat > 36 && lat < 48 && lon > 55 && lon < 110) {
    w = Math.max(w, 0.72);
  }
  // Australian Outback
  if (lat > -31 && lat < -17 && lon > 116 && lon < 143) {
    w = Math.max(w, 0.85);
  }
  // American Southwest & Northern Mexico
  if (lat > 22 && lat < 39 && lon > -118 && lon < -102) {
    w = Math.max(w, 0.75);
  }
  return w;
}

export function buildEarthTextures(maxAnisotropy: number): EarthTexturesResult {
  const topology = worldAtlas as unknown as Parameters<typeof topojson.feature>[0] & {
    objects: {
      countries: Parameters<typeof topojson.feature>[1];
      land: Parameters<typeof topojson.feature>[1];
    };
  };

  const countriesCollection = topojson.feature(
    topology,
    topology.objects.countries
  ) as unknown as FeatureCollection<Geometry, CountryFeatureProps>;

  const landGeo = topojson.feature(
    topology,
    topology.objects.land
  ) as unknown as FeatureCollection;

  // Raster grid dimensions for biome synthesis (fast startup), then composited onto 2048x1024 crisp border canvas
  const simW = 1024;
  const simH = 512;
  const texW = 2048;
  const texH = 1024;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = simW;
  maskCanvas.height = simH;
  const maskCtx = maskCanvas.getContext('2d')!;

  const simProj = geoEquirectangular().fitSize([simW, simH], { type: 'Sphere' });
  const simPath = geoPath(simProj, maskCtx);

  // Soft ocean continental shelf mask using shadowBlur
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, simW, simH);
  maskCtx.save();
  maskCtx.shadowColor = '#666666';
  maskCtx.shadowBlur = 14;
  maskCtx.fillStyle = '#ffffff';
  maskCtx.beginPath();
  simPath(landGeo);
  maskCtx.fill();
  maskCtx.restore();

  const maskData = maskCtx.getImageData(0, 0, simW, simH).data;

  // Synthesize biome albedo, topographic bump, and ocean/land roughness at 1024x512
  const simAlbedoCanvas = document.createElement('canvas');
  simAlbedoCanvas.width = simW;
  simAlbedoCanvas.height = simH;
  const simAlbedoCtx = simAlbedoCanvas.getContext('2d')!;
  const albedoImg = simAlbedoCtx.createImageData(simW, simH);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = simW;
  bumpCanvas.height = simH;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(simW, simH);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = simW;
  roughCanvas.height = simH;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(simW, simH);

  for (let y = 0; y < simH; y++) {
    const lat = 90 - (y / simH) * 180;
    const absLat = Math.abs(lat);

    for (let x = 0; x < simW; x++) {
      const idx = (y * simW + x) * 4;
      const lon = (x / simW) * 360 - 180;

      const maskVal = maskData[idx]; // 255 = solid land, 1..254 = coastal shelf, 0 = deep ocean
      const n1 = fbm(x * 0.028, y * 0.028, 4);
      const n2 = fbm(x * 0.08 + 13.7, y * 0.08 + 7.1, 3);

      let r = 0;
      let g = 0;
      let b = 0;
      let bumpVal = 12;
      let roughVal = 58; // Glossy ocean surface (~0.22 roughness)

      if (maskVal > 210) {
        // Land biomes
        const mtn = mountainElevationAt(lat, lon);
        const desert = desertWeightAt(lat, lon);
        const elevation = Math.min(1, n1 * 0.45 + mtn * 0.82 + n2 * 0.18);

        if (absLat > 68 + n1 * 8) {
          // Polar ice caps & Greenland
          r = 228 + n2 * 24;
          g = 236 + n2 * 18;
          b = 246 + n2 * 9;
          bumpVal = 90 + elevation * 80;
          roughVal = 185;
        } else if (elevation > 0.78) {
          // Alpine snow peaks
          r = 212 + n2 * 35;
          g = 220 + n2 * 30;
          b = 230 + n2 * 22;
          bumpVal = 200 + elevation * 55;
          roughVal = 205;
        } else if (elevation > 0.62) {
          // Rocky mountain ridges
          r = 92 + n2 * 28;
          g = 98 + n2 * 26;
          b = 104 + n2 * 24;
          bumpVal = 155 + elevation * 75;
          roughVal = 225;
        } else if (desert > 0.4 && n1 > 0.22) {
          // Deserts & arid plateaus
          const sand = desert * (0.75 + n2 * 0.35);
          r = 148 + sand * 46;
          g = 122 + sand * 34;
          b = 76 + sand * 20;
          bumpVal = 52 + elevation * 75;
          roughVal = 230;
        } else if (absLat < 18) {
          // Tropical rainforest & equatorial savannas
          r = 22 + n2 * 22;
          g = 76 + n1 * 34;
          b = 42 + n2 * 18;
          bumpVal = 45 + elevation * 65;
          roughVal = 215;
        } else if (absLat < 50) {
          // Temperate forests, plains & grasslands
          r = 38 + n1 * 36;
          g = 86 + n2 * 38;
          b = 48 + n1 * 20;
          bumpVal = 48 + elevation * 75;
          roughVal = 210;
        } else {
          // Boreal taiga & northern tundra
          r = 36 + n2 * 24;
          g = 68 + n1 * 28;
          b = 50 + n2 * 20;
          bumpVal = 50 + elevation * 65;
          roughVal = 215;
        }
      } else {
        // Oceans with continental shelf turquoise bathymetry
        const shelf = maskVal / 210;
        const abyssalNoise = n1 * 0.5 + n2 * 0.5;
        if (absLat > 78 + n1 * 7) {
          // Sea ice pack around poles
          r = 195 + n2 * 35;
          g = 215 + n2 * 28;
          b = 234 + n2 * 18;
          roughVal = 160;
        } else {
          r = 7 + shelf * 20 + abyssalNoise * 5;
          g = 24 + shelf * 66 + abyssalNoise * 10;
          b = 58 + shelf * 88 + abyssalNoise * 16;
          bumpVal = 8 + shelf * 14;
          roughVal = 52 + shelf * 20;
        }
      }

      albedoImg.data[idx] = Math.min(255, Math.max(0, r));
      albedoImg.data[idx + 1] = Math.min(255, Math.max(0, g));
      albedoImg.data[idx + 2] = Math.min(255, Math.max(0, b));
      albedoImg.data[idx + 3] = 255;

      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;

      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  simAlbedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Upscale biome base cleanly to 2048x1024 and draw razor-sharp country boundaries & coastlines
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = texW;
  albedoCanvas.height = texH;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  albedoCtx.imageSmoothingEnabled = true;
  albedoCtx.imageSmoothingQuality = 'high';
  albedoCtx.drawImage(simAlbedoCanvas, 0, 0, texW, texH);

  const texProj = geoEquirectangular().fitSize([texW, texH], { type: 'Sphere' });
  const texPath = geoPath(texProj, albedoCtx);

  // Crisp country borders
  albedoCtx.strokeStyle = 'rgba(219, 234, 254, 0.38)';
  albedoCtx.lineWidth = 1.05;
  albedoCtx.beginPath();
  texPath(countriesCollection);
  albedoCtx.stroke();

  // Subtle brighter coastline edge definition
  albedoCtx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
  albedoCtx.lineWidth = 1.1;
  albedoCtx.beginPath();
  texPath(landGeo);
  albedoCtx.stroke();

  // Procedural cloud cover texture (swirling atmospheric trade-wind bands)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = simW;
  cloudCanvas.height = simH;
  const cloudCtx = cloudCanvas.getContext('2d')!;
  const cloudImg = cloudCtx.createImageData(simW, simH);

  for (let y = 0; y < simH; y++) {
    const lat = 90 - (y / simH) * 180;
    const bandBias = Math.sin((lat * Math.PI) / 45) * 0.08;
    for (let x = 0; x < simW; x++) {
      const idx = (y * simW + x) * 4;
      const swirl = fbm(x * 0.018 + Math.sin(y * 0.04) * 1.4, y * 0.032, 4) + bandBias;
      const alpha = swirl > 0.54 ? Math.min(205, (swirl - 0.54) * 520) : 0;
      cloudImg.data[idx] = 240;
      cloudImg.data[idx + 1] = 248;
      cloudImg.data[idx + 2] = 255;
      cloudImg.data[idx + 3] = alpha;
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = maxAnisotropy;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const cloudsMap = new THREE.CanvasTexture(cloudCanvas);
  cloudsMap.colorSpace = THREE.SRGBColorSpace;
  cloudsMap.anisotropy = maxAnisotropy;
  cloudsMap.needsUpdate = true;

  return {
    albedoMap,
    bumpMap,
    roughnessMap,
    cloudsMap,
    countries: countriesCollection.features,
    landGeo,
  };
}

/**
 * Builds 3D spherical LineSegments for all country borders so borders stay razor-sharp at close zoom.
 */
export function buildCountryBordersMesh(
  countries: CountryFeature[],
  radius: number
): THREE.LineSegments {
  const positions: number[] = [];

  const pushRing = (ring: number[][]) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const [lon1, lat1] = ring[i];
      const [lon2, lat2] = ring[i + 1];
      const p1 = toSphereVec(lat1, lon1, radius);
      const p2 = toSphereVec(lat2, lon2, radius);
      positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  };

  for (const country of countries) {
    const geom = country.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      geom.coordinates.forEach(pushRing);
    } else if (geom.type === 'MultiPolygon') {
      geom.coordinates.forEach((poly) => poly.forEach(pushRing));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.24,
  });
  return new THREE.LineSegments(geo, mat);
}

export function buildAtmosphereHalo(radius: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 64, 64);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color('#38bdf8') },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float intensity = pow(0.66 - dot(vNormal, viewDir), 3.2);
        gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 0.85));
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

export function findCountryAtLatLon(
  countries: CountryFeature[],
  lat: number,
  lon: number
): string | null {
  const pt: [number, number] = [lon, lat];
  for (const country of countries) {
    if (country.geometry && geoContains(country, pt)) {
      return country.properties?.name || null;
    }
  }
  return null;
}

function toSphereVec(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}
