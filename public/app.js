import {Playout,positionAxis} from './playout.js';
import {SSRPass} from './effects/postprocessing/SSRPass.js';
import {ShaderPass} from './effects/postprocessing/ShaderPass.js';
import {GTAOPass} from './effects/postprocessing/GTAOPass.js';
import {EffectComposer} from './effects/postprocessing/EffectComposer.js';
import {RenderPass} from './effects/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './effects/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './effects/postprocessing/OutputPass.js';
import * as THREE from '/vendor/three.module.js';
import { LENGTH, RADIUS, THEMES, GP_KEYS, LEGACY_GP, world, width, height, grade, frame as trackFrame, surface, obstacles, trackLength, section, hash, mechanismPose } from '/shared/track.mjs';

import {createRaceVideo} from './race-video.js';
import {createTimingTower} from './timing-tower.js';
import {createRaceMap} from './race-map.js';
import {gpScene,gpSky,gpTexture,circuitMaterial} from './grand-prix.js';
import {fitPack} from './pack-camera.js';
import {courseArt} from './course-art.js';
import {premiumKit} from './premium-hazards.js';
const mechanismMeshes=[];const premium=premiumKit(THREE,gpTexture);
import {materialMap,landscape,finishMaterial} from '/materials.js';

import {skyFor,themedScenery,buildPodium} from './scenery.js';

let assetsReady=true,renderedFrames=0;
THREE.DefaultLoadingManager.onStart=()=>{assetsReady=false;};
THREE.DefaultLoadingManager.onLoad=()=>{assetsReady=true;};
const $=id=>document.getElementById(id);
const broadcast=new URLSearchParams(location.search).has('broadcast');
if(broadcast){
 document.body.classList.add('broadcast');
 document.title='Yarış Arenası · Temiz Yayın';
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('deskReturn').click();
 });
}
const playout=new Playout();
let state=null, token='', socket=null, lastSeq=null;
let focus=null, eventUntil=0, lastRound=-1, themeKey='',courseSeed;
let frameCount=0, fpsAt=performance.now(), uiAt=0, connected=false, lastPacket=0;
const logLines=[], meshes=new Map(), labels=new Map(), spinnerMeshes=[];
const canvas=$('scene'), stage=$('stage');
const updateTimingTower=createTimingTower($('timingTower'));
const drawRaceMap=createRaceMap($('raceMap'));
let renderer;
try {renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch { $('offline').hidden=false; $('offline').textContent='3D görüntü açılamadı. Tarayıcıda donanım hızlandırmayı etkinleştir.';throw new Error('WebGL unavailable'); }
renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x07131d);scene.fog=new THREE.FogExp2(0x07131d,0.0007);
const {podium,places}=buildPodium();scene.add(podium);
const camera=new THREE.PerspectiveCamera(48,9/16,0.1,2400);

