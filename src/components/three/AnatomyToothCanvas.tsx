import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createAlveolarBoneGeometry,
  createCementumSurfaceMaps,
  createEnamelSurfaceMaps,
  createGingivaMaps,
  createRootBranchGeometry,
  createRootTrunkGeometry,
  createScallopedGingivaGeometry,
  createSculptedCrownGeometry,
  createTrabecularBoneMaps,
  detectSoftwareWebGL,
} from './toothGeometry.ts';
import { ChevronDown, ChevronUp, Eye, Layers, RotateCcw, Tag } from 'lucide-react';

export type AnatomyLayerId =
  | 'all'
  | 'enamel'
  | 'dentin'
  | 'pulp'
  | 'pulp_chamber'
  | 'root_canal'
  | 'cementum'
  | 'pdl'
  | 'alveolar_bone'
  | 'gingiva'
  | 'root_apex';

export type AnatomyViewMode = 'exterior' | 'cutaway';

export interface AnatomyLayerInfo {
  id: Exclude<AnatomyLayerId, 'all'>;
  number: string;
  name: string;
  subtitle: string;
  description: string;
  careNote: string;
  accentColor: string;
  side: 'left' | 'right';
}

export const ANATOMY_LAYERS: Record<Exclude<AnatomyLayerId, 'all'>, AnatomyLayerInfo> = {
  enamel: {
    id: 'enamel',
    number: '01',
    name: 'Enamel',
    subtitle: 'Outer protective layer',
    description:
      'Enamel is the translucent, mineralized hydroxyapatite shell covering the crown. It is the hardest tissue in the human body, protecting against chewing forces and temperature extremes.',
    careNote: 'Gentle brushing, low-acid hydration, and routine cleanings help keep natural enamel strong.',
    accentColor: '#1769AA',
    side: 'left',
  },
  dentin: {
    id: 'dentin',
    number: '02',
    name: 'Dentin',
    subtitle: 'Layer beneath the enamel',
    description:
      'Sitting directly beneath the enamel and cementum, living dentin forms the structural bulk of the tooth. Microscopic dentinal tubules cushion bite impact and transmit sensation.',
    careNote: 'When enamel thins or gums recede, exposed dentin tubules can trigger cold or sweet sensitivity.',
    accentColor: '#D6B178',
    side: 'right',
  },
  pulp: {
    id: 'pulp',
    number: '03',
    name: 'Dental Pulp',
    subtitle: 'Central soft tissue',
    description:
      'The dental pulp is the vital soft connective tissue inside the heart of the tooth containing sensory nerves, lymphatic channels, and micro-vessels that nourish tooth vitality.',
    careNote: 'Early treatment of deep cavities protects the dental pulp from inflammation or infection.',
    accentColor: '#C44558',
    side: 'left',
  },
  pulp_chamber: {
    id: 'pulp_chamber',
    number: '04',
    name: 'Pulp Chamber',
    subtitle: 'Internal coronal chamber',
    description:
      'The hollow anatomical cavity inside the tooth crown, shaped with subtle pulp horns mirroring the overlying cusps where coronal pulp tissue resides.',
    careNote: 'During gentle root canal therapy, this chamber is carefully accessed and cleaned to relieve discomfort.',
    accentColor: '#9E3144',
    side: 'right',
  },
  root_canal: {
    id: 'root_canal',
    number: '05',
    name: 'Root Canal',
    subtitle: 'Channels inside the roots',
    description:
      'Narrow anatomical pathways extending down from the pulp chamber through the center of each tooth root, carrying nerves and vessels toward the jaw.',
    careNote: 'Modern endodontic care gently cleans, disinfects, and seals these canals to preserve natural teeth.',
    accentColor: '#E06072',
    side: 'left',
  },
  cementum: {
    id: 'cementum',
    number: '06',
    name: 'Cementum',
    subtitle: 'Root surface covering',
    description:
      'A specialized bone-like mineralized layer sheathing the outer root dentin. Cementum provides the microscopic attachment point for periodontal ligament fibers.',
    careNote: 'Keeping plaque away from the gumline protects delicate cementum surfaces from root sensitivity.',
    accentColor: '#B8A689',
    side: 'right',
  },
  pdl: {
    id: 'pdl',
    number: '07',
    name: 'Periodontal Ligament',
    subtitle: 'Supporting fibrous tissue',
    description:
      'A resilient sling of collagen fibers wrapping around the root between cementum and alveolar bone, acting as a natural shock absorber every time you chew.',
    careNote: 'Healthy periodontal support prevents tooth mobility and absorbs everyday biting pressure safely.',
    accentColor: '#4A90E2',
    side: 'left',
  },
  alveolar_bone: {
    id: 'alveolar_bone',
    number: '08',
    name: 'Alveolar Bone',
    subtitle: 'Supporting jawbone',
    description:
      'The porous trabecular jawbone forming the tooth socket (alveolus) that surrounds and anchors the tooth roots firmly in place.',
    careNote: 'Preventive gum checkups help preserve healthy jawbone height and long-term tooth stability.',
    accentColor: '#CBB89D',
    side: 'right',
  },
  gingiva: {
    id: 'gingiva',
    number: '09',
    name: 'Gingiva',
    subtitle: 'Surrounding gum tissue',
    description:
      'Healthy coral-pink mucosal gum tissue hugging the cervical neck of the tooth and covering the alveolar crest, forming a protective biological seal against bacteria.',
    careNote: 'Gentle brushing along the gumline and routine scaling maintain pink, resilient gingival tissue.',
    accentColor: '#DE7F8D',
    side: 'right',
  },
  root_apex: {
    id: 'root_apex',
    number: '10',
    name: 'Root Apex',
    subtitle: 'Tip of the tooth root',
    description:
      'The tapered terminal tip at the end of each root featuring a tiny opening (apical foramen) where blood vessels and nerve fibers enter from the jawbone.',
    careNote: 'Clear dental diagnostics examine the root apex to ensure surrounding bone remains healthy.',
    accentColor: '#123B60',
    side: 'left',
  },
};

