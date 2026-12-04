// Детектив 3D — движок сцены (three.js). Модели: Quaternius (CC0), KayKit (CC0).
import * as THREE from 'three';
import {GLTFLoader} from './lib/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from './lib/jsm/utils/SkeletonUtils.js';
import {MeshoptDecoder} from './lib/jsm/libs/meshopt_decoder.module.js';

const BASE=new URL('./',import.meta.url).href;
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const cache={};
function load(url){if(!cache[url])cache[url]=new Promise((res,rej)=>loader.load(BASE+url,res,undefined,rej));return cache[url]}

/* ---------- текстуры пола, нарисованные кодом ---------- */
function canvasTex(draw,rep){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');draw(g,256);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const FLOORS={
 wood:g=>{g.fillStyle='#6b4a2f';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=32){for(let x=(y/32%2)*64-64;x<256;x+=128){g.fillStyle=`hsl(28,${35+Math.random()*10}%,${24+Math.random()*8}%)`;g.fillRect(x+1,y+1,126,30)}g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,y,256,1.5)}},
 dark:g=>{g.fillStyle='#3a2a20';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=32){for(let x=(y/32%2)*64-64;x<256;x+=128){g.fillStyle=`hsl(20,${30+Math.random()*10}%,${15+Math.random()*6}%)`;g.fillRect(x+1,y+1,126,30)}}},
 tile:g=>{for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){g.fillStyle=((x+y)/32)%2?'#d9d4c8':'#2f3438';g.fillRect(x,y,32,32)}g.strokeStyle='rgba(0,0,0,.25)';for(let i=0;i<=256;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.moveTo(0,i);g.lineTo(256,i);g.stroke()}},
 metal:g=>{g.fillStyle='#8fa3ad';g.fillRect(0,0,256,256);g.strokeStyle='rgba(255,255,255,.25)';for(let i=0;i<256;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+256,256);g.stroke()}g.fillStyle='rgba(220,240,255,.35)';for(let i=0;i<60;i++)g.fillRect(Math.random()*256,Math.random()*256,3,3)},
 stone:g=>{g.fillStyle='#4b463f';g.fillRect(0,0,256,256);for(let i=0;i<40;i++){g.fillStyle=`hsl(30,8%,${22+Math.random()*12}%)`;g.fillRect(Math.random()*256,Math.random()*256,40+Math.random()*30,20+Math.random()*20)}},
 concrete:g=>{g.fillStyle='#5b5e60';g.fillRect(0,0,256,256);for(let i=0;i<400;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.15})`;g.fillRect(Math.random()*256,Math.random()*256,2,2)}},
 lino:g=>{g.fillStyle='#55707a';g.fillRect(0,0,256,256);for(let i=0;i<300;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.08})`;g.fillRect(Math.random()*256,Math.random()*256,3,3)}},
 snow:g=>{g.fillStyle='#d8dde4';g.fillRect(0,0,256,256);for(let i=0;i<500;i++){g.fillStyle=`rgba(120,140,160,${Math.random()*.15})`;g.fillRect(Math.random()*256,Math.random()*256,3,2)}}};
const texCache={};const floorTex=k=>texCache[k]=texCache[k]||canvasTex(FLOORS[k]||FLOORS.concrete);

