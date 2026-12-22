import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';

const canvas=document.querySelector('#game'), loader=new GLTFLoader();
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aabb0);scene.fog=new THREE.Fog(0x9aabb0,38,115);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.06,180);camera.position.set(0,1.7,8);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene.add(new THREE.HemisphereLight(0xddeeff,0x4c5149,2));
const sun=new THREE.DirectionalLight(0xffe4bd,3);sun.position.set(-12,22,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
let fallbackGround=null;
function makeFallbackArena(){fallbackGround=new THREE.Mesh(new THREE.PlaneGeometry(120,120),mat(0x59665a));fallbackGround.rotation.x=-Math.PI/2;fallbackGround.receiveShadow=true;scene.add(fallbackGround);const grid=new THREE.GridHelper(100,50,0x77877a,0x667568);grid.position.y=.012;scene.add(grid)}
let combatMap=null;
const mats=[mat(0x17211f),mat(0x6e7668),mat(0x293b39)];
const targets=[];let score=0;let enemyClips=[];
function addFallbackPerson(x,z){const g=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.65,5,10),mats[0]);torso.position.y=1.05;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),mat(0xb98768));head.position.y=1.62;g.add(head);for(const s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.55,4,8),mats[1]);leg.position.set(s*.13,.38,0);g.add(leg)}g.position.set(x,0,z);scene.add(g);return g}
async function glb(url){return (await loader.loadAsync(url)).scene}
function fit(model,height){model.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(model),s=b.getSize(new THREE.Vector3());model.scale.multiplyScalar(height/s.y);model.updateMatrixWorld(true);b.setFromObject(model);const c=b.getCenter(new THREE.Vector3());model.position.x-=c.x;model.position.z-=c.z;model.position.y-=b.min.y;return model}
async function loadAssets(){
 const [rifle,pistol,enemyGltf,mapGltf]=await Promise.all([
  glb('https://cdn.3dassets.dev/assets/19437/v1/model.glb'),
  glb('https://cdn.3dassets.dev/assets/19430/v1/model.glb').catch(()=>null),
  glb('https://grab3d.com/dl/female-soldier-rigged/female-soldier-rigged.glb').catch(()=>null),
  glb('https://cdn.3dassets.dev/assets/27595/v1/model.glb').catch(()=>null)
 ]);
 addWeapon(rifle,'BATTLE RIFLE');if(pistol)addWeapon(pistol,'PISTOL');
 if(mapGltf){
  combatMap=mapGltf.scene;
  combatMap.updateMatrixWorld(true);
  let bounds=new THREE.Box3().setFromObject(combatMap),size=bounds.getSize(new THREE.Vector3());
  const factor=92/Math.max(size.x,size.z);
  combatMap.scale.multiplyScalar(factor);combatMap.updateMatrixWorld(true);
  bounds.setFromObject(combatMap);const center=bounds.getCenter(new THREE.Vector3());
  combatMap.position.x-=center.x;combatMap.position.y-=bounds.min.y;combatMap.position.z-=center.z;
  combatMap.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material?.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())}});
  scene.add(combatMap);
  const mapSize=bounds.getSize(new THREE.Vector3());
  camera.position.set(0,1.7,Math.max(12,mapSize.z*.34));
 }else{makeFallbackArena();notify('MAPA 3D INDISPONÍVEL · ARENA DE TESTE')}
 enemyClips=enemyGltf?.animations||[];
 const enemyZ= combatMap ? -18 : -13;
 for(let i=0;i<5;i++){let p,mixer=null;if(enemyGltf){p=fit(cloneSkinned(enemyGltf),1.70);p.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});if(enemyClips.length){mixer=new THREE.AnimationMixer(p);const walk=enemyClips.find(c=>/walk|idle/i.test(c.name))||enemyClips[0];mixer.clipAction(walk).play()}}else p=addFallbackPerson(0,0);p.position.set((i-2)*2.5,0,enemyZ-(i%2)*2);p.rotation.y=Math.PI;scene.add(p);targets.push({root:p,mixer,hp:100,alive:true,home:p.position.clone(),phase:i*.8})}
}
const weaponRoot=new THREE.Group();camera.add(weaponRoot);scene.add(camera);let activeWeapon='rifle',ammo=30,reserve=120,reloading=false,shotCooldown=0,weaponModel=null,weaponKick=0;
const weapons={rifle:{url:'https://cdn.3dassets.dev/assets/19437/v1/model.glb',name:'BATTLE RIFLE',mag:30,damage:34},pistol:{url:'https://cdn.3dassets.dev/assets/19430/v1/model.glb',name:'PISTOL',mag:8,damage:75}};
async function addWeapon(model,name){weaponModel=model;weaponRoot.clear();model.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3());const desired=name==='PISTOL'?.23:.82;model.scale.setScalar(desired/Math.max(size.z,size.x));model.rotation.y=Math.PI;model.position.set(.34,-.29,-.7);weaponRoot.add(model);weaponRoot.userData.name=name}
async function switchWeapon(key){activeWeapon=key;const data=weapons[key];ammo=data.mag;document.querySelector('#weapon-name').textContent=data.name;document.querySelector('#ammo').textContent=ammo;document.querySelector('#reserve').textContent=reserve;try{const model=await glb(data.url);addWeapon(model,data.name)}catch(e){notify('MODELO ALTERNATIVO MANTIDO')}}
function notify(t){const el=document.querySelector('#message');el.textContent=t;setTimeout(()=>{if(el.textContent===t)el.textContent=''},1300)}
const keys={};let started=false,locked=false,velocityY=0,health=100;const ray=new THREE.Raycaster();const forward=new THREE.Vector3(),right=new THREE.Vector3();let last=performance.now(),fpsFrames=0,fpsTime=0;
function start(){started=true;document.querySelector('#start').style.display='none';canvas.requestPointerLock?.()}
document.querySelector('#startbtn').addEventListener('click',start);
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(started&&!locked)document.querySelector('#start').style.display='flex'});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Digit1')switchWeapon('rifle');if(e.code==='Digit2')switchWeapon('pistol');if(e.code==='KeyR')reload();if(e.code==='Space'&&Math.abs(camera.position.y-1.7)<.08)velocityY=5.2});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(!locked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x-=e.movementY*.0022;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x,-1.45,1.45)});
document.addEventListener('mousedown',e=>{if(e.button===0&&locked)shoot()});
function reload(){if(reloading||ammo===weapons[activeWeapon].mag||reserve<=0)return;reloading=true;notify('RECARREGANDO');setTimeout(()=>{const n=Math.min(weapons[activeWeapon].mag-ammo,reserve);ammo+=n;reserve-=n;reloading=false;hudAmmo()},1250)}
function hudAmmo(){document.querySelector('#ammo').textContent=ammo;document.querySelector('#reserve').textContent=reserve}
function shoot(){if(reloading||shotCooldown>0)return;if(ammo<=0){notify('SEM MUNIÇÃO · R PARA RECARREGAR');return}ammo--;hudAmmo();shotCooldown=activeWeapon==='rifle'?.105:.48;weaponKick=.11;
 ray.setFromCamera(new THREE.Vector2(0,0),camera);const meshes=[];targets.forEach(t=>{if(t.alive)t.root.traverse(o=>{if(o.isMesh)meshes.push(o)})});const hits=ray.intersectObjects(meshes,false);if(hits.length){const target=targets.find(t=>{let found=false;t.root.traverse(o=>{if(o===hits[0].object)found=true});return found});if(target){target.hp-=weapons[activeWeapon].damage;if(target.hp<=0){target.alive=false;target.root.visible=false;score++;notify('ALVO NEUTRALIZADO · '+score+'/5');document.querySelector('#status').textContent='ALVOS: '+score+'/5';if(score===5)notify('TREINAMENTO CONCLUÍDO!');}else notify('ALVO ATINGIDO')}}}