export const ANATOMY_ORDER: Array<Exclude<AnatomyLayerId, 'all'>> = [
  'enamel',
  'dentin',
  'pulp',
  'pulp_chamber',
  'root_canal',
  'cementum',
  'pdl',
  'alveolar_bone',
  'gingiva',
  'root_apex',
];

const INTERNAL_LAYERS = new Set<AnatomyLayerId>([
  'dentin',
  'pulp',
  'pulp_chamber',
  'root_canal',
  'cementum',
  'pdl',
  'root_apex',
]);

interface AnatomyToothCanvasProps {
  selectedLayer: AnatomyLayerId;
  onSelectLayer: (layer: AnatomyLayerId) => void;
  viewMode: AnatomyViewMode;
  onChangeViewMode: (mode: AnatomyViewMode) => void;
}

export default function AnatomyToothCanvas({
  selectedLayer,
  onSelectLayer,
  viewMode,
  onChangeViewMode,
}: AnatomyToothCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedLayerRef = useRef<AnatomyLayerId>(selectedLayer);
  const viewModeRef = useRef<AnatomyViewMode>(viewMode);
  const explodeTargetRef = useRef<number>(viewMode === 'cutaway' ? 0.38 : 0);
  const resetSignalRef = useRef<number>(0);
  const requestRenderRef = useRef<() => void>(() => {});
  const onSelectLayerRef = useRef(onSelectLayer);
  const showLabelsRef = useRef<boolean>(true);

  const lineRefs = useRef<Record<string, SVGPolylineElement | null>>({});
  const dotRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [explodeLevel, setExplodeLevel] = useState(viewMode === 'cutaway' ? 0.38 : 0);
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredLayer, setHoveredLayer] = useState<Exclude<AnatomyLayerId, 'all'> | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    onSelectLayerRef.current = onSelectLayer;
  }, [onSelectLayer]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    if (viewMode === 'exterior') {
      setExplodeLevel(0);
    } else {
      setExplodeLevel((prev) => Math.max(prev, 0.35));
    }
    requestRenderRef.current();
  }, [viewMode]);

  useEffect(() => {
    selectedLayerRef.current = selectedLayer;
    if (INTERNAL_LAYERS.has(selectedLayer) && viewModeRef.current !== 'cutaway') {
      onChangeViewMode('cutaway');
    }
    if (selectedLayer === 'dentin' || selectedLayer === 'pdl' || selectedLayer === 'cementum') {
      setExplodeLevel((prev) => Math.max(prev, 0.48));
    } else if (selectedLayer === 'pulp' || selectedLayer === 'pulp_chamber' || selectedLayer === 'root_canal') {
      setExplodeLevel((prev) => Math.max(prev, 0.72));
    }
    requestRenderRef.current();
  }, [selectedLayer, onChangeViewMode]);

  useEffect(() => {
    explodeTargetRef.current = explodeLevel;
    requestRenderRef.current();
  }, [explodeLevel]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
    requestRenderRef.current();
  }, [showLabels]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 580;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 45);
    const defaultCamPos = new THREE.Vector3(2.45, 0.92, 4.95);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, -0.22, 0);
    controls.update();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.05).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xf6faff, 0xd9e6f2, 0.92);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffaf0, 1.8);
    key.position.set(4.2, 5.2, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xd9ecff, 1.15);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const enamelMaps = createEnamelSurfaceMaps(maxAnisotropy);
    const cementumMaps = createCementumSurfaceMaps(maxAnisotropy);
    const boneMaps = createTrabecularBoneMaps(maxAnisotropy);
    const gingivaMaps = createGingivaMaps(maxAnisotropy);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const clickables: THREE.Object3D[] = [];

    const toothRoot = new THREE.Group();
    scene.add(toothRoot);

    const registerMesh = (
      mesh: THREE.Mesh,
      layerId: Exclude<AnatomyLayerId, 'all'>,
    ) => {
      mesh.userData.layerId = layerId;
      mesh.layers.enable(1);
      clickables.push(mesh);
    };

    // ------------------------------------------------------------------
    // 1. ENAMEL (Posterior fixed shell + Anterior cutaway sliding shell)
    // ------------------------------------------------------------------
    const enamelBackGeo = createSculptedCrownGeometry(1.02, Math.PI * 1.15, true);
    enamelBackGeo.rotateY(Math.PI * 0.92);
    const enamelFrontGeo = createSculptedCrownGeometry(1.02, Math.PI * 0.85, true);
    enamelFrontGeo.rotateY(-Math.PI * 0.08);
    geometries.push(enamelBackGeo, enamelFrontGeo);

    const enamelMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      vertexColors: true,
      roughness: 0.21,
      roughnessMap: enamelMaps.roughnessMap,
      bumpMap: enamelMaps.bumpMap,
      bumpScale: 0.008,
      metalness: 0.0,
      clearcoat: 0.56,
      clearcoatRoughness: 0.15,
      ior: 1.62,
      sheen: 0.14,
      sheenColor: new THREE.Color('#FAF7F0'),
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
    });
    const enamelFrontMat = enamelMat.clone();
    materials.push(enamelMat, enamelFrontMat);

    const enamelBackMesh = new THREE.Mesh(enamelBackGeo, enamelMat);
    enamelBackMesh.position.y = 0.5;
    registerMesh(enamelBackMesh, 'enamel');

    const enamelFrontMesh = new THREE.Mesh(enamelFrontGeo, enamelFrontMat);
    enamelFrontMesh.position.y = 0.5;
    registerMesh(enamelFrontMesh, 'enamel');
    toothRoot.add(enamelBackMesh, enamelFrontMesh);

    // ------------------------------------------------------------------
    // 2. DENTIN (Coronal inner dentin + root dentin cutaway)
    // ------------------------------------------------------------------
    const dentinBackGeo = createSculptedCrownGeometry(0.84, Math.PI * 1.24, false);
    dentinBackGeo.rotateY(Math.PI * 0.88);
    const dentinFrontGeo = createSculptedCrownGeometry(0.84, Math.PI * 0.76, false);
    dentinFrontGeo.rotateY(-Math.PI * 0.12);
    geometries.push(dentinBackGeo, dentinFrontGeo);

    const dentinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E0C89C'),
      roughness: 0.52,
      metalness: 0.0,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
    });
    const dentinFrontMat = dentinMat.clone();
    materials.push(dentinMat, dentinFrontMat);

    const dentinBackMesh = new THREE.Mesh(dentinBackGeo, dentinMat);
    dentinBackMesh.position.y = 0.47;
    registerMesh(dentinBackMesh, 'dentin');

    const dentinFrontMesh = new THREE.Mesh(dentinFrontGeo, dentinFrontMat);
    dentinFrontMesh.position.y = 0.47;
    registerMesh(dentinFrontMesh, 'dentin');
    toothRoot.add(dentinBackMesh, dentinFrontMesh);

    // ------------------------------------------------------------------
    // 3 & 4. PULP CHAMBER (coronal cavity shell) & DENTAL PULP (soft vascular core)
    // ------------------------------------------------------------------
    const pulpChamberMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#9F2D42'),
      roughness: 0.38,
      metalness: 0.0,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    materials.push(pulpChamberMat);

    const pulpChamberGeo = createSculptedCrownGeometry(0.46, Math.PI * 1.38, false);
    pulpChamberGeo.rotateY(Math.PI * 0.81);
    geometries.push(pulpChamberGeo);

    const pulpChamberMesh = new THREE.Mesh(pulpChamberGeo, pulpChamberMat);
    pulpChamberMesh.position.y = 0.34;
    pulpChamberMesh.scale.set(1.04, 0.88, 0.96);
    registerMesh(pulpChamberMesh, 'pulp_chamber');
    toothRoot.add(pulpChamberMesh);

    const pulpMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C9485B'),
      roughness: 0.32,
      metalness: 0.0,
      emissive: new THREE.Color('#6C1E2B'),
      emissiveIntensity: 0.16,
      clearcoat: 0.45,
      transparent: true,
      opacity: 1,
    });
    materials.push(pulpMat);

    const pulpCoreGeo = createSculptedCrownGeometry(0.36, Math.PI * 2, false);
    geometries.push(pulpCoreGeo);
    const pulpCoreMesh = new THREE.Mesh(pulpCoreGeo, pulpMat);
    pulpCoreMesh.position.y = 0.31;
    pulpCoreMesh.scale.set(0.95, 0.78, 0.88);
    registerMesh(pulpCoreMesh, 'pulp');
    toothRoot.add(pulpCoreMesh);

    // ------------------------------------------------------------------
    // 5. ROOT CANALS (3 distinct fine neurovascular canal branches)
    // ------------------------------------------------------------------
    const canalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DF5D6E'),
      roughness: 0.32,
      metalness: 0.0,
      emissive: new THREE.Color('#7C2332'),
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 1,
    });
    materials.push(canalMat);

    const canalPaths = [
      [
        new THREE.Vector3(-0.16, 0.14, 0.1),
        new THREE.Vector3(-0.33, -0.46, 0.21),
        new THREE.Vector3(-0.35, -1.04, 0.13),
        new THREE.Vector3(-0.24, -1.39, 0.05),
      ],
      [
        new THREE.Vector3(0.16, 0.14, 0.1),
        new THREE.Vector3(0.36, -0.45, 0.18),
        new THREE.Vector3(0.42, -0.98, 0.08),
        new THREE.Vector3(0.45, -1.33, -0.01),
      ],
      [
        new THREE.Vector3(0.0, 0.14, -0.15),
        new THREE.Vector3(0.04, -0.5, -0.35),
        new THREE.Vector3(0.08, -1.1, -0.28),
        new THREE.Vector3(0.05, -1.48, -0.16),
      ],
    ];

    canalPaths.forEach((pts) => {
      const canalGeo = createRootBranchGeometry(pts, 0.078, 0.019, 1.1);
      geometries.push(canalGeo);
      const canalMesh = new THREE.Mesh(canalGeo, canalMat);
      registerMesh(canalMesh, 'root_canal');
      toothRoot.add(canalMesh);
    });

    // ------------------------------------------------------------------
    // 6. CEMENTUM (Root trunk + outer root surface covering)
    // ------------------------------------------------------------------
    const cementumGroup = new THREE.Group();
    const cementumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#DDD0B5'),
      roughness: 0.62,
      roughnessMap: cementumMaps.roughnessMap,
      bumpMap: cementumMaps.bumpMap,
      bumpScale: 0.012,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    });
    materials.push(cementumMat);

    const trunkGeo = createRootTrunkGeometry();
    geometries.push(trunkGeo);
    const trunkMesh = new THREE.Mesh(trunkGeo, cementumMat);
    trunkMesh.position.y = 0.04;
    registerMesh(trunkMesh, 'cementum');
    cementumGroup.add(trunkMesh);

    const rootSpecs = [
      [
        new THREE.Vector3(-0.33, -0.08, 0.21),
        new THREE.Vector3(-0.4, -0.55, 0.24),
        new THREE.Vector3(-0.36, -1.06, 0.14),
        new THREE.Vector3(-0.24, -1.42, 0.04),
      ],
      [
        new THREE.Vector3(0.35, -0.08, 0.19),
        new THREE.Vector3(0.43, -0.54, 0.2),
        new THREE.Vector3(0.45, -1.01, 0.09),
        new THREE.Vector3(0.47, -1.34, -0.02),
      ],
      [
        new THREE.Vector3(0.0, -0.08, -0.32),
        new THREE.Vector3(0.04, -0.6, -0.42),
        new THREE.Vector3(0.09, -1.14, -0.32),
        new THREE.Vector3(0.06, -1.49, -0.17),
      ],
    ];

    rootSpecs.forEach((pts, idx) => {
      const rGeo = createRootBranchGeometry(pts, idx === 2 ? 0.27 : 0.23, 0.048, 1.24);
      geometries.push(rGeo);
      const rMesh = new THREE.Mesh(rGeo, cementumMat);
      registerMesh(rMesh, 'cementum');
      cementumGroup.add(rMesh);
    });
    toothRoot.add(cementumGroup);

    // ------------------------------------------------------------------
    // 7. PERIODONTAL LIGAMENT (Translucent fibrous collar wrapping lower roots)
    // ------------------------------------------------------------------
    const pdlGroup = new THREE.Group();
    const pdlMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#66A6DC'),
      roughness: 0.48,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.push(pdlMat);

    rootSpecs.forEach((pts, idx) => {
      const pdlPts = pts.slice(1); // below cervical margin inside socket
      const pdlGeo = createRootBranchGeometry(pdlPts, idx === 2 ? 0.25 : 0.21, 0.072, 1.24);
      geometries.push(pdlGeo);
      const pdlMesh = new THREE.Mesh(pdlGeo, pdlMat);
      registerMesh(pdlMesh, 'pdl');
      pdlGroup.add(pdlMesh);
    });
    toothRoot.add(pdlGroup);

    // ------------------------------------------------------------------
    // 8. ROOT APEX (Distinct apical tip caps & apical foramen endpoints)
    // ------------------------------------------------------------------
    const apexGroup = new THREE.Group();
    const apexMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1769AA'),
      roughness: 0.4,
      metalness: 0.05,
      emissive: new THREE.Color('#123B60'),
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.95,
    });
    materials.push(apexMat);

    const apexPositions = [
      new THREE.Vector3(-0.24, -1.44, 0.04),
      new THREE.Vector3(0.47, -1.36, -0.02),
      new THREE.Vector3(0.06, -1.52, -0.17),
    ];

    apexPositions.forEach((pt) => {
      const tipGeo = new THREE.SphereGeometry(0.068, 18, 16);
      geometries.push(tipGeo);
      const tipMesh = new THREE.Mesh(tipGeo, apexMat);
      tipMesh.position.copy(pt);
      registerMesh(tipMesh, 'root_apex');
      apexGroup.add(tipMesh);
    });
    toothRoot.add(apexGroup);

    // ------------------------------------------------------------------
    // 9. ALVEOLAR BONE (Posterior porous cutaway housing + anterior slice)
    // ------------------------------------------------------------------
    const boneMat = new THREE.MeshStandardMaterial({
      map: boneMaps.map,
      bumpMap: boneMaps.bumpMap,
      bumpScale: 0.024,
      color: new THREE.Color('#EFE7D6'),
      roughness: 0.78,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const boneFrontMat = boneMat.clone();
    materials.push(boneMat, boneFrontMat);

    const boneBackGeo = createAlveolarBoneGeometry(Math.PI * 0.78, Math.PI * 1.38);
    const boneFrontGeo = createAlveolarBoneGeometry(-Math.PI * 0.14, Math.PI * 0.92);
    geometries.push(boneBackGeo, boneFrontGeo);

    const boneBackMesh = new THREE.Mesh(boneBackGeo, boneMat);
    boneBackMesh.position.y = -0.96;
    registerMesh(boneBackMesh, 'alveolar_bone');

    const boneFrontMesh = new THREE.Mesh(boneFrontGeo, boneFrontMat);
    boneFrontMesh.position.y = -0.96;
    registerMesh(boneFrontMesh, 'alveolar_bone');
    toothRoot.add(boneBackMesh, boneFrontMesh);

    // ------------------------------------------------------------------
    // 10. GINGIVA (Scalloped coral-pink mucosal collar)
    // ------------------------------------------------------------------
    const gingivaMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E48F9B'),
      bumpMap: gingivaMaps.bumpMap,
      bumpScale: 0.008,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const gingivaFrontMat = gingivaMat.clone();
    materials.push(gingivaMat, gingivaFrontMat);

    const gingivaBackGeo = createScallopedGingivaGeometry(Math.PI * 0.82, Math.PI * 1.32);
    const gingivaFrontGeo = createScallopedGingivaGeometry(-Math.PI * 0.14, Math.PI * 0.96);
    geometries.push(gingivaBackGeo, gingivaFrontGeo);

    const gingivaBackMesh = new THREE.Mesh(gingivaBackGeo, gingivaMat);
    gingivaBackMesh.position.y = -0.2;
    registerMesh(gingivaBackMesh, 'gingiva');

    const gingivaFrontMesh = new THREE.Mesh(gingivaFrontGeo, gingivaFrontMat);
    gingivaFrontMesh.position.y = -0.2;
    registerMesh(gingivaFrontMesh, 'gingiva');
    toothRoot.add(gingivaBackMesh, gingivaFrontMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // World anchors attached dynamically to respective groups for live SVG leader lines
    const anchorDefs: Array<{
      id: Exclude<AnatomyLayerId, 'all'>;
      parent: THREE.Object3D;
      local: THREE.Vector3;
    }> = [
      { id: 'enamel', parent: enamelBackMesh, local: new THREE.Vector3(-0.78, 0.56, 0.35) },
      { id: 'dentin', parent: dentinBackMesh, local: new THREE.Vector3(0.56, 0.36, 0.15) },
      { id: 'pulp', parent: pulpCoreMesh, local: new THREE.Vector3(-0.22, 0.05, 0.16) },
      { id: 'pulp_chamber', parent: pulpChamberMesh, local: new THREE.Vector3(0.24, 0.14, 0.18) },
      { id: 'root_canal', parent: toothRoot, local: new THREE.Vector3(-0.34, -0.78, 0.18) },
      { id: 'cementum', parent: cementumGroup, local: new THREE.Vector3(0.41, -0.48, 0.19) },
      { id: 'pdl', parent: pdlGroup, local: new THREE.Vector3(-0.46, -0.94, 0.22) },
      { id: 'alveolar_bone', parent: boneBackMesh, local: new THREE.Vector3(1.1, -0.22, -0.18) },
      { id: 'gingiva', parent: gingivaBackMesh, local: new THREE.Vector3(0.95, 0.12, 0.08) },
      { id: 'root_apex', parent: apexGroup, local: new THREE.Vector3(-0.24, -1.44, 0.04) },
    ];

    const tempWorldPos = new THREE.Vector3();

    const updateLeaderLines = () => {
      if (!showLabelsRef.current) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 580;

      // Collect left & right projections to distribute vertical slots cleanly
      const projected = anchorDefs.map((item) => {
        tempWorldPos.copy(item.local);
        item.parent.localToWorld(tempWorldPos);
        tempWorldPos.project(camera);
        const sx = ((tempWorldPos.x + 1) / 2) * w;
        const sy = ((-tempWorldPos.y + 1) / 2) * h;
        return {
          id: item.id,
          side: ANATOMY_LAYERS[item.id].side,
          sx: THREE.MathUtils.clamp(sx, 24, w - 24),
          sy: THREE.MathUtils.clamp(sy, 24, h - 24),
        };
      });

      const distributeSide = (side: 'left' | 'right') => {
        const items = projected
          .filter((p) => p.side === side)
          .sort((a, b) => a.sy - b.sy);

        const topPad = 64;
        const bottomPad = h - 140;
        const minGap = Math.max(28, Math.floor((bottomPad - topPad) / Math.max(items.length, 1)));

        let lastY = topPad - minGap;
        items.forEach((item) => {
          const targetY = Math.max(item.sy, lastY + minGap);
          lastY = targetY;

          const lx = side === 'left' ? 12 : w - 12;
          const elbowX = side === 'left' ? 126 : w - 126;
          const clampedY = THREE.MathUtils.clamp(targetY, topPad, bottomPad);

          const dot = dotRefs.current[item.id];
          if (dot) {
            dot.setAttribute('cx', item.sx.toFixed(1));
            dot.setAttribute('cy', item.sy.toFixed(1));
          }

          const poly = lineRefs.current[item.id];
          if (poly) {
            poly.setAttribute(
              'points',
              `${item.sx.toFixed(1)},${item.sy.toFixed(1)} ${elbowX.toFixed(1)},${clampedY.toFixed(1)} ${(side === 'left' ? lx + 96 : lx - 96).toFixed(1)},${clampedY.toFixed(1)}`,
            );
          }

          const btn = labelRefs.current[item.id];
          if (btn) {
            btn.style.top = `${(clampedY - 12).toFixed(1)}px`;
          }
        });
      };

      distributeSide('left');
      distributeSide('right');
    };

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const layerId = hits[0].object.userData.layerId as Exclude<AnatomyLayerId, 'all'>;
        if (layerId) {
          onSelectLayerRef.current(layerId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const layerId = hits[0].object.userData.layerId as Exclude<AnatomyLayerId, 'all'>;
        setHoveredLayer(layerId || null);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredLayer(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let currentExplode = viewMode === 'cutaway' ? 0.38 : 0;
    let currentCutaway = viewMode === 'cutaway' ? 1 : 0;
    let lastResetSignal = resetSignalRef.current;
    let camResetActive = false;
    const clock = new THREE.Clock();

    function applyHighlightAndExplode(dt: number): boolean {
      const targetExplode = explodeTargetRef.current;
      const targetCutaway = viewModeRef.current === 'cutaway' ? 1 : 0;

      currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, dt);
      currentCutaway = THREE.MathUtils.damp(currentCutaway, targetCutaway, 7, dt);

      const exp = currentExplode;
      const active = selectedLayerRef.current;

      // Exterior vs Cutaway smooth anatomical displacement
      enamelFrontMesh.position.set(exp * 0.52, 0.5 + exp * 0.3, exp * 0.62);
      enamelBackMesh.position.y = 0.5 + exp * 0.16;

      dentinFrontMesh.position.set(exp * 0.25, 0.47 + exp * 0.12, exp * 0.28);
      dentinBackMesh.position.y = 0.47 + exp * 0.06;

      gingivaFrontMesh.position.set(exp * 0.42, -0.2 - exp * 0.08, exp * 0.55);
      boneFrontMesh.position.set(exp * 0.45, -0.96 - exp * 0.18, exp * 0.58);
      cementumGroup.position.y = -exp * 0.1;

      const isCutaway = currentCutaway > 0.15;

      // Fade anterior cutaway slabs cleanly in cutaway view or when inner layers are inspected
      const dimAlpha = (id: Exclude<AnatomyLayerId, 'all'>, base = 0.96, dim = 0.16) =>
        active === 'all' ? base : active === id ? 1.0 : dim;

      enamelMat.opacity = dimAlpha('enamel', 0.98, 0.18);
      enamelFrontMat.opacity = isCutaway
        ? Math.min(dimAlpha('enamel', 0.22, 0.08), 1 - currentCutaway * 0.72)
        : dimAlpha('enamel', 0.98, 0.18);
      enamelFrontMesh.visible = enamelFrontMat.opacity > 0.04;
      enamelMat.emissive.setHex(active === 'enamel' ? 0x1769aa : 0x000000);
      enamelMat.emissiveIntensity = active === 'enamel' ? 0.18 : 0;

      dentinMat.opacity = dimAlpha('dentin', 0.98, 0.18);
      dentinFrontMat.opacity = isCutaway ? Math.min(dimAlpha('dentin', 0.18, 0.08), 0.18) : 0.95;
      dentinFrontMesh.visible = dentinFrontMat.opacity > 0.04;
      dentinMat.emissive.setHex(active === 'dentin' ? 0x1769aa : 0x000000);
      dentinMat.emissiveIntensity = active === 'dentin' ? 0.16 : 0;

      pulpChamberMat.opacity =
        active === 'pulp_chamber' ? 0.88 : active === 'all' ? (isCutaway ? 0.48 : 0.0) : 0.14;
      pulpChamberMat.emissive.setHex(active === 'pulp_chamber' ? 0x1769aa : 0x000000);
      pulpChamberMat.emissiveIntensity = active === 'pulp_chamber' ? 0.28 : 0;

      pulpMat.opacity = active === 'all' || active === 'pulp' ? 1.0 : 0.25;
      pulpMat.emissiveIntensity = active === 'pulp' ? 0.55 : 0.16;

      canalMat.opacity = active === 'all' || active === 'root_canal' ? 1.0 : 0.24;
      canalMat.emissiveIntensity = active === 'root_canal' ? 0.6 : 0.2;

      cementumMat.opacity = dimAlpha('cementum', isCutaway ? 0.78 : 0.95, 0.2);
      cementumMat.emissive.setHex(active === 'cementum' ? 0x1769aa : 0x000000);
      cementumMat.emissiveIntensity = active === 'cementum' ? 0.2 : 0;

      pdlMat.opacity = active === 'pdl' ? 0.85 : active === 'all' ? 0.36 : 0.1;
      pdlMat.emissive.setHex(active === 'pdl' ? 0x1769aa : 0x000000);
      pdlMat.emissiveIntensity = active === 'pdl' ? 0.35 : 0;

      boneMat.opacity = dimAlpha('alveolar_bone', 0.92, 0.16);
      boneFrontMat.opacity = isCutaway ? Math.min(dimAlpha('alveolar_bone', 0.16, 0.06), 0.15) : 0.92;
      boneFrontMesh.visible = boneFrontMat.opacity > 0.04;
      boneMat.emissive.setHex(active === 'alveolar_bone' ? 0x1769aa : 0x000000);
      boneMat.emissiveIntensity = active === 'alveolar_bone' ? 0.16 : 0;

      gingivaMat.opacity = dimAlpha('gingiva', 0.95, 0.18);
      gingivaFrontMat.opacity = isCutaway ? Math.min(dimAlpha('gingiva', 0.18, 0.06), 0.16) : 0.95;
      gingivaFrontMesh.visible = gingivaFrontMat.opacity > 0.04;
      gingivaMat.emissive.setHex(active === 'gingiva' ? 0x1769aa : 0x000000);
      gingivaMat.emissiveIntensity = active === 'gingiva' ? 0.2 : 0;

      apexMat.opacity = active === 'all' || active === 'root_apex' ? 0.98 : 0.22;
      apexMat.emissiveIntensity = active === 'root_apex' ? 0.65 : 0.18;

      if (resetSignalRef.current !== lastResetSignal) {
        lastResetSignal = resetSignalRef.current;
        camResetActive = true;
      }
      if (camResetActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, -0.22, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 6, dt);
        if (camera.position.distanceTo(defaultCamPos) < 0.02) {
          camResetActive = false;
        }
      }

      return (
        Math.abs(currentExplode - targetExplode) > 0.004 ||
        Math.abs(currentCutaway - targetCutaway) > 0.004 ||
        camResetActive
      );
    }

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
        const dt = Math.min(clock.getDelta(), 0.05);
        const stillSettling = applyHighlightAndExplode(dt);
        controls.update();
        toothRoot.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        renderer.render(scene, camera);
        updateLeaderLines();

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillSettling) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camResetActive = false;
    });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      enamelMaps.dispose();
      cementumMaps.dispose();
      boneMaps.dispose();
      gingivaMaps.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleResetView = () => {
    onChangeViewMode('cutaway');
    setExplodeLevel(0.38);
    onSelectLayer('all');
    resetSignalRef.current += 1;
    requestRenderRef.current();
  };

  if (webglUnavailable) {
    return (
      <div className="w-full h-[500px] rounded-3xl bg-[#F5F8FA] border border-[#DCE7EF] flex items-center justify-center p-8 text-center">
        <p className="text-sm text-[#687C8F]">
          3D Dental Anatomy Viewer requires WebGL support. Select any of the 10 anatomical structures beside this panel to read detailed clinical explanations.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[560px] lg:h-[640px] rounded-3xl bg-gradient-to-b from-[#FFFFFF] via-[#F5F8FA] to-[#EAF4FB] border border-[#DCE7EF] overflow-hidden">
      <div
        ref={mountRef}
        className="w-full h-full"
        aria-label="Interactive 10-layer 3D dental anatomy visualization"
      />

      {/* Projected 3D-to-2D SVG Leader Lines */}
      {showLabels && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full hidden sm:block"
        >
          {ANATOMY_ORDER.map((id) => {
            const isSelected = selectedLayer === id;
            const isDimmed = selectedLayer !== 'all' && !isSelected;
            return (
              <g
                key={id}
                opacity={isDimmed ? 0.25 : 1}
                className="transition-opacity duration-200"
              >
                <polyline
                  ref={(el) => {
                    lineRefs.current[id] = el;
                  }}
                  fill="none"
                  stroke={isSelected ? '#1769AA' : '#687C8F'}
                  strokeWidth={isSelected ? '1.8' : '1'}
                  strokeDasharray={isSelected ? undefined : '2 2'}
                />
                <circle
                  ref={(el) => {
                    dotRefs.current[id] = el;
                  }}
                  r={isSelected ? '4.5' : '3'}
                  fill={ANATOMY_LAYERS[id].accentColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Interactive Anatomical Callout Labels along Margins */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 hidden sm:block">
          {ANATOMY_ORDER.map((id) => {
            const info = ANATOMY_LAYERS[id];
            const isSelected = selectedLayer === id;
            const isDimmed = selectedLayer !== 'all' && !isSelected;
            return (
              <button
                key={id}
                ref={(el) => {
                  labelRefs.current[id] = el;
                }}
                type="button"
                onClick={() => onSelectLayer(isSelected ? 'all' : id)}
                style={{
                  left: info.side === 'left' ? '12px' : undefined,
                  right: info.side === 'right' ? '12px' : undefined,
                  opacity: isDimmed ? 0.45 : 1,
                }}
                className={`pointer-events-auto absolute px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-[#1769AA] text-white border-[#1769AA] shadow-sm'
                    : 'bg-white text-[#152B40] border-[#DCE7EF] hover:border-[#1769AA] hover:text-[#1769AA]'
                }`}
              >
                {info.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Top-Left Minimal Interaction Status */}
      <div className="pointer-events-none absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-white border border-[#DCE7EF] text-xs text-[#152B40] shadow-xs">
        {hoveredLayer
          ? `Inspecting: ${ANATOMY_LAYERS[hoveredLayer].name}`
          : 'Drag to rotate 360° · Scroll to zoom · Click any layer'}
      </div>

      {/* Top-Right View & Label Toggles */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        <div className="flex items-center p-1 rounded-xl bg-white border border-[#DCE7EF] shadow-xs">
          <button
            type="button"
            onClick={() => onChangeViewMode('exterior')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'exterior'
                ? 'bg-[#1769AA] text-white'
                : 'text-[#687C8F] hover:text-[#152B40]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Exterior
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('cutaway')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'cutaway'
                ? 'bg-[#1769AA] text-white'
                : 'text-[#687C8F] hover:text-[#152B40]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Cutaway
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-label={showLabels ? 'Hide anatomical leader labels' : 'Show anatomical leader labels'}
          className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors shadow-xs cursor-pointer ${
            showLabels
              ? 'bg-[#EAF4FB] border-[#1769AA]/30 text-[#123B60]'
              : 'bg-white border-[#DCE7EF] text-[#687C8F]'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Labels
        </button>
      </div>

      {/* Unified Collapsible Bottom Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-[640px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#DCE7EF] text-xs font-medium text-[#152B40] hover:bg-[#EAF4FB] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-2xl bg-white border border-[#DCE7EF] shadow-lg px-4 py-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#687C8F]">
                <span className="font-semibold text-[#123B60]">
                  {selectedLayer === 'all'
                    ? 'All 10 Structures Active'
                    : `Selected: ${ANATOMY_LAYERS[selectedLayer].name}`}
                </span>
                {selectedLayer !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onSelectLayer('all')}
                    className="text-xs font-semibold text-[#1769AA] hover:underline cursor-pointer"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE7EF] text-xs font-semibold text-[#152B40] hover:bg-[#EAF4FB] hover:text-[#1769AA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Camera
              </button>
            </div>

            <label className="flex items-center gap-3 text-xs text-[#687C8F]">
              <span className="font-medium whitespace-nowrap text-[#152B40]">
                Cutaway Separation
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeLevel}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setExplodeLevel(val);
                  if (val > 0.06 && viewMode !== 'cutaway') {
                    onChangeViewMode('cutaway');
                  }
                }}
                className="w-full accent-[#1769AA] cursor-pointer"
                aria-label="Tooth cutaway separation"
              />
              <span className="font-mono tabular-nums text-[11px] w-9 text-right text-[#152B40]">
                {Math.round(explodeLevel * 100)}%
              </span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