/* ---------- сетка проходимости ---------- */
class Grid{constructor(b,cs){this.x0=b[0];this.z0=b[1];this.cs=cs;this.w=Math.ceil((b[2]-b[0])/cs);this.h=Math.ceil((b[3]-b[1])/cs);this.a=new Uint8Array(this.w*this.h).fill(1)}
 idx(x,z){const i=Math.floor((x-this.x0)/this.cs),j=Math.floor((z-this.z0)/this.cs);if(i<0||j<0||i>=this.w||j>=this.h)return -1;return j*this.w+i}
 ok(x,z){const k=this.idx(x,z);return k>=0&&!this.a[k]}
 center(k){return [this.x0+(k%this.w+.5)*this.cs,this.z0+(Math.floor(k/this.w)+.5)*this.cs]}
 fillRect(x1,z1,x2,z2,v){for(let x=x1;x<x2;x+=this.cs*.5)for(let z=z1;z<z2;z+=this.cs*.5){const k=this.idx(x,z);if(k>=0)this.a[k]=v}}
 nearestFree(x,z){if(this.ok(x,z))return [x,z];for(let r=1;r<12;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const px=x+dx*this.cs,pz=z+dz*this.cs;if(this.ok(px,pz))return [px,pz]}return [x,z]}
 los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/(this.cs*.4));for(let i=1;i<n;i++){const t=i/n;if(!this.ok(ax+(bx-ax)*t,az+(bz-az)*t))return false}return true}
 path(ax,az,bx,bz){[bx,bz]=this.nearestFree(bx,bz);const s=this.idx(...this.nearestFree(ax,az)),g=this.idx(bx,bz);if(s<0||g<0)return null;if(s===g)return [[bx,bz]];
  const W=this.w,open=new Map([[s,0]]),came=new Map(),gs=new Map([[s,0]]);const hf=k=>{const [x,z]=this.center(k);return Math.hypot(x-bx,z-bz)};const fs=new Map([[s,hf(s)]]);let it=0;
  while(open.size&&it++<20000){let cur=-1,best=1e9;for(const k of open.keys()){const f=fs.get(k);if(f<best){best=f;cur=k}}if(cur===g)break;open.delete(cur);
   const ci=cur%W,cj=Math.floor(cur/W);for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=W||nj>=this.h)continue;const nk=nj*W+ni;if(this.a[nk])continue;if(di&&dj&&(this.a[cj*W+ni]||this.a[nj*W+ci]))continue;
    const ng=gs.get(cur)+(di&&dj?1.414:1);if(ng<(gs.get(nk)??1e9)){came.set(nk,cur);gs.set(nk,ng);fs.set(nk,ng+hf(nk));open.set(nk,1)}}}
  if(!came.has(g))return null;const pts=[];let k=g;while(k!==s){pts.push(this.center(k));k=came.get(k)}pts.reverse();pts[pts.length-1]=[bx,bz];
  const out=[];let cx=ax,cz=az;for(let i=0;i<pts.length;i++){const nx=pts[i+1];if(nx&&this.los(cx,cz,nx[0],nx[1]))continue;out.push(pts[i]);[cx,cz]=pts[i]}return out}}

/* ---------- персонаж ---------- */
const SKIN=['#efc9a8','#e2b089','#d39a72','#c48760','#f2d2b6'];
async function makeChar(model,H=2.2){const g=await load('m/'+model+'.glb');const o=SkeletonUtils.clone(g.scene);
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;if(m.material){m.material=m.material.clone();m.material.roughness=.85;m.material.metalness=0;if(/skin/i.test(m.material.name))m.material.color.set(SKIN[[...model].reduce((a,c)=>a+c.charCodeAt(0),0)%SKIN.length])}}});
 const root=new THREE.Group();root.add(o);const mixer=new THREE.AnimationMixer(o);const acts={};for(const c of g.animations)acts[c.name]=mixer.clipAction(c);
 if(acts.Idle){acts.Idle.play();mixer.update(0)}o.updateMatrixWorld(true);
 const box=new THREE.Box3();o.traverse(m=>{if(m.isSkinnedMesh){m.computeBoundingBox();box.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld))}else if(m.isMesh){box.expandByObject(m)}});
 if(acts.Idle)acts.Idle.stop();
 const h=(box.max.y-box.min.y)||1;const s=H/h;o.scale.multiplyScalar(s);o.position.y=-box.min.y*s;
 let cur=null;const play=(n,fade=.2)=>{const a=acts[n];if(!a||cur===a)return;a.reset().fadeIn(fade).play();if(cur)cur.fadeOut(fade);cur=a};
 return {root,mixer,acts,play}}

