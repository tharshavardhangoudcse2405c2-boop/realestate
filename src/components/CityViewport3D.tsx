import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../engine/audio';
import { createProceduralTextureSet } from '../engine/textures';
import {
  buildCharacterModel,
  buildHyderabadLandmarks,
  buildPropertyMesh,
  buildVehicleModel,
  createWorldMaterials,
} from '../engine/worldBuilder';
import { GameState, NeighbourhoodId, PropertyListing } from '../types/game';

interface CityViewport3DProps {
  gameState: GameState;
  teleportTarget: { x: number; z: number; nonce: number } | null;
  onSelectProperty: (property: PropertyListing) => void;
  onNearPropertyChange: (property: PropertyListing | null) => void;
  onNeighbourhoodChange: (neighbourhoodId: NeighbourhoodId) => void;
  onToggleDrive: () => void;
  onSpeedChange: (speedKmh: number) => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();

const ROAD_COORDS = [-240, -160, -80, 0, 80, 160, 240];

export const CityViewport3D: React.FC<CityViewport3DProps> = ({
  gameState,
  teleportTarget,
  onSelectProperty,
  onNearPropertyChange,
  onNeighbourhoodChange,
  onToggleDrive,
  onSpeedChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs to share live React props with the single-mount Three.js loop
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const callbacksRef = useRef({
    onSelectProperty,
    onNearPropertyChange,
    onNeighbourhoodChange,
    onToggleDrive,
    onSpeedChange,
  });
  callbacksRef.current = {
    onSelectProperty,
    onNearPropertyChange,
    onNeighbourhoodChange,
    onToggleDrive,
    onSpeedChange,
  };

  // Virtual joystick ref for mobile touch
  const joystickRef = useRef<{ dx: number; dy: number; active: boolean }>({ dx: 0, dy: 0, active: false });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const teleportAppliedNonce = useRef<number>(0);
  const playerPhysicsRef = useRef({
    x: gameState.playerPos.x,
    z: gameState.playerPos.z,
    rotY: gameState.playerPos.rotY,
    speed: 0,
    camYaw: 0.35,
    camPitch: 0.42,
    camDist: 14,
  });

  // Sync teleport requests
  useEffect(() => {
    if (teleportTarget && teleportTarget.nonce !== teleportAppliedNonce.current) {
      teleportAppliedNonce.current = teleportTarget.nonce;
      playerPhysicsRef.current.x = teleportTarget.x;
      playerPhysicsRef.current.z = teleportTarget.z;
      playerPhysicsRef.current.speed = 0;
    }
  }, [teleportTarget]);

  // Ref for rebuilding dynamic property meshes & updating atmosphere when state changes
  const syncWorldStateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncWorldStateRef.current?.();
  }, [
    gameState.properties,
    gameState.constructions,
    gameState.drivingVehicleId,
    gameState.character,
    gameState.settings.timeOfDay,
    gameState.settings.weather,
    gameState.settings.graphicsQuality,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.FogExp2(0xdbeafe, 0.0024);

    const camera = new THREE.PerspectiveCamera(56, container.clientWidth / container.clientHeight, 0.5, 900);

    // 2. Mandatory RoomEnvironment PMREM for metallic & glass PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. 3-Point Warm/Cool Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sunLight.position.set(120, 140, 80);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.camera.left = -160;
    sunLight.shadow.camera.right = 160;
    sunLight.shadow.camera.top = 160;
    sunLight.shadow.camera.bottom = -160;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.45);
    rimLight.position.set(-100, 60, -120);
    scene.add(rimLight);

    // 4. Procedural PBR Textures & Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextureSet(maxAniso);
    const mats = createWorldMaterials(textures, isSoftwareGl);

    // 5. Base City Ground & Road Grid
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const groundTex = textures.sidewalk.clone();
    groundTex.repeat.set(60, 60);
    groundTex.needsUpdate = true;
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      color: 0x64748b,
      roughness: 0.9,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.25;
    ground.receiveShadow = true;
    worldGroup.add(ground);

    // City Block Pads (36 blocks between arterial avenues)
    const blockCenters = [-200, -120, -40, 40, 120, 200];
    const blockGeo = new THREE.BoxGeometry(64, 0.28, 64);
    const blockMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.88, metalness: 0.03 });
    blockCenters.forEach((bx) => {
      blockCenters.forEach((bz) => {
        // Leave Durgam Cheruvu lake area clear
        if (bx === 40 && Math.abs(bz) === 40) return;
        const block = new THREE.Mesh(blockGeo, blockMat);
        block.position.set(bx, -0.05, bz);
        block.receiveShadow = true;
        worldGroup.add(block);
      });
    });

    // Asphalt Roads along X and Z
    const roadTexV = textures.asphalt.clone();
    roadTexV.repeat.set(1, 32);
    roadTexV.needsUpdate = true;
    const roadMatV = new THREE.MeshStandardMaterial({ map: roadTexV, roughness: 0.78, metalness: 0.05 });

    const roadTexH = textures.asphalt.clone();
    roadTexH.rotation = Math.PI / 2;
    roadTexH.repeat.set(1, 32);
    roadTexH.needsUpdate = true;
    const roadMatH = new THREE.MeshStandardMaterial({ map: roadTexH, roughness: 0.78, metalness: 0.05 });

    ROAD_COORDS.forEach((rc) => {
      const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(14, 620), roadMatV);
      roadZ.rotation.x = -Math.PI / 2;
      roadZ.position.set(rc, -0.08, 0);
      roadZ.receiveShadow = true;
      worldGroup.add(roadZ);

      const roadX = new THREE.Mesh(new THREE.PlaneGeometry(620, 14), roadMatH);
      roadX.rotation.x = -Math.PI / 2;
      roadX.position.set(0, -0.06, rc);
      roadX.receiveShadow = true;
      worldGroup.add(roadX);
    });

    // 6. Hyderabad Landmarks (Cable Bridge, Lake, Cyber Towers, Metro Viaduct)
    const { landmarksGroup, metroTrain, waterMesh } = buildHyderabadLandmarks(mats, textures);
    worldGroup.add(landmarksGroup);

    // 7. Instanced Trees & Streetlights along boulevards
    const treeCount = 120;
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
    const canopyGeo = new THREE.DodecahedronGeometry(2.1, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2f6e37, roughness: 0.85 });

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunkInst.castShadow = !isSoftwareGl;
    canopyInst.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let tIdx = 0;
    for (let i = 0; i < treeCount; i++) {
      const rx = ROAD_COORDS[i % ROAD_COORDS.length] + (i % 2 === 0 ? 9.5 : -9.5);
      const rz = -230 + ((i * 37) % 460);
      if (rx > 8 && rx < 72 && Math.abs(rz) < 70) continue; // skip lake
      const s = 0.85 + (i % 5) * 0.08;
      dummy.position.set(rx, 1.6 * s, rz);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(rx, 3.8 * s, rz);
      dummy.scale.set(s * 1.1, s * 0.95, s * 1.1);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(tIdx, dummy.matrix);
      tint.setHSL(0.31 + (i % 4) * 0.015, 0.45, 0.28 + (i % 3) * 0.04);
      canopyInst.setColorAt(tIdx, tint);
      tIdx++;
    }
    trunkInst.count = tIdx;
    canopyInst.count = tIdx;
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    worldGroup.add(trunkInst, canopyInst);

    // Streetlights
    const lampCount = 84;
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.5, 6);
    const poleMat = mats.darkMetalMat;
    const bulbGeo = new THREE.BoxGeometry(0.8, 0.22, 0.4);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.2,
    });
    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCount);
    let lIdx = 0;
    for (let r = 0; r < ROAD_COORDS.length; r++) {
      for (let step = -200; step <= 200; step += 40) {
        if (lIdx >= lampCount) break;
        const lx = ROAD_COORDS[r] - 8.2;
        dummy.position.set(lx, 3.25, step);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleInst.setMatrixAt(lIdx, dummy.matrix);

        dummy.position.set(lx + 0.4, 6.45, step);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(lIdx, dummy.matrix);
        lIdx++;
      }
    }
    poleInst.count = lIdx;
    bulbInst.count = lIdx;
    poleInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    poleInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    worldGroup.add(poleInst, bulbInst);

    // 8. Ambient AI Traffic Vehicles cruising avenues
    const trafficUnits: Array<{
      mesh: THREE.Group;
      axis: 'x' | 'z';
      laneCoord: number;
      pos: number;
      dir: 1 | -1;
      speed: number;
    }> = [];
    const trafficColors = ['#e2e8f0', '#334155', '#b91c1c', '#1d4ed8', '#f59e0b', '#0f766e'];
    for (let i = 0; i < 8; i++) {
      const dummyVeh = {
        ...stateRef.current.vehicles[1],
        colorHex: trafficColors[i % trafficColors.length],
        category: i % 3 === 0 ? ('SUV' as const) : ('Sedan' as const),
      };
      const built = buildVehicleModel(dummyVeh, isSoftwareGl);
      const axis = i % 2 === 0 ? 'z' : 'x';
      const dir = i % 4 < 2 ? 1 : -1;
      const road = ROAD_COORDS[(i + 1) % (ROAD_COORDS.length - 1)];
      const laneOffset = dir === 1 ? 3.2 : -3.2;
      trafficUnits.push({
        mesh: built.group,
        axis,
        laneCoord: road + laneOffset,
        pos: -200 + i * 52,
        dir,
        speed: 10 + (i % 3) * 3.5,
      });
      scene.add(built.group);
    }

    // 9. Dynamic Properties Group (rebuilt cleanly when state changes)
    const propertiesGroup = new THREE.Group();
    scene.add(propertiesGroup);
    const propertyHitBoxes: THREE.Mesh[] = [];
    const craneJibs: THREE.Object3D[] = [];

    // 10. Playable Character & Active Vehicle
    let playerActor = buildCharacterModel(stateRef.current.character);
    scene.add(playerActor.group);

    let activeVehicleActor = buildVehicleModel(stateRef.current.vehicles[1], isSoftwareGl);
    activeVehicleActor.group.visible = false;
    scene.add(activeVehicleActor.group);

    // 11. Monsoon Rain Particle System
    const rainCount = isSoftwareGl ? 600 : 1800;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 140;
      rainPositions[i * 3 + 1] = Math.random() * 55;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.35,
      transparent: true,
      opacity: 0.65,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    const rebuildDynamicActorsAndProps = () => {
      const st = stateRef.current;

      // Clear old properties & hitboxes
      while (propertiesGroup.children.length > 0) {
        propertiesGroup.remove(propertiesGroup.children[0]);
      }
      propertyHitBoxes.length = 0;
      craneJibs.length = 0;

      st.properties.forEach((prop) => {
        const activeCon = st.constructions.find((c) => c.landPropertyId === prop.id && !c.completed);
        const meshGroup = buildPropertyMesh(prop, mats, activeCon);
        propertiesGroup.add(meshGroup);

        meshGroup.traverse((child) => {
          if (child.name === 'towerCraneJib') craneJibs.push(child);
        });

        // Simplified invisible raycast collider box on layer 1
        const hitGeo = new THREE.BoxGeometry(prop.footprint.w, Math.max(8, prop.footprint.h), prop.footprint.d);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitBox = new THREE.Mesh(hitGeo, hitMat);
        hitBox.position.set(prop.worldPos.x, Math.max(4, prop.footprint.h * 0.5), prop.worldPos.z);
        hitBox.rotation.y = prop.worldPos.rotY;
        hitBox.layers.set(1);
        hitBox.userData.propertyId = prop.id;
        propertiesGroup.add(hitBox);
        propertyHitBoxes.push(hitBox);
      });

      // Rebuild character appearance if changed
      scene.remove(playerActor.group);
      playerActor = buildCharacterModel(st.character);
      scene.add(playerActor.group);

      // Rebuild vehicle if drivingVehicleId changed
      scene.remove(activeVehicleActor.group);
      const veh = st.vehicles.find((v) => v.id === st.drivingVehicleId) ?? st.vehicles.find((v) => v.owned) ?? st.vehicles[1];
      activeVehicleActor = buildVehicleModel(veh, isSoftwareGl);
      activeVehicleActor.group.visible = Boolean(st.drivingVehicleId);
      playerActor.group.visible = !st.drivingVehicleId;
      scene.add(activeVehicleActor.group);

      // Atmosphere: Time of Day & Weather & Graphics Quality
      const tod = st.settings.timeOfDay;
      const weather = st.settings.weather;
      const isNight = tod === 'night';
      const isGolden = tod === 'golden_hour';

      let skyHex = 0xbae6fd;
      let sunColor = 0xfff8e7;
      let sunInt = 1.9;
      let hemiInt = 0.72;
      let sunPos: [number, number, number] = [110, 150, 90];

      if (tod === 'morning') {
        skyHex = 0xdbeafe;
        sunColor = 0xffedd5;
        sunInt = 1.75;
        sunPos = [140, 85, 60];
      } else if (isGolden) {
        skyHex = 0xf5c89b;
        sunColor = 0xfdba74;
        sunInt = 2.05;
        hemiInt = 0.62;
        sunPos = [-150, 52, 80];
      } else if (isNight) {
        skyHex = 0x0b1220;
        sunColor = 0x93c5fd;
        sunInt = 0.48;
        hemiInt = 0.35;
        sunPos = [-80, 120, -60];
      }

      if (weather === 'monsoon_rain') {
        skyHex = isNight ? 0x090e18 : 0x64748b;
        sunInt *= 0.6;
        rainPoints.visible = true;
        soundEngine.setWeatherRain(true);
      } else if (weather === 'overcast') {
        skyHex = isNight ? 0x0b1220 : 0x94a3b8;
        sunInt *= 0.75;
        rainPoints.visible = false;
        soundEngine.setWeatherRain(false);
      } else {
        rainPoints.visible = false;
        soundEngine.setWeatherRain(false);
      }

      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, weather === 'monsoon_rain' ? 0.0042 : 0.0022);
      sunLight.color.setHex(sunColor);
      sunLight.intensity = sunInt;
      sunLight.position.set(...sunPos);
      hemiLight.intensity = hemiInt;

      // Emissive glass facades & streetlights at dusk/night
      mats.glassMat.emissiveIntensity = isNight ? 0.85 : isGolden ? 0.28 : 0.06;
      bulbMat.emissiveIntensity = isNight ? 1.8 : isGolden ? 0.8 : 0.15;

      // Quality scaling
      const q = st.settings.graphicsQuality;
      if (!isSoftwareGl) {
        renderer.setPixelRatio(q === 'ultra' ? Math.min(window.devicePixelRatio, 2) : q === 'high' ? Math.min(window.devicePixelRatio, 1.5) : 1);
        renderer.shadowMap.enabled = q !== 'low';
        sunLight.castShadow = q !== 'low';
      }
    };

    syncWorldStateRef.current = rebuildDynamicActorsAndProps;
    rebuildDynamicActorsAndProps();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 12. Input Listeners (Keyboard, Pointer Drag Orbit, Click Raycast, Scroll Zoom)
    const keys: Record<string, boolean> = {};
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointer = { x: 0, y: 0 };

    const onKeyDown = (e: KeyboardEvent) => {
      // Skip movement keys if typing inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      keys[e.code] = true;
      if (e.code === 'KeyF') {
        callbacksRef.current.onToggleDrive();
      } else if (e.code === 'KeyH') {
        soundEngine.playHorn();
      } else if (e.code === 'KeyE') {
        // Inspect nearest property
        const p = playerPhysicsRef.current;
        let closest: PropertyListing | null = null;
        let bestDist = 34;
        for (const prop of stateRef.current.properties) {
          const d = Math.hypot(prop.worldPos.x - p.x, prop.worldPos.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            closest = prop;
          }
        }
        if (closest) callbacksRef.current.onSelectProperty(closest);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.init();
      isDragging = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointer = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      lastPointer = { x: e.clientX, y: e.clientY };
      playerPhysicsRef.current.camYaw -= dx * 0.006;
      playerPhysicsRef.current.camPitch = THREE.MathUtils.clamp(playerPhysicsRef.current.camPitch + dy * 0.005, 0.14, 1.15);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        _rayOrigin.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _rayOrigin.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_rayOrigin, camera);
        const hits = raycaster.intersectObjects(propertyHitBoxes, false);
        if (hits.length > 0) {
          const propId = hits[0].object.userData.propertyId as string;
          const matched = stateRef.current.properties.find((pr) => pr.id === propId);
          if (matched) callbacksRef.current.onSelectProperty(matched);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      playerPhysicsRef.current.camDist = THREE.MathUtils.clamp(playerPhysicsRef.current.camDist + e.deltaY * 0.015, 7, 46);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // 13. Continuous Game Loop with Software-WebGL afterDraw Pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastNearId: string | null = null;
    let lastNbId: NeighbourhoodId = stateRef.current.currentNeighbourhood;
    let hudSyncAccum = 0;
    let walkPhase = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.08, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const p = playerPhysicsRef.current;
      const isDriving = Boolean(st.drivingVehicleId);

      // Movement Inputs (Keyboard + Mobile Virtual Joystick)
      let forward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
      let turn = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);

      if (joystickRef.current.active) {
        forward = -joystickRef.current.dy;
        turn = -joystickRef.current.dx;
      }

      if (isDriving) {
        const veh = st.vehicles.find((v) => v.id === st.drivingVehicleId);
        const maxSpeed = veh ? (veh.topSpeedKmh / 3.6) * 0.72 : 32;
        const accel = forward !== 0 ? forward * 24 : -p.speed * 2.4;
        p.speed = THREE.MathUtils.clamp(p.speed + accel * dt, -10, maxSpeed);
        if (Math.abs(p.speed) > 0.4) {
          const steerDir = p.speed >= 0 ? 1 : -1;
          p.rotY += turn * 2.1 * steerDir * dt;
        }
        p.x += Math.sin(p.rotY) * p.speed * dt;
        p.z += Math.cos(p.rotY) * p.speed * dt;

        activeVehicleActor.group.position.set(p.x, 0, p.z);
        activeVehicleActor.group.rotation.y = p.rotY;
        activeVehicleActor.wheels.forEach((w) => {
          w.rotation.x += p.speed * dt * 1.4;
        });
        soundEngine.setDrivingState(true, Math.abs(p.speed) / maxSpeed);
      } else {
        const sprint = keys['ShiftLeft'] || keys['ShiftRight'] ? 1.75 : 1.0;
        const moveSpeed = 11 * sprint;
        let vx = 0;
        let vz = 0;

        if (Math.abs(forward) > 0.05 || Math.abs(turn) > 0.05) {
          const camSin = Math.sin(p.camYaw);
          const camCos = Math.cos(p.camYaw);
          // Camera-relative walk direction
          vx = (-camSin * forward - camCos * turn);
          vz = (-camCos * forward + camSin * turn);
          const len = Math.hypot(vx, vz) || 1;
          vx /= len;
          vz /= len;
          p.x += vx * moveSpeed * dt;
          p.z += vz * moveSpeed * dt;
          p.rotY = Math.atan2(vx, vz);
          p.speed = moveSpeed;

          walkPhase += dt * (sprint > 1 ? 14 : 9);
          const swing = Math.sin(walkPhase) * 0.58;
          playerActor.leftLeg.rotation.x = swing;
          playerActor.rightLeg.rotation.x = -swing;
          playerActor.leftArm.rotation.x = -swing * 0.7;
          playerActor.rightArm.rotation.x = swing * 0.7;
        } else {
          p.speed = 0;
          playerActor.leftLeg.rotation.x = THREE.MathUtils.damp(playerActor.leftLeg.rotation.x, 0, 10, dt);
          playerActor.rightLeg.rotation.x = THREE.MathUtils.damp(playerActor.rightLeg.rotation.x, 0, 10, dt);
          playerActor.leftArm.rotation.x = THREE.MathUtils.damp(playerActor.leftArm.rotation.x, 0, 10, dt);
          playerActor.rightArm.rotation.x = THREE.MathUtils.damp(playerActor.rightArm.rotation.x, 0, 10, dt);
        }

        playerActor.group.position.set(p.x, 0, p.z);
        playerActor.group.rotation.y = p.rotY;
        soundEngine.setDrivingState(false, 0);
      }

      // Clamp to city bounds
      p.x = THREE.MathUtils.clamp(p.x, -265, 265);
      p.z = THREE.MathUtils.clamp(p.z, -265, 265);

      // Update Sun Shadow target around player for crisp shadows everywhere
      sunLight.target.position.set(p.x, 0, p.z);
      sunLight.position.x = p.x + (st.settings.timeOfDay === 'golden_hour' ? -130 : 110);
      sunLight.position.z = p.z + 80;

      // Smooth Exponentially Damped Third-Person Camera
      const dist = isDriving ? p.camDist + 3.5 : p.camDist;
      const desiredYaw = isDriving && Math.abs(p.speed) > 4 && !isDragging ? p.rotY + Math.PI : p.camYaw;
      if (isDriving && Math.abs(p.speed) > 4 && !isDragging) {
        p.camYaw = THREE.MathUtils.damp(p.camYaw, desiredYaw, 1.8, dt);
      }

      _camTarget.set(p.x, isDriving ? 1.8 : 2.1, p.z);
      _camDesired.set(
        p.x + Math.sin(p.camYaw) * Math.cos(p.camPitch) * dist,
        Math.sin(p.camPitch) * dist + 1.6,
        p.z + Math.cos(p.camYaw) * Math.cos(p.camPitch) * dist
      );
      camera.position.lerp(_camDesired, 1 - Math.exp(-8 * dt));
      camera.lookAt(_camTarget);

      // Speed FOV widening while driving
      const targetFov = isDriving ? 56 + Math.min(12, Math.abs(p.speed) * 0.35) : 56;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
        camera.updateProjectionMatrix();
      }

      // Animate Metro Train along Viaduct (x = -74)
      metroTrain.position.z = ((elapsed * 22 + 240) % 480) - 240;

      // Animate Construction Tower Cranes
      for (let i = 0; i < craneJibs.length; i++) {
        craneJibs[i].rotation.y = Math.sin(elapsed * 0.25 + i) * 1.1;
      }

      // Animate AI Traffic Vehicles
      for (let i = 0; i < trafficUnits.length; i++) {
        const tv = trafficUnits[i];
        tv.pos += tv.dir * tv.speed * dt;
        if (tv.pos > 250) tv.pos = -250;
        if (tv.pos < -250) tv.pos = 250;
        if (tv.axis === 'z') {
          tv.mesh.position.set(tv.laneCoord, 0, tv.pos);
          tv.mesh.rotation.y = tv.dir === 1 ? 0 : Math.PI;
        } else {
          tv.mesh.position.set(tv.pos, 0, tv.laneCoord);
          tv.mesh.rotation.y = tv.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
      }

      // Animate Monsoon Rain
      if (rainPoints.visible) {
        rainPoints.position.set(p.x, 0, p.z);
        const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= 42 * dt;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 52;
        }
        posAttr.needsUpdate = true;
      }

      // Subtle water shimmer
      waterMesh.position.y = -0.15 + Math.sin(elapsed * 1.4) * 0.03;

      // Periodic HUD Sync (every 0.2s) for nearest property, neighbourhood & speed
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.2) {
        hudSyncAccum = 0;
        callbacksRef.current.onSpeedChange(isDriving ? Math.round(Math.abs(p.speed) * 3.6) : 0);

        let nearestProp: PropertyListing | null = null;
        let minDist = 30;
        for (const pr of st.properties) {
          const d = Math.hypot(pr.worldPos.x - p.x, pr.worldPos.z - p.z);
          if (d < minDist) {
            minDist = d;
            nearestProp = pr;
          }
        }
        const nextNearId = nearestProp ? nearestProp.id : null;
        if (nextNearId !== lastNearId) {
          lastNearId = nextNearId;
          callbacksRef.current.onNearPropertyChange(nearestProp);
        }

        let bestNb = st.neighbourhoods[0];
        let bestNbDist = Infinity;
        for (const nb of st.neighbourhoods) {
          const d = Math.hypot(nb.worldX - p.x, nb.worldZ - p.z);
          if (d < bestNbDist) {
            bestNbDist = d;
            bestNb = nb;
          }
        }
        if (bestNb && bestNb.id !== lastNbId) {
          lastNbId = bestNb.id;
          callbacksRef.current.onNeighbourhoodChange(bestNb.id);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      soundEngine.setDrivingState(false, 0);
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Touch Virtual Joystick Handlers (Mobile & Tablet support)
  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joystickRef.current.active = true;
  };
  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = 36;
    const rawX = touch.clientX - cx;
    const rawY = touch.clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clampedX = dist > maxR ? (rawX / dist) * maxR : rawX;
    const clampedY = dist > maxR ? (rawY / dist) * maxR : rawY;
    joystickRef.current.dx = clampedX / maxR;
    joystickRef.current.dy = clampedY / maxR;
    setJoyKnob({ x: clampedX, y: clampedY });
  };
  const handleJoyEnd = () => {
    joystickRef.current = { dx: 0, dy: 0, active: false };
    setJoyKnob({ x: 0, y: 0 });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0F17]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0F17]/95 text-slate-200 p-6 text-center z-40">
          <div className="max-w-md space-y-2">
            <h2 className="text-xl font-semibold text-amber-400">3D Graphics Context Interrupted</h2>
            <p className="text-sm text-slate-400">Restoring photorealistic Hyderabad viewport...</p>
          </div>
        </div>
      )}

      {/* Mobile Touch Virtual Joystick (bottom-left above dock on touch screens) */}
      <div
        className="md:hidden absolute bottom-24 left-5 w-24 h-24 rounded-full border border-white/20 bg-slate-950/75 flex items-center justify-center touch-none z-20"
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
      >
        <div
          className="w-10 h-10 rounded-full bg-amber-500/85 border border-amber-300 shadow-lg"
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
        />
      </div>
    </div>
  );
};
