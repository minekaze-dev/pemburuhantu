import * as THREE from 'three';
import { ALIEN_SPECIES } from '../storage/SaveManager';
import type { AlienAIState, AlienType } from '../types/game';

export interface AlienRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  extraParts: THREE.Object3D[];
  glowMaterials: THREE.MeshStandardMaterial[];
  hitbox: THREE.Mesh;
  type: AlienType;
  baseYOffset: number;
}

let cachedShadowTexture: THREE.CanvasTexture | null = null;
const cachedTextures: Partial<Record<string, THREE.CanvasTexture>> = {};

function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTexture) return cachedShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.3)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedShadowTexture = tex;
  return tex;
}

function getShroudTexture(): THREE.CanvasTexture {
  if (cachedTextures.shroud) return cachedTextures.shroud;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ddd9cf';
    ctx.fillRect(0, 0, 256, 256);

    // Woven linen cross-hatch + vertical folds
    ctx.strokeStyle = 'rgba(90, 82, 70, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    for (let x = 0; x < 256; x += 18) {
      const grad = ctx.createLinearGradient(x, 0, x + 18, 0);
      grad.addColorStop(0, 'rgba(40, 34, 28, 0.18)');
      grad.addColorStop(0.5, 'rgba(255, 252, 245, 0.15)');
      grad.addColorStop(1, 'rgba(40, 34, 28, 0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 18, 256);
    }

    // Grave dirt & weathering smudges
    for (let i = 0; i < 42; i++) {
      const rx = (Math.sin(i * 73.1) * 0.5 + 0.5) * 256;
      const ry = (Math.cos(i * 41.7) * 0.5 + 0.5) * 256;
      const rad = 12 + (i % 5) * 8;
      const stain = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      stain.addColorStop(0, 'rgba(58, 46, 33, 0.34)');
      stain.addColorStop(1, 'rgba(58, 46, 33, 0)');
      ctx.fillStyle = stain;
      ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }

    // Extra earth stain at the bottom hem
    const bottomGrad = ctx.createLinearGradient(0, 180, 0, 256);
    bottomGrad.addColorStop(0, 'rgba(46, 36, 26, 0)');
    bottomGrad.addColorStop(1, 'rgba(46, 36, 26, 0.45)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 180, 256, 76);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  cachedTextures.shroud = tex;
  return tex;
}

function getKuntilanakDressTexture(): THREE.CanvasTexture {
  if (cachedTextures.kunti) return cachedTextures.kunti;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#eef4f8');
    base.addColorStop(0.65, '#cfd9e2');
    base.addColorStop(1, '#685b57');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    // Draped gown pleats
    for (let x = 0; x < 256; x += 14) {
      const pleat = ctx.createLinearGradient(x, 0, x + 14, 0);
      pleat.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
      pleat.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
      pleat.addColorStop(1, 'rgba(15, 23, 42, 0.22)');
      ctx.fillStyle = pleat;
      ctx.fillRect(x, 0, 14, 256);
    }

    // Subtle dark crimson-soil hem smudges
    for (let i = 0; i < 18; i++) {
      const rx = (i / 18) * 256;
      const rad = 18 + (i % 4) * 7;
      const g = ctx.createRadialGradient(rx, 240, 2, rx, 240, rad);
      g.addColorStop(0, 'rgba(72, 22, 24, 0.42)');
      g.addColorStop(1, 'rgba(72, 22, 24, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rad, 240 - rad, rad * 2, rad * 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTextures.kunti = tex;
  return tex;
}

function getTuyulSkinTexture(): THREE.CanvasTexture {
  if (cachedTextures.tuyul) return cachedTextures.tuyul;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#73b89a';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 24; i++) {
      const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 128;
      const y = (Math.cos(i * 31.7) * 0.5 + 0.5) * 128;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 22);
      g.addColorStop(0, 'rgba(28, 60, 48, 0.25)');
      g.addColorStop(1, 'rgba(28, 60, 48, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 22, y - 22, 44, 44);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTextures.tuyul = tex;
  return tex;
}

function getGenderuwoFurTexture(): THREE.CanvasTexture {
  if (cachedTextures.genderuwo) return cachedTextures.genderuwo;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#23103d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 450; i++) {
      const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 256;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(88, 28, 135, 0.45)' : 'rgba(9, 4, 18, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (i % 5) - 2, y + 12 + (i % 8));
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTextures.genderuwo = tex;
  return tex;
}

function getRatuBatikTexture(): THREE.CanvasTexture {
  if (cachedTextures.ratu) return cachedTextures.ratu;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#1e0814');
    base.addColorStop(0.55, '#3b0a1c');
    base.addColorStop(1, '#14050c');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    // Traditional golden parang/batik trim lines
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 3;
    for (let y = 176; y < 248; y += 16) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const py = y + ((x / 16) % 2 === 0 ? -5 : 5);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTextures.ratu = tex;
  return tex;
}

function makeSilhouetteMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x0b1018,
    roughness: 0.85,
    metalness: 0.1,
    emissive: 0x061018,
    emissiveIntensity: 0.25,
  });
}

