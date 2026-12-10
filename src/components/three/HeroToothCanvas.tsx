import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  buildHeroToothGroup,
  createContactShadowTexture,
  detectSoftwareWebGL,
} from './toothGeometry.ts';

interface HeroToothCanvasProps {
  scrollProgress: number;
}

const _targetScale = new THREE.Vector3();

export default function HeroToothCanvas({ scrollProgress }: HeroToothCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef(scrollProgress);
  const pointerRef = useRef({ x: 0, y: 0 });
  const zoomTargetRef = useRef(1.0); // controlled zoom multiplier [0.78..1.35]
  const resetTriggerRef = useRef(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 600;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    const defaultCamPos = new THREE.Vector3(0.22, 0.24, 4.48);
    camera.position.copy(defaultCamPos);

    // Interactive Mouse & Touch Orbit Controls (wheel zoom kept off so page scroll stays effortless)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.72;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.target.set(0, 0.02, 0);
    controls.update();

    let isUserInteracting = false;
    let lastInteractionEnd = -10;
    controls.addEventListener('start', () => {
      isUserInteracting = true;
    });
    controls.addEventListener('end', () => {
      isUserInteracting = false;
      lastInteractionEnd = performance.now() / 1000;
    });

    // Clinical Studio Lighting (White + Cool Ice-Blue Studio Fill + Warm Key for Natural Ivory Enamel)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.05).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf6faff, 0xd8e4ee, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.85);
    keyLight.position.set(3.6, 4.8, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeeff, 1.2);
    rimLight.position.set(-4.0, 2.5, -3.5);
    scene.add(rimLight);

    const bounceLight = new THREE.DirectionalLight(0xeaf4fb, 0.72);
    bounceLight.position.set(-3.2, -0.8, 2.8);
    scene.add(bounceLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.0, 3.0, 2.4);
      softbox.position.set(-2.6, 2.8, 3.6);
      softbox.lookAt(0, 0.25, 0);
      scene.add(softbox);
    }

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const { rootGroup: toothGroup, dispose: disposeTooth } = buildHeroToothGroup(
      isSoftwareGl,
      maxAnisotropy,
    );
    toothGroup.position.set(0.02, 0.14, 0);
    scene.add(toothGroup);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.6, 2.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0.02, -1.88, 0);
    scene.add(contactShadow);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    let currentRotX = 0.08;
    let currentRotY = -0.35;
    let currentScale = 1.15;
    let currentZoom = 1.0;
    let autoSpinAngle = 0;
    let lastResetSignal = resetTriggerRef.current;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const nowSec = performance.now() / 1000;
      const scroll = scrollRef.current;
      const motionFactor = prefersReducedMotion ? 0 : 1;

      if (resetTriggerRef.current !== lastResetSignal) {
        lastResetSignal = resetTriggerRef.current;
        camera.position.copy(defaultCamPos);
        controls.target.set(0, 0.02, 0);
        controls.update();
      }

      // Smooth continuous rotation pauses while dragging, resumes softly afterwards
      const interactionCooling = nowSec - lastInteractionEnd < 1.2;
      if (!isUserInteracting && !interactionCooling && motionFactor > 0) {
        autoSpinAngle += dt * 0.24;
      }

      currentZoom = THREE.MathUtils.damp(currentZoom, zoomTargetRef.current, 6.0, dt);

      const targetRotY = -0.35 + autoSpinAngle + scroll * Math.PI * 0.95 + pointerRef.current.x * 0.14;
      const targetRotX = 0.08 + scroll * 0.24 - pointerRef.current.y * 0.08;
      const targetScale = THREE.MathUtils.lerp(1.14, 0.85, scroll) * currentZoom;

      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 4.5, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 4.5, dt);
      currentScale = THREE.MathUtils.damp(currentScale, targetScale, 5.5, dt);

      const floatY = Math.sin(elapsed * 0.95) * 0.04 * motionFactor;
      toothGroup.rotation.y = currentRotY;
      toothGroup.rotation.x = currentRotX;
      toothGroup.position.y = 0.14 + floatY - scroll * 0.18;
      _targetScale.setScalar(currentScale);
      toothGroup.scale.copy(_targetScale);

      shadowMat.opacity = THREE.MathUtils.lerp(0.42, 0.18, scroll) * (1 - floatY * 1.4);
      contactShadow.scale.setScalar(THREE.MathUtils.lerp(1.05, 0.78, scroll) * currentZoom);

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposeTooth();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleZoom = (delta: number) => {
    zoomTargetRef.current = THREE.MathUtils.clamp(zoomTargetRef.current + delta, 0.8, 1.32);
  };

  const handleReset = () => {
    zoomTargetRef.current = 1.0;
    resetTriggerRef.current += 1;
  };

  if (webglUnavailable) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-72 h-72 rounded-full bg-gradient-to-br from-white via-[#EAF4FB] to-[#DCE7EF] border border-[#DCE7EF] shadow-xl flex items-center justify-center p-8 text-center">
          <div>
            <p className="font-display text-lg font-semibold text-[#123B60]">
              32 Pearlz Dental World
            </p>
            <p className="text-xs text-[#687C8F] mt-1">
              Clinical Enamel 3D Visualization
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[420px]">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
        aria-label="Interactive 3D anatomical human molar visualization"
      />

      {/* Discreet controlled rotation/zoom bar for mouse & touch without hijacking scroll */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl bg-white/95 border border-[#DCE7EF] shadow-sm px-2 py-1">
        <span className="hidden sm:inline text-[11px] font-medium text-[#687C8F] px-1.5">
          Drag to rotate
        </span>
        <button
          type="button"
          onClick={() => handleZoom(-0.12)}
          aria-label="Zoom out 3D tooth"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#152B40] hover:bg-[#EAF4FB] hover:text-[#1769AA] transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(0.12)}
          aria-label="Zoom in 3D tooth"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#152B40] hover:bg-[#EAF4FB] hover:text-[#1769AA] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset 3D tooth camera"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#152B40] hover:bg-[#EAF4FB] hover:text-[#1769AA] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
