import * as THREE from 'three';
import {
  BuildingDesignSpec,
  CharacterConfig,
  ConstructionProject,
  PropertyListing,
  VehicleItem,
} from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface WorldMaterials {
  glassMat: THREE.MeshPhysicalMaterial;
  travertineMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  plasterMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  marbleMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  craneYellowMat: THREE.MeshStandardMaterial;
  landDirtMat: THREE.MeshStandardMaterial;
}

export function createWorldMaterials(textures: ProceduralTextureSet, isSoftwareGl: boolean): WorldMaterials {
  return {
    glassMat: new THREE.MeshPhysicalMaterial({
      color: 0x89b4d8,
      map: textures.glassFacade,
      emissive: new THREE.Color(0xffdfa0),
      emissiveMap: textures.glassEmissive,
      emissiveIntensity: 0.08,
      metalness: 0.25,
      roughness: 0.14,
      clearcoat: isSoftwareGl ? 0.3 : 1.0,
      clearcoatRoughness: 0.08,
    }),
    travertineMat: new THREE.MeshStandardMaterial({
      map: textures.travertine,
      roughness: 0.68,
      metalness: 0.04,
    }),
    brickMat: new THREE.MeshStandardMaterial({
      map: textures.brick,
      roughness: 0.85,
      metalness: 0.02,
    }),
    plasterMat: new THREE.MeshStandardMaterial({
      color: 0xeae4d7,
      roughness: 0.78,
      metalness: 0.02,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      map: textures.concreteRaw,
      roughness: 0.88,
      metalness: 0.05,
    }),
    marbleMat: new THREE.MeshStandardMaterial({
      map: textures.marble,
      roughness: 0.22,
      metalness: 0.06,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.82,
    }),
    brassMat: new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.26,
      metalness: 0.88,
    }),
    craneYellowMat: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.42,
      metalness: 0.55,
    }),
    landDirtMat: new THREE.MeshStandardMaterial({
      color: 0x7c634a,
      roughness: 0.95,
      metalness: 0.0,
    }),
  };
}

export function buildCharacterModel(config: CharacterConfig): {
  group: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
} {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: config.skinTone, roughness: 0.65, metalness: 0.02 });
  const suitColor =
    config.outfit === 'site_engineer' ? '#ea580c' : config.outfit === 'smart_casual' ? '#f8fafc' : config.suitColor;
  const torsoMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.72, metalness: 0.05 });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: config.outfit === 'smart_casual' ? '#334155' : '#0f172a',
    roughness: 0.78,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.38, metalness: 0.15 });
  const hairMat = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.75, metalness: 0.05 });

  // Legs (pivoted at hip y = 0.88)
  const makeLeg = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.88, 0);
    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.76, 0.2), trouserMat);
    legMesh.position.y = -0.38;
    legMesh.castShadow = true;
    pivot.add(legMesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.28), shoeMat);
    shoe.position.set(0, -0.82, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);
    return pivot;
  };
  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  group.add(leftLeg, rightLeg);

  // Torso + shirt collar + blazer/vest
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), torsoMat);
  torso.position.y = 1.19;
  torso.castShadow = true;
  group.add(torso);

  if (config.outfit === 'formal_suit') {
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.36, 0.27),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    shirt.position.set(0, 1.31, 0.01);
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.4, metalness: 0.3 })
    );
    tie.position.set(0, 1.29, 0.015);
    group.add(shirt, tie);
  }

  // Arms (pivoted at shoulders y = 1.44)
  const makeArm = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.44, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.16), torsoMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat);
    hand.position.y = -0.5;
    pivot.add(sleeve, hand);
    return pivot;
  };
  const leftArm = makeArm(-0.31);
  const rightArm = makeArm(0.31);
  group.add(leftArm, rightArm);

  // Head & Hair & Optional Glasses / Safety Helmet
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 10), skinMat);
  neck.position.y = 1.54;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), skinMat);
  head.position.y = 1.71;
  head.castShadow = true;
  group.add(neck, head);

  if (config.outfit === 'site_engineer') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.1 })
    );
    helmet.position.y = 1.74;
    group.add(helmet);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.73, -0.01);
    group.add(hair);
    if (config.hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), hairMat);
      bun.position.set(0, 1.78, -0.17);
      group.add(bun);
    }
  }

  if (config.glasses) {
    const glassFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.8 })
    );
    glassFrame.position.set(0, 1.72, 0.15);
    group.add(glassFrame);
  }

  return { group, leftArm, rightArm, leftLeg, rightLeg };
}