const clock=new THREE.Clock();
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;shotCooldown=Math.max(0,shotCooldown-dt);weaponKick=Math.max(0,weaponKick-dt*.65);
 if(locked){const speed=keys.ShiftLeft?8:5;forward.set(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));right.set(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));const move=new THREE.Vector3();if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);if(move.lengthSq())move.normalize().multiplyScalar(speed*dt);camera.position.add(move);velocityY-=12*dt;camera.position.y+=velocityY*dt;if(camera.position.y<1.7){camera.position.y=1.7;velocityY=0}}
 weaponRoot.position.z=weaponKick;weaponRoot.position.y=Math.sin(now*.008)*(locked?0.004:0);
 targets.forEach(t=>{if(t.mixer)t.mixer.update(dt);if(t.alive){t.root.position.x=t.home.x+Math.sin(now*.00045+t.phase)*.38;t.root.rotation.y=Math.PI+Math.sin(now*.0004+t.phase)*.12}});
 renderer.render(scene,camera);fpsFrames++;fpsTime+=dt;if(fpsTime>.7){document.querySelector('#fps').textContent=Math.round(fpsFrames/fpsTime)+' FPS';fpsFrames=0;fpsTime=0}}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
loadAssets().then(()=>{document.querySelector('#loadmsg').textContent='Armas e operadores carregados · pronto para jogar';document.querySelector('#loading').classList.add('done')}).catch(e=>{console.error(e);document.querySelector('#loadmsg').textContent='Alguns assets não carregaram; modo de teste disponível';setTimeout(()=>document.querySelector('#loading').classList.add('done'),1500)});
requestAnimationFrame(animate);