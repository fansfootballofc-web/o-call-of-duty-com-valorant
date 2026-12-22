import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const canvas = document.querySelector('#world');
const loading = document.querySelector('#loading');
const progressBar = document.querySelector('#loading-progress');
const progressPercent = document.querySelector('#loading-percent');
const loadingTitle = document.querySelector('#loading-title');
const loadingDetail = document.querySelector('#loading-detail');
const statusLabel = document.querySelector('#scene-status');
const toast = document.querySelector('#toast');
const operatorPanel = document.querySelector('#operator-panel');
const qualityButton = document.querySelector('#quality-button');
const animationButton = document.querySelector('#play-animation');

const THREE_VERSION = '0.160.0';
const ASSETS = {
  tactical: {
    title: 'HILL TOWN',
    description: 'Vila tática modular · cenário completo',
    url: 'https://cdn.3dassets.dev/assets/27595/v1/model.glb',
    models: '48',
    triangles: '107K',
    tag: 'CENÁRIO TÁTICO · 200 POSICIONAMENTOS'
  },
  hero: {
    title: 'HARBOUR PAYLOAD',
    description: 'Cidade costeira · mapa hero shooter',
    url: 'https://cdn.3dassets.dev/assets/27722/v1/model.glb',
    models: '76',
    triangles: '315K',
    tag: 'HERO SHOOTER · 8 PERSONAGENS'
  }
};

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10171c);
scene.fog = new THREE.Fog(0x10171c, 54, 155);

const camera = new THREE.PerspectiveCamera(46, 1, 0.08, 420);
camera.position.set(29, 21, 32);

const hemi = new THREE.HemisphereLight(0xdde9f2, 0x313b3e, 1.22);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe5c5, 3.1);
sun.position.set(-30, 48, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -55;
sun.shadow.camera.right = 55;
sun.shadow.camera.top = 55;
sun.shadow.camera.bottom = -55;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 130;
sun.shadow.bias = -0.00016;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9bc7dc, 0.72);
fill.position.set(35, 18, -36);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xe5f0df, 0.5);
rim.position.set(0, 15, 42);
scene.add(rim);

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const roomEnvironment = new RoomEnvironment();
const environmentTarget = pmrem.fromScene(roomEnvironment, 0.04);
scene.environment = environmentTarget.texture;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.72, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = true;
controls.minDistance = 5;
controls.maxDistance = 110;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 3, 0);
controls.update();

const loader = new GLTFLoader();
const mapCache = new Map();
let activeMapKey = null;
let activeMapRoot = null;
let operatorRoot = null;
let operatorMixer = null;
let operatorActions = [];
let operatorActionIndex = 0;
let mode = 'map';
let quality = 'high';
let lastFrame = performance.now();
let toastTimer = 0;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function setProgress(value, title, detail) {
  const progress = THREE.MathUtils.clamp(value, 0, 100);
  progressBar.style.width = progress + '%';
  progressPercent.textContent = String(Math.round(progress)).padStart(2, '0') + '%';
  if (title) loadingTitle.textContent = title;
  if (detail) loadingDetail.textContent = detail;
}

function loadGLB(url, onProgress) {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, event => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress((event.loaded / event.total) * 100);
      }
    }, reject);
  });
}

function prepareMaterials(root) {
  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.filter(Boolean).forEach(material => {
      if (material.map) material.map.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
      if (material.normalMap) material.normalMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if ('envMapIntensity' in material) material.envMapIntensity = Math.min(material.envMapIntensity || 1, 1.35);
      material.needsUpdate = true;
    });
  });
}

function boundsOf(root) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root, true);
  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.x + size.y + size.z) || size.y < 0.05) {
    throw new Error('O arquivo 3D retornou dimensões inválidas.');
  }
  return { bounds, size, center: bounds.getCenter(new THREE.Vector3()) };
}

function focusScene(root) {
  const { size, center } = boundsOf(root);
  const span = Math.max(size.x, size.z, size.y * 1.8);
  controls.target.copy(center);
  controls.target.y = Math.max(center.y, size.y * 0.32);
  const distance = Math.max(18, span * 0.9);
  camera.position.set(center.x + distance * 0.72, center.y + distance * 0.48, center.z + distance * 0.88);
  camera.near = Math.max(0.05, span / 1200);
  camera.far = Math.max(250, span * 12);
  camera.updateProjectionMatrix();
  controls.minDistance = Math.max(4, span * 0.12);
  controls.maxDistance = Math.max(80, span * 3.4);
  controls.update();
}