export function buildVehicleModel(vehicle: VehicleItem, isSoftwareGl: boolean): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const headlights: THREE.Mesh[] = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(vehicle.colorHex),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: isSoftwareGl ? 0.3 : 1.0,
    clearcoatRoughness: 0.1,
  });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });

  const isMoto = vehicle.category === 'Motorcycle';
  const isSuv = vehicle.category === 'SUV' || vehicle.category === 'Construction Truck';
  const length = isMoto ? 2.2 : isSuv ? 4.6 : 4.2;
  const width = isMoto ? 0.7 : isSuv ? 1.95 : 1.8;
  const bodyH = isMoto ? 0.55 : isSuv ? 0.95 : 0.72;

  // Lower chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(width, bodyH, length),
    paintMat
  );
  chassis.position.y = isMoto ? 0.65 : 0.65;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  if (!isMoto) {
    // Greenhouse / Cabin
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.86, isSuv ? 0.65 : 0.55, length * 0.52),
      cabinGlassMat
    );
    cabin.position.set(0, chassis.position.y + bodyH * 0.5 + 0.26, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.82, 0.08, length * 0.44),
      paintMat
    );
    roof.position.set(0, cabin.position.y + (isSuv ? 0.33 : 0.28), -0.15);
    group.add(roof);
  } else {
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), rimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.05, 0.55);
    group.add(handlebar);
  }

  // Wheels
  const wheelR = isMoto ? 0.34 : isSuv ? 0.42 : 0.36;
  const wheelPositions = isMoto
    ? [
        [0, wheelR, 0.75],
        [0, wheelR, -0.75],
      ]
    : [
        [-width * 0.48, wheelR, length * 0.32],
        [width * 0.48, wheelR, length * 0.32],
        [-width * 0.48, wheelR, -length * 0.32],
        [width * 0.48, wheelR, -length * 0.32],
      ];

  wheelPositions.forEach(([wx, wy, wz]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, isMoto ? 0.14 : 0.24, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, isMoto ? 0.15 : 0.25, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(tire, rim);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  // Headlights & Taillights (+Z is forward)
  const hlOffsets = isMoto ? [0] : [-width * 0.34, width * 0.34];
  hlOffsets.forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), headlightMat);
    hl.position.set(hx, chassis.position.y + 0.05, length * 0.5 + 0.02);
    group.add(hl);
    headlights.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), taillightMat);
    tl.position.set(hx, chassis.position.y + 0.05, -length * 0.5 - 0.02);
    group.add(tl);
  });

  return { group, wheels, headlights };
}

function getExteriorMat(style: PropertyListing['exteriorStyle'], mats: WorldMaterials): THREE.MeshStandardMaterial {
  if (style === 'glass_curtain') return mats.glassMat;
  if (style === 'exposed_brick') return mats.brickMat;
  if (style === 'heritage_plaster') return mats.plasterMat;
  return mats.travertineMat;
}

