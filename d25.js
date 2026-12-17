// Choque Multiverso · modo 2.5D (prueba). La pelea se dibuja en 2D sobre un plano dentro de un escenario 3D.
import * as THREE from './three.module.min.js';
const X=window.__G25,U=1/50,STW=X.STW,GY=X.GY,VW=960,VH=540;
const MOB=matchMedia('(pointer:coarse)').matches;
const wc=document.createElement('canvas');wc.width=1920;wc.height=1080;const wx=wc.getContext('2d');
const RW=MOB?1280:1920,RH=MOB?720:1080;
const renderer=new THREE.WebGLRenderer({antialias:!MOB,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.setSize(RW,RH,false);
renderer.shadowMap.enabled=!MOB;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const FOV=38,camera=new THREE.PerspectiveCamera(FOV,16/9,.1,700);
const D0=(VH*U/2)/Math.tan(FOV/2*Math.PI/180);     // distancia que encuadra igual que el 2D
const CY=(GY-VH/2)*U;                               // altura del centro de la pantalla
const SC=STW/2*U;                                   // centro del escenario
const FOG=new THREE.Color('#e7906e');scene.fog=new THREE.Fog(FOG.clone(),40,190);

// ---------- Texturas del templo (escenarios/templo/*.jpg). Si no cargan, queda el dibujo por código. ----------
const TL=new THREE.TextureLoader(),TX=n=>new URL('escenarios/templo/'+n+'.jpg',import.meta.url).href;
function loadTex(n,fn){TL.load(TX(n),t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=MOB?2:8;fn(t)},undefined,()=>{})}

// ---------- Cielo ----------
const sky=new THREE.Mesh(new THREE.SphereGeometry(320,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{dim:{value:0},map:{value:null},hasMap:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float dim,hasMap;uniform sampler2D map;varying vec3 v;void main(){float h=v.y;vec3 top=vec3(.11,.09,.30),mid=vec3(.62,.30,.52),hor=vec3(1.,.62,.38);
  vec3 c=h>.12?mix(mid,top,smoothstep(.12,.7,h)):mix(hor,mid,smoothstep(-.02,.12,h));
  if(hasMap>.5){vec2 q=vec2(atan(v.x,-v.z)/3.14159+.5,clamp(h/.55,0.,1.));vec3 tc=texture2D(map,q).rgb;
   float m=smoothstep(-.01,.05,h)*(1.-smoothstep(.45,.6,h));c=mix(c,tc,m);}float s=smoothstep(.985,.999,dot(v,normalize(vec3(-.35,.10,-1.))));c+=vec3(1.,.8,.5)*s;
  gl_FragColor=vec4(mix(c,vec3(.03,.02,.07),dim),1.);}`}));
sky.position.x=SC;scene.add(sky);
loadTex('cielo',t=>{t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;sky.material.uniforms.map.value=t;sky.material.uniforms.hasMap.value=1});
const hemi=new THREE.HemisphereLight('#ffd9c2','#3b2a52',1.4);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffe0b8',2.6);sun.position.set(SC-9,14,11);sun.target.position.set(SC,0,-3);scene.add(sun.target);
sun.castShadow=!MOB;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:14,bottom:-8,near:1,far:70});sun.shadow.bias=-.0008;scene.add(sun);

// ---------- Escenario (templo en ruinas) ----------
const st=new THREE.Group();st.position.x=SC;scene.add(st);
const grad=new THREE.DataTexture(new Uint8Array([70,150,255]),3,1,THREE.RedFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
const toon=(color,o={})=>new THREE.MeshToonMaterial({color,gradientMap:grad,...o});
const OUT=new THREE.MeshBasicMaterial({color:'#1a0f22',side:THREE.BackSide});
function solid(geo,mat,x,y,z,o={}){const g=new THREE.Group();const m=new THREE.Mesh(geo,mat);m.castShadow=o.cast!==false;m.receiveShadow=true;g.add(m);
 if(o.line!==false){const l=new THREE.Mesh(geo,OUT);l.scale.setScalar(o.line||1.04);g.add(l)}g.position.set(x,y,z);if(o.ry)g.rotation.y=o.ry;if(o.rz)g.rotation.z=o.rz;if(o.rx)g.rotation.x=o.rx;st.add(g);return g}
function cvTex(draw,rep){const c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}return t}
const groundT=cvTex(g=>{g.fillStyle='#b88d6a';g.fillRect(0,0,512,512);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${90+Math.random()*60|0},${60+Math.random()*40|0},${50+Math.random()*30|0},${Math.random()*.25})`;g.fillRect(Math.random()*512,Math.random()*512,2+Math.random()*4,2+Math.random()*4)}},22);
loadTex('suelo',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(36,36);ground.material.map=t;ground.material.needsUpdate=true});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),toon('#e8d0bc',{map:groundT}));ground.rotation.x=-Math.PI/2;ground.position.y=-.45;ground.receiveShadow=true;st.add(ground);
const slabT=cvTex(g=>{g.fillStyle='#8d7f97';g.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=120+Math.random()*30|0;g.fillStyle=`rgb(${v+10},${v},${v+20})`;g.fillRect(x*64+2,y*64+2,60,60)}
 g.strokeStyle='#4b3f5a';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,512);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(512,i*64);g.stroke()}
 g.strokeStyle='#ffb35a';g.lineWidth=4;g.beginPath();g.arc(256,256,180,0,7);g.stroke();g.beginPath();g.arc(256,256,120,0,7);g.stroke();for(let a=0;a<12;a++){const r=a/12*Math.PI*2;g.beginPath();g.moveTo(256+Math.cos(r)*120,256+Math.sin(r)*120);g.lineTo(256+Math.cos(r)*180,256+Math.sin(r)*180);g.stroke()}});