function createClawedHand(
  skinMat: THREE.Material,
  clawMat: THREE.Material,
  fingerCount: number,
  fingerLength: number,
  fingerRadius: number,
): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(
    new THREE.SphereGeometry(fingerRadius * 2.1, 8, 8),
    skinMat,
  );
  palm.scale.set(1.1, 0.75, 1.3);
  hand.add(palm);

  for (let i = 0; i < fingerCount; i++) {
    const spread = (i - (fingerCount - 1) / 2) * 0.28;
    const finger = new THREE.Mesh(
      new THREE.ConeGeometry(fingerRadius, fingerLength, 6),
      clawMat,
    );
    finger.rotation.x = Math.PI * 0.62;
    finger.rotation.z = -spread;
    finger.position.set(
      Math.sin(spread) * fingerRadius * 2.2,
      -fingerLength * 0.38,
      fingerLength * 0.35,
    );
    hand.add(finger);
  }
  return hand;
}

export class AlienFactory {
  static create(
    type: AlienType,
    options: { silhouette?: boolean; alienId?: string } = {},
  ): AlienRig {
    const silhouette = options.silhouette ?? false;
    const species = ALIEN_SPECIES[type];
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const headGroup = new THREE.Group();
    const extraParts: THREE.Object3D[] = [];
    const glowMaterials: THREE.MeshStandardMaterial[] = [];

    root.add(bodyGroup);

    const shadowGeo = new THREE.PlaneGeometry(1.05, 1.05);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: silhouette ? 0.3 : 0.62,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.01;
    root.add(shadowDisc);

    let leftArm: THREE.Object3D = new THREE.Group();
    let rightArm: THREE.Object3D = new THREE.Group();
    let leftLeg: THREE.Object3D = new THREE.Group();
    let rightLeg: THREE.Object3D = new THREE.Group();
    let baseYOffset = 0;

    const silMat = silhouette ? makeSilhouetteMaterial() : null;

    if (type === 'ZIPPY') {
      // TUYUL: Bocah gundul berkulit pucat kehijauan, perut agak buncit, mata besar bersinar, bertelanjang dada bercelana pendek
      baseYOffset = 0.38;
      const skinMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          map: getTuyulSkinTexture(),
          color: 0x99f6e4,
          roughness: 0.48,
          metalness: 0.06,
        });
      const darkHollowMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x081410,
          roughness: 0.9,
          metalness: 0.02,
        });
      const clothMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x1e2430,
          roughness: 0.92,
          metalness: 0.03,
        });
      const eyeMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xa3e635,
          emissiveIntensity: 2.1,
          roughness: 0.12,
        });
      const toothMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xfef9c3,
          roughness: 0.3,
          metalness: 0.05,
        });
      if (!silhouette) glowMaterials.push(eyeMat);

      // Hunched gaunt torso with pot-belly silhouette via LatheGeometry
      const torsoProfile = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.135, 0.04),
        new THREE.Vector2(0.15, 0.13),
        new THREE.Vector2(0.115, 0.25),
        new THREE.Vector2(0.125, 0.32),
        new THREE.Vector2(0.06, 0.37),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), skinMat);
      torso.position.set(0, 0.22, 0.02);
      torso.rotation.x = 0.26;
      bodyGroup.add(torso);

      // Tattered shorts
      const shorts = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.16, 0.14, 14),
        clothMat,
      );
      shorts.position.set(0, 0.26, 0);
      bodyGroup.add(shorts);

      // Large shiny bald cranium + brow ridge + sunken dark eye hollows + glowing eyes + grinning teeth
      headGroup.position.set(0, 0.63, 0.1);
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), skinMat);
      cranium.scale.set(1.0, 1.12, 1.06);
      headGroup.add(cranium);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.036, 0.07), skinMat);
      brow.position.set(0, 0.06, 0.155);
      headGroup.add(brow);

      // Pointed ears
      const earGeo = new THREE.ConeGeometry(0.045, 0.13, 7);
      const earL = new THREE.Mesh(earGeo, skinMat);
      earL.position.set(-0.185, 0.01, -0.01);
      earL.rotation.z = 1.2;
      const earR = new THREE.Mesh(earGeo, skinMat);
      earR.position.set(0.185, 0.01, -0.01);
      earR.rotation.z = -1.2;
      headGroup.add(earL, earR);

      // Sunken eye sockets + large glowing yellow-lime eyes + slit pupils
      [-0.07, 0.07].forEach((ex) => {
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), darkHollowMat);
        socket.position.set(ex, 0.012, 0.155);
        socket.scale.set(1.05, 0.9, 0.5);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), eyeMat);
        eye.position.set(ex, 0.012, 0.17);
        eye.scale.set(1.0, 0.85, 0.5);
        const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.015), darkHollowMat);
        pupil.position.set(ex, 0.012, 0.188);
        headGroup.add(socket, eye, pupil);
      });

      // Mischievous grin + tiny fangs
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.04), darkHollowMat);
      mouth.position.set(0, -0.075, 0.155);
      headGroup.add(mouth);
      [-0.038, 0, 0.038].forEach((tx) => {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.026, 4), toothMat);
        tooth.position.set(tx, -0.068, 0.172);
        tooth.rotation.x = Math.PI;
        headGroup.add(tooth);
      });
      bodyGroup.add(headGroup);

      // Eerie floating wisp behind tuyul
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), eyeMat);
      wisp.position.set(0, 0.48, -0.22);
      bodyGroup.add(wisp);
      extraParts.push(wisp);

      // Thin crooked limbs + clawed hands
      const armGeo = new THREE.CapsuleGeometry(0.028, 0.18, 5, 8);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.145, 0.44, 0.06);
      const lArmM = new THREE.Mesh(armGeo, skinMat);
      lArmM.position.y = -0.1;
      const lHand = createClawedHand(skinMat, toothMat, 3, 0.06, 0.01);
      lHand.position.y = -0.21;
      leftArm.add(lArmM, lHand);

      rightArm = new THREE.Group();
      rightArm.position.set(0.145, 0.44, 0.06);
      const rArmM = new THREE.Mesh(armGeo, skinMat);
      rArmM.position.y = -0.1;
      const rHand = createClawedHand(skinMat, toothMat, 3, 0.06, 0.01);
      rHand.position.y = -0.21;
      rightArm.add(rArmM, rHand);

      const legGeo = new THREE.CapsuleGeometry(0.034, 0.19, 5, 8);
      leftLeg = new THREE.Group();
      leftLeg.position.set(-0.08, 0.23, 0);
      const lLegM = new THREE.Mesh(legGeo, skinMat);
      lLegM.position.y = -0.11;
      leftLeg.add(lLegM);

      rightLeg = new THREE.Group();
      rightLeg.position.set(0.08, 0.23, 0);
      const rLegM = new THREE.Mesh(legGeo, skinMat);
      rLegM.position.y = -0.11;
      rightLeg.add(rLegM);

      bodyGroup.add(leftArm, rightArm, leftLeg, rightLeg);
    } else if (type === 'STALKER') {
      // POCONG: Terbungkus kain kafan kusam bernoda tanah, ikatan tali pocong bertingkat, kuncir ikat di puncak kepala, wajah pucat cekung bermata cyan
      baseYOffset = 0.6;
      const shroudMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          map: getShroudTexture(),
          color: 0xe7e5df,
          roughness: 0.92,
          metalness: 0.03,
        });
      const cordMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x3f362d,
          roughness: 0.85,
          metalness: 0.08,
        });
      const corpseFaceMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x26292e,
          roughness: 0.78,
          metalness: 0.06,
        });
      const hollowMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x05070a,
          roughness: 0.95,
          metalness: 0.02,
        });
      const eyeMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x06b6d4,
          emissiveIntensity: 2.3,
          roughness: 0.1,
        });
      if (!silhouette) glowMaterials.push(eyeMat);

      // Continuous human shroud silhouette via LatheGeometry (bound feet -> calves -> waist -> chest -> shoulders)
      const shroudProfile = [
        new THREE.Vector2(0.05, 0.02),
        new THREE.Vector2(0.11, 0.08),
        new THREE.Vector2(0.155, 0.28),
        new THREE.Vector2(0.12, 0.44), // knee tie pinch
        new THREE.Vector2(0.18, 0.62),
        new THREE.Vector2(0.145, 0.78), // waist tie pinch
        new THREE.Vector2(0.21, 0.95), // chest/bound elbows
        new THREE.Vector2(0.16, 1.07), // neck tie pinch
      ];
      const shroudBody = new THREE.Mesh(new THREE.LatheGeometry(shroudProfile, 18), shroudMat);
      shroudBody.scale.set(1.06, 1, 0.84);
      bodyGroup.add(shroudBody);

      // Binding ropes + knot protrusions at ankles, knees, waist, neck
      [
        { y: 0.13, r: 0.115 },
        { y: 0.44, r: 0.125 },
        { y: 0.78, r: 0.15 },
        { y: 1.07, r: 0.155 },
      ].forEach(({ y, r }) => {
        const rope = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 8, 22), cordMat);
        rope.rotation.x = Math.PI / 2;
        rope.scale.set(1.05, 0.84, 1);
        rope.position.y = y;
        const knotTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), cordMat);
        knotTip.position.set(0, y, r * 0.9);
        bodyGroup.add(rope, knotTip);
      });

      // Shroud head + framed hood opening + corpse face + hollow eyes + cotton nose plugs + iconic top knot
      headGroup.position.set(0, 1.22, 0);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 16), shroudMat);
      hood.scale.set(0.95, 1.18, 0.98);
      headGroup.add(hood);

      const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 20), shroudMat);
      hoodRim.position.set(0, -0.01, 0.115);
      hoodRim.scale.set(0.9, 1.15, 0.8);
      headGroup.add(hoodRim);

      const facePlate = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), corpseFaceMat);
      facePlate.position.set(0, -0.01, 0.075);
      facePlate.scale.set(0.88, 1.1, 0.65);
      headGroup.add(facePlate);

      // Deep dark sockets + piercing cyan pupils
      [-0.042, 0.042].forEach((ex) => {
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.031, 8, 8), hollowMat);
        socket.position.set(ex, 0.02, 0.135);
        socket.scale.set(1, 0.85, 0.5);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
        pupil.position.set(ex, 0.02, 0.149);
        headGroup.add(socket, pupil);
      });

      // Cotton-stuffed nostril hints + pale gaunt mouth line
      [-0.012, 0.012].forEach((nx) => {
        const cotton = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), shroudMat);
        cotton.position.set(nx, -0.026, 0.146);
        headGroup.add(cotton);
      });
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.015, 0.02), hollowMat);
      mouth.position.set(0, -0.065, 0.14);
      headGroup.add(mouth);

      // Iconic Pocong top knot (kuncir kepala dengan kain mekar + ikatan tali)
      const knotNeck = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 18), cordMat);
      knotNeck.rotation.x = Math.PI / 2;
      knotNeck.position.set(0, 0.19, -0.01);
      const topTuftProfile = [
        new THREE.Vector2(0.045, 0),
        new THREE.Vector2(0.055, 0.04),
        new THREE.Vector2(0.115, 0.15),
        new THREE.Vector2(0.075, 0.22),
        new THREE.Vector2(0.01, 0.25),
      ];
      const topTuft = new THREE.Mesh(new THREE.LatheGeometry(topTuftProfile, 12), shroudMat);
      topTuft.position.set(0, 0.18, -0.01);
      topTuft.rotation.x = -0.14;
      topTuft.rotation.z = 0.08;
      headGroup.add(knotNeck, topTuft);
      bodyGroup.add(headGroup);

      leftArm = new THREE.Group();
      rightArm = new THREE.Group();
      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
    } else if (type === 'PHANTOM') {
      // KUNTILANAK: Wanita melayang bergaun putih panjang compang-camping, rambut hitam panjang kusut menjuntai menutupi sisi wajah, lengan kurus berkuku panjang
      baseYOffset = 0.74;
      const dressMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          map: getKuntilanakDressTexture(),
          color: 0xe2e8f0,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.3,
          roughness: 0.65,
          metalness: 0.05,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        });
      const mistMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xbfe7ff,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.4,
          roughness: 0.3,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      const paleSkinMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xdbe5ec,
          roughness: 0.45,
          metalness: 0.04,
        });
      const hairMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x090b10,
          roughness: 0.9,
          metalness: 0.04,
        });
      const hollowMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x05070c,
          roughness: 0.9,
        });
      const eyeMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xf87171,
          emissive: 0xef4444,
          emissiveIntensity: 2.4,
          roughness: 0.1,
        });
      if (!silhouette) glowMaterials.push(eyeMat, mistMat);

      // Layered tattered long gown with jagged bottom hem
      const gownGeo = new THREE.CylinderGeometry(0.11, 0.33, 1.05, 20, 6, true);
      const posAttr = gownGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const y = posAttr.getY(i);
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        if (y < -0.35) {
          const angle = Math.atan2(z, x);
          const tear = Math.sin(angle * 7) * 0.07 + Math.cos(angle * 11) * 0.04;
          posAttr.setY(i, y + tear);
        }
      }
      gownGeo.computeVertexNormals();
      const gown = new THREE.Mesh(gownGeo, dressMat);
      gown.position.y = 0.62;
      bodyGroup.add(gown);

      // Spectral inner mist shroud
      const innerMist = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.82, 12, 1, true),
        mistMat,
      );
      innerMist.position.y = 0.56;
      bodyGroup.add(innerMist);
      extraParts.push(innerMist);

      // Orbiting cold mist wisp ring around hem
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 8, 28), mistMat);
      auraRing.position.y = 0.28;
      auraRing.rotation.x = Math.PI / 2;
      bodyGroup.add(auraRing);
      extraParts.push(auraRing);

      // Slender neck & pale face + hollow eyes + parted dark lips
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.12, 10), paleSkinMat);
      neck.position.y = 1.15;
      bodyGroup.add(neck);

      headGroup.position.set(0, 1.28, 0.02);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), paleSkinMat);
      face.scale.set(0.88, 1.12, 0.94);
      headGroup.add(face);

      [-0.042, 0.042].forEach((ex) => {
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), hollowMat);
        socket.position.set(ex, 0.015, 0.105);
        socket.scale.set(1, 0.85, 0.5);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), eyeMat);
        pupil.position.set(ex, 0.015, 0.12);
        headGroup.add(socket, pupil);
      });

      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), hollowMat);
      mouth.position.set(0, -0.062, 0.105);
      mouth.scale.set(1.2, 0.75, 0.5);
      headGroup.add(mouth);

      // Long tangled cascading black hair (crown + back curtain + wavy side locks framing face)
      const hairCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairMat,
      );
      hairCrown.position.y = 0.02;
      headGroup.add(hairCrown);

      const hairBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 0.72, 12, 1, false, Math.PI * 0.42, Math.PI * 1.16),
        hairMat,
      );
      hairBack.position.set(0, -0.24, -0.02);
      headGroup.add(hairBack);

      // Front/side messy hair locks hanging past shoulders
      [-0.1, -0.07, 0.07, 0.1].forEach((hx, idx) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(hx * 0.9, 0.1, 0.04),
          new THREE.Vector3(hx * 1.25, -0.1, 0.09),
          new THREE.Vector3(hx * 1.1, -0.34, 0.06 + (idx % 2) * 0.03),
          new THREE.Vector3(hx * 1.3, -0.56, 0.02),
        ]);
        const lock = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 6, false), hairMat);
        headGroup.add(lock);
      });
      bodyGroup.add(headGroup);

      // Outstretched slender pale arms + long clawed hands
      const armGeo = new THREE.CapsuleGeometry(0.028, 0.36, 5, 8);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.16, 1.06, 0.02);
      const lArmM = new THREE.Mesh(armGeo, paleSkinMat);
      lArmM.rotation.x = Math.PI / 2.25;
      lArmM.position.z = 0.18;
      const lHand = createClawedHand(paleSkinMat, hairMat, 4, 0.095, 0.008);
      lHand.position.set(0, -0.02, 0.39);
      leftArm.add(lArmM, lHand);

      rightArm = new THREE.Group();
      rightArm.position.set(0.16, 1.06, 0.02);
      const rArmM = new THREE.Mesh(armGeo, paleSkinMat);
      rArmM.rotation.x = Math.PI / 2.25;
      rArmM.position.z = 0.18;
      const rHand = createClawedHand(paleSkinMat, hairMat, 4, 0.095, 0.008);
      rHand.position.set(0, -0.02, 0.39);
      rightArm.add(rArmM, rHand);

      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
      bodyGroup.add(leftArm, rightArm);
    } else if (type === 'BRUTE') {
      // GENDERUWO: Raksasa berbulu lebat gelap, pundak bungkuk kekar, tanduk melengkung, taring tajam, mata menyala oranye
      baseYOffset = 0.68;
      const furMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          map: getGenderuwoFurTexture(),
          color: 0x3b186e,
          roughness: 0.92,
          metalness: 0.06,
        });
      const skinMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x160a26,
          roughness: 0.62,
          metalness: 0.18,
        });
      const hornMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0x271e1a,
          roughness: 0.28,
          metalness: 0.25,
        });
      const fangMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          roughness: 0.25,
          metalness: 0.08,
        });
      const eyeMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xfb923c,
          emissive: 0xf97316,
          emissiveIntensity: 2.3,
          roughness: 0.15,
        });
      if (!silhouette) glowMaterials.push(eyeMat);

      // Muscular hulking torso via LatheGeometry
      const chestProfile = [
        new THREE.Vector2(0.05, 0.0),
        new THREE.Vector2(0.22, 0.08),
        new THREE.Vector2(0.21, 0.22),
        new THREE.Vector2(0.36, 0.48),
        new THREE.Vector2(0.32, 0.64),
        new THREE.Vector2(0.16, 0.72),
      ];
      const chest = new THREE.Mesh(new THREE.LatheGeometry(chestProfile, 14), furMat);
      chest.scale.set(1.22, 1, 0.9);
      chest.position.set(0, 0.42, 0);
      chest.rotation.x = 0.18;
      bodyGroup.add(chest);

      // Shaggy shoulder & back fur spikes
      const spikeGeo = new THREE.ConeGeometry(0.11, 0.28, 6);
      [
        { x: -0.35, y: 1.0, z: -0.02, rz: 0.65, rx: -0.2 },
        { x: 0.35, y: 1.0, z: -0.02, rz: -0.65, rx: -0.2 },
        { x: -0.2, y: 1.06, z: -0.14, rz: 0.35, rx: -0.55 },
        { x: 0.2, y: 1.06, z: -0.14, rz: -0.35, rx: -0.55 },
        { x: 0, y: 1.05, z: -0.2, rz: 0, rx: -0.65 },
      ].forEach((cfg) => {
        const tuft = new THREE.Mesh(spikeGeo, furMat);
        tuft.position.set(cfg.x, cfg.y, cfg.z);
        tuft.rotation.set(cfg.rx, 0, cfg.rz);
        bodyGroup.add(tuft);
      });

      // Heavy head with brow ridge, curved demon horns, burning orange eyes, jaw & fangs
      headGroup.position.set(0, 1.08, 0.16);
      const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.175, 1), skinMat);
      cranium.scale.set(1.05, 0.95, 1.1);
      headGroup.add(cranium);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.12), furMat);
      brow.position.set(0, 0.055, 0.12);
      headGroup.add(brow);

      // Curved horns using TubeGeometry
      [-1, 1].forEach((side) => {
        const hCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.09, 0.1, 0.02),
          new THREE.Vector3(side * 0.18, 0.22, -0.02),
          new THREE.Vector3(side * 0.14, 0.33, 0.07),
        ]);
        const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.028, 7, false), hornMat);
        headGroup.add(horn);
      });

      [-0.06, 0.06].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.04), eyeMat);
        eye.position.set(ex, 0.02, 0.155);
        eye.rotation.z = ex < 0 ? -0.18 : 0.18;
        headGroup.add(eye);
      });

      // Jaw + protruding tusks
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.14), skinMat);
      jaw.position.set(0, -0.09, 0.08);
      headGroup.add(jaw);
      [-0.065, 0.065].forEach((fx) => {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.065, 5), fangMat);
        fang.position.set(fx, -0.045, 0.155);
        fang.rotation.x = 0.2;
        headGroup.add(fang);
      });
      bodyGroup.add(headGroup);

      // Massive shaggy gorilla arms + 3-clawed fists
      const armGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.54, 8);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.4, 0.88, 0.02);
      const lArmM = new THREE.Mesh(armGeo, furMat);
      lArmM.position.y = -0.24;
      const lHand = createClawedHand(skinMat, hornMat, 3, 0.11, 0.024);
      lHand.position.set(0, -0.52, 0.04);
      leftArm.add(lArmM, lHand);

      rightArm = new THREE.Group();
      rightArm.position.set(0.4, 0.88, 0.02);
      const rArmM = new THREE.Mesh(armGeo, furMat);
      rArmM.position.y = -0.24;
      const rHand = createClawedHand(skinMat, hornMat, 3, 0.11, 0.024);
      rHand.position.set(0, -0.52, 0.04);
      rightArm.add(rArmM, rHand);

      const legGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.44, 8);
      leftLeg = new THREE.Group();
      leftLeg.position.set(-0.18, 0.44, 0);
      const lLegM = new THREE.Mesh(legGeo, skinMat);
      lLegM.position.y = -0.22;
      leftLeg.add(lLegM);

      rightLeg = new THREE.Group();
      rightLeg.position.set(0.18, 0.44, 0);
      const rLegM = new THREE.Mesh(legGeo, skinMat);
      rLegM.position.y = -0.22;
      rightLeg.add(rLegM);

      bodyGroup.add(leftArm, rightArm, leftLeg, rightLeg);
    } else {
      // RATU GAIB (Boss Legendaris): Ratu Keraton Gaib dengan kebaya batik merah-emas, mahkota Siger Jawa emas, selendang melayang, dan cincin mantra
      baseYOffset = 0.86;
      const robeMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          map: getRatuBatikTexture(),
          color: 0xffffff,
          roughness: 0.48,
          metalness: 0.25,
          side: THREE.DoubleSide,
        });
      const paleSkinMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xd6cfc7,
          roughness: 0.42,
          metalness: 0.06,
        });
      const crimsonMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 2.2,
          roughness: 0.15,
        });
      const goldMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          roughness: 0.22,
          metalness: 0.88,
        });
      const sashMat =
        silMat ??
        new THREE.MeshStandardMaterial({
          color: 0xb91c1c,
          emissive: 0x7f1d1d,
          emissiveIntensity: 0.6,
          roughness: 0.38,
          transparent: true,
          opacity: 0.88,
        });
      if (!silhouette) glowMaterials.push(crimsonMat);

      // Regal hourglass kebaya & flared royal train via LatheGeometry
      const royalProfile = [
        new THREE.Vector2(0.42, 0.0),
        new THREE.Vector2(0.32, 0.34),
        new THREE.Vector2(0.22, 0.68),
        new THREE.Vector2(0.145, 0.88), // slender waist
        new THREE.Vector2(0.2, 1.06), // bodice
        new THREE.Vector2(0.08, 1.18), // shoulders/collar
      ];
      const gown = new THREE.Mesh(new THREE.LatheGeometry(royalProfile, 22), robeMat);
      gown.position.y = 0.08;
      bodyGroup.add(gown);

      // Golden royal belt & chest medallion
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 22), goldMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 0.94;
      bodyGroup.add(belt);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 1), crimsonMat);
      core.position.set(0, 1.08, 0.19);
      bodyGroup.add(core);
      extraParts.push(core);

      // Rotating mystical mandala rings behind/around queen
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 8, 36), crimsonMat);
      ring1.position.y = 1.02;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.016, 8, 36), goldMat);
      ring2.position.y = 1.02;
      ring2.rotation.x = Math.PI / 3;
      bodyGroup.add(ring1, ring2);
      extraParts.push(ring1, ring2);

      // Flowing mystical selendang ribbons on both sides
      [-1, 1].forEach((side) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.18, 1.16, 0.04),
          new THREE.Vector3(side * 0.42, 0.98, 0.18),
          new THREE.Vector3(side * 0.52, 0.68, -0.05),
          new THREE.Vector3(side * 0.36, 0.36, -0.24),
        ]);
        const sash = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.028, 7, false), sashMat);
        bodyGroup.add(sash);
      });

      // Head + Siger / Mahkota Emas Jawa
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.14, 10), paleSkinMat);
      neck.position.y = 1.24;
      bodyGroup.add(neck);

      headGroup.position.set(0, 1.38, 0.02);
      const visage = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), paleSkinMat);
      visage.scale.set(0.9, 1.12, 0.94);
      headGroup.add(visage);

      // Crown band + multi-pronged Javanese Siger fan + sumping ear wings
      const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.1, 12), goldMat);
      crownBase.position.y = 0.12;
      headGroup.add(crownBase);

      [-0.65, -0.32, 0, 0.32, 0.65].forEach((ang, idx) => {
        const h = idx === 2 ? 0.32 : idx === 1 || idx === 3 ? 0.24 : 0.18;
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.038, h, 5), goldMat);
        prong.position.set(Math.sin(ang) * 0.13, 0.16 + h * 0.42, 0.04);
        prong.rotation.z = -ang * 0.7;
        headGroup.add(prong);
      });

      [-0.15, 0.15].forEach((sx) => {
        const sumping = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5), goldMat);
        sumping.position.set(sx, 0.02, 0);
        sumping.rotation.z = sx < 0 ? 0.55 : -0.55;
        headGroup.add(sumping);
      });

      const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), crimsonMat);
      crownGem.position.set(0, 0.16, 0.15);
      headGroup.add(crownGem);

      [-0.045, 0.045].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.03), crimsonMat);
        eye.position.set(ex, 0.015, 0.125);
        eye.rotation.z = ex < 0 ? -0.15 : 0.15;
        headGroup.add(eye);
      });
      bodyGroup.add(headGroup);

      // Regal arms with draped sleeves + floating crimson energy orbs
      const sleeveGeo = new THREE.ConeGeometry(0.095, 0.42, 9);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.24, 1.14, 0.02);
      const lSleeve = new THREE.Mesh(sleeveGeo, robeMat);
      lSleeve.position.y = -0.18;
      const lOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), crimsonMat);
      lOrb.position.y = -0.43;
      leftArm.add(lSleeve, lOrb);

      rightArm = new THREE.Group();
      rightArm.position.set(0.24, 1.14, 0.02);
      const rSleeve = new THREE.Mesh(sleeveGeo, robeMat);
      rSleeve.position.y = -0.18;
      const rOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), crimsonMat);
      rOrb.position.y = -0.43;
      rightArm.add(rSleeve, rOrb);

      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
      bodyGroup.add(leftArm, rightArm);
    }

    bodyGroup.scale.setScalar(species.scale);

    // Forgiving raycast hitbox proxy
    const hitboxGeo = new THREE.CylinderGeometry(
      0.48 * species.scale,
      0.48 * species.scale,
      1.55 * species.scale,
      10,
    );
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
    hitbox.position.y = 0.78 * species.scale;
    hitbox.userData.isAlienHitbox = true;
    hitbox.userData.alienId = options.alienId ?? 'ghost';
    root.add(hitbox);

    return {
      root,
      bodyGroup,
      headGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      extraParts,
      glowMaterials,
      hitbox,
      type,
      baseYOffset,
    };
  }

  static animate(
    rig: AlienRig,
    state: AlienAIState,
    elapsed: number,
    dt: number,
    captureProgress: number,
  ): void {
    const t = elapsed;

    if (state === 'CAPTURED') {
      rig.bodyGroup.rotation.y += dt * 14;
      const shrink = Math.max(0.02, 1 - captureProgress);
      const baseScale = ALIEN_SPECIES[rig.type].scale;
      rig.bodyGroup.scale.setScalar(baseScale * shrink);
      rig.bodyGroup.position.y += dt * 1.45;
      return;
    }

    const targetScale = ALIEN_SPECIES[rig.type].scale;
    const currentScale = rig.bodyGroup.scale.x;
    rig.bodyGroup.scale.setScalar(THREE.MathUtils.damp(currentScale, targetScale, 8, dt));

    const isFloater = rig.type === 'PHANTOM' || rig.type === 'OVERLORD';
    const isHopper = rig.type === 'STALKER';

    if (state === 'IDLE') {
      const bob = Math.sin(t * 2.4) * 0.035;
      rig.bodyGroup.position.y = isFloater ? 0.16 + bob : bob * 0.35;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, 8, dt);
      rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, 0, 8, dt);
      rig.headGroup.rotation.y = Math.sin(t * 1.1) * 0.25;
      rig.headGroup.rotation.z = rig.type === 'PHANTOM' ? Math.sin(t * 1.4) * 0.18 : 0;
      rig.leftArm.rotation.x = Math.sin(t * 2.0) * 0.1;
      rig.rightArm.rotation.x = -Math.sin(t * 2.0) * 0.1;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 8, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 8, dt);
    } else if (state === 'PATROL' || state === 'CHASE') {
      if (isHopper) {
        // Authentic Pocong hopping stride!
        const hopPhase = t * 4.8;
        const hopHeight = Math.abs(Math.sin(hopPhase)) * 0.28;
        rig.bodyGroup.position.y = hopHeight;
        rig.bodyGroup.rotation.x = Math.cos(hopPhase) * 0.14;
        rig.bodyGroup.rotation.z = Math.sin(hopPhase * 0.5) * 0.05;
      } else if (isFloater) {
        rig.bodyGroup.position.y = 0.2 + Math.sin(t * 3.2) * 0.09;
        rig.bodyGroup.rotation.x = 0.12;
        rig.bodyGroup.rotation.z = Math.sin(t * 1.8) * 0.06;
        rig.leftArm.rotation.z = Math.sin(t * 2.6) * 0.14;
        rig.rightArm.rotation.z = -Math.sin(t * 2.6) * 0.14;
      } else {
        const strideFreq = rig.type === 'ZIPPY' ? 11 : 5.4;
        const strideAmp = rig.type === 'BRUTE' ? 0.45 : 0.65;
        const phase = t * strideFreq;
        rig.leftLeg.rotation.x = Math.sin(phase) * strideAmp;
        rig.rightLeg.rotation.x = -Math.sin(phase) * strideAmp;
        rig.leftArm.rotation.x = -Math.sin(phase) * strideAmp * 0.75;
        rig.rightArm.rotation.x = Math.sin(phase) * strideAmp * 0.75;
        rig.bodyGroup.position.y =
          Math.abs(Math.sin(phase)) * (rig.type === 'BRUTE' ? 0.05 : 0.08);
      }
      rig.headGroup.rotation.y = Math.sin(t * 2.2) * 0.14;
      rig.headGroup.rotation.z = rig.type === 'PHANTOM' ? Math.sin(t * 2.1) * 0.22 : 0;
    } else if (state === 'DETECTED' || state === 'EXPOSED') {
      const shake = captureProgress > 0 ? Math.sin(t * 42) * 0.045 * captureProgress : 0;
      rig.bodyGroup.position.x = shake;
      rig.bodyGroup.position.y = (isFloater ? 0.18 : 0) + Math.abs(Math.sin(t * 6)) * 0.05;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, 8, dt);
      rig.leftArm.rotation.z = 0.35 + Math.sin(t * 8) * 0.18;
      rig.rightArm.rotation.z = -0.35 - Math.sin(t * 8) * 0.18;
      rig.headGroup.rotation.y = Math.sin(t * 5) * 0.2;
    } else if (state === 'ESCAPE') {
      if (isHopper) {
        const hopPhase = t * 7.6;
        rig.bodyGroup.position.y = Math.abs(Math.sin(hopPhase)) * 0.36;
        rig.bodyGroup.rotation.x = Math.cos(hopPhase) * 0.18;
      } else if (isFloater) {
        rig.bodyGroup.position.y = 0.24 + Math.sin(t * 5.2) * 0.1;
        rig.bodyGroup.rotation.x = 0.24;
      } else {
        const sprintFreq = rig.type === 'ZIPPY' ? 16 : 9.5;
        const phase = t * sprintFreq;
        rig.leftLeg.rotation.x = Math.sin(phase) * 0.85;
        rig.rightLeg.rotation.x = -Math.sin(phase) * 0.85;
        rig.leftArm.rotation.x = -Math.sin(phase) * 0.85;
        rig.rightArm.rotation.x = Math.sin(phase) * 0.85;
        rig.bodyGroup.position.y = Math.abs(Math.sin(phase)) * 0.11;
      }
    }

    if (rig.type === 'PHANTOM' && rig.extraParts.length >= 2) {
      rig.extraParts[0].rotation.y += dt * 1.4;
      rig.extraParts[1].rotation.z += dt * 1.8;
    } else if (rig.type === 'OVERLORD' && rig.extraParts.length >= 3) {
      rig.extraParts[0].rotation.y += dt * 2.8;
      rig.extraParts[1].rotation.x += dt * 1.4;
      rig.extraParts[1].rotation.y += dt * 1.1;
      rig.extraParts[2].rotation.z -= dt * 1.7;
    } else if (rig.type === 'ZIPPY' && rig.extraParts.length >= 1) {
      rig.extraParts[0].position.y = 0.48 + Math.sin(t * 6) * 0.06;
    }

    const glowBoost = captureProgress > 0 ? 1.8 + captureProgress * 2.4 : 1.5 + Math.sin(t * 4) * 0.35;
    for (const mat of rig.glowMaterials) {
      mat.emissiveIntensity = glowBoost;
    }
  }

  static dispose(group: THREE.Object3D): void {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
  }
}