export function buildPropertyMesh(
  prop: PropertyListing,
  mats: WorldMaterials,
  activeConstruction?: ConstructionProject
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(prop.worldPos.x, 0, prop.worldPos.z);
  group.rotation.y = prop.worldPos.rotY;

  const { w, d, h } = prop.footprint;
  const wallMat = getExteriorMat(prop.exteriorStyle, mats);

  // If under active construction, build dynamic construction site stages!
  if (activeConstruction && !activeConstruction.completed) {
    return buildConstructionSiteGroup(prop, activeConstruction, mats);
  }

  // Vacant Land Plot
  if (prop.category === 'land') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mats.landDirtMat);
    pad.position.y = 0.12;
    pad.receiveShadow = true;
    group.add(pad);

    // Compound perimeter wall segments & corner pillars
    const wallH = 1.2;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.35), mats.plasterMat);
    p1.position.set(0, wallH * 0.5, -d * 0.48);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, wallH, d), mats.plasterMat);
    p2.position.set(-w * 0.48, wallH * 0.5, 0);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.35, wallH, d), mats.plasterMat);
    p3.position.set(w * 0.48, wallH * 0.5, 0);
    group.add(p1, p2, p3);

    // Corner boundary pillars
    [
      [-w * 0.48, -d * 0.48],
      [w * 0.48, -d * 0.48],
      [-w * 0.48, d * 0.48],
      [w * 0.48, d * 0.48],
    ].forEach(([cx, cz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), mats.travertineMat);
      pillar.position.set(cx, 0.9, cz);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // Plot signage board
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), mats.darkMetalMat);
    signPost.position.set(0, 1.4, d * 0.4);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.6, 0.18),
      new THREE.MeshStandardMaterial({
        color: prop.ownerType === 'player' ? 0x10b981 : 0xd4af37,
        roughness: 0.4,
        metalness: 0.25,
      })
    );
    signBoard.position.set(0, 2.4, d * 0.4);
    signBoard.castShadow = true;
    group.add(signPost, signBoard);
    return group;
  }

  // Ground Plinth / Landscaped Podium
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, d), mats.concreteMat);
  plinth.position.y = 0.3;
  plinth.receiveShadow = true;
  group.add(plinth);

  const isTower = prop.floors >= 6 || prop.subType === 'IT Park' || prop.subType === 'Shopping Mall';
  const isVilla = prop.subType === 'Villa' || prop.subType === 'Duplex House' || prop.subType === 'Independent House';
  const isWarehouse = prop.subType === 'Warehouse';

  if (isWarehouse) {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h, d * 0.82), mats.concreteMat);
    hull.position.y = 0.6 + h * 0.5;
    hull.castShadow = true;
    hull.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.8, d * 0.86), mats.darkMetalMat);
    roof.position.y = 0.6 + h + 0.4;
    roof.castShadow = true;
    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.2, 0.3), mats.craneYellowMat);
    bayDoor.position.set(0, 2.7, d * 0.41 + 0.1);
    group.add(hull, roof, bayDoor);
  } else if (isVilla) {
    // 2-tier modern luxury villa with cantilevered upper floor, glass terrace & pool
    const lowerMass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.52, d * 0.68), wallMat);
    lowerMass.position.set(-w * 0.06, 0.6 + h * 0.26, -d * 0.06);
    lowerMass.castShadow = true;
    lowerMass.receiveShadow = true;

    const glassLower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, h * 0.46, d * 0.52), mats.glassMat);
    glassLower.position.set(w * 0.08, 0.6 + h * 0.23, d * 0.1);

    const upperCantilever = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h * 0.46, d * 0.62), mats.travertineMat);
    upperCantilever.position.set(w * 0.04, 0.6 + h * 0.74, 0);
    upperCantilever.castShadow = true;

    const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.35, d * 0.28), mats.darkMetalMat);
    balconySlab.position.set(w * 0.04, 0.6 + h * 0.52, d * 0.34);
    balconySlab.castShadow = true;

    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 1.0, 0.12), mats.glassMat);
    balconyRail.position.set(w * 0.04, 0.6 + h * 0.52 + 0.65, d * 0.47);

    // Courtyard Pool
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.26, 0.18, d * 0.36),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.3 })
    );
    pool.position.set(w * 0.3, 0.66, d * 0.22);

    group.add(lowerMass, glassLower, upperCantilever, balconySlab, balconyRail, pool);
  } else if (isTower) {
    // High-rise apartment or Grade-A IT Tower with podium + main shaft + glass curtain + rooftop crown
    const podiumH = Math.min(6, h * 0.18);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, podiumH, d * 0.88), mats.travertineMat);
    podium.position.y = 0.6 + podiumH * 0.5;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    const towerH = h - podiumH;
    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, towerH, d * 0.68), wallMat);
    core.position.y = 0.6 + podiumH + towerH * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Glazed curtain wrap slightly proud of structural core
    const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.70, towerH * 0.94, d * 0.64), mats.glassMat);
    glassWrap.position.y = 0.6 + podiumH + towerH * 0.5;
    group.add(glassWrap);

    // Structural vertical fins
    const finCount = 3;
    for (let i = -1; i <= 1; i += 2 / (finCount - 1)) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, towerH + 1.2, d * 0.72), mats.darkMetalMat);
      fin.position.set(i * w * 0.26, 0.6 + podiumH + towerH * 0.5 + 0.4, 0);
      fin.castShadow = true;
      group.add(fin);
    }

    // Rooftop crown & MEP penthouse
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 2.2, d * 0.5), mats.darkMetalMat);
    crown.position.y = 0.6 + h + 1.1;
    crown.castShadow = true;
    group.add(crown);

    // Entrance canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.4, 3.2), mats.brassMat);
    canopy.position.set(0, 4.2, d * 0.46);
    canopy.castShadow = true;
    group.add(canopy);
  } else {
    // Mid-rise apartment / shop / commercial complex
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, h, d * 0.78), wallMat);
    body.position.y = 0.6 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, h * 0.82, d * 0.66), mats.glassMat);
    glassBand.position.y = 0.6 + h * 0.52;

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.8, d * 0.82), mats.travertineMat);
    parapet.position.y = 0.6 + h + 0.4;
    parapet.castShadow = true;

    const entrance = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.35, 2.6), mats.darkMetalMat);
    entrance.position.set(0, 3.6, d * 0.42);
    group.add(body, glassBand, parapet, entrance);
  }

  // Ownership / Availability status beacon trim on plinth front
  const markerColor =
    prop.ownerType === 'player' ? 0x10b981 : prop.ownerType === 'bank_auction' ? 0xf59e0b : 0x38bdf8;
  const plinthTrim = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.92, 0.16, 0.25),
    new THREE.MeshStandardMaterial({
      color: markerColor,
      emissive: new THREE.Color(markerColor),
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  plinthTrim.position.set(0, 0.62, d * 0.49);
  group.add(plinthTrim);

  return group;
}

export function buildConstructionSiteGroup(
  prop: PropertyListing,
  project: ConstructionProject,
  mats: WorldMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(prop.worldPos.x, 0, prop.worldPos.z);
  group.rotation.y = prop.worldPos.rotY;

  const w = prop.footprint.w;
  const d = prop.footprint.d;
  const stage = project.currentStageIndex; // 0..8
  const targetH = Math.max(10, project.spec.floors * 3.5);

  // Site Perimeter Blue/Yellow Safety Hoarding
  const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mats.landDirtMat);
  pad.position.y = 0.12;
  pad.receiveShadow = true;
  group.add(pad);

  // Stage 3+: Concrete Foundation Pad
  if (stage >= 3) {
    const found = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.8, d * 0.76), mats.concreteMat);
    found.position.y = 0.45;
    found.receiveShadow = true;
    group.add(found);
  }

  // Stage 4+: RCC Pillars & Rising Slabs
  const builtFloors = Math.max(1, Math.round((project.progressPct / 100) * project.spec.floors));
  const floorH = targetH / Math.max(1, project.spec.floors);
  if (stage >= 4) {
    for (let f = 0; f < builtFloors; f++) {
      const yBase = 0.8 + f * floorH;
      // 4 corner columns per floor
      [
        [-w * 0.3, -d * 0.28],
        [w * 0.3, -d * 0.28],
        [-w * 0.3, d * 0.28],
        [w * 0.3, d * 0.28],
      ].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, floorH, 0.65), mats.concreteMat);
        col.position.set(px, yBase + floorH * 0.5, pz);
        col.castShadow = true;
        group.add(col);
      });

      // Floor slab
      if (stage >= 5 || f < builtFloors - 1) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.35, d * 0.64), mats.concreteMat);
        slab.position.y = yBase + floorH;
        slab.castShadow = true;
        group.add(slab);
      }

      // Stage 6+: Brickwork & Partial Cladding
      if (stage >= 6 && f < builtFloors - 1) {
        const wallFill = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.64, floorH * 0.85, d * 0.60),
          stage >= 7 ? getExteriorMat(project.spec.exteriorStyle, mats) : mats.brickMat
        );
        wallFill.position.y = yBase + floorH * 0.5;
        wallFill.castShadow = true;
        group.add(wallFill);
      }
    }
  }

  // Animated Tower Crane (Stages 3..8)
  const cranePivot = new THREE.Group();
  const mastH = Math.max(16, targetH + 6);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, mastH, 1.1), mats.craneYellowMat);
  mast.position.set(-w * 0.36, mastH * 0.5, -d * 0.34);
  mast.castShadow = true;
  group.add(mast);

  cranePivot.position.set(-w * 0.36, mastH, -d * 0.34);
  cranePivot.name = 'towerCraneJib';
  const jib = new THREE.Mesh(new THREE.BoxGeometry(w * 1.15, 0.75, 0.75), mats.craneYellowMat);
  jib.position.set(w * 0.35, 0.3, 0);
  jib.castShadow = true;
  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 1.2), mats.concreteMat);
  counterWeight.position.set(-w * 0.2, 0.2, 0);
  const hookCable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 6), mats.darkMetalMat);
  hookCable.position.set(w * 0.65, -3.0, 0);
  cranePivot.add(jib, counterWeight, hookCable);
  group.add(cranePivot);

  return group;
}

