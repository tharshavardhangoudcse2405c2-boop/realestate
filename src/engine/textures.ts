import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  travertine: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  glassFacade: THREE.CanvasTexture;
  glassEmissive: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  concreteRaw: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, maxAnisotropy: number, isSrgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isSrgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Asphalt road with Indian double-yellow / white lane markings
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#252930';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 32 + Math.floor(Math.random() * 24);
    rCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rCtx.fillRect(x, y, 2, 2);
  }
  // Shoulder edge lines
  rCtx.fillStyle = '#cbd5e1';
  rCtx.fillRect(14, 0, 6, 512);
  rCtx.fillRect(492, 0, 6, 512);
  // Center dashed divider
  rCtx.fillStyle = '#f59e0b';
  for (let y = 16; y < 512; y += 64) {
    rCtx.fillRect(253, y, 6, 36);
  }
  const asphalt = finalizeTexture(roadCanvas, 1, 1, maxAnisotropy);

  // 2. Granite / Interlocking Paver Sidewalk
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swCtx = swCanvas.getContext('2d')!;
  swCtx.fillStyle = '#646b75';
  swCtx.fillRect(0, 0, 256, 256);
  swCtx.strokeStyle = '#474d56';
  swCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = 92 + Math.floor(Math.random() * 18);
      swCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      swCtx.fillRect(x + 1, y + 1, 30, 30);
      swCtx.strokeRect(x, y, 32, 32);
    }
  }
  const sidewalk = finalizeTexture(swCanvas, 2, 2, maxAnisotropy);

  // 3. Travertine architectural stone cladding
  const travCanvas = document.createElement('canvas');
  travCanvas.width = 512;
  travCanvas.height = 512;
  const tCtx = travCanvas.getContext('2d')!;
  tCtx.fillStyle = '#d4c3a9';
  tCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 128) {
      const r = 205 + Math.floor(Math.random() * 16);
      const g = 188 + Math.floor(Math.random() * 15);
      const b = 160 + Math.floor(Math.random() * 14);
      tCtx.fillStyle = `rgb(${r},${g},${b})`;
      tCtx.fillRect(x + 2, y + 2, 124, 60);
      // Subtle horizontal travertine veins
      tCtx.fillStyle = 'rgba(130, 110, 86, 0.14)';
      tCtx.fillRect(x + 6, y + 22, 112, 3);
      tCtx.fillRect(x + 14, y + 44, 96, 2);
    }
  }
  const travertine = finalizeTexture(travCanvas, 2, 2, maxAnisotropy);

  // 4. Exposed Terracotta Indian Brick
  const brkCanvas = document.createElement('canvas');
  brkCanvas.width = 256;
  brkCanvas.height = 256;
  const bCtx = brkCanvas.getContext('2d')!;
  bCtx.fillStyle = '#9ca3af';
  bCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 8; col++) {
      const rr = 148 + Math.floor(Math.random() * 34);
      const gg = 72 + Math.floor(Math.random() * 20);
      const bb = 54 + Math.floor(Math.random() * 16);
      bCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      bCtx.fillRect(col * 32 + offset + 2, row * 16 + 2, 29, 13);
    }
  }
  const brick = finalizeTexture(brkCanvas, 3, 3, maxAnisotropy);

  // 5. Glass Curtain Wall + Mullions + Interior Depth
  const glCanvas = document.createElement('canvas');
  glCanvas.width = 512;
  glCanvas.height = 512;
  const gCtx = glCanvas.getContext('2d')!;
  gCtx.fillStyle = '#1e293b';
  gCtx.fillRect(0, 0, 512, 512);

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 512;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * 64;
      const y = row * 64;
      const lit = (row * 7 + col * 13) % 5 !== 0;
      const grad = gCtx.createLinearGradient(x, y, x + 64, y + 64);
      grad.addColorStop(0, '#385775');
      grad.addColorStop(0.5, '#5984a8');
      grad.addColorStop(1, '#233b52');
      gCtx.fillStyle = grad;
      gCtx.fillRect(x + 4, y + 4, 56, 52);

      // Spandrel horizontal band
      gCtx.fillStyle = '#0f172a';
      gCtx.fillRect(x, y + 54, 64, 10);
      // Vertical aluminum mullion
      gCtx.fillStyle = '#475569';
      gCtx.fillRect(x, y, 4, 64);

      if (lit) {
        const warm = (row + col) % 3 === 0 ? '#fde68a' : '#fef3c7';
        eCtx.fillStyle = warm;
        eCtx.fillRect(x + 6, y + 8, 52, 42);
      }
    }
  }
  const glassFacade = finalizeTexture(glCanvas, 2, 3, maxAnisotropy);
  const glassEmissive = finalizeTexture(emCanvas, 2, 3, maxAnisotropy);

  // 6. Lush urban park grass
  const grCanvas = document.createElement('canvas');
  grCanvas.width = 256;
  grCanvas.height = 256;
  const grCtx = grCanvas.getContext('2d')!;
  grCtx.fillStyle = '#2d4f2e';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    grCtx.fillStyle = Math.random() > 0.5 ? '#3b6438' : '#244225';
    grCtx.fillRect(x, y, 2, 3);
  }
  const grass = finalizeTexture(grCanvas, 6, 6, maxAnisotropy);

  // 7. Polished Italian Marble (Interiors & Plazas)
  const mbCanvas = document.createElement('canvas');
  mbCanvas.width = 512;
  mbCanvas.height = 512;
  const mCtx = mbCanvas.getContext('2d')!;
  mCtx.fillStyle = '#ebe6dc';
  mCtx.fillRect(0, 0, 512, 512);
  mCtx.strokeStyle = 'rgba(148, 138, 122, 0.25)';
  mCtx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    mCtx.beginPath();
    mCtx.moveTo(Math.random() * 512, 0);
    mCtx.bezierCurveTo(
      Math.random() * 512,
      170,
      Math.random() * 512,
      340,
      Math.random() * 512,
      512
    );
    mCtx.stroke();
  }
  for (let x = 0; x < 512; x += 128) {
    mCtx.strokeStyle = 'rgba(100,95,88,0.25)';
    mCtx.strokeRect(x, 0, 128, 512);
    mCtx.strokeRect(0, x, 512, 128);
  }
  const marble = finalizeTexture(mbCanvas, 3, 3, maxAnisotropy);

  // 8. Raw RCC Concrete (Construction sites & viaducts)
  const ccCanvas = document.createElement('canvas');
  ccCanvas.width = 256;
  ccCanvas.height = 256;
  const cCtx = ccCanvas.getContext('2d')!;
  cCtx.fillStyle = '#8b9096';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const shade = 120 + Math.floor(Math.random() * 34);
    cCtx.fillStyle = `rgb(${shade},${shade},${shade + 2})`;
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const concreteRaw = finalizeTexture(ccCanvas, 2, 2, maxAnisotropy);

  return {
    asphalt,
    sidewalk,
    travertine,
    brick,
    glassFacade,
    glassEmissive,
    grass,
    marble,
    concreteRaw,
    dispose: () => {
      asphalt.dispose();
      sidewalk.dispose();
      travertine.dispose();
      brick.dispose();
      glassFacade.dispose();
      glassEmissive.dispose();
      grass.dispose();
      marble.dispose();
      concreteRaw.dispose();
    },
  };
}
