import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createProceduralTextureSet } from '../engine/textures';
import {
  buildCustomDesignerBuilding,
  buildInteriorInspectionScene,
  createWorldMaterials,
} from '../engine/worldBuilder';
import { BuildingDesignSpec, PropertyListing } from '../types/game';

interface MiniPreview3DProps {
  mode: 'interior' | 'designer';
  property?: PropertyListing;
  designSpec?: BuildingDesignSpec;
  focusSystem?: string | null;
  onSelectHotspot?: (system: string) => void;
}

export const MiniPreview3D: React.FC<MiniPreview3DProps> = ({
  mode,
  property,
  designSpec,
  focusSystem,
  onSelectHotspot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rebuildRef = useRef<(() => void) | null>(null);
  const propsRef = useRef({ mode, property, designSpec, focusSystem, onSelectHotspot });
  propsRef.current = { mode, property, designSpec, focusSystem, onSelectHotspot };

  useEffect(() => {
    rebuildRef.current?.();
  }, [mode, property?.id, designSpec, focusSystem]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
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
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 40, 140);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.2, 240);
    camera.position.set(16, 12, 18);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 6;
    controls.maxDistance = 65;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    scene.environment = pmrem.fromScene(env, 0.04).texture;
    env.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xbfdbfe, 0x1e293b, 0.8);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d6, 1.85);
    key.position.set(22, 32, 18);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rim.position.set(-18, 12, -16);
    scene.add(rim);

    const textures = createProceduralTextureSet(renderer.capabilities.getMaxAnisotropy());
    const mats = createWorldMaterials(textures, isSoftwareGl);

    // Studio plinth base
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 25, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.2 })
    );
    baseDisc.position.y = -0.42;
    baseDisc.receiveShadow = true;
    scene.add(baseDisc);

    const subjectGroup = new THREE.Group();
    scene.add(subjectGroup);

    const hotspotMeshes: THREE.Mesh[] = [];
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const rebuild = () => {
      while (subjectGroup.children.length > 0) {
        subjectGroup.remove(subjectGroup.children[0]);
      }
      hotspotMeshes.length = 0;

      const cur = propsRef.current;
      if (cur.mode === 'interior' && cur.property) {
        const { root, hotspots } = buildInteriorInspectionScene(cur.property, mats);
        subjectGroup.add(root);

        hotspots.forEach((hs) => {
          const isFocused = cur.focusSystem === hs.system;
          const marker = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 16, 12),
            new THREE.MeshStandardMaterial({
              color: isFocused ? 0x10b981 : 0xf59e0b,
              emissive: new THREE.Color(isFocused ? 0x10b981 : 0xd97706),
              emissiveIntensity: 0.7,
              roughness: 0.25,
            })
          );
          marker.position.copy(hs.position);
          marker.userData.system = hs.system;
          subjectGroup.add(marker);
          hotspotMeshes.push(marker);
        });

        camera.position.set(13, 9, 14);
        controls.target.set(0, 1.4, 0);
      } else if (cur.mode === 'designer' && cur.designSpec) {
        const building = buildCustomDesignerBuilding(cur.designSpec, mats);
        subjectGroup.add(building);
        const targetH = Math.max(8, cur.designSpec.floors * 3.6);
        camera.position.set(24, targetH * 0.7 + 8, 28);
        controls.target.set(0, targetH * 0.42, 0);
      }
      controls.update();
      requestRender();
    };

    rebuildRef.current = rebuild;
    rebuild();

    controls.addEventListener('change', requestRender);

    const onPointerDown = (e: PointerEvent) => {
      if (hotspotMeshes.length === 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hotspotMeshes, false);
      if (hits.length > 0 && propsRef.current.onSelectHotspot) {
        propsRef.current.onSelectHotspot(hits[0].object.userData.system as string);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing rounded-lg overflow-hidden" />;
};