export function buildCustomDesignerBuilding(spec: BuildingDesignSpec, mats: WorldMaterials): THREE.Group {
  const dummyProp: PropertyListing = {
    id: 'preview',
    title: spec.projectName,
    cityId: 'hyderabad',
    neighbourhoodId: 'jubilee_hills',
    category: spec.buildingType === 'Commercial Tower' || spec.buildingType === 'Shopping Complex' || spec.buildingType === 'Warehouse' ? 'commercial' : 'residential',
    subType:
      spec.buildingType === 'Commercial Tower'
        ? 'IT Park'
        : spec.buildingType === 'Luxury Villa'
          ? 'Villa'
          : spec.buildingType === 'Warehouse'
            ? 'Warehouse'
            : spec.buildingType === 'Independent House'
              ? 'Independent House'
              : 'Luxury Apartment',
    price: spec.estimatedMarketValue,
    marketValuation: spec.estimatedMarketValue,
    areaSqFt: 3000,
    floors: spec.floors,
    bedrooms: spec.bedroomsPerUnit,
    bathrooms: spec.bathroomsPerUnit,
    balconies: spec.balconies,
    parkingSlots: spec.parkingCapacity,
    condition: 100,
    monthlyRentEstimate: spec.estimatedMonthlyRent,
    ownerType: 'player',
    ownerName: 'Preview',
    legalStatus: 'clear_title',
    reraId: 'PREVIEW',
    ecStatus: 'Clear',
    zoning: 'Mixed-Use',
    sellerPersonality: 'corporate_developer',
    imageUrl: '',
    worldPos: { x: 0, z: 0, rotY: 0 },
    footprint: {
      w: spec.buildingType === 'Warehouse' ? 24 : 20,
      d: spec.buildingType === 'Warehouse' ? 20 : 18,
      h: Math.max(8, spec.floors * 3.6),
    },
    exteriorStyle: spec.exteriorStyle,
    interiorStyle: spec.interiorStyle,
    inspection: {
      inspected: true,
      structuralScore: 100,
      wallCondition: 100,
      electricalHealth: 100,
      plumbingHealth: 100,
      flooringQuality: 100,
      exteriorScore: 100,
      legalVerified: true,
      issues: [],
      estimatedRepairTotal: 0,
    },
    listedForSale: false,
    listedForRent: false,
    askingRent: spec.estimatedMonthlyRent,
  };

  return buildPropertyMesh(dummyProp, mats);
}

