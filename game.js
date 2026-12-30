import * as T from './assets/three.module.js';
const scene=new T.Scene();scene.background=new T.Color(0x9bcce8);const sky=new T.Mesh(new T.SphereGeometry(450,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v; void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.83,.89,.94),vec3(.18,.46,.78),pow(h,.55));float cloud=sin(d.x*19.+sin(d.z*13.))*sin(d.z*23.+sin(d.x*11.));c=mix(c,vec3(.94,.95,.96),smoothstep(.35,.85,cloud)*smoothstep(.05,.3,h)*.55);gl_FragColor=vec4(c,1.);}'}));scene.add(sky);scene.fog=new T.FogExp2(0x9bcce8,.006);
const camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,800);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
scene.add(new T.HemisphereLight(0xdcecff,0x52633a,1.1));const sun=new T.DirectionalLight(0xfff1dc,2.2);sun.position.set(-30,65,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80});scene.add(sun);sun.shadow.bias=-.00015;sun.shadow.normalBias=.035;sun.shadow.radius=3;
function turf(){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#b9c49b';ctx.fillRect(0,0,512,512);let seed=91;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let i=0;i<85000;i++){const v=100+Math.floor(rand()*150);ctx.strokeStyle='rgba('+v+','+Math.min(255,v+18)+','+Math.floor(v*.72)+',.42)';const x=rand()*512,y=rand()*512;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*3-1.5,y+2+rand()*5);ctx.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(12,12);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}const grassTexture=turf();const loader=new T.TextureLoader();const turfMaterials=[];const maps={};for(const [key,file] of Object.entries({map:'Color',normalMap:'NormalGL',roughnessMap:'Roughness'})){loader.load('./assets/Grass004_1K-JPG_'+file+'.jpg',tex=>{tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(key==='map')tex.colorSpace=T.SRGBColorSpace;maps[key]=tex;for(const entry of turfMaterials)applyTurf(entry,key,tex);},undefined,()=>console.warn('Turf texture unavailable: '+file));}function applyTurf(entry,key,tex){const copy=tex.clone();copy.repeat.set(entry.w/2,entry.h/2);copy.needsUpdate=true;entry.mat[key]=copy;if(key==='map')entry.mat.color.setHex(entry.tint);entry.mat.normalScale.set(.65,.65);entry.mat.needsUpdate=true;}function mesh(g,c,x,y,z){const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);if(g.type==='BoxGeometry'&&g.parameters.width>=20||g.type==='CylinderGeometry'&&g.parameters.radiusTop===7){m.material.map=grassTexture;m.material.roughness=.96;const entry={mat:m.material,w:g.parameters.width||14,h:g.parameters.depth||14,tint:g.parameters.width===180?0xb0bca0:c===0x76a34d?0xd4dfc5:0xf0f5df};turfMaterials.push(entry);for(const [key,tex] of Object.entries(maps))applyTurf(entry,key,tex);}m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
// Continuous course surface with graded rough beyond the playable corridor.
const groundGeo=new T.PlaneGeometry(180,360,180,240);
groundGeo.rotateX(-Math.PI/2);
const gp=groundGeo.attributes.position;
for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=gp.getZ(i);const edge=T.MathUtils.smoothstep(Math.abs(x),15,42);gp.setY(i,edge*(1.4*Math.sin(z*.045+x*.09)+.7*Math.cos(z*.11-x*.12))-.025);}
groundGeo.computeVertexNormals();
const ground=mesh(groundGeo,0xa7b595,0,0,-100);
ground.material.roughness=.98;
const groundEntry={mat:ground.material,w:180,h:360,tint:0x82936b};turfMaterials.push(groundEntry);for(const [key,tex] of Object.entries(maps))applyTurf(groundEntry,key,tex);
const fairwayGeo=new T.PlaneGeometry(24,260,24,130);fairwayGeo.rotateX(-Math.PI/2);
const fp=fairwayGeo.attributes.position;const colours=[];
for(let i=0;i<fp.count;i++){const x=fp.getX(i),z=fp.getZ(i);fp.setX(i,x*(.85+.12*Math.sin(z*.035)));const c=new T.Color().setRGB(.80,.88,.72).multiplyScalar(.97+.03*Math.cos(z*Math.PI/9));colours.push(c.r,c.g,c.b);}
fairwayGeo.setAttribute('color',new T.Float32BufferAttribute(colours,3));fairwayGeo.computeVertexNormals();
const fairway=mesh(fairwayGeo,0xffffff,0,.005,-105);fairway.material.vertexColors=true;fairway.material.roughness=.96;
const fairwayEntry={mat:fairway.material,w:24,h:260,tint:0xc3d1a6};turfMaterials.push(fairwayEntry);for(const [key,tex] of Object.entries(maps))applyTurf(fairwayEntry,key,tex);
for(let i=0;i<14;i++){const hill=mesh(new T.SphereGeometry(1,32,20),0x527a40,(i%2?1:-1)*(49+i%3*12),-2,10-i*19);hill.scale.set(22,5+i%4*2,24);hill.castShadow=false;}const treePositions=[];const treeFallback=[];for(let i=0;i<90;i++){let x=(i%2?1:-1)*(19+Math.random()*55),z=20-Math.random()*260;treePositions.push([x,z]);treeFallback.push(mesh(new T.CylinderGeometry(.22,.45,5,8),0x65452e,x,2.5,z));for(let j=0;j<15;j++){const a=j*2.399;const crown=mesh(new T.SphereGeometry(1,12,9),[0x315b28,0x3e7132,0x254b29][j%3],x+Math.cos(a)*(1.8-j*.07),4.1+j*.19,z+Math.sin(a)*(1.8-j*.07));crown.scale.set(1.1+.35*Math.sin(j*7),1.5,1.2);treeFallback.push(crown)}}

