import * as THREE from 'three';

export function createGlowTexture(colorHex = '#38bdf8'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const color = new THREE.Color(colorHex);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);

    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, `rgba(255, 255, 255, 1)`);
    grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.85)`);
    grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.24)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createPlanetTexture(
  primaryHex: string,
  secondaryHex: string,
  isForming = false
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const c1 = new THREE.Color(primaryHex);
    const c2 = new THREE.Color(secondaryHex);

    if (isForming) {
      // Dark rocky crust with glowing molten fissures
      ctx.fillStyle = '#18141c';
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 48; i++) {
        const y = (i / 48) * height;
        ctx.strokeStyle =
          i % 3 === 0 ? 'rgba(249, 115, 22, 0.85)' : 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.5 + (i % 4);
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= width; x += 24) {
          const offset = Math.sin(x * 0.03 + i * 1.7) * 10;
          ctx.lineTo(x, y + offset);
        }
        ctx.stroke();
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `#${c2.getHexString()}`);
      grad.addColorStop(0.28, `#${c1.getHexString()}`);
      grad.addColorStop(0.52, `#${c2.clone().lerp(c1, 0.45).getHexString()}`);
      grad.addColorStop(0.75, `#${c1.getHexString()}`);
      grad.addColorStop(1, `#${c2.getHexString()}`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric cloud bands
      for (let i = 0; i < 22; i++) {
        const y = (i / 22) * height;
        const h = 4 + (i % 5) * 3;
        ctx.fillStyle =
          i % 2 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(5, 8, 20, 0.14)';
        ctx.fillRect(0, y, width, h);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function createRingTexture(colorHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const color = new THREE.Color(colorHex);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);

    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
    grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.55)`);
    grad.addColorStop(0.36, `rgba(226, 232, 240, 0.25)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.72)`);
    grad.addColorStop(0.78, `rgba(${r}, ${g}, ${b}, 0.3)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createPortalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size / 2);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
    grad.addColorStop(0.24, 'rgba(56, 189, 248, 0.75)');
    grad.addColorStop(0.55, 'rgba(99, 102, 241, 0.34)');
    grad.addColorStop(0.85, 'rgba(15, 23, 42, 0.08)');
    grad.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric resonance rings
    for (let r = 24; r < 118; r += 16) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Coarse mathematical continent mask for the procedural dot-matrix globe.
 * Produces recognizable illuminated continents without external texture dependencies.
 */
export function isApproximateLand(lat: number, lon: number): boolean {
  // North America
  if (lat > 14 && lat < 71 && lon > -165 && lon < -54) {
    if (lat < 28 && lon > -90) return false; // Gulf / Atlantic cutout
    if (lat > 52 && lon < -130) return true;
    if (lat >= 24 && lat <= 55 && lon >= -126 && lon <= -64) return true;
    if (lat >= 14 && lat < 24 && lon >= -106 && lon <= -83) return true;
  }
  // South America
  if (lat > -55 && lat < 12 && lon > -81 && lon < -35) {
    if (lat < -20 && lon < -70) return true;
    if (lat >= -20 && lon >= -78 && lon <= -36) return true;
    if (lat < -20 && lon >= -70 && lon <= -48) return true;
  }
  // Europe (including Ireland / UK)
  if (lat > 36 && lat < 71 && lon > -11 && lon < 40) {
    if (lat > 50 && lat < 56 && lon > -11 && lon < 2) return true; // Ireland/UK
    if (lat > 37 && lat < 65 && lon >= -9 && lon <= 38) return true;
  }
  // Africa
  if (lat > -35 && lat < 36 && lon > -18 && lon < 51) {
    if (lat < 5 && lon < 9) return false; // Gulf of Guinea
    if (lat < 0 && lon > 41) return false;
    return true;
  }
  // Asia & India
  if (lat > 7 && lat < 74 && lon >= 40 && lon <= 145) {
    if (lat < 24 && lon > 88 && lon < 98) return false; // Bay of Bengal
    if (lat < 24 && lon > 58 && lon < 71) return false; // Arabian Sea
    return true;
  }
  // SE Asia / Indonesia hints
  if (lat > -9 && lat < 18 && lon >= 97 && lon <= 128) return true;
  // Australia
  if (lat > -39 && lat < -11 && lon > 113 && lon < 154) return true;
  // Greenland
  if (lat > 60 && lat < 82 && lon > -54 && lon < -18) return true;

  return false;
}