export function buildHyderabadLandmarks(mats: WorldMaterials, textures: ProceduralTextureSet): {
  landmarksGroup: THREE.Group;
  metroTrain: THREE.Group;
  waterMesh: THREE.Mesh;
} {
  const landmarksGroup = new THREE.Group();

  // 1. Durgam Cheruvu Lake Basin (x: 12..68, z: -68..68)
  const waterGeo = new THREE.PlaneGeometry(58, 134, 16, 16);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x164e63,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(40, -0.15, 0);
  waterMesh.receiveShadow = true;
  landmarksGroup.add(waterMesh);

  // Lake Retaining Embankment Walls
  const shoreMat = mats.concreteMat;
  const shoreW = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 136), shoreMat);
  shoreW.position.set(11, 0.2, 0);
  const shoreE = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 136), shoreMat);
  shoreE.position.set(69, 0.2, 0);
  landmarksGroup.add(shoreW, shoreE);

  // 2. Durgam Cheruvu Cable-Stayed Bridge along z = 0 (x: 10..70)
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(62, 0.8, 15), shoreMat);
  bridgeDeck.position.set(40, 0.1, 0);
  bridgeDeck.receiveShadow = true;
  landmarksGroup.add(bridgeDeck);

  // Twin Concrete A-Frame Pylons & Stay Cables
  [24, 56].forEach((px) => {
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 28, 1.5), mats.travertineMat);
    pylonL.position.set(px, 14, -7.2);
    pylonL.castShadow = true;
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 28, 1.5), mats.travertineMat);
    pylonR.position.set(px, 14, 7.2);
    pylonR.castShadow = true;
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 15.6), mats.travertineMat);
    crossBeam.position.set(px, 24, 0);
    landmarksGroup.add(pylonL, pylonR, crossBeam);

    // Stay Cables fanning to deck
    [-12, -7, 7, 12].forEach((dx) => {
      [-7.0, 7.0].forEach((pz) => {
        const start = new THREE.Vector3(px, 25, pz);
        const end = new THREE.Vector3(px + dx, 0.8, pz);
        const len = start.distanceTo(end);
        const cable = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, len, 6),
          mats.brassMat
        );
        cable.position.copy(start).add(end).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
        landmarksGroup.add(cable);
      });
    });
  });

  // 3. HITEC Cyber Towers Rotunda Landmark at (82, -80)
  const cyberGroup = new THREE.Group();
  cyberGroup.position.set(92, 0, -80);
  const cyberBase = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.5, 2, 24), mats.travertineMat);
  cyberBase.position.y = 1;
  const cyberDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.2, 20, 24, 1, false, 0, Math.PI * 1.45),
    mats.travertineMat
  );
  cyberDrum.position.y = 12;
  cyberDrum.rotation.y = Math.PI * 0.7;
  cyberDrum.castShadow = true;
  const cyberGlassCore = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 22, 20), mats.glassMat);
  cyberGlassCore.position.y = 12;
  cyberGlassCore.castShadow = true;
  const cyberSpire = new THREE.Mesh(new THREE.ConeGeometry(3, 6, 12), mats.brassMat);
  cyberSpire.position.y = 26;
  cyberGroup.add(cyberBase, cyberDrum, cyberGlassCore, cyberSpire);
  landmarksGroup.add(cyberGroup);

  // 4. Elevated Hyderabad Metro Viaduct along x = -80 (z = -240..240)
  const viaductBeam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.4, 490), mats.concreteMat);
  viaductBeam.position.set(-74, 8.2, 0);
  viaductBeam.castShadow = true;
  landmarksGroup.add(viaductBeam);

  for (let z = -220; z <= 220; z += 36) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 8.2, 12), mats.concreteMat);
    pier.position.set(-74, 4.1, z);
    pier.castShadow = true;
    landmarksGroup.add(pier);
  }

  // Animated 3-Car Hyderabad Metro Train
  const metroTrain = new THREE.Group();
  metroTrain.position.set(-74, 9.6, 0);
  const metroBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.65,
    roughness: 0.2,
    clearcoat: 0.8,
  });
  const metroStripeMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.3,
  });
  [-13, 0, 13].forEach((cz) => {
    const car = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 12), metroBodyMat);
    car.position.z = cz;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.45, 12), metroStripeMat);
    stripe.position.set(0, -0.4, cz);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.95, 10.6), mats.glassMat);
    windows.position.set(0, 0.35, cz);
    metroTrain.add(car, stripe, windows);
  });
  landmarksGroup.add(metroTrain);

  // Decorative Park Plaza at (-40, -40) Jubilee Park
  const parkLawn = new THREE.Mesh(
    new THREE.BoxGeometry(54, 0.2, 54),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.9 })
  );
  parkLawn.position.set(-40, 0.1, -40);
  parkLawn.receiveShadow = true;
  const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 0.8, 24), mats.marbleMat);
  fountainRim.position.set(-40, 0.5, -40);
  const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.7, 24), waterMat);
  fountainWater.position.set(-40, 0.55, -40);
  landmarksGroup.add(parkLawn, fountainRim, fountainWater);

  return { landmarksGroup, metroTrain, waterMesh };
}

