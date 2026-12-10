import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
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
}

/**
 * Generates subtle microscopic perikymata (enamel growth lines) bump and roughness maps
 * directly via Canvas2D so enamel exhibits natural specular breakup without external asset 404s.
 */
export function createEnamelSurfaceMaps(anisotropy = 4): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const width = 512;
  const height = 512;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = '#505050';
  rCtx.fillRect(0, 0, width, height);

  for (let y = 0; y < height; y++) {
    const wave = Math.sin(y * 0.42) * 9 + Math.sin(y * 0.14) * 5;
    const bVal = Math.round(128 + wave);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, width, 1);

    const cervicalRatio = Math.max(0, (y - height * 0.55) / (height * 0.45));
    const rVal = Math.round(72 + wave * 0.45 + cervicalRatio * 36);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, width, 1);
  }

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(rand() * width);
    const y = Math.floor(rand() * height);
    const shade = Math.round(118 + rand() * 20);
    bCtx.fillStyle = `rgba(${shade},${shade},${shade},0.22)`;
    bCtx.fillRect(x, y, 2, 1);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = anisotropy;

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates matte longitudinal cementum striation textures for realistic root surfaces.
 */
export function createCementumSurfaceMaps(anisotropy = 4): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const width = 256;
  const height = 256;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, width, height);

  let seed = 4209;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const h = 14 + rand() * 44;
    const v = Math.round(108 + rand() * 36);
    bCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bCtx.fillRect(x, y, 1.5, h);

    const rv = Math.round(145 + rand() * 45);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    rCtx.fillRect(x, y, 2, h);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = anisotropy;

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates realistic trabecular spongy bone color + bump maps for the Alveolar Bone jaw housing.
 */
