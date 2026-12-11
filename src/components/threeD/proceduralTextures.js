import * as THREE from 'three';

function makeTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSoilTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#4A3423';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? '#5C422E' : '#3C2A1B';
        ctx.fillRect(0, y, s, 9);
      }
      for (let i = 0; i < 650; i += 1) {
        const x = (i * 73) % s;
        const y = (i * 137) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 106, 74, 0.35)' : 'rgba(28, 18, 10, 0.35)';
        ctx.fillRect(x, y, 3, 2);
      }
    },
    3,
    2
  );
}

export function createGrassTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#4F8052';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i += 1) {
        const x = (i * 97) % s;
        const y = (i * 61) % s;
        ctx.fillStyle = i % 3 === 0 ? '#5D915E' : i % 3 === 1 ? '#447247' : '#6A9A67';
        ctx.fillRect(x, y, 3, 5);
      }
    },
    10,
    6
  );
}

export function createRoadTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#4E5350';
      ctx.fillRect(0, 0, s, s);
      // Warm gravel shoulders
      ctx.fillStyle = '#A89474';
      ctx.fillRect(0, 0, s, 26);
      ctx.fillRect(0, s - 26, s, 26);
      for (let i = 0; i < 600; i += 1) {
        const x = (i * 89) % s;
        const y = 26 + ((i * 53) % (s - 52));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.10)';
        ctx.fillRect(x, y, 2, 2);
      }
      // Dashed center road stripe
      ctx.fillStyle = '#EAE0C6';
      for (let x = 10; x < s; x += 64) {
        ctx.fillRect(x, s / 2 - 3, 30, 6);
      }
    },
    9,
    1
  );
}

export function createWoodCrateTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#BC915B';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? '#AC804B' : '#C99F6A';
        ctx.fillRect(0, y, s, 26);
        ctx.fillStyle = '#6A4A26';
        ctx.fillRect(0, y + 26, s, 6);
      }
      for (let i = 0; i < 180; i += 1) {
        ctx.fillStyle = 'rgba(84, 54, 24, 0.14)';
        ctx.fillRect((i * 47) % s, (i * 29) % s, 28, 1);
      }
    },
    1,
    1
  );
}

export function createTerracottaTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#B45B3E';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 24) {
        ctx.fillStyle = y % 48 === 0 ? '#A14A2F' : '#C4684B';
        ctx.fillRect(0, y, s, 20);
        ctx.fillStyle = 'rgba(65, 25, 14, 0.35)';
        ctx.fillRect(0, y + 20, s, 4);
      }
    },
    3,
    2
  );
}

export function createPlasterTexture() {
  return makeTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#F3ECE0';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(198,155,86,0.08)' : 'rgba(15,31,24,0.04)';
        ctx.fillRect((i * 71) % s, (i * 113) % s, 4, 4);
      }
    },
    2,
    2
  );
}