export function buildInteriorInspectionScene(prop: PropertyListing, mats: WorldMaterials): {
  root: THREE.Group;
  hotspots: Array<{ id: string; label: string; position: THREE.Vector3; system: string }>;
} {
  const root = new THREE.Group();
  const hotspots: Array<{ id: string; label: string; position: THREE.Vector3; system: string }> = [];

  const floorW = prop.category === 'commercial' ? 18 : 14;
  const floorD = prop.category === 'commercial' ? 14 : 11;

  // Italian Marble or Concrete Floor Slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(floorW, 0.4, floorD), mats.marbleMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  root.add(floor);

  // Cutaway Back & Left Architectural Walls (leaves front & right open for cinematic camera inspection)
  const wallH = 3.6;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(floorW, wallH, 0.3), mats.plasterMat);
  backWall.position.set(0, wallH * 0.5, -floorD * 0.5);
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, floorD), mats.travertineMat);
  leftWall.position.set(-floorW * 0.5, wallH * 0.5, 0);
  leftWall.receiveShadow = true;

  // Interior Partition Wall dividing Living & Bedroom/Office Zone
  const partition = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, floorD * 0.62), mats.plasterMat);
  partition.position.set(1.2, wallH * 0.5, -floorD * 0.19);
  partition.castShadow = true;
  root.add(backWall, leftWall, partition);

  // Panoramic Window Wall on Right
  const glassWindow = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH * 0.86, floorD * 0.72), mats.glassMat);
  glassWindow.position.set(floorW * 0.5, wallH * 0.52, 0);
  root.add(glassWindow);

  // Teak Wood & Designer Furniture
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.5, metalness: 0.05 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.88 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 });

  // Living Room Sofa Set & Coffee Table
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 1.15), fabricMat);
  sofaBase.position.set(-3.2, 0.35, -1.8);
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.25), fabricMat);
  sofaBack.position.set(-3.2, 0.72, -2.28);
  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 1.0), teakMat);
  coffeeTable.position.set(-3.2, 0.25, -0.1);
  coffeeTable.castShadow = true;
  root.add(sofaBase, sofaBack, coffeeTable);

  // Kitchen Counter & Appliances (Back Left)
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 0.85), darkSlateMat);
  kitchenCounter.position.set(-4.2, 0.48, -floorD * 0.5 + 0.65);
  kitchenCounter.castShadow = true;
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.85), mats.darkMetalMat);
  fridge.position.set(-1.6, 1.0, -floorD * 0.5 + 0.65);
  fridge.castShadow = true;
  root.add(kitchenCounter, fridge);

  // Master Bed or Executive Conference Desk (Right Zone)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.6), teakMat);
  bedFrame.position.set(4.1, 0.23, -1.4);
  bedFrame.castShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 2.3), fabricMat);
  mattress.position.set(4.1, 0.52, -1.35);
  root.add(bedFrame, mattress);

  // Electrical Distribution Box & Plumbing Stack Fixtures
  const dbBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.14), mats.darkMetalMat);
  dbBox.position.set(-floorW * 0.5 + 0.2, 1.75, 2.4);
  const plumbingPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, wallH, 10), mats.brassMat);
  plumbingPipe.position.set(1.0, wallH * 0.5, -floorD * 0.5 + 0.35);
  root.add(dbBox, plumbingPipe);

  hotspots.push(
    { id: 'hs-living', label: 'Living & Flooring', position: new THREE.Vector3(-3.2, 1.1, -0.5), system: 'Flooring' },
    { id: 'hs-walls', label: 'Wall & Plaster Finish', position: new THREE.Vector3(0, 2.0, -floorD * 0.5 + 0.4), system: 'Walls & Paint' },
    { id: 'hs-elec', label: 'Electrical Distribution', position: new THREE.Vector3(-floorW * 0.5 + 0.5, 1.8, 2.4), system: 'Electrical' },
    { id: 'hs-plumb', label: 'Plumbing & Risers', position: new THREE.Vector3(1.0, 1.8, -floorD * 0.5 + 0.6), system: 'Plumbing' },
    { id: 'hs-bed', label: 'Master Suite / Office', position: new THREE.Vector3(4.1, 1.1, -1.4), system: 'Structural' }
  );

  return { root, hotspots };
}