const renderTarget=new THREE.WebGLRenderTarget(540,960,{type:THREE.HalfFloatType,samples:0});
const composer=new EffectComposer(renderer,renderTarget);const beauty=new RenderPass(scene,camera);composer.addPass(beauty);
const ssr=new SSRPass({renderer,scene,camera,width:540,height:960,selects:[],bouncing:false});ssr.enabled=false;ssr.opacity=.24;ssr.maxDistance=7;ssr.thickness=.12;ssr.blur=true;composer.addPass(ssr);
const gtao=new GTAOPass(scene,camera,540,960);gtao.blendIntensity=.42;gtao.updateGtaoMaterial({radius:.72,distanceExponent:1.55,samples:24,thickness:.20});composer.addPass(gtao);
const bloom=new UnrealBloomPass(new THREE.Vector2(540,960),.055,.16,2.4);composer.addPass(bloom);
const detail=new ShaderPass({uniforms:{tDiffuse:{value:null},texel:{value:new THREE.Vector2(1/540,1/960)},strength:{value:.16}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;uniform float strength;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 n=texture2D(tDiffuse,vUv+vec2(0.,texel.y)).rgb;vec3 s=texture2D(tDiffuse,vUv-vec2(0.,texel.y)).rgb;vec3 e=texture2D(tDiffuse,vUv+vec2(texel.x,0.)).rgb;vec3 w=texture2D(tDiffuse,vUv-vec2(texel.x,0.)).rgb;vec3 delta=clamp(c.rgb-(n+s+e+w)*.25,vec3(-.12),vec3(.12));gl_FragColor=vec4(max(c.rgb+strength*delta,vec3(0.)),c.a);}`});composer.addPass(detail);composer.addPass(new OutputPass());
let renderScale=1,slowWindows=0,fastWindows=0,actualUltra=false;
function renderScene(){
 const q=$('quality').value;
 // Standard PBR is rendered directly: no expensive full-screen AO, SSR, bloom, or multisampling chain.
 if(q!=='ultra'||!actualUltra){renderer.render(scene,camera);return;}
 ssr.enabled=renderer.extensions.has('EXT_color_buffer_float');beauty.enabled=!ssr.enabled;
 detail.uniforms.strength.value=.12;composer.render();
}
function tunePerformance(fps){
 if(document.hidden||!state||state.phase!=='race')return;
 if(fps<42){slowWindows++;fastWindows=0;}else if(fps>56){fastWindows++;slowWindows=0;}else{slowWindows=fastWindows=0;}
 if(slowWindows>=2){slowWindows=0;if(actualUltra){actualUltra=false;resize();}else if(renderScale>.66){renderScale=Math.max(.65,renderScale-.12);resize();}}
 if(fastWindows>=8&&renderScale<1){fastWindows=0;renderScale=Math.min(1,renderScale+.08);resize();}
}

scene.add(new THREE.HemisphereLight(0xe4efff,0x756b59,.38));
const sun=new THREE.DirectionalLight(0xffeccb,2.1);sun.position.set(30,110,0);sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;
sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.near=1;sun.shadow.camera.far=180;
sun.shadow.bias=-0.00018;sun.shadow.normalBias=.018;sun.shadow.radius=1.4;scene.add(sun);scene.add(sun.target);
const trackMaterial=new THREE.MeshStandardMaterial({color:0x183a48,roughness:0.55,metalness:0.3,side:THREE.DoubleSide});
const railMaterial=new THREE.MeshStandardMaterial({color:0x42ead5,emissive:0x42ead5,emissiveIntensity:0.5,roughness:0.3,metalness:0.6});
const obstacleMaterial=new THREE.MeshStandardMaterial({color:0xff9552,roughness:0.3,metalness:0.35});
const darkMaterial=new THREE.MeshStandardMaterial({color:0x0c202c,roughness:0.5,metalness:0.5});
function v(s,l=0,lift=0){const p=world(s,l,lift,themeKey||'neon',courseSeed);return new THREE.Vector3(p.x,p.y,p.z);}
function roadMesh(start,end,half,material,lift=0){
  const positions=[],indices=[],uv=[],rows=Math.ceil((end-start)/1.5),cols=10;
  for(let i=0;i<=rows;i++){const s=start+(end-start)*i/rows;for(let j=0;j<=cols;j++){
    const l=(j/cols*2-1)*(typeof half==='function'?half(s):half),p=world(s,l,lift,themeKey,courseSeed);
    positions.push(p.x,p.y,p.z);uv.push(l/3,s/3);
  }}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;environment.add(mesh);return mesh;
}
let environment=new THREE.Group(),startGate=null;
scene.add(environment);
// 0.6 gerçekçilik: PMREM ile üretilen gökyüzü + stüdyo softbox yansımaları ve gök kubbesi.
const SUNDIR=new THREE.Vector3(25,55,20).normalize();
const SKY={
housegp:{top:0x5ccebf,mid:0xb99d7e,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
museumgp:{top:0x646055,mid:0xc8c0ab,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
airportgp:{top:0x44cd52,mid:0x899aa4,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
metrogp:{top:0x21ab36,mid:0x43566d,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
factorygp:{top:0x3ec0c4,mid:0x7d8188,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
gardengp:{top:0x3cc9b5,mid:0x79936a,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
aquariumgp:{top:0x1abec8,mid:0x357d91,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
stadiumgp:{top:0x28bbad,mid:0x51775b,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
canyongp:{top:0x60c5b2,mid:0xc18b65,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
hotelgp:{top:0x69e1d4,mid:0xd3c3a9,hor:0xe3e1d9,sun:0xffe6c6,sunI:7,env:.9,exposure:1,box:0xf5ebdf},
 forestgp:{top:0x315d63,mid:0x88a99b,hor:0xd8d9b3,sun:0xffedb5,sunI:8,env:.9,exposure:1,box:0xd8ffdb},
 glaciergp:{top:0x4979ad,mid:0x9dd0e8,hor:0xf1f6ff,sun:0xe3f6ff,sunI:8,env:.9,exposure:1,box:0xe2f8ff},
 volcanogp:{top:0x1c1526,mid:0x63364a,hor:0xcd6b45,sun:0xff9b59,sunI:6,env:.83,exposure:1,box:0xffa17b},
 highwaygp:{top:0x35446d,mid:0xd58476,hor:0xffca8a,sun:0xffbe81,sunI:8,env:.88,exposure:1,box:0xffdeab},
 lunargp:{top:0x02040d,mid:0x101a31,hor:0x293449,sun:0xe5f2ff,sunI:8,env:.78,exposure:1,box:0xc1e6ff},
 dockgp:{top:0x48667e,mid:0x8ea6ad,hor:0xd5c6a8,sun:0xffe2ad,sunI:7,env:.88,exposure:1,box:0xd9e9ef},

 nature:{top:0x3f7fc4,mid:0x8dbfe6,hor:0xe6eee9,sun:0xfff0cc,sunI:9,env:.85,exposure:1,box:0xfff4e0},
 ice:{top:0x5b8fc2,mid:0xaecfe6,hor:0xeaf3f8,sun:0xf2f8ff,sunI:8,env:.85,exposure:.98,box:0xeaf6ff},
 highway:{top:0x587ba6,mid:0xa4b9cc,hor:0xd8d6cf,sun:0xfff0d8,sunI:7,env:.8,exposure:1,box:0xfff1dc},
 lava:{top:0x14080d,mid:0x3a1612,hor:0xa84a26,sun:0xff8a50,sunI:6,env:.7,exposure:1.05,box:0xff9a62},
 neon:{top:0x050719,mid:0x0b1034,hor:0x1a1550,sun:0x8fb3ff,sunI:3,env:.75,exposure:1,box:0xbcd0ff},
 desert:{top:0x3f86d0,mid:0xa9cdea,hor:0xf3dcb8,sun:0xfff0c8,sunI:10,env:.9,exposure:1.02,box:0xfff0d0},
 candy:{top:0x86b8ff,mid:0xd5c6ff,hor:0xffdff0,sun:0xfff4ea,sunI:6,env:.95,exposure:1,box:0xfff0f8},
 moon:{top:0x000003,mid:0x03050c,hor:0x10121c,sun:0xffffff,sunI:12,env:.55,exposure:1.05,box:0xdfe8ff},
 citygp:{top:0x040716,mid:0x11243a,hor:0x384766,sun:0xb7d7ff,sunI:5,env:.82,exposure:1,box:0x96d4ff},
 desertgp:{top:0x342941,mid:0xac6748,hor:0xf1b86d,sun:0xffbf77,sunI:8,env:.85,exposure:1,box:0xffdda4},
 mountaingp:{top:0x5782a5,mid:0xa7c8da,hor:0xe0e8e9,sun:0xdff5ff,sunI:8,env:.88,exposure:1,box:0xe4f4ff},
 marinagp:{top:0x061223,mid:0x173957,hor:0x516d85,sun:0x9fdfff,sunI:5,env:.85,exposure:1,box:0xb4edff},
 port:{top:0x5a7fa6,mid:0xa0b8cc,hor:0xd6dbd9,sun:0xfff0dc,sunI:7,env:.8,exposure:1,box:0xfff1dc}
};
function skyMaterial(p,sunI){
 return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(p.top)},mid:{value:new THREE.Color(p.mid)},hor:{value:new THREE.Color(p.hor)},sunCol:{value:new THREE.Color(p.sun)},sunDir:{value:SUNDIR},sunI:{value:sunI}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;uniform vec3 top,mid,hor,sunCol,sunDir;uniform float sunI;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.18,.85,h));c=mix(c,hor*.55,clamp(-n.y*3.,0.,1.));float s=max(dot(n,sunDir),0.);c+=sunCol*(pow(s,900.)*sunI+pow(s,24.)*.07*sunI+pow(s,4.)*.05);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
}
const pmrem=new THREE.PMREMGenerator(renderer),envCache=new Map();
function envFor(key){
 let e=envCache.get(key);if(e)return e;
 const p=SKY[key]||SKY.neon,room=new THREE.Scene();
 room.add(new THREE.Mesh(new THREE.SphereGeometry(60,32,16),skyMaterial(p,p.sunI)));
 const panel=(w,h,x,y,z,color,k)=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),side:THREE.DoubleSide}));
  m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);
 };
 panel(34,22,10,42,-8,p.box,key==='lava'?2.2:3.4);
 panel(8,36,-38,16,6,p.box,2.4);
 panel(8,36,36,14,-14,key==='neon'?0xf12ebe:p.box,2);
 if(key==='neon')panel(8,36,-14,12,38,0x21f5ff,2.6);
 e=pmrem.fromScene(room,.02).texture;envCache.set(key,e);return e;
}
let atmosphereSky=false,atmosphereBackground=null;const podiumBackground=new THREE.Color(0x080c18);
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(2000,96,48),new THREE.MeshBasicMaterial());
skyDome.frustumCulled=false;skyDome.renderOrder=-100;skyDome.visible=false;scene.add(skyDome);
function applyAtmosphere(key,t){
 const p=SKY[({housegp:'marinagp',museumgp:'mountaingp',airportgp:'highwaygp',metrogp:'citygp',factorygp:'dockgp',gardengp:'forestgp',aquariumgp:'marinagp',stadiumgp:'citygp',canyongp:'desertgp',hotelgp:'marinagp'})[key]||key]||SKY.neon,gp=key.endsWith('gp'),orbit=gp?gpSky(key):skyFor(key),env=envFor(key);
 scene.environment=env;scene.environmentIntensity=p.env*.94;scene.backgroundBlurriness=0;
 marbleMat.map=gpTexture('enamel');marbleMat.roughness=.105;marbleMat.metalness=.28;marbleMat.envMapIntensity=1.65;marbleMat.envMap=envFor('citygp');marbleMat.needsUpdate=true;
 renderer.toneMappingExposure=p.exposure;
 if(orbit&&gp){orbit.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
  skyDome.material.dispose();
  skyDome.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,uniforms:{pano:{value:orbit}},vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir;uniform sampler2D pano;void main(){vec3 d=normalize(dir);vec2 uv=vec2(atan(d.z,d.x)*0.15915494309+0.5,asin(clamp(d.y,-1.,1.))*0.31830988618+0.5);gl_FragColor=texture2D(pano,uv);
#include <colorspace_fragment>
}`});
  scene.background=new THREE.Color(p.hor);skyDome.visible=true;
 }else if(orbit){scene.background=orbit;skyDome.visible=false;}
 else{skyDome.material.dispose();skyDome.material=skyMaterial(p,1.1);skyDome.visible=true;scene.background=new THREE.Color(p.hor);}
 atmosphereSky=skyDome.visible;atmosphereBackground=scene.background;
 scene.fog.color.set(key==='neon'||key==='moon'?t.sky:p.hor);
}
const checkPaint=[0x17222b,0xeafff1].map(color=>new THREE.MeshStandardMaterial({color}));
function batchCourseBoxes(){
 const batches=new Map(),skip=new Set([...spinnerMeshes,...mechanismMeshes].map(x=>x.group));
 environment.updateMatrixWorld(true);
 function collect(o){
  if(skip.has(o)||o===startGate)return;
  if(!o.isInstancedMesh&&o.geometry?.type==='BoxGeometry'){
   const k=o.material.uuid+':'+o.castShadow;
   if(!batches.has(k))batches.set(k,[]);
   batches.get(k).push(o);
  }else o.children.forEach(collect);
 }
 collect(environment);
 for(const boxes of batches.values()){
  if(boxes.length<2)continue;
  const first=boxes[0],mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),first.material,boxes.length);
  boxes.forEach((box,i)=>{
   const {width,height,depth}=box.geometry.parameters;
   mesh.setMatrixAt(i,box.matrixWorld.clone().scale(new THREE.Vector3(width,height,depth)));
   box.removeFromParent();box.geometry.dispose();
  });
  mesh.castShadow=first.castShadow;mesh.receiveShadow=true;environment.add(mesh);
 }
}
function buildTrack(key){
 scene.remove(environment);environment.traverse(o=>{if(!o.userData.sharedGeometry)o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.userData.ownMaterial){for(const m of [].concat(o.material||[]))m.dispose();}});environment=new THREE.Group();scene.add(environment);spinnerMeshes.length=0;mechanismMeshes.length=0;
 const t=THEMES[key],len=trackLength(key),data=surface(key,courseSeed);
 const gp=key.endsWith('gp');
 if(!gp&&key!=='neon'){const ground=finishMaterial(new THREE.MeshStandardMaterial({roughness:1}),({nature:'grass',highway:'grass',neon:'metal',ice:'snow',lava:'stone',desert:'sand',candy:'candy',moon:'regolith',port:'concrete',citygp:'asphalt',desertgp:'sand',mountaingp:'grass',marinagp:'concrete'})[key]);const m=roadMesh(-8,len+22,key==='nature'?23:16,ground,-2.5);m.userData.ownMaterial=true;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data.vertices,3));geo.setIndex(data.indices);geo.computeVertexNormals();
 const roadUv=[],tints=[];
 for(let i=0;i<data.vertices.length;i+=3)roadUv.push(data.vertices[i]/4+data.vertices[i+1]/18,data.vertices[i+2]/4);
 for(let i=0;i<data.vertices.length;i+=3){
  const shade=data.tint?.[i/3]??1;tints.push(shade,shade,shade);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));trackMaterial.vertexColors=true;
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(roadUv,2));
 trackMaterial.color.set(0xffffff);finishMaterial(trackMaterial,'asphalt',1.05);trackMaterial.color.setHex(0x44484c);trackMaterial.roughness=.91;trackMaterial.metalness=.015;
 trackMaterial.emissiveMap=null;
 trackMaterial.emissive.setHex(trackMaterial.emissiveMap?0xffffff:0);trackMaterial.emissiveIntensity=key==='lava'?1.9:1.55;
 trackMaterial.bumpScale=key==='ice'?.025:.09;trackMaterial.needsUpdate=true;
 if(gp){const decor=new THREE.Group();gpScene(decor,key,courseSeed,len,v);environment.add(decor);}
 else{landscape(environment,key,courseSeed,len,v);themedScenery(environment,key,courseSeed,len,v);}
 let roadMat=trackMaterial;
 if(gp){
  const rows=Math.ceil((len+30)/(courseSeed==null?2:1.12)),roadCount=rows*(courseSeed==null?8:14)*6;
  geo.addGroup(0,roadCount,0);geo.addGroup(roadCount,geo.index.count-roadCount,1);
  roadMat=[circuitMaterial(key),new THREE.MeshStandardMaterial({color:0xa1acb5,transparent:true,opacity:.11,roughness:.21,side:THREE.DoubleSide,depthWrite:false})];
 }
 const road=new THREE.Mesh(geo,roadMat);road.userData.ownMaterial=gp;road.receiveShadow=true;environment.add(road);ssr.selects=[marbleBatch,...(['citygp','marinagp'].includes(key)?[road]:[])];
 if(!gp&&key!=='neon')for(const side of [-1,1]){
  const points=[];for(let u=-8;u<=len+22;u+=1)points.push(v(u,side*width(u,key,courseSeed),1.6));
  const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.ceil(len),.08,6,false),railMaterial);environment.add(rail);
 }
 const obs=obstacles(key,courseSeed);
 courseArt(environment,key,courseSeed,obs,len,v);
 for(const o of obs.mechanisms||[]){const group=premium.model(o.kind,o);const p=mechanismPose(o,key,courseSeed,0);group.position.set(p.x,p.y,p.z);group.rotation.set(0,p.yaw,p.roll||0,'YXZ');environment.add(group);mechanismMeshes.push({group,o});if(o.kind==='hammer'||o.kind==='block'){const support=premium.support(o.kind,o);support.position.copy(v(o.s,o.l,0));const f=trackFrame(o.s,key);support.rotation.y=Math.atan2(-f.tx,-f.tz);environment.add(support);}}
 for(const pad of obs.pads){
  const p=v(pad.s,pad.l,.045),f=trackFrame(pad.s,key);
  const footprint=new THREE.Group();footprint.position.copy(p);
  footprint.rotation.order='YXZ';footprint.rotation.y=Math.atan2(-f.tx,-f.tz);footprint.rotation.x=-Math.atan(grade(key,courseSeed));footprint.rotateZ(Math.atan(.018*pad.l));
  const plate=new THREE.Mesh(new THREE.BoxGeometry(2*pad.halfWidth,.08,2*pad.halfLength),darkMaterial); plate.castShadow=true; footprint.add(plate);
  const panel=new THREE.Mesh(new THREE.BoxGeometry(2*pad.halfWidth*.92,.03,2*pad.halfLength*.88),railMaterial); panel.position.y=.055; footprint.add(panel);
  for(const side of [-1,1]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.10,.17,2*pad.halfLength*.96),darkMaterial);rail.position.set(side*(pad.halfWidth+.02),.085,0);rail.castShadow=true;footprint.add(rail);} 
  for(const z of [-.82,0,.82])for(const side of [-1,1]){
    const chevron=new THREE.Mesh(new THREE.BoxGeometry(pad.halfWidth*.82,.04,.16),new THREE.MeshStandardMaterial({color:0xfee37c,emissive:0xffae1a,emissiveIntensity:.6,roughness:.35,metalness:.15}));
    chevron.position.set(side*pad.halfWidth*.32,.078,z);chevron.rotation.y=-side*.55;footprint.add(chevron);
  }
  environment.add(footprint);
 }
 for(const o of obs.spinners){
  const group=new THREE.Group();group.position.copy(v(o.s,o.l,.5));
  const log=key==='nature'&&courseSeed!==null;
  const geom=log?new THREE.CylinderGeometry(.3,.3,o.length*2,12):new THREE.BoxGeometry(o.length*2,.52,.46);
  const arm=new THREE.Mesh(geom,log?darkMaterial:obstacleMaterial);
  if(log)arm.rotation.z=Math.PI/2;
  arm.castShadow=true;group.add(arm);
  const hubBase=new THREE.Mesh(new THREE.CylinderGeometry(.42,.52,.58,28),darkMaterial);hubBase.castShadow=true;group.add(hubBase);
  const hubTop=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,.18,28),railMaterial);hubTop.position.y=.36;group.add(hubTop);
  if(!log){
    for(const side of [-1,1]){
      const end=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.48,20),darkMaterial);end.rotation.z=Math.PI/2;end.position.x=side*(o.length-.06);end.castShadow=true;group.add(end);
      for(let i=0;i<3;i++){
        const band=new THREE.Mesh(new THREE.BoxGeometry(.11,.03,.44),checkPaint[i%2]);band.position.set(side*(o.length*.22+i*.18),.275,0);group.add(band);
      }
    }
  }
  if(gp){
   for(let i=0;i<4;i++){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.024,24),checkPaint[i%2]);ring.position.y=.07+i*.08;group.add(ring);} 
  }
  environment.add(group);spinnerMeshes.push({group,o});
  if(key==='ice' && courseSeed!==null)group.add(new THREE.Mesh(new THREE.BoxGeometry(.4,.48,o.length*1.44),obstacleMaterial));
  if(key==='lava' && courseSeed!==null){const head=new THREE.Mesh(new THREE.SphereGeometry(.56,16,12),railMaterial);head.position.x=o.length;group.add(head);}
 }
 for(let u=0;u<len;u+=16){for(const side of [-1,1]){
  if(!gp&&key!=='nature'&&key!=='highway'){
   const lamp=new THREE.Mesh(new THREE.BoxGeometry(.12,2.2,.12),railMaterial);lamp.position.copy(v(u,side*6.2,1.1));environment.add(lamp);
  }
 }}
 const endWidth=width(len,key,courseSeed);
 const finish=new THREE.Group();finish.position.copy(v(len));const f=trackFrame(len,key);finish.rotation.y=Math.atan2(-f.nz,f.nx);
 for(const side of [-1,1]){const pole=new THREE.Mesh(new THREE.BoxGeometry(.3,5,.3),railMaterial);pole.position.set(side*(endWidth-.12),2.5,0);finish.add(pole);}
 const arch=new THREE.Mesh(new THREE.BoxGeometry(2*endWidth,.5,.4),railMaterial);arch.position.y=5;finish.add(arch);finish.visible=!gp;environment.add(finish);
 for(let j=0;j<14;j++)for(let k=0;k<2;k++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(endWidth/7,.035,.7),checkPaint[(j+k)%2?0:1]);m.userData.ownMaterial=false;m.position.copy(v(len-.35+k*.7,(j-6.5)*endWidth/7,.06));environment.add(m);
 }
 startGate=new THREE.Mesh(new THREE.BoxGeometry(11.4,.9,.18),railMaterial);startGate.position.copy(v(11.3,0,.6));environment.add(startGate);
 scene.fog.density=0;
 sun.color.setHex(SKY[key]?.sun??(({ice:0xe6f6ff,neon:0xc1d4ff,lava:0xffbc8c,desert:0xffd2a0,candy:0xfff1f6,moon:0xffffff,port:0xffe6c4,citygp:0xb7d7ff,desertgp:0xffb86f,mountaingp:0xdff5ff,marinagp:0x9fdfff})[key]??0xffeccb));
 railMaterial.emissiveIntensity=['nature','highway','ice','desert','candy','port'].includes(key)?0:.5;obstacleMaterial.roughness=key==='nature'?.85:.3;
 trackMaterial.roughness=({nature:.95,ice:.58,lava:1,neon:.83,desert:.94,candy:.38,moon:.96,port:.78,citygp:.42,desertgp:.64,mountaingp:.56,marinagp:.38})[key]??.5;trackMaterial.metalness=key==='neon'?.57:key==='citygp'?.35:key==='marinagp'?.32:key==='ice'?.10:.08;
 obstacleMaterial.map=key==='nature'?materialMap('stone'):key==='lava'?materialMap('lava'):null;
 obstacleMaterial.bumpMap=obstacleMaterial.map;obstacleMaterial.bumpScale=.1;obstacleMaterial.needsUpdate=true;
 if(key==='nature')obstacleMaterial.color.setHex(0xd4caba);
 finishMaterial(darkMaterial,key==='nature'?'wood':'metal');darkMaterial.color.setHex(key==='nature'?0xf3d0a2:0x636b74);
 batchCourseBoxes();cameraReady=false;
}
const sphereGeo=new THREE.SphereGeometry(RADIUS,32,24);
const marbleTexture=materialMap('marble');
const marbleMat=new THREE.MeshPhysicalMaterial({map:marbleTexture,normalMap:materialMap('marble','normal'),normalScale:new THREE.Vector2(.12,.12),roughness:.16,ior:1.54,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.3,specularIntensity:1});
const marbleBatch=new THREE.InstancedMesh(sphereGeo,marbleMat,100);
marbleBatch.count=0;marbleBatch.castShadow=true;marbleBatch.receiveShadow=true;marbleBatch.frustumCulled=false;
marbleBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(marbleBatch);
const contact=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
 new THREE.MeshBasicMaterial({map:gpTexture('contact'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),100);
contact.frustumCulled=false;contact.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(contact);
const imprint=new THREE.Object3D();
const floods=Array.from({length:3},()=>{const lamp=new THREE.PointLight(0xffe6bd,0,27,2);scene.add(lamp);return lamp;});
const ballColor=new THREE.Color();
function ensureMarbles(players){
  const ids=new Set(players.map(p=>p.id));
  for(const id of meshes.keys())if(!ids.has(id)){
    meshes.delete(id);labels.get(id)?.remove();labels.delete(id);
  }
  for(const p of players)if(!meshes.has(p.id)){
    meshes.set(p.id,new THREE.Object3D());
    const label=document.createElement('div');label.className='name-label';$('labels').append(label);labels.set(p.id,label);
  }
}
function updateMarbles(snap,now){
  const results=snap.phase==='results';
  const display=results?snap.results.filter(p=>p.place>0&&p.place<=3):snap.active;
  podium.visible=results;environment.visible=!results;if(results)podium.userData.animate(now*.001);
  let count=0;
  for(const p of display){
    const m=meshes.get(p.id);if(!m||p.cleared||p.dnf)continue;
    if(results){
      const stand=places[p.place-1];m.position.set(stand.x,stand.h+RADIUS*1.48,0);m.scale.setScalar(1.48);
    }else{
      m.scale.setScalar(1);
      if(p.pos)m.position.set(p.pos.x,p.pos.y,p.pos.z);else m.position.copy(v(p.s,p.l,RADIUS));
      if(p.rotation)m.quaternion.fromArray(p.rotation);
    }
    if(!results&&themeKey.endsWith('gp')){
     imprint.position.copy(v(p.s,p.l,.046));imprint.rotation.order='YXZ';const f=trackFrame(p.s,themeKey);
     imprint.rotation.set(-Math.PI/2-Math.atan(grade(themeKey,courseSeed)),Math.atan2(-f.tx,-f.tz),0,'YXZ');
     imprint.scale.set(RADIUS*2.65,RADIUS*3.05,1);imprint.updateMatrix();contact.setMatrixAt(count,imprint.matrix);
   }
   m.updateMatrix();marbleBatch.setMatrixAt(count,m.matrix);
    ballColor.setHSL(p.color/360,.84,m.userData.flash>now?.66:.46,THREE.SRGBColorSpace);
    marbleBatch.setColorAt(count++,ballColor);
  }
  contact.count=results||!themeKey.endsWith('gp')?0:count;contact.instanceMatrix.needsUpdate=true;
  marbleBatch.count=count;marbleBatch.instanceMatrix.needsUpdate=true;
  if(count)marbleBatch.instanceColor.needsUpdate=true;
  for(const {group,o}of spinnerMeshes)group.rotation.y=(snap.simTime??snap.time)*o.speed+(o.phase||0);
  for(const {group,o} of mechanismMeshes){const p=mechanismPose(o,themeKey,courseSeed,snap.simTime??snap.time);group.position.set(p.x,p.y,p.z);group.rotation.set(0,p.yaw,p.roll||0,'YXZ');}
  if(startGate)startGate.visible=snap.phase==='lobby'||snap.phase==='countdown';
}
function rank(players){return [...players].sort((a,b)=>{
  if(a.finish!==null||b.finish!==null)return(a.finish??Infinity)-(b.finish??Infinity)||a.order-b.order;
  return Number(!!a.dnf)-Number(!!b.dnf)||b.s-a.s||a.order-b.order;
});}
const look=new THREE.Vector3(),desiredPos=new THREE.Vector3(),smoothLook=new THREE.Vector3();let centerS=0;
let cameraReady=false,lastCamTime=0,camPhase='';
function cameraPose(snap,now){
  const order=rank(snap.active),lead=order.find(p=>p.finish===null&&!p.dnf)||order[0];
  let target=lead||{s:8,l:0},mode=snap.director?.camera||'auto';
  if(['close','side','chase'].includes(mode))mode='center';
  if(mode==='auto')mode='center';
  if(snap.phase==='lobby'||snap.phase==='countdown'){target={s:7,l:0};mode='lobby';}
  if(snap.phase==='results')mode='podium';
  if(camPhase!==snap.phase){cameraReady=false;camPhase=snap.phase;}
  look.copy(target.pos?new THREE.Vector3(target.pos.x,target.pos.y,target.pos.z):v(target.s,target.l,.5));
  const direction=trackFrame(target.s,themeKey||'neon');
  const offset=(across,up,behind)=>new THREE.Vector3(direction.nx*across-direction.tx*behind,up,direction.nz*across-direction.tz*behind);
  for(let i=0;i<floods.length;i++){
    const lamp=floods[i],k=Math.round((target.s-16)/32)+i-1,s=16+32*k;
    const enabled=themeKey.endsWith('gp')&&mode!=='podium'&&k>=0&&s<trackLength(themeKey);
    lamp.intensity=enabled?(themeKey==='mountaingp'?42:210):0;
    if(enabled)lamp.position.copy(v(s,(k%2?1:-1)*(width(s,themeKey,courseSeed)+2.2),7.4));
  }
  if(mode==='podium'){look.set(0,2.25,0);desiredPos.set(0,3.65,Math.max(10,3.4/(camera.aspect*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))));}
  else if(mode==='topten'){
    const racers=order.filter(p=>!p.cleared&&!p.dnf&&p.finish===null).slice(0,10);
    const pack=racers.map(p=>p.pos?new THREE.Vector3(p.pos.x,p.pos.y,p.pos.z):v(p.s,p.l,.5));
    if(!pack.length)pack.push(look.clone());
    const pose=fitPack(pack,direction,camera.aspect,camera.fov);look.copy(pose.look);desiredPos.copy(pose.position);
  }
  else if(mode==='overview'){
    const center=v(target.s+3,target.l*.35,.4);look.copy(center);desiredPos.copy(look).add(offset(4,24,9));
  }
  else if(mode==='center'){
    const dt=Math.max(0,Math.min(.1,(now-lastCamTime)/1000));centerS=cameraReady?centerS+(target.s-centerS)*(1-Math.exp(-dt*5)):target.s;
    const back=v(centerS-18,0,13.2),ahead=v(centerS,0,.4);desiredPos.copy(back);look.copy(ahead);
  }
  else if(mode==='front'){desiredPos.copy(look).add(offset(-1.0,3.6,-7.0));}
  else if(mode==='drone'){desiredPos.copy(look).add(offset(.2,17,.4));}
  else if(mode==='lobby'&&themeKey.endsWith('gp')){desiredPos.copy(look).add(offset(2.8,5.8,11));look.add(offset(0,.10,-4.0));}
  else if(mode==='wide'&&themeKey.endsWith('gp')){desiredPos.copy(look).add(offset(4.8,10.8,15.4));look.add(offset(0,-.4,-4.5));}
  else if(mode==='lobby'){desiredPos.copy(look).add(offset(3.5,13,12));}
  else{desiredPos.copy(look).add(offset(4,11,12));look.x+=direction.tx*3;look.z+=direction.tz*3;}
  // Reframe below the top broadcast HUD without cropping the bottom safe area.
  if(!cameraReady){camera.position.copy(desiredPos);smoothLook.copy(look);cameraReady=true;}
  const dt=Math.min(.1,(now-lastCamTime)/1000);lastCamTime=now;
  if(mode==='center'){camera.position.copy(desiredPos);smoothLook.copy(look);}else{camera.position.lerp(desiredPos,1-Math.exp(-dt*(mode==='topten'?10:12)));smoothLook.lerp(look,1-Math.exp(-dt*(mode==='topten'?13:18)));}camera.lookAt(smoothLook);
  camera.updateMatrixWorld();
  sun.position.copy(look).add(new THREE.Vector3(25,55,20));sun.target.position.copy(look);sun.target.updateMatrixWorld();
}
function placeLabels(snap){
  const w=stage.clientWidth,h=stage.clientHeight,results=snap.phase==='results';
  const racing=snap.phase==='race',boxes=[];
  if(racing){
    for(const id of ['timingTower','raceMap']){
      const overlay=$(id);
      if(overlay.offsetWidth)boxes.push({x:overlay.offsetLeft,y:overlay.offsetTop,w:overlay.offsetWidth,h:overlay.offsetHeight});
    }
  }
  const order=results?snap.results.filter(p=>p.place&&p.place<=3):rank(snap.active);
  const lines=[],shown=new Set();
  for(const [i,p]of order.entries()){
    if(p.cleared||p.dnf)continue;
    const label=labels.get(p.id),ball=meshes.get(p.id);if(!label||!ball)continue;
    const point=ball.position.clone();point.y+=results?.75:.62;point.project(camera);
    if(point.z< -1||point.z>1)continue;
    let x=(point.x+1)*w/2,y=(1-point.y)*h/2;
    const top=racing?2:h*.19, bottom=racing?h-2:h*.71;
    if(x<0||x>w||y<top||y>bottom)continue;
    const lh=Math.max(14,w*.038),lw=Math.min(w*.34,Math.max(19,(p.name.length+1)*Math.max(5,w*.014)+12));
    const anchorX=x,anchorY=y;
    const clampX=value=>Math.max(lw/2+2,Math.min(w-lw/2-2,value));
    let placed=false;
    for(const shift of (racing?[0,-lw*.6,lw*.6]:[0])){
      x=clampX(anchorX+shift);
      for(let tries=0;tries<7;tries++){
        y=anchorY-tries*(lh+3);
        if(y-lh<top || anchorY-y>h*.16)break;
        const box={x:x-lw/2-2,y:y-lh-2,w:lw+4,h:lh+4};
        if(!boxes.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y)){
          boxes.push(box);placed=true;break;
        }
      }
      if(placed)break;
    }
    if(!placed){
      if(!racing)continue;
      x=clampX(anchorX);y=Math.max(top+lh,anchorY);
    }
    shown.add(p.id);label.hidden=false;
    const title='@'+p.name;if(label.textContent!==title)label.textContent=title;
    label.style.setProperty('--label-color','hsl('+p.color+' 80% 65%)');label.classList.toggle('leader',i===0);
    label.style.left=x+'px';label.style.top=y+'px';
    if(anchorY-y>5 || Math.abs(anchorX-x)>5){
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1',String(anchorX));line.setAttribute('y1',String(anchorY));
      line.setAttribute('x2',String(x));line.setAttribute('y2',String(y));
      line.setAttribute('stroke','hsla('+p.color+',80%,75%,.55)');line.setAttribute('stroke-width','1');
      lines.push(line);
    }
  }
  for(const [id,label] of labels)if(!shown.has(id))label.hidden=true;
  $('labelLines').replaceChildren(...lines);
}
let video=null;
function resize(){
 const recording=video?.active,q=$('quality').value;
 const w=Math.max(1,recording?1080:stage.clientWidth),h=Math.max(1,recording?1920:stage.clientHeight);
 const pixelBudget=q==='low'?540*960:q==='ultra'&&actualUltra?900*1600:900*1600;
 const ratio=Math.max(.25,Math.min(recording?1:Math.max(1,devicePixelRatio),Math.sqrt(pixelBudget/(w*h)))*renderScale);
 renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
 if(actualUltra){composer.setPixelRatio(ratio);composer.setSize(w,h);const size=renderer.getDrawingBufferSize(new THREE.Vector2());detail.uniforms.texel.value.set(1/size.x,1/size.y);}
 camera.aspect=w/h;camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
function toast(text){$('toast').textContent=text;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,4500);}
function banner(title,name,duration=3200){
  $('eventKicker').textContent=title;$('eventName').textContent=name;$('event').classList.add('show');eventUntil=performance.now()+duration;
}
function onEvents(snap){
  if(lastSeq===null){lastSeq=Math.max(0,...snap.events.map(e=>e.seq));return;}
  for(const e of snap.events){
    if(e.seq<=lastSeq)continue;lastSeq=e.seq;
    let text='';
    if(e.type==='joined'){text='@'+e.name+' · yarışa katıldı';if(snap.phase!=='race')banner('ARENA SENİN','@'+e.name);}
    if(e.type==='queued'){text='@'+e.name+' · '+e.targetRound+'. yarışa kaydoldu';if(!focus)banner('SONRAKİ YARIŞA KAYIT','@'+e.name);}
    if(e.type==='thanks'){text='@'+e.name+' · mevcut bilyeye destek';const m=meshes.get(e.id);if(m)m.userData.flash=performance.now()+1500;}
    if(e.type==='retired'){text='@'+e.name+' · parkur dışına çıktı (DNF)';}
    if(e.type==='boost'){text='@'+e.name+' · hız bandına temas etti';const m=meshes.get(e.id);if(m)m.userData.flash=performance.now()+600;}
    if(e.type==='lead'){
      text='';
      if(snap.director.close)focus={id:e.id,until:performance.now()+3500,kind:'lead'};
      ping(660);
    }
    if(e.type==='focus'&&(!focus||focus.until<performance.now())&&snap.active.every(p=>p.finish===null)){
      const front=rank(snap.active);const duel=front[1]&&front[0].s-front[1].s<3;
      banner(e.rank+'. SIRADA','@'+e.name,2200);
      if(!duel)focus={id:e.id,until:performance.now()+2500,kind:'viewer'};
    }
    if(e.type==='finish'){
      text='@'+e.name+' · finiş';
      
      if(snap.active.filter(p=>p.finish!==null).length===1){banner('FİNİŞ · '+e.time.toFixed(2)+' SN','@'+e.name);ping(880);}
    }
    if(e.type==='start'){cameraReady=false;ping(440);}
    if(e.type==='results'){focus=null;}
    if(text){logLines.unshift(text);logLines.splice(35);}
  }
}
function drawUI(){
  if(!state)return;
  const s=state,order=rank(s.active),first=order[0];
  $('modeBadge').textContent=s.mode==='demo'?'DENEME':s.connection.state==='connected'?'CANLI':'BAĞLANTI YOK';
  $('round').textContent='YARIŞ '+String(s.round).padStart(2,'0');
  $('phase').textContent=s.paused?'DURAKLATILDI':{lobby:'YERİNİ AL',countdown:'HAZIR MISIN?',race:'YARIŞ BAŞLADI',results:'TUR TAMAMLANDI'}[s.phase];
  $('clock').replaceChildren(document.createTextNode(s.phase==='race'?Math.floor(s.time):Math.max(0,Math.ceil(s.remaining))));
  const suffix=document.createElement('span');suffix.textContent='SN';$('clock').append(suffix);
  $('theme').textContent=THEMES[s.theme].name.toLocaleUpperCase('tr');
  $('count').textContent=s.active.length+' / '+s.capacity+' BİLYE';$('queue').textContent='SIRADA '+s.queue.length;
  $('progress').style.width=(s.phase==='race'?(first?.s||0)/s.length*100:s.phase==='lobby'?(40-s.remaining)/40*100:100)+'%';
  $('section').textContent=s.phase==='race'?section(first?.s||0,s.theme):s.phase==='lobby'?'Katılım açık':'Katılım sonraki yarışa';
  const like=s.entryMode==='like',comment=s.entryMode==='comment';
  const hint=like?'Yayını beğen, yarışa katıl · Kişi başına tek bilye':comment?'Yoruma “Hadi Yarışalım” yaz · Kişi başına tek bilye':'Bir hediye · Bir yarış · Kişi başına tek bilye';
  $('entryMode').value=s.entryMode;$('camera').value=s.director.camera;
  $('gift').textContent=like?'Yayını beğen':comment?'Hadi Yarışalım yaz':'Hediye gönder';
  stage.classList.toggle('racing',s.phase==='race');stage.classList.toggle('finishing',s.phase==='results');
  $('invite').textContent=like?'Yayını beğen, sonraki yarışa katıl.':'Sonraki yarış başlamadan önce hediye gönder, yarışa katıl.';
  $('invite').hidden=comment||s.mode!=='live'||s.connection.state!=='connected'||s.phase!=='race'||s.paused||s.round%3!==1||s.time<74||s.time>79;
  $('rule').textContent=s.phase==='race'?s.active.filter(p=>p.finish!==null).length+' / '+s.targetFinishers+' finiş · İlk '+s.targetFinishers+' tamamlanınca yarış biter · En fazla 90 sn':s.phase==='lobby'?hint:'Yeni katılımcılar sonraki yarışa alınır.';
  $('centerMessage').hidden=s.phase!=='lobby'||s.active.length>0;
  $('countdown').hidden=s.phase!=='countdown';$('countdown').textContent=Math.max(1,Math.ceil(s.remaining));
  $('leaders').hidden=s.phase==='results'||s.active.length===0;
  const raceOn=s.phase==='race';
  updateTimingTower(s.phase,s.time,order);
  const pageSize=4,pages=Math.max(1,Math.ceil((order.length-2)/pageSize));
  const page=Math.floor(s.time/5)%pages,start=2+page*pageSize;
  const onAir=raceOn?[...order.slice(0,2),...order.slice(start,start+pageSize)]:order.slice(0,5);
  const timing=p=>p.dnf?'DNF':p.id===first?.id?'LİDER':p.gap==null?'—':'+'+p.gap.toFixed(2).replace('.',',')+' sn';
  $('timingCard').hidden=!raceOn;
  if(raceOn && $('timingCard').querySelector('details').open)$('allGaps').replaceChildren(...order.map(p=>{const li=document.createElement('li');li.textContent='@'+p.name+' · '+timing(p);return li;}));
  $('leaders').replaceChildren(...onAir.map((p,i)=>{
    const li=document.createElement('li'),n=document.createElement('b'),dot=document.createElement('em'),name=document.createElement('span');
    n.textContent=String(raceOn&&i>=2?start+i-1:i+1).padStart(2,'0');dot.style.background='hsl('+p.color+' 80% 65%)';name.textContent='@'+p.name;
    li.append(n,dot,name);if(raceOn){const gap=document.createElement('small');gap.textContent=timing(p);li.append(gap);}return li;
  }));
  $('podium').hidden=s.phase!=='results';
  if(s.phase==='results'){
    $('podiumRows').replaceChildren(...s.results.filter(p=>p.place!=null).slice(0,10).map(p=>{
      const row=document.createElement('div');row.className='podium-row';
      const num=document.createElement('b'),name=document.createElement('span'),time=document.createElement('small');
      num.textContent=p.place;name.textContent='@'+p.name;time.textContent=p.finish===null?'Süre doldu · %'+Math.floor(p.progress??0):p.finish.toFixed(2)+' sn';row.append(num,name,time);return row;
    }));
    const best=[...s.results].filter(p=>p.finish!==null).sort((a,b)=>b.gain-a.gain)[0];
    $('comeback').textContent=best&&best.gain>0?'Turun geri dönüşü: @'+best.name+' · '+best.gain+' sıra kazandı':'Sonuçlar kaydedildi. Yeni bir hikâye başlıyor.';
  }
  $('connectionTitle').textContent={demo:'Deneme modu',connected:'TikTok LIVE bağlı',offline:'TikTok bağlantısı yok',connecting:'TikTok bağlanıyor',warning:'Bağlantı uyarısı',error:'Kayıt hatası'}[s.connection.state]||s.connection.state;
  $('connectionText').textContent=s.connection.message;$('connectionDot').style.background=s.connection.state==='connected'?'#77f3d4':'#ffc879';
  $('liveComments').hidden=s.mode!=='live';
  $('liveComments').textContent=(like?'Alınan beğeni: '+s.likes:'Alınan yorum: '+s.liveCommentCount)+(s.lastEntryNotice?' · '+s.lastEntryNotice:'');
  const demo=s.mode==='demo';
  $('liveRoster').hidden=demo;
  $('liveFill').disabled=s.phase!=='lobby'||s.active.length>=s.capacity||!s.viewerCount;
  $('newLiveLobby').hidden=s.phase==='lobby'&&!s.paused;
  $('viewerCount').textContent='Kayıtlı izleyici: '+s.viewerCount+' · Kadro: '+s.active.length+'/'+s.capacity;
  $('demoCard').hidden=!demo;
  $('demo').hidden=demo;
  $('resumeLive').hidden=!demo || !s.hasLiveSession;
  $('raceMode').textContent=demo?'Deneme yarışı':'Canlı yarış';
  $('connect').textContent=s.connection.state==='connected'?'TikTok’a yeniden bağlan':'Canlıya bağlan';
  $('pause').textContent=s.paused?'Devam et':'Duraklat';$('auto').textContent='Otomatik: '+(s.auto?'açık':'kapalı');
  $('start').disabled=s.phase!=='lobby'||!s.active.length;$('next').disabled=s.phase!=='results';
  $('trackSelect').disabled=s.phase!=='lobby';$('trackSelect').value=LEGACY_GP[s.theme]||s.theme;

  for(const id of ['standingsDesk','standingsAir']){
    const list=$(id);
    const signature=JSON.stringify(s.standings);
    if(list.dataset.signature!==signature){
      list.dataset.signature=signature;
      list.replaceChildren(...s.standings.map(p=>{
        const row=document.createElement('li'),name=document.createElement('span'),wins=document.createElement('b');
        name.textContent='@'+p.name;wins.textContent=p.wins+' galibiyet';row.append(name,wins);return row;
      }));
      if(!s.standings.length){const row=document.createElement('li');row.textContent='İlk galibiyet bekleniyor.';list.append(row);}
    }
  }
  $('standingsOverlay').hidden=s.phase!=='lobby'||(!s.standings.length);
  $('votes').textContent=GP_KEYS.map(k=>THEMES[k].name+' '+(s.votes[k]||0)).join(' · ');
  $('log').replaceChildren(...logLines.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
}
async function control(action,data={}){
  try{
    const r=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action,...data})});
    const result=await r.json();if(!r.ok)throw new Error(result.error);return true;
  }catch(e){toast(e.message);return false;}
}
for(const[id,action]of [['start','start'],['pause','pause'],['auto','auto'],['next','next'],['fill','demoFill'],['reset','resetDemo'],['disconnect','disconnect'],['demo','demo'],['resumeLive','resumeLive'],['liveFill','liveFill'],['newLiveLobby','newLiveLobby']])$(id).onclick=()=>control(action);
for(const [id,setting] of []){
 $(id).onchange=()=>control('director',{setting,enabled:$(id).checked});
}
$('recordBroadcast').onclick=()=>{if(video?.active){toast('Önce aktif kayıt tamamlanmalı.');return false;}$('recordAuto').checked=false;$('recordStatus').textContent='Temiz yayın ekranında bir sonraki tur kaydedilecek.';};
$('trackSelect').onchange=()=>control('track',{theme:$('trackSelect').value});
$('entryMode').onchange=()=>control('entryMode',{value:$('entryMode').value});
$('camera').onchange=()=>control('camera',{value:$('camera').value});
$('gift').onclick=()=>control(state?.entryMode==='like'?'demoLike':state?.entryMode==='comment'?'demoComment':'demoGift',{name:$('demoName').value,text:'Hadi Yarışalım'});
$('connect').onclick=()=>control('connect',{username:$('username').value});
$('quality').onchange=()=>{
 const q=$('quality').value;renderScale=1;slowWindows=fastWindows=0;actualUltra=q==='ultra';renderer.shadowMap.enabled=q!=='low';resize();
};
// Recording is opt-in. The dedicated record broadcast link is explicit consent.
if(broadcast&&new URLSearchParams(location.search).has('record'))$('recordAuto').checked=true;
let audio=null, audioDestination=null, musicStep=0;
video=createRaceVideo({sceneCanvas:canvas,stage,auto:$('recordAuto'),status:$('recordStatus'),download:$('downloadRace'),resize,isBroadcast:broadcast,remoteRecord:broadcast&&new URLSearchParams(location.search).has('record'),audioStream:()=> $('sound').checked?audioDestination?.stream:null});
function audioReady(){
  if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();audioDestination=audio.createMediaStreamDestination();}
  audio.resume().catch(()=>{});
}
$('sound').onchange=()=>{if($('sound').checked)audioReady();};
function tone(freq,volume=0.03,duration=.16,type='sine'){
  if(!$('sound').checked||!audio||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);
  o.connect(g);g.connect(audio.destination);if(audioDestination)g.connect(audioDestination);o.start();o.stop(audio.currentTime+duration);
}
function ping(freq){tone(freq,.07,.4,'sine');}
setInterval(()=>{
  if(!state||state.paused)return;
  const notes=state.phase==='race'?[110,164.81,130.81,196,146.83,164.81,220,196]:[130.81,196,164.81,261.63,196,164.81,146.83,196];
  tone(notes[musicStep%notes.length],.018,.22,'triangle');
  if(musicStep%4===0)tone(52,.035,.12,'sine');musicStep++;
},250);
if(new URLSearchParams(location.search).has('sound')){$('sound').checked=true;audioReady();}
async function connect(){
  try{
    const r=await fetch('/config');({token}=await r.json());
    socket=new WebSocket(location.origin.replace('http','ws')+'/stream?token='+encodeURIComponent(token));
    socket.onopen=()=>{connected=true;lastPacket=performance.now();$('offline').hidden=true;};
    socket.onmessage=e=>{
      const next=JSON.parse(e.data);lastPacket=performance.now();
      if(state && next.mode!==state.mode){
        playout.reset();logLines.length=0;lastSeq=null;focus=null;cameraReady=false;
        eventUntil=0;$('event').classList.remove('show');
      }
      if(next.round!==lastRound||courseSeed!==next.seed){focus=null;cameraReady=false;lastRound=next.round;}
      if(lastSeq!==null && next.events.length && next.events.at(-1).seq<lastSeq)lastSeq=null;
      if(!next.director.close && focus?.kind==='lead')focus=null;
      if(state?.director.camera!==next.director.camera)cameraReady=false;
      playout.push(next,lastPacket);state=next;
      if(themeKey!==state.theme||courseSeed!==state.seed){
        courseSeed=state.seed;
        themeKey=state.theme;const t=THEMES[themeKey];applyAtmosphere(themeKey,t);
        trackMaterial.color.set(t.road);railMaterial.color.set(t.rail);railMaterial.emissive.set(t.rail);obstacleMaterial.color.set(t.accent);buildTrack(themeKey);
      }
      ensureMarbles(state.active);onEvents(state);
    };
    socket.onclose=()=>{playout.reset();connected=false;$('offline').hidden=false;setTimeout(connect,2000);};
    socket.onerror=()=>socket.close();
  }catch{connected=false;$('offline').hidden=false;setTimeout(connect,2000);}
}
connect();
function interpolate(a,b,t,extrap=0){
  if(!a||a.round!==b.round||a.phase!==b.phase)return b;
  const older=new Map(a.active.map(p=>[p.id,p])),simDt=(b.simTime??b.time)-(a.simTime??a.time);
  return {...b,time:a.time+(b.time-a.time)*t,simTime:(a.simTime??a.time)+simDt*t,active:b.active.map(p=>{
    const q=older.get(p.id);if(!q)return p;
    if(q.rescues!==p.rescues)return t<1?q:p;
    let pos=p.pos,rotation=p.rotation;
    if(q.pos&&p.pos&&simDt>0){pos=Object.fromEntries(['x','y','z'].map((k,i)=>[k,positionAxis(q.pos[k],p.pos[k],q.velocity?.[i],p.velocity?.[i],simDt,t)]));}
    else if(extrap&&p.pos&&p.velocity&&!p.cleared&&!p.dnf&&p.finish===null){const dt=extrap*2;pos={x:p.pos.x+p.velocity[0]*dt,y:p.pos.y+p.velocity[1]*dt,z:p.pos.z+p.velocity[2]*dt};}
    if(q.rotation&&p.rotation&&a!==b)rotation=new THREE.Quaternion().fromArray(q.rotation).slerp(new THREE.Quaternion().fromArray(p.rotation),t).toArray();
    return {...p,s:q.s+(p.s-q.s)*t,l:q.l+(p.l-q.l)*t,pos,rotation};
  })};
}
let labelsAt=0;
function frame(now){
  requestAnimationFrame(frame);

  if(document.hidden&&!video?.active){frameCount=0;fpsAt=now;return;}
  if(now-fpsAt>1000){const fps=Math.round(frameCount*1000/(now-fpsAt));$('fps').textContent=fps+' FPS';tunePerformance(fps);frameCount=0;fpsAt=now;}frameCount++;
  if(connected&&now-lastPacket>4000){$('offline').hidden=false;}else if(connected)$('offline').hidden=true;
  if(eventUntil<now)$('event').classList.remove('show');
  if(!state){
    const empty={active:[],time:0,phase:'lobby'};cameraPose(empty,now);renderScene();return;
  }
  if(now-uiAt>180){drawUI();uiAt=now;}
  const packet=playout.sample(now);const live=packet?interpolate(packet.a,packet.b,packet.t,packet.extrap):state;
  stage.classList.toggle('race-only',live.phase==='race');
  video.before(live,now);
  drawRaceMap(live,now,rank);
  updateMarbles(live,now);cameraPose(live,now);skyDome.position.copy(camera.position);skyDome.visible=live.phase!=='results'&&atmosphereSky;scene.background=live.phase==='results'?podiumBackground:atmosphereBackground;
  if(now-labelsAt>=33){placeLabels(live);labelsAt=now;}
  renderer.setScissorTest(false);renderer.setViewport(0,0,video.active?1080:stage.clientWidth,video.active?1920:stage.clientHeight);renderScene();renderedFrames++;
  video.after(live,now,rank);

}
requestAnimationFrame(frame);
window.__arena={get frames(){return renderedFrames;},get assetsReady(){return assetsReady;},get state(){return state;},get marbleCount(){return meshes.size;}};