export async function start(o){
 const C=o.scene;const wrap=o.parent;const labels=o.labels;
 const mobile=matchMedia('(pointer:coarse)').matches;
 const renderer=new THREE.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});let PR=Math.min(devicePixelRatio,mobile?1.15:1.35);renderer.setPixelRatio(PR);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=!mobile;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 wrap.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(C.bg||'#0a0c10');scene.fog=new THREE.Fog(C.bg||'#0a0c10',38,70);
 const cam=new THREE.PerspectiveCamera(38,1,.5,200);const fill=new THREE.PointLight('#ffe6c8',1.2,30,1.2);cam.add(fill);scene.add(cam);
 scene.add(new THREE.HemisphereLight(C.sky||'#9fb4d8',C.snow?'#5a6270':'#2a2018',C.hemi||.55));
 const moon=new THREE.DirectionalLight('#b8c8ff',.9);moon.position.set(-18,30,10);moon.castShadow=!mobile;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:80});moon.shadow.bias=-.0005;scene.add(moon);scene.add(moon.target);
 const [bx0,bz0,bx1,bz1]=C.bounds;moon.target.position.set((bx0+bx1)/2,0,(bz0+bz1)/2);moon.position.set((bx0+bx1)/2-18,30,(bz0+bz1)/2+10);
 // земля
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#11141a',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.02;ground.receiveShadow=true;scene.add(ground);
 const grid=new Grid([bx0-2,bz0-2,bx1+2,bz1+2],.5);
 const floors=[];
 for(const r of C.rooms){const [x1,z1,x2,z2]=r.r;const t=floorTex(r.f).clone();t.needsUpdate=true;t.repeat.set((x2-x1)/4,(z2-z1)/4);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x2-x1,z2-z1),new THREE.MeshStandardMaterial({map:t,roughness:r.f==='metal'?.35:.85,metalness:r.f==='metal'?.3:0}));m.rotation.x=-Math.PI/2;m.position.set((x1+x2)/2,0,(z1+z2)/2);m.receiveShadow=true;m.userData.floor=1;scene.add(m);floors.push(m);grid.fillRect(x1,z1,x2,z2,0)}
 // стены
 const WH=C.wallH||1.9,WT=.3;const walls=[];const wallMat=new THREE.MeshStandardMaterial({color:C.wallColor||'#e8dcc8',roughness:.9});const capMat=new THREE.MeshStandardMaterial({color:'#3a2a20',roughness:.7});
 for(const w of C.walls){const [x1,z1,x2,z2]=w;const len=Math.hypot(x2-x1,z2-z1);const mat=wallMat.clone();mat.transparent=true;
  const m=new THREE.Mesh(new THREE.BoxGeometry(len+WT,WH,WT),mat);m.position.set((x1+x2)/2,WH/2,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);m.castShadow=true;m.receiveShadow=true;
  const cap=new THREE.Mesh(new THREE.BoxGeometry(len+WT+.02,.08,WT+.04),capMat.clone());cap.material.transparent=true;cap.position.y=WH/2+.04;m.add(cap);scene.add(m);walls.push(m);
  const n=Math.ceil(len/.15);for(let i=0;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;grid.fillRect(x-.42,z-.42,x+.42,z+.42,1)}}
 for(const f of (C.fences||[])){const [x1,z1,x2,z2]=f;const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/.15);for(let i=0;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;grid.fillRect(x-.5,z-.5,x+.5,z+.5,1)}}
 // реквизит
 const props=await load('m/props.glb');const lib={};props.scene.children.forEach(c=>lib[c.name]=c);
 for(const p of C.props){const src=lib[p[0]];if(!src)continue;const m=src.clone(true);m.position.set(p[1],p[5]||0,p[2]);m.rotation.y=(p[3]||0)*Math.PI/180;if(p[4])m.scale.setScalar(p[4]);
  const frost=C.snow&&/^h_(tree|fence|post|pillar|bench|path)/.test(p[0]);const big=(p[4]||1)>=.8&&!(p[5]>.3);m.traverse(x=>{if(x.isMesh){x.castShadow=big;x.receiveShadow=true;if(frost&&x.material){x.material=x.material.clone();const tr=/tree/.test(p[0]);x.material.color.set(tr?'#9cc8b0':'#d8e2ee');x.material.emissive=new THREE.Color('#a9bbd0');x.material.emissiveIntensity=tr?.34:.3}}});scene.add(m);
  if(p[6]){const b=new THREE.Box3().setFromObject(m);grid.fillRect(b.min.x-.35,b.min.z-.35,b.max.x+.35,b.max.z+.35,1)}}
 // свет
 const LDEF=(C.lights||[]),NL=Math.min(LDEF.length,mobile?4:6),pool=[];for(let i=0;i<NL;i++){const pl=new THREE.PointLight('#ffffff',0,9,1.6);scene.add(pl);pool.push(pl)}
 const flick=[];let lightT=9;const pickLights=(x,z)=>{const ord=LDEF.map((l,i)=>[Math.hypot(l[0]-x,l[2]-z),i]).sort((a,b)=>a[0]-b[0]).slice(0,NL);flick.length=0;ord.forEach(([,i],k)=>{const l=LDEF[i],pl=pool[k];pl.position.set(l[0],l[1],l[2]);pl.color.set(l[3]||'#ffcf8a');pl.userData.base=(l[4]||8);pl.intensity=pl.userData.base;pl.distance=l[5]||9;if(l[6])flick.push(pl)})};
 // снег и иней
 let snowFx=null;
 if(C.snow){
  const zones=C.rooms.filter(r=>r.f==='snow').map(r=>r.r);
  if(zones.length){const N=mobile?700:1600,pos=new Float32Array(N*3),sp=new Float32Array(N);const rnd=()=>{const z=zones[Math.floor(Math.random()*zones.length)];return [z[0]+Math.random()*(z[2]-z[0]),z[1]+Math.random()*(z[3]-z[1])]};
   for(let i=0;i<N;i++){const [x,z]=rnd();pos[i*3]=x;pos[i*3+1]=Math.random()*5;pos[i*3+2]=z;sp[i]=.8+Math.random()*1.4}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
   const pts=new THREE.Points(g,new THREE.PointsMaterial({color:'#eef4ff',size:mobile?.09:.07,transparent:true,opacity:.85,depthWrite:false}));scene.add(pts);
   snowFx=(dt,t)=>{for(let i=0;i<N;i++){let y=pos[i*3+1]-sp[i]*dt;pos[i*3]+=Math.sin(t*.7+i)*dt*.6+dt*(C.wind||1.2);if(y<0){const [x,z]=rnd();pos[i*3]=x;pos[i*3+2]=z;y=4.5+Math.random()*.8}pos[i*3+1]=y}g.attributes.position.needsUpdate=true}}}
 // точки интереса
 const hsObj={};const ringGeo=new THREE.RingGeometry(.35,.48,32);
 for(const [id,h] of Object.entries(C.hs)){const g=new THREE.Group();g.position.set(h.x,0,h.z);const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.0,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=(h.y||0)+.05;g.add(ring);
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,1.6,8),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.8+(h.y||0);hit.userData.hs=id;g.add(hit);scene.add(g);hsObj[id]={g,ring,hit,h}}
 // персонажи
 const npcs={};for(const [id,n] of Object.entries(C.npc)){const ch=await makeChar(n.m);ch.root.position.set(n.x,0,n.z);ch.root.rotation.y=(n.r||0)*Math.PI/180;scene.add(ch.root);
  if(n.dead){const a=ch.acts.Death;if(a){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true;a.play();ch.mixer.update(5)}}else ch.play('Idle');
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,2,8),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=1;hit.userData.npc=id;ch.root.add(hit);
  grid.fillRect(n.x-.45,n.z-.45,n.x+.45,n.z+.45,1);npcs[id]={...ch,n,baseR:ch.root.rotation.y}}
 // игроки
 const players={};const myId=o.me.pid;
 async function addPlayer(p){if(players[p.pid])return players[p.pid];const ch=await makeChar(p.model);const [sx,sz]=grid.nearestFree(C.spawn[0]+(Object.keys(players).length%3)*.9,C.spawn[1]+Math.floor(Object.keys(players).length/3)*.9);ch.root.position.set(sx,0,sz);ch.root.rotation.y=Math.PI;scene.add(ch.root);ch.play('Idle');
  const lb=document.createElement('div');lb.className='x3lbl'+(p.pid===myId?' me':'');lb.textContent=p.name;labels.appendChild(lb);players[p.pid]={...ch,lb,name:p.name,path:null,target:null,moving:false};return players[p.pid]}
 for(const p of o.players)await addPlayer(p);
 const npcLb={};for(const [id,n] of Object.entries(C.npc)){if(n.dead)continue;const lb=document.createElement('div');lb.className='x3lbl npc';lb.textContent=n.name;labels.appendChild(lb);npcLb[id]=lb}
 const me=players[myId];
 // камера
 let camA=C.camA||0,camD=mobile?16:18,camAt=me.root.position.clone();
 const resize=()=>{const w=wrap.clientWidth,h=wrap.clientHeight;renderer.setSize(w,h,false);renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()};resize();addEventListener('resize',resize);
 // ввод
 const keys={};const ray=new THREE.Raycaster();const v2=new THREE.Vector2();let pendingPick=null;
 const typing=()=>{const a=document.activeElement;return a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')};
 const kd=e=>{if(typing())return;const k=e.key.toLowerCase();keys[k]=true;if(k==='q'||k==='й')rotate(-1);if(k==='e'||k==='у'){if(near[0])o.onPick(near[0].id)}};const ku=e=>{keys[e.key.toLowerCase()]=false};
 addEventListener('keydown',kd);addEventListener('keyup',ku);
 let down=null;const el=renderer.domElement;
 const pd=e=>{down={x:e.clientX,y:e.clientY,t:Date.now()}};
 const pu=e=>{if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved>12)return;const r=el.getBoundingClientRect();v2.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(v2,cam);
  const hits=ray.intersectObjects([...Object.values(hsObj).map(x=>x.hit),...Object.values(npcs).filter(x=>!x.n.dead).map(x=>x.root.children[1])],false);
  if(hits.length){const u=hits[0].object.userData;const id=u.hs||u.npc;const pos=u.hs?hsObj[id].g.position:npcs[id].root.position;if(me.root.position.distanceTo(new THREE.Vector3(pos.x,0,pos.z))<2.4){o.onPick(id);return}pendingPick=id;goTo(pos.x,pos.z);return}
  const fh=ray.intersectObjects(floors,false);if(fh.length){pendingPick=null;goTo(fh[0].point.x,fh[0].point.z);marker(fh[0].point)}else{const gp=new THREE.Vector3();ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),gp);if(gp){pendingPick=null;goTo(gp.x,gp.z)}}};
 el.addEventListener('pointerdown',pd);el.addEventListener('pointerup',pu);
 el.addEventListener('wheel',e=>{camD=Math.max(10,Math.min(32,camD+Math.sign(e.deltaY)*1.5));e.preventDefault()},{passive:false});
 let pinch=null;el.addEventListener('touchmove',e=>{if(e.touches.length===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch)camD=Math.max(10,Math.min(32,camD-(d-pinch)*.04));pinch=d;down=null}},{passive:true});el.addEventListener('touchend',()=>{pinch=null});
 const mk=new THREE.Mesh(new THREE.RingGeometry(.2,.3,24),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}));mk.rotation.x=-Math.PI/2;mk.position.y=.04;scene.add(mk);let mkT=0;
 function marker(p){mk.position.set(p.x,.04,p.z);mkT=1}
 function goTo(x,z){const p=me.root.position;const path=grid.path(p.x,p.z,x,z);me.path=path&&path.length?path:null}
 function rotate(d){camA+=d*Math.PI/4}
 // ближайшие точки
 let near=[],nearKey='';
 function calcNear(){const p=me.root.position;const list=[];for(const [id,x] of Object.entries(hsObj)){const d=Math.hypot(x.h.x-p.x,x.h.z-p.z);if(d<2.3)list.push({id,t:'hs',d,label:x.h.n})}
  for(const [id,x] of Object.entries(npcs)){if(x.n.dead)continue;const d=x.root.position.distanceTo(p);if(d<2.5)list.push({id,t:'npc',d,label:x.n.name})}list.sort((a,b)=>a.d-b.d);const k=list.map(x=>x.id).join(',');if(k!==nearKey){nearKey=k;near=list;o.onNear(list)}}
 // удалённые позиции
 const remote={};
 // цикл
 const clock=new THREE.Clock();let sendT=0,lastSent='',alive=true,found=new Set(),dark=0;const tmp=new THREE.Vector3();
 let manual=false,cine=null,simT=0;
 function tick(){if(!alive||manual)return;requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);frame(dt,clock.elapsedTime)}
 let shT=9,fpsN=0,fpsT=0;
 function frame(dt,t){
  if(snowFx)snowFx(dt,t);
  lightT+=dt;if(lightT>.4){lightT=0;const c=cine?{x:cine.look[0],z:cine.look[2]}:camAt;pickLights(c.x,c.z)}
  shT+=dt;if(renderer.shadowMap.enabled&&(shT>.15||cine)){shT=0;renderer.shadowMap.needsUpdate=true}
  if(!cine){fpsN++;fpsT+=dt;if(fpsT>2.5){const fps=fpsN/fpsT;fpsN=0;fpsT=0;if(fps<38){if(PR>1){PR=Math.max(1,PR-.2);renderer.setPixelRatio(PR);resize()}else if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;moon.castShadow=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}else if(PR>.75){PR=Math.max(.75,PR-.125);renderer.setPixelRatio(PR);resize()}}}}
  // движение
  const p=me.root.position;let mvx=0,mvz=0;const f=(keys.w||keys['ц']||keys.arrowup?1:0)-(keys.s||keys['ы']||keys.arrowdown?1:0),r_=(keys.d||keys['в']||keys.arrowright?1:0)-(keys.a||keys['ф']||keys.arrowleft?1:0);
  if(f||r_){me.path=null;pendingPick=null;const s=Math.sin(camA),c=Math.cos(camA);mvx=(-f*s+r_*c);mvz=(-f*c-r_*s);const l=Math.hypot(mvx,mvz);mvx/=l;mvz/=l}
  else if(me.path){const [tx,tz]=me.path[0];const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);const stepL=((me.path.length>3||keys.shift)?6.2:3.4)*dt;if(d<=Math.max(.15,stepL)){if(grid.ok(tx,tz)||d<.6){p.x=tx;p.z=tz}me.path.shift();if(!me.path.length){me.path=null;if(pendingPick){const id=pendingPick;pendingPick=null;o.onPick(id)}}}else{mvx=dx/d;mvz=dz/d}}
  const run=(me.path&&me.path.length>3)||keys.shift;const sp=(run?6.2:3.4)*dt;
  if(mvx||mvz){const nx=p.x+mvx*sp,nz=p.z+mvz*sp;if(grid.ok(nx,nz)){p.x=nx;p.z=nz}else if(grid.ok(nx,p.z))p.x=nx;else if(grid.ok(p.x,nz))p.z=nz;else me.path=null;
   const ta=Math.atan2(mvx,mvz);let da=ta-me.root.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));me.root.rotation.y+=da*Math.min(1,dt*12);me.play(run?'Run':'Walk')}else me.play('Idle');
  // отправка позиции
  sendT+=dt;if(sendT>.1){sendT=0;const st=[+p.x.toFixed(2),+p.z.toFixed(2),+me.root.rotation.y.toFixed(2),(mvx||mvz)?(run?2:1):0];const k=st.join();if(k!==lastSent){lastSent=k;o.onMove(st)}}
  // остальные игроки
  for(const [pid,pl] of Object.entries(players)){if(pid===myId)continue;const R=remote[pid];if(!R)continue;const q=pl.root.position;const dx=R[0]-q.x,dz=R[1]-q.z,d=Math.hypot(dx,dz);
   if(d>6){q.x=R[0];q.z=R[1]}else{q.x+=dx*Math.min(1,dt*10);q.z+=dz*Math.min(1,dt*10)}let da=R[2]-pl.root.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));pl.root.rotation.y+=da*Math.min(1,dt*10);pl.play(R[3]===2?'Run':R[3]===1||d>.3?'Walk':'Idle')}
  // NPC поворачиваются к ближайшему игроку
  for(const x of Object.values(npcs)){if(x.n.dead)continue;let best=null,bd=4;for(const pl of Object.values(players)){const d=pl.root.position.distanceTo(x.root.position);if(d<bd){bd=d;best=pl}}const ta=best?Math.atan2(best.root.position.x-x.root.position.x,best.root.position.z-x.root.position.z):x.baseR;let da=ta-x.root.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));x.root.rotation.y+=da*Math.min(1,dt*4)}
  for(const pl of Object.values(players))pl.mixer.update(dt);for(const x of Object.values(npcs))if(!x.n.dead)x.mixer.update(dt);
  // точки интереса
  for(const [id,x] of Object.entries(hsObj)){const d=Math.hypot(x.h.x-p.x,x.h.z-p.z);const done=found.has(id);const target=cine?0:d<7?(done?.18:.55+.3*Math.sin(t*3)):0;x.ring.material.opacity+=(target-x.ring.material.opacity)*Math.min(1,dt*6);x.ring.material.color.set(done?'#9aa4b0':'#ffd27a');x.ring.scale.setScalar(1+.08*Math.sin(t*3))}
  if(mkT>0){mkT-=dt*1.6;mk.material.opacity=Math.max(0,mkT)*.8;mk.scale.setScalar(1+(1-mkT))}
  for(const l of flick)l.intensity=l.userData.base*(1-dark)*(.85+.15*Math.sin(t*13+l.position.x)*Math.sin(t*7.3));
  // камера
  fill.intensity=cine?5:1.2;if(cine){cam.position.set(...cine.pos);cam.lookAt(...cine.look);cam.fov=cine.fov||38;cam.updateProjectionMatrix()}else{camAt.lerp(p,Math.min(1,dt*5));const h=camD*.95,hd=camD*.78;cam.position.set(camAt.x+Math.sin(camA)*hd,h,camAt.z+Math.cos(camA)*hd);cam.lookAt(camAt.x,1,camAt.z)}
  // стены, закрывающие игрока, становятся прозрачными
  if(cine)tmp.set(cine.look[0],1,cine.look[2]);else tmp.set(p.x,1,p.z);const dir=tmp.clone().sub(cam.position);const len=dir.length();dir.normalize();ray.set(cam.position,dir);ray.far=len;const wh=new Set(ray.intersectObjects(walls,false).map(h=>h.object));
  for(const w of walls){const tgt=wh.has(w)?.18:1;w.material.opacity+=(tgt-w.material.opacity)*Math.min(1,dt*8);w.children[0].material.opacity=w.material.opacity;w.material.depthWrite=w.material.opacity>.9}
  calcNear();
  renderer.render(scene,cam);
  // подписи
  const W=wrap.clientWidth,H=wrap.clientHeight;const place=(root,lb,y)=>{tmp.copy(root.position);tmp.y+=y;tmp.project(cam);if(tmp.z>1){lb.style.display='none';return}lb.style.display='';lb.style.transform=`translate(-50%,-100%) translate(${(tmp.x*.5+.5)*W}px,${(-tmp.y*.5+.5)*H}px)`};
  labels.style.visibility=cine?'hidden':'';
  for(const pl of Object.values(players))place(pl.root,pl.lb,2.35);for(const [id,lb] of Object.entries(npcLb))place(npcs[id].root,lb,2.35);
 }
 tick();
 return {
  async setPlayers(list){for(const p of list)if(!players[p.pid])await addPlayer(p);for(const pid of Object.keys(players))if(!list.some(p=>p.pid===pid)&&pid!==myId){scene.remove(players[pid].root);players[pid].lb.remove();delete players[pid]}},
  remote(P){for(const [pid,v] of Object.entries(P||{}))if(pid!==myId)remote[pid]=v},
  setFound(ids){found=new Set(ids)},
  setDark(v){dark=v},
  cinema(on){manual=!!on;if(!on){cine=null;tick()}},
  shot(c,dt=1/24){cine=c;simT+=dt;frame(dt,simT);return renderer.domElement.toDataURL('image/jpeg',.92)},
  place(pid,x,z,r,anim){const pl=players[pid];if(!pl)return;pl.root.position.set(x,0,z);pl.root.rotation.y=r;pl.play(anim||'Idle')},
  size(w,h){renderer.setPixelRatio(1);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()},
  heads(){const out={};for(const [id,x] of Object.entries(npcs)){let hy=null;x.root.traverse(b=>{if(b.isBone&&/head/i.test(b.name)&&hy===null){const v=new THREE.Vector3();b.getWorldPosition(v);hy=v.y}});out[id]=hy}return out},
  dbg(){const p=me.root.position;return {p:[+p.x.toFixed(2),+p.z.toFixed(2)],path:me.path&&me.path.length,pp:pendingPick,ok:grid.ok(p.x,p.z)}},
  dgrid(){let o='';for(let j=0;j<grid.h;j++){for(let i=0;i<grid.w;i++)o+=grid.a[j*grid.w+i]?'#':'.';o+='\n'}return o},dpath(x,z){const p=me.root.position;return grid.path(p.x,p.z,x,z)},
  rotate,zoom(d){camD=Math.max(10,Math.min(32,camD+d))},
  walkTo(id){const x=hsObj[id]||npcs[id];if(!x)return;const pos=x.g?x.g.position:x.root.position;pendingPick=id;goTo(pos.x,pos.z)},
  dispose(){alive=false;removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('resize',resize);renderer.dispose();renderer.domElement.remove();labels.innerHTML=''}};
}