import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().load('./assets/tree.glb',gltf=>{
 const model=gltf.scene;model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model);const height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<.001)return;
 const parts=[];model.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)parts.push(o);});
 if(!parts.length)return;
 const matrix=new T.Matrix4(), transform=new T.Object3D();
 for(const part of parts){
 const instances=new T.InstancedMesh(part.geometry,part.material,treePositions.length);
 treePositions.forEach(([x,z],i)=>{const scale=(6+2*Math.sin(i*17.3))/height;transform.position.set(x,-bounds.min.y*scale,z);transform.rotation.y=i*2.399;transform.scale.setScalar(scale);transform.updateMatrix();matrix.multiplyMatrices(transform.matrix,part.matrixWorld);instances.setMatrixAt(i,matrix);});
 instances.castShadow=true;instances.receiveShadow=true;scene.add(instances);
 }
 treeFallback.forEach(o=>scene.remove(o));
},undefined,()=>{})).catch(()=>{});
for(let i=0;i<12;i++){const x=i%2?13:-13,z=-12-i*17;const bunker=mesh(new T.SphereGeometry(1,48,24),0xc9b58b,x,.025,z);bunker.scale.set(4,.035,6);bunker.material.roughness=1;const sand=document.createElement('canvas');sand.width=sand.height=128;const sc=sand.getContext('2d');sc.fillStyle='#cbb78f';sc.fillRect(0,0,128,128);for(let k=0;k<14000;k++){const v=145+Math.random()*95;sc.fillStyle=`rgb(${v},${v*.91},${v*.73})`;sc.fillRect(Math.random()*128,Math.random()*128,1,1)}const st=new T.CanvasTexture(sand);st.wrapS=st.wrapT=T.RepeatWrapping;st.repeat.set(6,6);st.colorSpace=T.SRGBColorSpace;bunker.material.map=st;bunker.material.bumpMap=st;bunker.material.bumpScale=.018}
// Photographic sand maps, retaining the procedural fallback until imports finish.
const sandBunkers=scene.children.filter(o=>o.isMesh&&o.material?.bumpScale===.018);
for(const [key,name] of Object.entries({map:'Color',normalMap:'NormalGL',roughnessMap:'Roughness'})){
 loader.load('./assets/Ground090_1K-JPG_'+name+'.jpg',tex=>{tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,4);if(key==='map')tex.colorSpace=T.SRGBColorSpace;for(const b of sandBunkers){b.material[key]=tex;if(key==='map')b.material.color.setHex(0xffffff);if(key==='normalMap')b.material.bumpMap=null;b.material.needsUpdate=true;}},undefined,()=>{});
}
import('./assets/RGBELoader.js').then(({RGBELoader})=>new RGBELoader().load('./assets/noon_grass_1k.hdr',tex=>{tex.mapping=T.EquirectangularReflectionMapping;scene.environment=tex;scene.background=tex;scene.remove(sky);scene.environmentIntensity=.65;scene.backgroundIntensity=.85;},undefined,()=>{})).catch(()=>{});
const pond=mesh(new T.CircleGeometry(1,80),0x428b9d,32,.045,-65);pond.rotation.x=-Math.PI/2;pond.scale.set(14,25,1);pond.material.roughness=.12;pond.material.metalness=.18;const waterCanvas=document.createElement('canvas');waterCanvas.width=waterCanvas.height=128;const wc=waterCanvas.getContext('2d');wc.fillStyle='#7ea3b2';wc.fillRect(0,0,128,128);for(let i=0;i<600;i++){wc.strokeStyle=i%2?'#8eb5c3':'#648c9f';const x=Math.random()*128,y=Math.random()*128;wc.beginPath();wc.moveTo(x,y);wc.lineTo(x+Math.random()*18,y+Math.random()*2);wc.stroke()}const wt=new T.CanvasTexture(waterCanvas);wt.wrapS=wt.wrapT=T.RepeatWrapping;wt.repeat.set(5,8);pond.material.map=wt;pond.material.bumpMap=wt;pond.material.bumpScale=.035;
pond.material.color.setHex(0x476d66);pond.material.roughness=.19;pond.material.metalness=.35;pond.material.envMapIntensity=1.3;
const waterTime={value:0};
pond.material.onBeforeCompile=shader=>{
 shader.uniforms.waterTime=waterTime;
 shader.vertexShader='varying vec2 waterUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwaterUV=uv;');
 shader.fragmentShader='uniform float waterTime; varying vec2 waterUV;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float w1=sin(waterUV.x*170.0+waterUV.y*83.0+waterTime*1.7);
 float w2=cos(waterUV.y*213.0-waterUV.x*64.0-waterTime*1.2);
 normal=normalize(normal+vec3(w1*.045,w2*.045,0.0));`);
};
pond.material.needsUpdate=true;

const grass=new T.InstancedMesh(new T.ConeGeometry(.035,.22,3),new T.MeshStandardMaterial({color:0x59823b}),18000);const dummy=new T.Object3D();for(let i=0;i<18000;i++){dummy.position.set((Math.random()<.5?-1:1)*(12+Math.random()*15),.11,10-Math.random()*240);dummy.rotation.y=Math.random()*6.28;dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix)}// Remove oversized triangular grass placeholders.

const ball=mesh(new T.SphereGeometry(.065,32,24),0xffffff,0,.085,0);const green=mesh(new T.CylinderGeometry(7,7,.03,64),0x96bd64,0,.03,-65);const cup=mesh(new T.CylinderGeometry(.13,.13,.025,32),0x17271c,0,.06,-65);const pole=mesh(new T.CylinderGeometry(.035,.035,3,12),0xffffff,0,1.5,-65);const flag=mesh(new T.BoxGeometry(1.2,.65,.035),0xd43c37,.6,2.65,-65);
function surfaceHeight(x,z){return Math.max(Math.hypot(x,z+target)<7?.045:-Infinity,Math.abs(x)<10?.005:-Infinity,T.MathUtils.smoothstep(Math.abs(x),15,42)*(1.4*Math.sin((z+100)*.045+x*.09)+.7*Math.cos((z+100)*.11-x*.12))-.025);}
let orbit=-0.45,zoom=3.8,tilt=1.65,swing=-1,lie=new T.Vector3(),pending=new T.Vector3();
const golfer=new T.Group();scene.add(golfer);function part(g,c,x,y,z,parent=golfer){const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}const torso=part(new T.CapsuleGeometry(.22,.42,5,12),0x174b39,0,1.22,0);part(new T.SphereGeometry(.15,24,16),0xc79572,0,1.72,0);part(new T.SphereGeometry(.16,24,12,0,Math.PI*2,0,Math.PI/2),0xe8e5d8,0,1.77,0);const legs=[];for(const x of [-.14,.14]){const leg=new T.Group();leg.position.set(x,.91,0);golfer.add(leg);legs.push(leg);part(new T.CapsuleGeometry(.085,.64,4,12),0x303b48,0,-.42,0,leg);part(new T.BoxGeometry(.19,.12,.32),0xf0eee5,0,-.82,.07,leg)}const shoulders=new T.Group();shoulders.position.set(0,1.43,0);golfer.add(shoulders);const arms=new T.Group();arms.position.set(0,0,0);shoulders.add(arms);for(const x of [-.19,.19]){const a=part(new T.CapsuleGeometry(.065,.39,4,12),0xc79572,x*.6,-.24,.19,arms);a.rotation.z=x*1.5;a.rotation.x=-.45}const club=part(new T.CylinderGeometry(.012,.012,.95,10),0xc8c9cc,0,-.67,.43,arms);club.rotation.x=-.38;const clubHead=part(new T.BoxGeometry(.24,.08,.13),0x34383b,0,-1.1,.61,arms);const grip=part(new T.CylinderGeometry(.023,.023,.24,12),0x222222,0,-.29,.28,arms);grip.rotation.x=-.38;const skin=0xc79572;part(new T.SphereGeometry(.025,12,8),skin,0,1.71,.145);for(const x of [-.145,.145])part(new T.SphereGeometry(.032,12,8),skin,x,1.72,0);const brim=part(new T.SphereGeometry(1,24,12),0xe8e5d8,0,1.76,.13);brim.scale.set(.15,.018,.14);part(new T.BoxGeometry(.31,.045,.24),0x292b28,0,.96,0);const outfits={Classic:0x174b39,Tour:0x233c68,Links:0x713747};let mode='golf',target=65,velocity=new T.Vector3(),moving=false,shots=0,aim=0,power=50,finished=false;const obstacles=[]; const holes=[65,105,145]; let hole=0, total=0; const clubs={Driver:1.35,Iron:.85,Wedge:.45,Putter:.12};const $=id=>document.getElementById(id);if($('outfit'))$('outfit').onchange=()=>torso.material.color.setHex(outfits[$('outfit').value]||outfits.Classic);
$('club').addEventListener('change',()=>{const c=$('club').value;clubHead.scale.set(c==='Driver'?1.25:c==='Putter'?1.1:.75,c==='Driver'?1.6:c==='Putter'?.65:1,c==='Driver'?1.8:.8);clubHead.material.metalness=.75;clubHead.material.roughness=.25;});
let humanMixer=null,humanActions={},humanAction=null,humanModel=null;
const originalBody=[...golfer.children];
const equipment=arms.children.filter(o=>o===club||o===grip||o.geometry?.type==='BoxGeometry');
import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().load('https://cdn.mint.gg/owned-artifacts/bd2a73f94e86d2c10ccb3d99ef45cec8e25c845198e14e280dc7c9f90960efb9',async gltf=>{
 let model=gltf.scene;
 try {
  if(!gltf.animations.length){
   window.THREE={...T,GLTFLoader:(await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js')).GLTFLoader};
   await import('https://easy-rig.vercel.app/api/easyrig');
   if(!window.EasyRig)throw new Error('EasyRig unavailable');
   window.EasyRig.init({debug:true,config:{enableMuscleSystem:false,enableFacialRig:false}});
   const rig=await window.EasyRig.load('caddie-golfer',model);
   model=rig.getModel();
   console.info('Golfer automatic rig loaded',rig.getSkeleton());
  }
 }catch(error){console.warn('Golfer automatic rig failed',error);}
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<.001)return;
 const scale=1.82/height;
 model.scale.setScalar(scale);model.position.set(-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*scale/2);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const mixer=new T.AnimationMixer(model); const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);}); model.userData.swingBones=bones.filter(b=>/spine|chest|upperarm|shoulder|forearm/i.test(b.name));
 for(const clip of gltf.animations){if(/walk/i.test(clip.name))humanActions.walk=mixer.clipAction(clip);if(/idle/i.test(clip.name))humanActions.idle=mixer.clipAction(clip);if(/swing|golf/i.test(clip.name))humanActions.swing=mixer.clipAction(clip);if(/putt/i.test(clip.name))humanActions.putt=mixer.clipAction(clip);}
 humanActions.idle ||= humanActions.walk || (gltf.animations.length ? mixer.clipAction(gltf.animations[0]) : null); humanActions.walk ||= humanActions.idle;
 originalBody.forEach(o=>{if(o!==shoulders)o.visible=false;});
 arms.children.forEach(o=>{o.visible=gltf.animations.length>0&&equipment.includes(o);});
 golfer.add(model);humanModel=model;humanMixer=mixer;
 humanAction=humanActions.idle;humanAction?.play();
 // Motion data: CMU Graphics Lab, NSF EIA-0196217, BVH conversion by Bruce Hahne.
 (async()=>{
 const {BVHLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/BVHLoader.js');
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);});
 if(!bones.length)throw Error('No golfer skeleton available for motion capture');
 const normal=n=>n.toLowerCase().replace(/mixamorig|[^a-z0-9]/g,'');
 const aliases={hips:'hip',leftupleg:'lhipjoint',rightupleg:'rhipjoint',leftleg:'ltibia',rightleg:'rtibia',leftarm:'lhumerus',rightarm:'rhumerus',leftforearm:'lradius',rightforearm:'rradius',leftfoot:'lfoot',rightfoot:'rfoot',spine:'lowerback',spine1:'upperback',spine2:'thorax',neck:'lowerneck',head:'head'};
 for(const [name,subject,id] of [['walk','007','07_01'],['swing','064','64_01'],['putt','064','64_11']]){
 try{
 const data=await new BVHLoader().loadAsync('https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/'+subject+'/'+id+'.bvh');
 const tracks=[];
 for(const track of data.clip.tracks){
 if(!track.name.endsWith('.quaternion'))continue;
 const source=normal(track.name.replace(/^.*\[/,'').replace(/\].*$/,'').replace(/\.quaternion$/,''));
 const target=bones.find(b=>normal(b.name)===source||aliases[normal(b.name)]===source);
 if(target){const t=track.clone();t.name=target.uuid+'.quaternion';tracks.push(t);}
 }
 if(!tracks.length)throw Error('No matching motion joints');
 const action=mixer.clipAction(new T.AnimationClip(name,data.clip.duration,tracks));
 if(name!=='walk'){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
 humanActions[name]=action;
 }catch(e){console.warn('Motion capture '+name+' unavailable',e);}
 }
 })().catch(e=>console.warn('Motion capture setup failed',e));

},undefined,()=>console.warn('Golfer asset unavailable'))).catch(e=>console.warn('Golfer loader unavailable',e));
function animateHuman(dt,walking){
 if(!humanMixer)return;
 const next=swing>=0?(humanActions[$('club').value==='Putter'?'putt':'swing']||humanActions.idle):walking?humanActions.walk:humanActions.idle;
 if(next&&next!==humanAction){humanAction?.fadeOut(.18);next.reset().fadeIn(.18).play();humanAction=next;}
 humanMixer.update(dt);if(humanModel){const fallback=swing>=0&&next===humanActions.idle;humanModel.rotation.y=fallback?shoulders.rotation.y*.65:0;for(const b of humanModel.userData.swingBones||[]){if(!b.userData.restQ)b.userData.restQ=b.quaternion.clone();if(fallback){const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),shoulders.rotation.y*(/spine|chest/i.test(b.name)?.22:.12));b.quaternion.copy(b.userData.restQ).multiply(q);}}}
}
function heading(){return Math.atan2(-ball.position.x,ball.position.z+target)+aim*Math.PI/180;}function stance(){const a=heading();return ball.position.clone().add(new T.Vector3(-.85*Math.cos(a)+.15*Math.sin(a),-.065,-.85*Math.sin(a)+.15*Math.cos(a)));}function reset(){for(const o of obstacles)scene.remove(o);obstacles.length=0;mode=$('mode').value;target=holes[hole];for(const o of [green,cup,pole,flag])o.position.z=-target;ball.position.set(0,.085,0);velocity.set(0,0,0);moving=false;finished=false;shots=0;swing=-1;aim=0;$('aim').value=0;orbit=-.45;$('orbit').value=-26;lie.copy(ball.position);golfer.position.copy(stance());if(mode==='mini'){for(let i=0;i<3;i++)obstacles.push(mesh(new T.BoxGeometry(4,.8,.5),0xc8aa76,i%2?2:-2,.4,-4-i*4))}$('status').textContent='Aim and take your shot';}
$('mode').onchange=reset;$('reset').onclick=()=>{hole=0;total=0;reset();$('next').disabled=true};$('next').onclick=()=>{if(hole<holes.length-1){hole++;reset();$('next').disabled=true}else{$('status').textContent='Round complete · '+total+' strokes';$('next').disabled=true}};$('aim').oninput=e=>aim=Number(e.target.value);$('power').oninput=e=>power=Number(e.target.value);
$('shoot').onclick=()=>{if(moving||finished||swing>=0)return;if(golfer.position.distanceTo(stance())>.15){$('status').textContent='Wait for your golfer to reach the ball';return;}lie.copy(ball.position);let angle=heading();let speed=power*clubs[$('club').value]*.48;pending.set(Math.sin(angle)*speed,$('club').value==='Putter'?0:speed*($('club').value==='Wedge'?.85:.43),-Math.cos(angle)*speed);swing=0;shots++;};
const clock=new T.Clock();function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.035);waterTime.value+=dt;wt.offset.x+=dt*.015;wt.offset.y+=dt*.008;if(swing>=0){const prev=swing;swing+=dt;const t=swing;arms.rotation.z=t<.65?-1.8*Math.sin(t/.65*Math.PI/2):t<.95?-1.8+3.5*(t-.65)/.3:1.7*Math.max(0,1-(t-.95)/.65);const putting=$('club').value==='Putter';if(putting)arms.rotation.z*=.18;shoulders.rotation.y=arms.rotation.z*(putting?.12:.55);shoulders.rotation.x=.12+Math.sin(Math.min(t/1.6,1)*Math.PI)*.18;torso.rotation.y=shoulders.rotation.y*.65;if(prev<.84&&t>=.84){velocity.copy(pending);moving=true;}if(t>1.6){swing=-1;arms.rotation.z=0;shoulders.rotation.set(0,0,0);torso.rotation.y=0;}}if(moving){let old=ball.position.clone();if(ball.position.y>.4){velocity.x+=.22*dt;velocity.multiplyScalar(Math.exp(-.045*dt));}ball.position.addScaledVector(velocity,dt);velocity.y-=9.81*dt;const floor=surfaceHeight(ball.position.x,ball.position.z)+.065;if(ball.position.y<=floor){ball.position.y=floor;velocity.y=velocity.y< -2?-velocity.y*.24:0;const slopeX=(surfaceHeight(ball.position.x+.1,ball.position.z)-surfaceHeight(ball.position.x-.1,ball.position.z))/.2;const slopeZ=(surfaceHeight(ball.position.x,ball.position.z+.1)-surfaceHeight(ball.position.x,ball.position.z-.1))/.2;velocity.x-=9.81*slopeX*dt;velocity.z-=9.81*slopeZ*dt;const onGreen=Math.hypot(ball.position.x,ball.position.z+target)<7;const friction=onGreen?.75:Math.abs(ball.position.x)<11?1.35:3.1;velocity.x*=Math.exp(-friction*dt);velocity.z*=Math.exp(-friction*dt)}for(const o of obstacles){if(Math.abs(ball.position.x-o.position.x)<2.2&&Math.abs(ball.position.z-o.position.z)<.47){ball.position.copy(old);velocity.z*=-.65}}if((()=>{const dx=ball.position.x-old.x,dz=ball.position.z-old.z;const u=T.MathUtils.clamp((-old.x*dx+(-target-old.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(old.x+u*dx,old.z+u*dz+target)<.13;})()&&ball.position.y<.16&&velocity.length()<2.2){finished=true;moving=false;ball.position.set(0,.045,-target);velocity.set(0,0,0);total+=shots;$('status').textContent='Hole '+(hole+1)+' complete · '+shots+' strokes · Total '+total;$('next').disabled=false}else if(Math.abs(ball.position.x)>85||ball.position.z< -260||ball.position.z>75){moving=false;ball.position.copy(lie);velocity.set(0,0,0);shots++;$('status').textContent='Out of bounds · penalty stroke · replay from previous lie';}else if(velocity.length()<.18){moving=false;aim=0;$('aim').value=0;orbit=-heading()-.45;$('orbit').value=((orbit*180/Math.PI+540)%360)-180;$('status').textContent=mode==='range'?'Distance: '+Math.round(-ball.position.z)+' m':'Shots: '+shots+' | Remaining: '+Math.round(Math.hypot(ball.position.x,ball.position.z+target))+' m';}}
if(!moving&&swing<0&&!finished){const destination=stance();const delta=destination.clone().sub(golfer.position);delta.y=0;const distance=delta.length();if(distance>.04){golfer.position.addScaledVector(delta,Math.min(1,dt*4/distance));golfer.rotation.y=Math.atan2(delta.x,delta.z);arms.rotation.x=Math.sin(clock.elapsedTime*9)*.18;legs.forEach((leg,i)=>leg.rotation.x=Math.sin(clock.elapsedTime*9+i*Math.PI)*.48);$('status').textContent='Walking to the ball…';golfer.position.y=destination.y+Math.abs(Math.sin(clock.elapsedTime*9))*.035;}else{golfer.position.copy(destination);arms.rotation.x=0;legs.forEach(leg=>leg.rotation.x=0);if($('status').textContent==='Walking to the ball…')$('status').textContent='Shots: '+shots+' | Remaining: '+Math.round(Math.hypot(ball.position.x,ball.position.z+target))+' m';golfer.rotation.y=-heading()+Math.PI/2;}}sky.position.copy(camera.position);const walking=!moving&&!finished&&swing<0&&golfer.position.distanceTo(stance())>.15;animateHuman(dt,walking);const focus=walking?golfer.position.clone():ball.position.clone();const desired=focus.clone().add(new T.Vector3(Math.sin(orbit)*zoom,tilt+(moving?3:0),Math.cos(orbit)*zoom));camera.position.lerp(desired,.08);camera.lookAt(focus.x,focus.y+.95,focus.z);$('shoot').disabled=moving||walking||finished||swing>=0;renderer.render(scene,camera)}$('orbit').oninput=e=>orbit=Number(e.target.value)*Math.PI/180;$('zoom').oninput=e=>zoom=Number(e.target.value);$('tilt').oninput=e=>tilt=Number(e.target.value);reset();golfer.position.set(-.85,0,.15);camera.position.set(-2,1.8,3.5);frame();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});