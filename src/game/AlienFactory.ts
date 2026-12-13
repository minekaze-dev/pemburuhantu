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

function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTexture) return cachedShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedShadowTexture = tex;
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

    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: silhouette ? 0.3 : 0.55,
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
      // TUYUL: Kecil, berkepala botak besar, kulit pucat kehijauan, sangat lincah
      baseYOffset = 0.36;
      const skinMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        roughness: 0.55,
        metalness: 0.08,
      });
      const clothMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.85,
        metalness: 0.05,
      });
      const eyeMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0x84cc16,
        emissiveIntensity: 2.0,
        roughness: 0.15,
      });
      if (!silhouette) glowMaterials.push(eyeMat);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.2, 6, 12), skinMat);
      torso.rotation.x = 0.28;
      torso.position.y = 0.38;
      bodyGroup.add(torso);

      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.12, 10), clothMat);
      shorts.position.y = 0.28;
      bodyGroup.add(shorts);

      // Oversized bald head + pointed ears + glowing eyes
      headGroup.position.set(0, 0.62, 0.08);
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
      cranium.scale.set(1.02, 1.06, 1.05);
      headGroup.add(cranium);

      const earGeo = new THREE.ConeGeometry(0.04, 0.11, 5);
      const earL = new THREE.Mesh(earGeo, skinMat);
      earL.position.set(-0.18, 0.02, -0.01);
      earL.rotation.z = 1.15;
      const earR = new THREE.Mesh(earGeo, skinMat);
      earR.position.set(0.18, 0.02, -0.01);
      earR.rotation.z = -1.15;
      headGroup.add(earL, earR);

      const eyeGeo = new THREE.SphereGeometry(0.042, 10, 10);
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.07, 0.01, 0.15);
      eyeL.scale.set(1.1, 0.85, 0.6);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.07, 0.01, 0.15);
      eyeR.scale.set(1.1, 0.85, 0.6);
      headGroup.add(eyeL, eyeR);
      bodyGroup.add(headGroup);

      // Small eerie floating aura wisp behind tuyul
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), eyeMat);
      wisp.position.set(0, 0.45, -0.22);
      bodyGroup.add(wisp);
      extraParts.push(wisp);

      const armGeo = new THREE.CapsuleGeometry(0.03, 0.16, 4, 8);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.16, 0.42, 0.04);
      const lArmM = new THREE.Mesh(armGeo, skinMat);
      lArmM.position.y = -0.08;
      leftArm.add(lArmM);

      rightArm = new THREE.Group();
      rightArm.position.set(0.16, 0.42, 0.04);
      const rArmM = new THREE.Mesh(armGeo, skinMat);
      rArmM.position.y = -0.08;
      rightArm.add(rArmM);

      const legGeo = new THREE.CapsuleGeometry(0.036, 0.19, 4, 8);
      leftLeg = new THREE.Group();
      leftLeg.position.set(-0.085, 0.24, 0);
      const lLegM = new THREE.Mesh(legGeo, skinMat);
      lLegM.position.y = -0.11;
      leftLeg.add(lLegM);

      rightLeg = new THREE.Group();
      rightLeg.position.set(0.085, 0.24, 0);
      const rLegM = new THREE.Mesh(legGeo, skinMat);
      rLegM.position.y = -0.11;
      rightLeg.add(rLegM);

      bodyGroup.add(leftArm, rightArm, leftLeg, rightLeg);
    } else if (type === 'STALKER') {
      // POCONG: Terbungkus kain kafan putih, ikatan tali pocong, wajah gelap, mata cyan
      baseYOffset = 0.56;
      const shroudMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xdbe2ea,
        roughness: 0.88,
        metalness: 0.04,
      });
      const cordMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.72,
        metalness: 0.15,
      });
      const faceShadowMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x090d14,
        roughness: 0.9,
        metalness: 0.05,
      });
      const eyeMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 2.2,
        roughness: 0.1,
      });
      if (!silhouette) glowMaterials.push(eyeMat);

      // Lower bound legs wrapped together in shroud
      const lowerWrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.11, 0.54, 12),
        shroudMat,
      );
      lowerWrap.position.y = 0.29;
      bodyGroup.add(lowerWrap);

      // Upper torso wrapped in shroud
      const upperWrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.52, 12),
        shroudMat,
      );
      upperWrap.position.y = 0.78;
      bodyGroup.add(upperWrap);

      // Binding ropes (tali pocong)
      [0.24, 0.54, 0.94].forEach((ry) => {
        const rope = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 20), cordMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.y = ry;
        bodyGroup.add(rope);
      });

      // Shroud head + dark face opening + glowing cyan eyes + top knot
      headGroup.position.set(0, 1.14, 0);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), shroudMat);
      hood.scale.set(0.95, 1.15, 0.98);
      headGroup.add(hood);

      const faceOpening = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 12, 10),
        faceShadowMat,
      );
      faceOpening.position.set(0, -0.01, 0.085);
      faceOpening.scale.set(0.9, 1.05, 0.65);
      headGroup.add(faceOpening);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
      eyeL.position.set(-0.045, 0.01, 0.15);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
      eyeR.position.set(0.045, 0.01, 0.15);
      headGroup.add(eyeL, eyeR);

      // Iconic Pocong top knot (ikatan atas kepala)
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 8), shroudMat);
      knot.position.set(0, 0.26, -0.02);
      knot.rotation.x = -0.15;
      const topCord = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 16), cordMat);
      topCord.rotation.x = Math.PI / 2;
      topCord.position.set(0, 0.16, -0.01);
      headGroup.add(knot, topCord);
      bodyGroup.add(headGroup);

      // Subtle wrapped shoulder contours (bound inside shroud)
      leftArm = new THREE.Group();
      rightArm = new THREE.Group();
      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
    } else if (type === 'PHANTOM') {
      // KUNTILANAK: Melayang, gaun putih semi-transparan, rambut panjang hitam, aura biru-ungu
      baseYOffset = 0.68;
      const dressMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const hairMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x090b10,
        roughness: 0.85,
        metalness: 0.05,
      });
      const eyeMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.3,
        roughness: 0.1,
      });
      if (!silhouette) glowMaterials.push(eyeMat, dressMat);

      // Flowing translucent white gown
      const gown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 12, 1, true), dressMat);
      gown.position.y = 0.62;
      bodyGroup.add(gown);

      // Inner spectral core
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
      core.position.y = 0.78;
      bodyGroup.add(core);
      extraParts.push(core);

      // Ghostly orbiting wisp ring
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 8, 28), eyeMat);
      auraRing.position.y = 0.56;
      auraRing.rotation.x = Math.PI / 2;
      bodyGroup.add(auraRing);
      extraParts.push(auraRing);

      // Pale face + long cascading hair curtain
      headGroup.position.set(0, 1.15, 0);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), dressMat);
      headGroup.add(face);

      const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.58, 10, 1, false, Math.PI * 0.45, Math.PI * 1.1), hairMat);
      hairBack.position.set(0, -0.15, -0.02);
      headGroup.add(hairBack);

      const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      hairCrown.position.y = 0.02;
      headGroup.add(hairCrown);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eyeL.position.set(-0.048, 0, 0.12);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eyeR.position.set(0.048, 0, 0.12);
      headGroup.add(eyeL, eyeR);
      bodyGroup.add(headGroup);

      // Outstretched pale spectral arms
      const armGeo = new THREE.CapsuleGeometry(0.032, 0.32, 4, 8);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.18, 0.96, 0.04);
      const lArmM = new THREE.Mesh(armGeo, dressMat);
      lArmM.rotation.x = Math.PI / 2.4;
      lArmM.position.z = 0.16;
      leftArm.add(lArmM);

      rightArm = new THREE.Group();
      rightArm.position.set(0.18, 0.96, 0.04);
      const rArmM = new THREE.Mesh(armGeo, dressMat);
      rArmM.rotation.x = Math.PI / 2.4;
      rArmM.position.z = 0.16;
      rightArm.add(rArmM);

      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
      bodyGroup.add(leftArm, rightArm);
    } else if (type === 'BRUTE') {
      // GENDERUWO: Besar, kekar, berbulu bayangan ungu gelap, mata menyala oranye
      baseYOffset = 0.64;
      const furMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x2e1065,
        roughness: 0.85,
        metalness: 0.12,
      });
      const skinMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x17092b,
        roughness: 0.52,
        metalness: 0.25,
      });
      const eyeMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 2.1,
        roughness: 0.18,
      });
      if (!silhouette) glowMaterials.push(eyeMat);

      const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), furMat);
      chest.scale.set(1.2, 1.05, 0.92);
      chest.position.y = 0.78;
      bodyGroup.add(chest);

      // Broad hairy shoulder tufts + horns
      const tuftGeo = new THREE.ConeGeometry(0.14, 0.26, 6);
      const tL = new THREE.Mesh(tuftGeo, skinMat);
      tL.position.set(-0.36, 0.98, 0);
      tL.rotation.z = 0.55;
      const tR = new THREE.Mesh(tuftGeo, skinMat);
      tR.position.set(0.36, 0.98, 0);
      tR.rotation.z = -0.55;
      bodyGroup.add(tL, tR);

      headGroup.position.set(0, 1.08, 0.14);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.24), skinMat);
      headGroup.add(head);

      const hornGeo = new THREE.ConeGeometry(0.04, 0.18, 5);
      const hL = new THREE.Mesh(hornGeo, eyeMat);
      hL.position.set(-0.11, 0.17, 0.02);
      hL.rotation.z = 0.35;
      const hR = new THREE.Mesh(hornGeo, eyeMat);
      hR.position.set(0.11, 0.17, 0.02);
      hR.rotation.z = -0.35;
      headGroup.add(hL, hR);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.04), eyeMat);
      eyeL.position.set(-0.06, 0.03, 0.12);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.04), eyeMat);
      eyeR.position.set(0.06, 0.03, 0.12);
      headGroup.add(eyeL, eyeR);
      bodyGroup.add(headGroup);

      const armGeo = new THREE.CylinderGeometry(0.095, 0.125, 0.5, 7);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.39, 0.8, 0);
      const lArmM = new THREE.Mesh(armGeo, furMat);
      lArmM.position.y = -0.22;
      leftArm.add(lArmM);

      rightArm = new THREE.Group();
      rightArm.position.set(0.39, 0.8, 0);
      const rArmM = new THREE.Mesh(armGeo, furMat);
      rArmM.position.y = -0.22;
      rightArm.add(rArmM);

      const legGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.44, 7);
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
      // RATU GAIB (Boss Legendaris): Mahkota mistis emas, jubah merah gelap, cincin mantra berputar
      baseYOffset = 0.84;
      const robeMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0x1a0b12,
        roughness: 0.45,
        metalness: 0.35,
      });
      const crimsonMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      const goldMat = silMat ?? new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.2,
        metalness: 0.88,
      });
      if (!silhouette) glowMaterials.push(crimsonMat);

      // Flowing royal spectral skirt
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.02, 10, 1, true), robeMat);
      skirt.position.y = 0.62;
      skirt.material.side = THREE.DoubleSide;
      bodyGroup.add(skirt);

      // Ornate golden sash & glowing core
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8), goldMat);
      sash.position.y = 0.96;
      bodyGroup.add(sash);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 1), crimsonMat);
      core.position.set(0, 0.96, 0.19);
      bodyGroup.add(core);
      extraParts.push(core);

      // Rotating mystical rings
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.02, 8, 36), crimsonMat);
      ring1.position.y = 0.96;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.015, 8, 36), goldMat);
      ring2.position.y = 0.96;
      ring2.rotation.x = Math.PI / 3;
      bodyGroup.add(ring1, ring2);
      extraParts.push(ring1, ring2);

      // Head + Siger / Mahkota Emas
      headGroup.position.set(0, 1.32, 0.02);
      const visage = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), robeMat);
      headGroup.add(visage);

      const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.12, 8), goldMat);
      crownBase.position.y = 0.14;
      const crownSpire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), goldMat);
      crownSpire.position.y = 0.32;
      const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), crimsonMat);
      crownGem.position.set(0, 0.18, 0.15);
      headGroup.add(crownBase, crownSpire, crownGem);

      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.06), crimsonMat);
      eyes.position.set(0, 0.01, 0.13);
      headGroup.add(eyes);
      bodyGroup.add(headGroup);

      // Levitating sleeves / energy orbs
      const sleeveGeo = new THREE.ConeGeometry(0.1, 0.42, 7);
      leftArm = new THREE.Group();
      leftArm.position.set(-0.32, 1.06, 0.02);
      const lSleeve = new THREE.Mesh(sleeveGeo, robeMat);
      lSleeve.position.y = -0.18;
      const lOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), crimsonMat);
      lOrb.position.y = -0.42;
      leftArm.add(lSleeve, lOrb);

      rightArm = new THREE.Group();
      rightArm.position.set(0.32, 1.06, 0.02);
      const rSleeve = new THREE.Mesh(sleeveGeo, robeMat);
      rSleeve.position.y = -0.18;
      const rOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), crimsonMat);
      rOrb.position.y = -0.42;
      rightArm.add(rSleeve, rOrb);

      leftLeg = new THREE.Group();
      rightLeg = new THREE.Group();
      bodyGroup.add(leftArm, rightArm);
    }

    bodyGroup.scale.setScalar(species.scale);

    // Forgiving raycast hitbox proxy
    const hitboxGeo = new THREE.CylinderGeometry(
      0.46 * species.scale,
      0.46 * species.scale,
      1.5 * species.scale,
      10,
    );
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
    hitbox.position.y = 0.75 * species.scale;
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
      rig.headGroup.rotation.y = Math.sin(t * 1.1) * 0.25;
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
        rig.bodyGroup.rotation.x = Math.cos(hopPhase) * 0.12;
      } else if (isFloater) {
        rig.bodyGroup.position.y = 0.2 + Math.sin(t * 3.2) * 0.08;
        rig.bodyGroup.rotation.x = 0.12;
        rig.leftArm.rotation.z = Math.sin(t * 2.6) * 0.12;
        rig.rightArm.rotation.z = -Math.sin(t * 2.6) * 0.12;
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
      rig.extraParts[0].rotation.y += dt * 2.2;
      rig.extraParts[1].rotation.z += dt * 1.8;
    } else if (rig.type === 'OVERLORD' && rig.extraParts.length >= 3) {
      rig.extraParts[0].rotation.y += dt * 2.8;
      rig.extraParts[1].rotation.x += dt * 1.4;
      rig.extraParts[1].rotation.y += dt * 1.1;
      rig.extraParts[2].rotation.z -= dt * 1.7;
    } else if (rig.type === 'ZIPPY' && rig.extraParts.length >= 1) {
      rig.extraParts[0].position.y = 0.45 + Math.sin(t * 6) * 0.06;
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