function ringsOn(g,s){g.strokeStyle='#ffb35a';g.lineWidth=4*s;g.beginPath();g.arc(256*s,256*s,180*s,0,7);g.stroke();g.beginPath();g.arc(256*s,256*s,120*s,0,7);g.stroke();
 for(let a=0;a<12;a++){const r=a/12*Math.PI*2;g.beginPath();g.moveTo((256+Math.cos(r)*120)*s,(256+Math.sin(r)*120)*s);g.lineTo((256+Math.cos(r)*180)*s,(256+Math.sin(r)*180)*s);g.stroke()}}
const slabTop=toon('#ffffff',{map:slabT});
loadTex('losas',t=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');for(let y=0;y<4;y++)for(let x=0;x<4;x++)g.drawImage(t.image,x*256,y*256,256,256);
 g.fillStyle='rgba(40,25,60,.35)';g.beginPath();g.arc(512,512,360,0,7);g.arc(512,512,240,0,7,true);g.fill();ringsOn(g,2);
 const ct=new THREE.CanvasTexture(c);ct.colorSpace=THREE.SRGBColorSpace;ct.anisotropy=MOB?2:8;slabTop.map=ct;slabTop.needsUpdate=true});
solid(new THREE.CylinderGeometry(17,17.8,.45,8),[toon('#76668a'),slabTop,toon('#76668a')],0,-.225,-2,{line:1.01,ry:Math.PI/8});
const colM=toon('#ddd2ea');loadTex('columna',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);colM.map=t;colM.needsUpdate=true});
const stone=toon('#a99ab8'),stoneD=toon('#7b6c90'),gold=toon('#ffb45a',{emissive:'#663000'});
function pillar(x,z,h,broken){solid(new THREE.BoxGeometry(1.3,.35,1.3),stoneD,x,.17,z);solid(new THREE.CylinderGeometry(.48,.52,h,16),colM,x,.35+h/2,z);
 if(!broken){solid(new THREE.BoxGeometry(1.35,.35,1.35),stoneD,x,.35+h+.17,z);solid(new THREE.TorusGeometry(.5,.06,6,16),gold,x,.35+h*.8,z,{rx:Math.PI/2,line:false})}
 else solid(new THREE.CylinderGeometry(.5,.5,.5,16),colM,x+.9,.25,z+.6,{rz:Math.PI/2,ry:.6})}