export function createTrabecularBoneMaps(anisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#E8DFCC';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.4;
    const dark = rand() > 0.35;
    cCtx.fillStyle = dark ? 'rgba(186, 166, 134, 0.36)' : 'rgba(246, 239, 224, 0.35)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(72, 72, 72, 0.42)' : 'rgba(205, 205, 205, 0.35)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates subtle stippled mucosal surface micro-texture for healthy human Gingiva.
 */
export function createGingivaMaps(anisotropy = 4): {
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 9133;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 1.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(105,105,105,0.28)' : 'rgba(150,150,150,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;

  return {
    bumpMap,
    dispose: () => bumpMap.dispose(),
  };
}

/**
 * Generates a soft studio contact shadow radial texture calibrated for white & light blue surfaces.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(18, 59, 96, 0.24)');
  grad.addColorStop(0.48, 'rgba(18, 59, 96, 0.1)');
  grad.addColorStop(1, 'rgba(18, 59, 96, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an anatomically sculpted human molar crown with:
 * - Asymmetric 4-cusp occlusal morphology (mesiobuccal, distobuccal, mesiolingual, distolingual)
 * - Cruciform central fossa, buccal & lingual developmental grooves, and marginal ridges
 * - Buccolingual height of contour bulge & scalloped CEJ (cemento-enamel junction)
 * - Natural mineral vertex coloring (bright warm ivory cusps -> ivory body -> warmer cervical dentin)
 */
export function createSculptedCrownGeometry(
  scale = 1,
  phiLength = Math.PI * 2,
  withVertexColors = true,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 96, 72, 0, phiLength, 0, Math.PI * 0.76);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const colors = withVertexColors ? new Float32Array(pos.count * 3) : null;

  const cuspColor = new THREE.Color('#F6F2E8');
  const bodyColor = new THREE.Color('#EEE7D6');
  const cervicalColor = new THREE.Color('#E0D0B7');
  const grooveColor = new THREE.Color('#E3D8C2');
  const tempColor = new THREE.Color();

  const cusps = [
    { x: -0.44, z: 0.4, height: 0.24, spread: 0.34 },
    { x: 0.42, z: 0.38, height: 0.2, spread: 0.32 },
    { x: -0.42, z: -0.4, height: 0.22, spread: 0.35 },
    { x: 0.4, z: -0.37, height: 0.16, spread: 0.31 },
  ];

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    const angle = Math.atan2(v.z, v.x);
    const rXZ = Math.hypot(v.x, v.z);

    const rhomboid =
      1 +
      0.068 * Math.cos(4 * angle + 0.18) +
      0.025 * Math.cos(2 * angle - 0.35) +
      0.018 * Math.sin(3 * angle);

    let x = v.x * 1.07 * rhomboid;
    let z = v.z * 0.94 * rhomboid;
    let y = v.y;

    const cervicalBulge = Math.exp(-Math.pow((y - 0.06) / 0.34, 2)) * 0.045;
    x *= 1 + cervicalBulge;
    z *= 1 + cervicalBulge;

    const cejScallop = 0.06 * Math.cos(2 * angle);
    if (y < -0.1 + cejScallop) {
      const t = THREE.MathUtils.clamp((-0.1 + cejScallop - y) / 0.58, 0, 1);
      const neckTaper = 1 - 0.26 * Math.pow(t, 0.85);
      x *= neckTaper;
      z *= neckTaper;
    }

    let grooveDepth = 0;
    if (y > 0.08) {
      const topWeight = THREE.MathUtils.smoothstep(y, 0.08, 0.88);

      let cuspLift = 0;
      for (let c = 0; c < cusps.length; c++) {
        const cusp = cusps[c];
        const dx = x - cusp.x;
        const dz = z - cusp.z;
        const distSq = dx * dx + dz * dz;
        cuspLift += cusp.height * Math.exp(-distSq / (cusp.spread * cusp.spread));
      }

      const centralFossa = 0.21 * Math.exp(-(x * x * 4.8 + z * z * 6.2));
      const mdGroove =
        0.095 *
        Math.exp(-(z * z) / 0.018) *
        Math.exp(-(x * x) / 0.52);
      const blGroove =
        0.085 *
        Math.exp(-(x * x) / 0.016) *
        Math.exp(-(z * z) / 0.45);

      grooveDepth = centralFossa + mdGroove + blGroove;

      const marginalRidge =
        0.06 *
        Math.exp(-Math.pow((Math.abs(x) - 0.72) / 0.14, 2)) *
        Math.exp(-(z * z) / 0.24);

      y = y * 0.72 + topWeight * (cuspLift + marginalRidge - grooveDepth);

      const occlusalConvergence = 1 - 0.04 * topWeight + 0.03 * marginalRidge;
      x *= occlusalConvergence;
      z *= occlusalConvergence;
    }

    pos.setXYZ(i, x * scale, y * scale, z * scale);

    if (colors) {
      const yNorm = THREE.MathUtils.clamp((y + 0.45) / 1.35, 0, 1);
      if (yNorm < 0.36) {
        tempColor.copy(cervicalColor).lerp(bodyColor, yNorm / 0.36);
      } else {
        tempColor.copy(bodyColor).lerp(cuspColor, (yNorm - 0.36) / 0.64);
      }
      if (grooveDepth > 0.04) {
        const gMix = THREE.MathUtils.clamp((grooveDepth - 0.04) * 3.2, 0, 0.65);
        tempColor.lerp(grooveColor, gMix);
      }
      if (y > 0.55 && rXZ > 0.35) {
        tempColor.lerp(cuspColor, 0.25);
      }

      colors[i * 3] = tempColor.r;
      colors[i * 3 + 1] = tempColor.g;
      colors[i * 3 + 2] = tempColor.b;
    }
  }

  if (colors) {
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic tapered dental root branch with elliptical cross-section,
 * subtle longitudinal root fluting, and smooth apex.
 */
export function createRootBranchGeometry(
  curvePoints: THREE.Vector3[],
  baseRadius = 0.27,
  tipRadius = 0.038,
  ellipticalRatio = 1.28,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const tubularSegments = 40;
  const radialSegments = 24;

  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    const normalVec = frames.normals[i];
    const binormalVec = frames.binormals[i];

    const taper = Math.pow(1 - u, 0.72);
    const baseR = THREE.MathUtils.lerp(tipRadius, baseRadius, taper);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      const flute = 1 - 0.085 * Math.pow(Math.cos(2 * v), 2) * (1 - u * 0.7);
      const rx = baseR * flute;
      const rz = baseR * THREE.MathUtils.lerp(1.0, ellipticalRatio, 1 - u * 0.6) * flute;

      N.x = cos * normalVec.x * rx + sin * binormalVec.x * rz;
      N.y = cos * normalVec.y * rx + sin * binormalVec.y * rz;
      N.z = cos * normalVec.z * rx + sin * binormalVec.z * rz;

      vertex.x = P.x + N.x;
      vertex.y = P.y + N.y;
      vertex.z = P.z + N.z;

      N.normalize();

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegments, u);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a continuous tapered cervical root trunk connecting the CEJ into the root furcation.
 */
export function createRootTrunkGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.76, 0.52, 0.52, 56, 16);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const yNorm = THREE.MathUtils.clamp((v.y + 0.26) / 0.52, 0, 1);

    const rhomboid = 1 + 0.055 * Math.cos(4 * angle + 0.18) + 0.025 * Math.cos(2 * angle);
    const furcationPinch = 1 - (1 - yNorm) * 0.14 * Math.pow(Math.cos(angle * 1.5), 2);
    const x = v.x * 1.04 * rhomboid * furcationPinch;
    const z = v.z * 0.91 * rhomboid * furcationPinch;

    const y = v.y + yNorm * 0.04 * Math.cos(2 * angle);
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a scalloped anatomical gingiva (gum collar) geometry embracing the cervical neck
 * and tapering smoothly around the alveolar ridge.
 */
export function createScallopedGingivaGeometry(
  phiStart = 0,
  phiLength = Math.PI * 2,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.86, 1.38, 0.68, 72, 16, true, phiStart, phiLength);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const yNorm = THREE.MathUtils.clamp((v.y + 0.34) / 0.68, 0, 1); // 0 bottom -> 1 top gingival margin

    const rhomboid = 1 + 0.055 * Math.cos(4 * angle + 0.18) + 0.025 * Math.cos(2 * angle);
    // Natural anatomical scalloped margin rising slightly at interproximal papillae
    const interproximalScallop = yNorm > 0.45 ? 0.1 * Math.cos(2 * angle) * (yNorm - 0.45) * 1.8 : 0;
    // Slight gingival sulcus roll at the upper collar
    const collarRoll = Math.exp(-Math.pow((yNorm - 0.88) / 0.14, 2)) * 0.055;

    const x = v.x * 1.06 * rhomboid * (1 + collarRoll);
    const z = v.z * 0.94 * rhomboid * (1 + collarRoll);
    const y = v.y + interproximalScallop;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an anatomical cutaway alveolar jawbone socket housing the lower two-thirds of the molar roots.
 */
export function createAlveolarBoneGeometry(
  phiStart = Math.PI * 0.65,
  phiLength = Math.PI * 1.35,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1.32, 1.16, 1.48, 64, 18, false, phiStart, phiLength);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const rXZ = Math.hypot(v.x, v.z);
    // Slight organic cortical bone contour
    const contour = 1 + 0.045 * Math.cos(2 * angle) + 0.025 * Math.sin(3 * angle);
    if (rXZ > 0.05) {
      const crestSlope = v.y > 0.5 ? 0.04 * Math.cos(2 * angle) : 0;
      pos.setXYZ(i, v.x * 1.08 * contour, v.y + crestSlope, v.z * 0.92 * contour);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the Hero Anatomical Human Maxillary Molar:
 * Complete crown, cervical neck, root trunk, and 3 natural tapered roots with ivory enamel PBR translucency.
 */
export function buildHeroToothGroup(
  isSoftwareGl: boolean,
  maxAnisotropy = 4,
): {
  rootGroup: THREE.Group;
  dispose: () => void;
} {
  const rootGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const enamelMaps = createEnamelSurfaceMaps(maxAnisotropy);
  const cementumMaps = createCementumSurfaceMaps(maxAnisotropy);

  // 1. Primary Natural-Ivory Enamel Crown (Physical Hydroxyapatite Enamel, IOR ~1.62)
  const crownGeo = createSculptedCrownGeometry(1.0, Math.PI * 2, true);
  geometries.push(crownGeo);

  const enamelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    vertexColors: true,
    roughness: 0.21,
    roughnessMap: enamelMaps.roughnessMap,
    bumpMap: enamelMaps.bumpMap,
    bumpScale: 0.008,
    metalness: 0.0,
    clearcoat: 0.58,
    clearcoatRoughness: 0.15,
    ior: 1.62,
    reflectivity: 0.74,
    sheen: 0.16,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color('#FAF7F0'),
    transmission: isSoftwareGl ? 0 : 0.06,
    thickness: 0.48,
    attenuationColor: new THREE.Color('#E6DAC2'),
    attenuationDistance: 1.3,
    envMapIntensity: 0.98,
  });
  materials.push(enamelMat);

  const crownMesh = new THREE.Mesh(crownGeo, enamelMat);
  crownMesh.position.y = 0.48;
  crownMesh.castShadow = !isSoftwareGl;
  crownMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(crownMesh);

  // 2. Warm Inner Dentin Core (subsurface warmth)
  const coreGeo = createSculptedCrownGeometry(0.83, Math.PI * 2, false);
  geometries.push(coreGeo);
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DEC69D'),
    roughness: 0.56,
    metalness: 0.0,
  });
  materials.push(coreMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = 0.43;
  rootGroup.add(coreMesh);

  // 3. Matte Organic Cementum Material for Root Trunk & Roots
  const rootMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E0D3B8'),
    roughness: 0.62,
    roughnessMap: cementumMaps.roughnessMap,
    bumpMap: cementumMaps.bumpMap,
    bumpScale: 0.012,
    metalness: 0.0,
    envMapIntensity: 0.58,
  });
  materials.push(rootMat);

  const trunkGeo = createRootTrunkGeometry();
  geometries.push(trunkGeo);
  const trunkMesh = new THREE.Mesh(trunkGeo, rootMat);
  trunkMesh.position.y = 0.04;
  trunkMesh.castShadow = !isSoftwareGl;
  trunkMesh.receiveShadow = !isSoftwareGl;
  rootGroup.add(trunkMesh);

  // 4. Three Sculpted Anatomical Roots with natural apical curvature
  const rootSpecs: Array<{
    points: THREE.Vector3[];
    baseR: number;
    tipR: number;
    ratio: number;
  }> = [
    {
      points: [
        new THREE.Vector3(-0.34, -0.08, 0.21),
        new THREE.Vector3(-0.41, -0.58, 0.24),
        new THREE.Vector3(-0.37, -1.08, 0.15),
        new THREE.Vector3(-0.24, -1.48, 0.05),
      ],
      baseR: 0.25,
      tipR: 0.038,
      ratio: 1.32,
    },
    {
      points: [
        new THREE.Vector3(0.35, -0.08, 0.19),
        new THREE.Vector3(0.43, -0.54, 0.2),
        new THREE.Vector3(0.46, -1.01, 0.1),
        new THREE.Vector3(0.49, -1.39, -0.01),
      ],
      baseR: 0.23,
      tipR: 0.036,
      ratio: 1.25,
    },
    {
      points: [
        new THREE.Vector3(0.0, -0.08, -0.32),
        new THREE.Vector3(0.04, -0.62, -0.44),
        new THREE.Vector3(0.09, -1.18, -0.34),
        new THREE.Vector3(0.06, -1.58, -0.18),
      ],
      baseR: 0.29,
      tipR: 0.044,
      ratio: 1.2,
    },
  ];

  rootSpecs.forEach((spec) => {
    const rGeo = createRootBranchGeometry(spec.points, spec.baseR, spec.tipR, spec.ratio);
    geometries.push(rGeo);
    const rMesh = new THREE.Mesh(rGeo, rootMat);
    rMesh.castShadow = !isSoftwareGl;
    rMesh.receiveShadow = !isSoftwareGl;
    rootGroup.add(rMesh);

    const tipGeo = new THREE.SphereGeometry(spec.tipR * 1.04, 14, 14);
    geometries.push(tipGeo);
    const tipMesh = new THREE.Mesh(tipGeo, rootMat);
    tipMesh.position.copy(spec.points[spec.points.length - 1]);
    rootGroup.add(tipMesh);
  });

  return {
    rootGroup,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      enamelMaps.dispose();
      cementumMaps.dispose();
    },
  };
}