async function loadMap(key) {
  const data = ASSETS[key];
  if (!data) return;
  mode = 'map';
  studioRoot.visible = false;
  operatorPanel.hidden = true;
  if (operatorRoot) operatorRoot.visible = false;
  setProgress(4, 'CARREGANDO ' + data.title, 'Buscando o cenário GLB original e seus materiais...');
  loading.classList.remove('hidden');
  statusLabel.textContent = 'CARREGANDO CENÁRIO...';

  try {
    let root = mapCache.get(key);
    if (!root) {
      const gltf = await loadGLB(data.url, percent => {
        setProgress(7 + percent * 0.78, 'CARREGANDO ' + data.title, 'Transferindo geometria, texturas e materiais PBR...');
      });
      root = gltf.scene;
      prepareMaterials(root);
      const measured = boundsOf(root);
      root.userData.dimensions = measured.size.clone();
      root.userData.triangleScene = key;
      mapCache.set(key, root);
    }

    if (activeMapRoot && activeMapRoot.parent === scene) scene.remove(activeMapRoot);
    activeMapRoot = root;
    activeMapRoot.visible = true;
    scene.add(activeMapRoot);
    activeMapKey = key;
    focusScene(activeMapRoot);

    document.querySelector('#map-title').textContent = data.title;
    document.querySelector('#map-description').textContent = data.description;
    document.querySelector('#stat-models').textContent = data.models;
    document.querySelector('#stat-triangles').textContent = data.triangles;
    document.querySelectorAll('[data-map]').forEach(button => {
      button.classList.toggle('active', button.dataset.map === key);
    });
    document.querySelector('#scene-coordinates').textContent = 'Y-UP / METRIC SCALE';
    statusLabel.textContent = data.tag;
    setProgress(100, 'CENÁRIO PRONTO', 'Cena 3D carregada com os modelos originais do pacote.');
    showToast('CENÁRIO CARREGADO · ' + data.title);
  } catch (error) {
    console.error('Falha ao carregar cenário:', error);
    statusLabel.textContent = 'FALHA AO CARREGAR CENÁRIO';
    setProgress(100, 'NÃO FOI POSSÍVEL CARREGAR', 'O CDN do asset não respondeu. Você pode tentar novamente.');
    showToast('ERRO AO CARREGAR O CENÁRIO 3D');
  } finally {
    window.setTimeout(() => loading.classList.add('hidden'), 450);
  }
}

const studioRoot = new THREE.Group();
studioRoot.visible = false;
scene.add(studioRoot);

function createStudio() {
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x151d22, roughness: 0.28, metalness: 0.42 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(7.2, 96), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  studioRoot.add(floor);

  const pedestalMaterial = new THREE.MeshStandardMaterial({ color: 0x252f34, roughness: 0.34, metalness: 0.7 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.25, 0.18, 64), pedestalMaterial);
  pedestal.position.y = 0.02;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  studioRoot.add(pedestal);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.018, 8, 96), new THREE.MeshStandardMaterial({ color: 0xd8ff62, emissive: 0x425018, emissiveIntensity: 0.65, metalness: 0.55, roughness: 0.28 }));
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.11;
  studioRoot.add(trim);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 13), new THREE.MeshStandardMaterial({ color: 0x10181e, roughness: 0.9, metalness: 0.08 }));
  backWall.position.set(0, 6.4, -5.8);
  studioRoot.add(backWall);

  for (let i = 0; i < 7; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.025, 7.5, 0.025), new THREE.MeshBasicMaterial({ color: 0x7b9096, transparent: true, opacity: 0.18 }));
    line.position.set(-8 + i * 2.65, 3.7, -5.72);
    studioRoot.add(line);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.012, 6, 160), new THREE.MeshBasicMaterial({ color: 0x8daeb1, transparent: true, opacity: 0.35 }));
  ring.position.y = 0.01;
  ring.rotation.x = Math.PI / 2;
  studioRoot.add(ring);

  const studioKey = new THREE.SpotLight(0xf0e5d0, 210, 22, Math.PI / 5, 0.55, 1.6);
  studioKey.position.set(-3.8, 8.5, 4.5);
  studioKey.target.position.set(0, 1, 0);
  studioKey.castShadow = true;
  studioKey.shadow.mapSize.set(1024, 1024);
  studioRoot.add(studioKey, studioKey.target);

  const studioRim = new THREE.PointLight(0x73cbd0, 55, 13, 1.8);
  studioRim.position.set(3.8, 3.3, -2.7);
  studioRoot.add(studioRim);
}
createStudio();

function fitHumanoid(model, targetHeight) {
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
  const initial = boundsOf(model);
  const factor = targetHeight / initial.size.y;
  model.scale.multiplyScalar(factor);
  model.updateMatrixWorld(true);
  const fitted = boundsOf(model);
  model.position.x -= fitted.center.x;
  model.position.y -= fitted.bounds.min.y;
  model.position.z -= fitted.center.z;
  model.updateMatrixWorld(true);
  const finalBounds = boundsOf(model);
  if (Math.abs(finalBounds.size.y - targetHeight) > 0.025) {
    throw new Error('A escala final do personagem não corresponde à altura alvo.');
  }
  return finalBounds;
}