for(const [x,z,h,b] of [[-12,-7,6.5],[-7,-9,4.6,1],[7,-9,6.5],[12,-7,3.4,1],[-17,-5,7],[17,-5,7],[-21,-10,5,1],[21,-10,6]])pillar(x,z,h,b);
solid(new THREE.BoxGeometry(1.5,8,1.5),stone,-3,4,-14);solid(new THREE.BoxGeometry(1.5,8,1.5),stone,3,4,-14);solid(new THREE.BoxGeometry(8,1.2,1.7),stoneD,0,8.6,-14);
const portalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{t:{value:0},boost:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t,boost;varying vec2 u;void main(){vec2 p=u*2.-1.;float r=length(p),a=atan(p.y,p.x);float sw=sin(a*5.+t*2.-r*9.)*.5+.5;
  vec3 c=mix(vec3(.35,.1,.8),vec3(1.,.55,.25),sw*r);float al=smoothstep(1.,.85,r)*(.55+.35*sw+boost*.3);gl_FragColor=vec4(c*(1.+boost*.35),al);}`});
const portal=new THREE.Mesh(new THREE.CircleGeometry(2.4,48),portalMat);portal.position.set(0,4.2,-14);st.add(portal);
const mtn=[toon('#6a4c86'),toon('#523a70'),toon('#7c5a8f')];
for(let i=0;i<18;i++){const x=-170+i*20+Math.random()*8,h=20+Math.random()*34;const m=new THREE.Mesh(new THREE.ConeGeometry(11+Math.random()*10,h,5),mtn[i%3]);m.position.set(x,h/2-1,-95-Math.random()*45);m.rotation.y=Math.random();st.add(m)}
const floaters=[],crys=new THREE.MeshBasicMaterial({color:'#8ff3ff'});
for(const [x,y,z,s] of [[-9,8,-12,1.3],[10,9.5,-16,1.7],[-19,11,-22,2.2],[19,7,-13,1],[2,12.5,-26,2.5],[-28,9,-18,1.6]]){const g=solid(new THREE.DodecahedronGeometry(s,0),stoneD,x,y,z,{cast:false});const c=new THREE.Mesh(new THREE.OctahedronGeometry(s*.45),crys);c.position.y=s*.9;g.add(c);floaters.push({g,y,ph:Math.random()*6})}
solid(new THREE.DodecahedronGeometry(1.4,0),stoneD,-19,.2,4,{ry:.4});solid(new THREE.DodecahedronGeometry(.9,0),stone,-17.5,0,5.2);solid(new THREE.DodecahedronGeometry(1.6,0),stoneD,19.5,.3,3.5,{ry:1.2});
const emb=new THREE.BufferGeometry(),EN=MOB?140:280,ep=new Float32Array(EN*3);
for(let i=0;i<EN;i++){ep[i*3]=(Math.random()-.5)*56;ep[i*3+1]=Math.random()*14;ep[i*3+2]=-18+Math.random()*16}
emb.setAttribute('position',new THREE.BufferAttribute(ep,3));
st.add(new THREE.Points(emb,new THREE.PointsMaterial({color:'#ffc27a',size:.09,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false})));

// ---------- Plano de la pelea y sombras ----------
const tex=new THREE.CanvasTexture(wc);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
const plane=new THREE.Mesh(new THREE.PlaneGeometry(VW*U,VH*U),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
plane.renderOrder=10;scene.add(plane);
function radial(stops){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);for(const [o,col] of stops)r.addColorStop(o,col);g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const blobT=radial([[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]);
const blobs=[0,1,2,3].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.7),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.02;scene.add(m);return m});

// ---------- Cámara ----------
const camPos=new THREE.Vector3(SC,CY,D0),camLook=new THREE.Vector3(SC,CY,0);
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,cl=v=>Math.max(0,Math.min(1,v));
let mode=1,last=null,cineT0=0,beamSide=1,overT=0;
function orbit(px,py,ang,r,dy=0){return [new THREE.Vector3(px+Math.sin(ang)*r,py+dy,Math.cos(ang)*r),new THREE.Vector3(px,py,0)]}
function target(G){const vx=(G.cam+VW/2)*U;let P=[new THREE.Vector3(vx,CY,D0),new THREE.Vector3(vx,CY,0)],k=.1;
 if(!mode)return [P,1];
 const T=G.T.map(X.act),mid=(T[0].x+T[1].x)/2*U;
 if(G.intro>0){const p=ease(cl(1-G.intro/100));P=orbit(mid,CY-.6+p*.6,(1-p)*.75,D0*(.55+.45*p),-.6+p*.6);k=.25}
 else if(G.cine){const f=G.cine.f,T0=G.cine.lv===3?72:46;if(last!=='cine'){cineT0=T0;beamSide=(G.fc&1)?1:-1}const p=ease(cl(1-G.cine.t/T0));
  const py=(GY-f.y+70*f.d.s)*U;P=orbit(f.x*U,py,f.face*beamSide*(.2+.55*p),D0*(.62-.2*p),-.5+p*.2);k=.16;last='cine'}
 else if(G.beam||G.rush){const B=G.beam||G.rush,f=B.f,o=G.T.map(X.act).find(x=>x!==f),m=(f.x+o.x)/2*U,end=(G.beam?(B.lv===3?84:54):(B.lv===3?77:52));const p=cl(B.t/end);
  const a=-f.face*beamSide*.42*Math.sin(Math.PI*Math.min(1,p*1.1));P=orbit(m,CY-.4,a,D0*(.82+.12*p),-.3);k=.1;last='beam'}
 else if(G.over){overT++;if(overT>40){const w=G.over.w>=0?X.act(G.T[G.over.w]):T[0];const p=ease(cl((overT-40)/140));const wx=Math.max(G.cam+300,Math.min(G.cam+VW-300,w.x));P=orbit(wx*U,(GY-w.y+95*w.d.s)*U,(wx<G.cam+VW/2?1:-1)*(.06+.16*p),D0*(.82-.16*p),-.25);k=.08}}
 if(!G.over)overT=0;if(!G.cine&&last==='cine'&&!(G.beam||G.rush))last=null;if(!G.cine&&!(G.beam||G.rush)&&last==='beam')last=null;
 return [P,k]}

let lastG=null;
function frame(G){
 if(G!==lastG){lastG=G;camPos.set((G.cam+VW/2)*U,CY,D0);camLook.set((G.cam+VW/2)*U,CY,0);overT=0;last=null}
 tex.needsUpdate=true;
 plane.position.set((G.cam+VW/2)*U,CY,0);
 const [P,k]=target(G);camPos.lerp(P[0],k);camLook.lerp(P[1],k);
 // si la cámara está casi en reposo, encuadre exacto (sin deformación del plano)
 if(!G.cine&&!G.beam&&!G.rush&&G.intro<=0&&!G.over){const vx=(G.cam+VW/2)*U;if(Math.abs(camPos.x-vx)<.03&&Math.abs(camPos.z-D0)<.03){camPos.set(vx,CY,D0);camLook.set(vx,CY,0)}}
 const sh=(G.shake||0)*U*.35;camera.position.set(camPos.x+(Math.random()-.5)*sh,camPos.y+(Math.random()-.5)*sh,camPos.z);camera.lookAt(camLook);
 // sombras bajo los pies
 const fs=G.T.map(X.act).concat(G.as.map(a=>({x:a.x,y:a.y,d:a.f.d})));
 blobs.forEach((b,i)=>{const f=fs[i];if(!f||f.st==='ko'&&f.y>=GY&&false){b.visible=false;return}b.visible=!!f;if(!f)return;const s=Math.max(.35,1-(GY-f.y)/260)*(f.d.s||1);b.position.set(f.x*U,.02,0);b.scale.set(s,s,1)});
 // ambiente: oscurecer en la súper
 const dim=(G.cine||G.beam||G.rush)?1:0,du=sky.material.uniforms.dim;du.value+=((dim*.72)-du.value)*.12;
 hemi.intensity+=((1.4-dim*1.05)-hemi.intensity)*.12;sun.intensity+=((2.6-dim*1.9)-sun.intensity)*.12;scene.fog.color.copy(FOG).lerp(new THREE.Color('#120a1c'),du.value);
 portalMat.uniforms.t.value=G.fc/60;portalMat.uniforms.boost.value+=((dim)-portalMat.uniforms.boost.value)*.1;
 for(const fl of floaters){fl.g.position.y=fl.y+Math.sin(G.fc/90+fl.ph)*.35;fl.g.rotation.y+=.003}
 const pa=emb.attributes.position.array;for(let i=0;i<EN;i++){pa[i*3+1]+=.006;if(pa[i*3+1]>14)pa[i*3+1]=0}emb.attributes.position.needsUpdate=true;
 renderer.render(scene,camera);return renderer.domElement}
window.D25={wx,frame,get on(){return mode},set on(v){mode=v?1:0}};
