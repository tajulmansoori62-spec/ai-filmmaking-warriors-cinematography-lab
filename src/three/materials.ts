// Shared PBR materials. (Selectable meshes clone their material lazily when highlighted.)
import * as THREE from 'three';
import * as T from './textures';

let lib: ReturnType<typeof build> | null = null;

function build() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);
  return {
    // camera
    anodized: phys({ color: '#1c1a19', metalness: 0.75, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    anodizedLight: phys({ color: '#2b2826', metalness: 0.7, roughness: 0.42, clearcoat: 0.2 }),
    gunmetal: std({ color: '#3a3634', metalness: 0.85, roughness: 0.3 }),
    steel: std({ color: '#9a948e', metalness: 1, roughness: 0.25 }),
    brass: std({ color: '#b8873f', metalness: 1, roughness: 0.32 }),
    rubber: std({ color: '#121111', metalness: 0, roughness: 0.92 }),
    plastic: std({ color: '#1a1818', metalness: 0.1, roughness: 0.6 }),
    orangeAccent: std({ color: '#c4562c', metalness: 0.4, roughness: 0.45 }),
    tally: std({ color: '#3a0505', emissive: '#ff2a12', emissiveIntensity: 3 }),
    vent: std({ map: T.ventTexture(), metalness: 0.5, roughness: 0.6 }),
    nameplate: std({ map: T.namePlate(), metalness: 0.3, roughness: 0.5 }),
    knurl: std({ map: T.knurlTexture(), metalness: 0.3, roughness: 0.7 }),
    gear: std({ map: T.gearTexture(), metalness: 0.4, roughness: 0.6 }),
    lensGlass: phys({ color: '#0a0806', metalness: 0.1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, reflectivity: 1, iridescence: 0.6, iridescenceIOR: 1.4, iridescenceThicknessRange: [300, 600], sheen: 0 }),
    screenOff: std({ map: T.screenStandby(), roughness: 0.2, metalness: 0 }),
    // tripod
    carbon: phys({ color: '#161616', metalness: 0.3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    alu: std({ color: '#6d6762', metalness: 0.9, roughness: 0.35 }),
    // studio
    floor: std({ map: T.concreteTexture(), roughnessMap: T.concreteRoughness(), roughness: 0.82, metalness: 0.05, color: '#a89080' }),
    wall: std({ map: T.acousticPanel(), roughness: 0.95, metalness: 0, color: '#9a8478' }),
    cyc: std({ map: T.cycGradient(), roughness: 0.92, metalness: 0 }),
    darkMatte: std({ color: '#1b1412', roughness: 0.9, metalness: 0 }),
    truss: std({ color: '#8f8a85', metalness: 0.9, roughness: 0.35 }),
    blackMetal: std({ color: '#141212', metalness: 0.6, roughness: 0.45 }),
    chrome: std({ color: '#cfcac4', metalness: 1, roughness: 0.15 }),
    flag: std({ color: '#0b0b0b', roughness: 1, metalness: 0 }),
    sandbag: std({ color: '#7a2f1a', roughness: 0.95, map: T.canvasFabric('sand', '#7a2f1a') }),
    softboxFabric: std({ color: '#151313', roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
    diffuser: std({ map: T.softboxDiffuser(), emissive: '#fff1de', emissiveIntensity: 1.6, emissiveMap: T.softboxDiffuser(), roughness: 1, side: THREE.DoubleSide }),
    fresnelLens: std({ color: '#fff0d0', emissive: '#ffc27a', emissiveIntensity: 3.5, roughness: 0.2 }),
    parLens: std({ color: '#ffd9a0', emissive: '#ff9a4a', emissiveIntensity: 2.2, roughness: 0.3 }),
    wood: std({ map: T.woodTexture('wood', '#6b4126'), roughness: 0.6, metalness: 0 }),
    woodLight: std({ map: T.woodTexture('woodl', '#a8774a'), roughness: 0.7, metalness: 0 }),
    woodDark: std({ map: T.woodTexture('woodd', '#3d2416'), roughness: 0.45, metalness: 0 }),
    chairCanvas: std({ map: T.canvasFabric('chair', '#2a1712', 'DIRECTOR'), roughness: 0.95, side: THREE.DoubleSide }),
    clapper: std({ map: T.clapperTexture(), roughness: 0.5 }),
    clapperStripes: std({ map: T.clapperStripes(), roughness: 0.5 }),
    watchFace: phys({ map: T.watchFace(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }),
    gold: std({ color: '#c99a4b', metalness: 1, roughness: 0.22 }),
    paper: std({ map: T.letterTexture(), roughness: 0.85, side: THREE.DoubleSide }),
    caseShell: std({ color: '#2a2422', metalness: 0.3, roughness: 0.55 }),
    caseEdge: std({ color: '#8d8780', metalness: 0.95, roughness: 0.3 }),
    cable: std({ color: '#0f0d0c', roughness: 0.6, metalness: 0.1 }),
    // subject
    skin: phys({ color: '#9c6447', roughness: 0.58, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#e8a888'), sheenRoughness: 0.55 }),
    skinHead: phys({ color: '#9c6447', vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#e8a888'), sheenRoughness: 0.55, clearcoat: 0.08, clearcoatRoughness: 0.6 }),
    skinLid: phys({ color: '#7d4c36', roughness: 0.6, sheen: 0.3, sheenColor: new THREE.Color('#e8a888') }),
    sclera: phys({ color: '#bfb3a6', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }),
    lip: phys({ color: '#8e4a3d', roughness: 0.4, sheen: 0.3 }),
    hair: std({ color: '#1b1210', roughness: 0.75, metalness: 0 }),
    eye: phys({ map: T.irisTexture(), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0 }),
    jacket: phys({ color: '#2e1c14', roughness: 0.48, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color('#7a4a30') }),
    shirt: std({ color: '#e6d6b8', roughness: 0.85 }),
    trousers: std({ color: '#26211f', roughness: 0.85 }),
    shoe: phys({ color: '#2a1810', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    belt: std({ color: '#1a100b', roughness: 0.4 }),
  };
}

export function mats() {
  if (!lib) lib = build();
  return lib;
}