async function loadOperator() {
  mode = 'operator';
  if (activeMapRoot) activeMapRoot.visible = false;
  studioRoot.visible = true;
  operatorPanel.hidden = false;
  loading.classList.remove('hidden');
  setProgress(3, 'CARREGANDO OPERADOR', 'Buscando modelo 3D rigado e texturas PBR...');

  if (operatorRoot) {
    focusOperator();
    loading.classList.add('hidden');
    return;
  }

  try {
    const url = 'https://grab3d.com/dl/female-soldier-rigged/female-soldier-rigged.glb';
    const gltf = await loadGLB(url, percent => {
      setProgress(5 + percent * 0.82, 'CARREGANDO OPERADOR', 'Modelo de alta qualidade · materiais e esqueleto...');
    });
    operatorRoot = gltf.scene;
    fitHumanoid(operatorRoot, 1.70);
    prepareMaterials(operatorRoot);
    operatorRoot.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    studioRoot.add(operatorRoot);

    operatorMixer = new THREE.AnimationMixer(operatorRoot);
    operatorActions = gltf.animations.map(clip => operatorMixer.clipAction(clip));
    animationButton.disabled = operatorActions.length === 0;
    animationButton.textContent = operatorActions.length ? 'REPRODUZIR WALK / RUN' : 'SEM CLIP DE ANIMAÇÃO';
    focusOperator();
    setProgress(100, 'OPERADOR CARREGADO', 'Modelo real normalizado para 1,70 m.');
    showToast('OPERADOR 3D CARREGADO · 1,70 M');
  } catch (error) {
    console.error('Falha ao carregar operador:', error);
    setProgress(100, 'MODELO INDISPONÍVEL', 'O servidor de assets não respondeu. O cenário continua disponível.');
    showToast('NÃO FOI POSSÍVEL BAIXAR O MODELO DO OPERADOR');
  } finally {
    window.setTimeout(() => loading.classList.add('hidden'), 450);
  }
}

function focusOperator() {
  const center = new THREE.Vector3(0, 0.92, 0);
  controls.target.copy(center);
  camera.position.set(2.65, 2.2, 4.4);
  camera.near = 0.02;
  camera.far = 120;
  camera.updateProjectionMatrix();
  controls.minDistance = 2.1;
  controls.maxDistance = 8.5;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();
}

document.querySelectorAll('[data-map]').forEach(button => {
  button.addEventListener('click', () => loadMap(button.dataset.map));
});
document.querySelector('#inspect-operator').addEventListener('click', loadOperator);
document.querySelector('#close-operator').addEventListener('click', () => {
  operatorPanel.hidden = true;
  returnToMap();
});
document.querySelector('#return-map').addEventListener('click', returnToMap);
function returnToMap() {
  if (activeMapKey) loadMap(activeMapKey);
  else loadMap('tactical');
}
animationButton.addEventListener('click', () => {
  if (!operatorMixer || operatorActions.length === 0) return;
  if (operatorActions.some(action => action.isRunning())) {
    operatorActions.forEach(action => action.stop());
    animationButton.textContent = 'REPRODUZIR WALK / RUN';
    showToast('ANIMAÇÃO PAUSADA');
    return;
  }
  const action = operatorActions[operatorActionIndex % operatorActions.length];
  operatorActionIndex++;
  action.reset().fadeIn(0.18).play();
  animationButton.textContent = 'PARAR ANIMAÇÃO';
  showToast('CLIP REAL DO MODELO · ' + action.getClip().name.toUpperCase());
});

qualityButton.addEventListener('click', () => {
  quality = quality === 'high' ? 'ultra' : 'high';
  applyQuality();
  showToast('QUALIDADE ' + (quality === 'ultra' ? 'ULTRA' : 'HIGH'));
});
function applyQuality() {
  const ultra = quality === 'ultra';
  const ratio = Math.min(window.devicePixelRatio || 1, ultra ? 1.8 : 1.35);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  sun.shadow.mapSize.set(ultra ? 3072 : 2048, ultra ? 3072 : 2048);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.needsUpdate = true;
  bloom.strength = ultra ? 0.3 : 0.22;
  bloom.radius = ultra ? 0.82 : 0.72;
  qualityButton.innerHTML = 'QUALITY <strong>' + (ultra ? 'ULTRA' : 'HIGH') + '</strong>';
  resize();
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  bloom.setSize(width, height);
}
window.addEventListener('resize', resize);
applyQuality();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.04);
  lastFrame = now;
  controls.update();
  if (operatorMixer) operatorMixer.update(dt);
  if (studioRoot.visible) {
    const ring = studioRoot.children.find(object => object.geometry?.type === 'TorusGeometry');
    if (ring) ring.rotation.z += dt * 0.08;
  }
  composer.render();
}
requestAnimationFrame(animate);

loadMap('tactical');
