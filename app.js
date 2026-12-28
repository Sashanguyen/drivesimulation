// Drive with AI Coach prototype – simulation, coach engine and UI.
// Coach text and tuning knobs live in tutor-rules.js; the 3D coach face lives in coach3d.js.
{
const {S,FN,JOURNEY,HOT,DIFF}=window.DC;
const LNAME=['English','Tiếng Việt','Français','Deutsch'],VOICE=['en-GB','vi-VN','fr-FR','de-DE'];
const SKIN=['#f1c9ad','#e2a882','#c68a63','#8d5a3b','#5c3a24'],HAIRC=['#1d1a17','#5a3a22','#a8692f','#d9b36c','#b9b9b9','#b0322b'],TOPC=['#1d1d20','#e9b824','#1d4f9c','#7a1f2b','#2e6b4a','#e9e6dc'],EYEC=['#5a3b22','#8a6a32','#3f7fb8','#4c7a3a','#6b7a86'];
let LI=0;
const LASTV={};
const t=k=>{const v=S[k];if(!v)return k;if(Array.isArray(v[0])){let i=Math.floor(Math.random()*v.length);if(v.length>1&&i===LASTV[k])i=(i+1)%v.length;LASTV[k]=i;return v[i][LI]}return v[LI]};
const tf=k=>{const v=S[k];return Array.isArray(v[0])?v[0][LI]:v[LI]};
const $=id=>document.getElementById(id);

// =============== STATE ===============
const SET={tod:'day',wx:'clear',car:'petrol',voice:true,rate:1,diff:'normal',theme:'auto',tutor:{name:'Sam',skin:1,hair:'short',hc:0,top:0,glasses:true,eye:0,beard:'none'}};
const G={mode:'lesson',running:false,paused:false,tour:false,time:0,stage:0,faults:[],said:{},cool:{},cam:0,dirK:'',endAt:0,lastFault:-99,praised:true,t2:0,t5:0,entryT:0,tab:'drive',slowT:0};
const P={x:-140,z:-102,yaw:-Math.PI/2,v:0,steer:0,indL:false,indR:false,lastL:-99,lastR:-99,mirrorT:-99,offT:0,wsT:0,overT:0,idleT:0,wwT:0,flips:[],lastSIn:0,px:0,pz:0};
const LOOK={yaw:0,pitch:-0.05,ty:0,tp:-0.05};
const K={},TOUCH={};
const D=()=>DIFF[SET.diff];

// =============== COACH (3D) ===============
const nm=()=>SET.tutor.name||'Sam';
function coachCfg(c){return{skin:SKIN[c.skin],hairC:HAIRC[c.hc],hair:c.hair,top:TOPC[c.top],eye:EYEC[c.eye||0],glasses:c.glasses,beard:c.beard||'none'}}
const COACH={mood:'grumpy',until:0};
function setMood(m,sec){COACH.mood=m;COACH.until=performance.now()+sec*1000}
const curMood=()=>performance.now()<COACH.until?COACH.mood:'grumpy';
let PORT=null,portT=0;const AVIDS=['avDrive','avSet','avBub','avIntro','avRes','avAbout'];
function avCanvas(el){let c=el.querySelector('canvas');const s=Math.max(64,Math.round((el.clientWidth||52)*Math.min(2,devicePixelRatio||1)));if(!c){c=document.createElement('canvas');el.appendChild(c)}if(c.width!==s){c.width=c.height=s}return c}
function renderPortrait(now){if(!PORT)return;const tg=[];for(const id of AVIDS){const el=$(id);if(el&&el.getClientRects().length)tg.push(avCanvas(el))}if(!tg.length)return;
 if(G.running&&now-portT<40)return;const d=portT?Math.min(0.1,(now-portT)/1000):0.016;portT=now;PORT.render(now,d,{talk:now<talkUntil,mood:curMood()},tg)}
function paintAvatars(){if(PORT)PORT.setLook(coachCfg(SET.tutor));$('helloTxt').textContent=tf('hello').replace('{n}',nm())}

// =============== 3D SETUP ===============
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.outputEncoding=THREE.sRGBEncoding;
const R2=new THREE.WebGLRenderer({canvas:$('mir'),antialias:false});
R2.setPixelRatio(1);R2.toneMapping=THREE.ACESFilmicToneMapping;R2.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe3f2,140,420);
const cam=new THREE.PerspectiveCamera(60,1,0.05,1200);
const rcam=new THREE.PerspectiveCamera(40,3.6,0.5,300);
const hemi=new THREE.HemisphereLight(0xdfefff,0x4d5f3a,0.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,2.4);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:320});
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.02;scene.add(sun);scene.add(sun.target);

// sky dome shader
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},stars:{value:0},grey:{value:0}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,sunC,sunDir;uniform float stars,grey;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(hor,top,pow(h,.5));if(d.y<0.)c=hor*(1.+d.y*.6);float s=max(dot(d,sunDir),0.);c+=sunC*(pow(s,900.)*6.*(1.-grey)+pow(s,10.)*.3*(1.-grey*.7));if(stars>0.&&d.y>.04){vec3 p=floor(d*260.);float r=fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);if(r>.9982)c+=vec3(stars*(r-.9982)*500.);}gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),skyMat);scene.add(sky);
const PM=new THREE.PMREMGenerator(R);let envRT=null;

// =============== TEXTURES (procedural; real app uses licensed PBR sets) ===============
function ctex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const tx=new THREE.CanvasTexture(c);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.encoding=THREE.sRGBEncoding;tx.anisotropy=R.capabilities.getMaxAnisotropy();return tx}
const rr=Math.random;
function speck(x,s,n,a){for(let i=0;i<n;i++){x.fillStyle=rr()>.5?`rgba(255,255,255,${a*rr()})`:`rgba(0,0,0,${a*rr()})`;x.fillRect(rr()*s,rr()*s,1+rr()*2,1+rr()*2)}}
const TX={
 asphalt:ctex(512,(x,s)=>{x.fillStyle='#4a4d51';x.fillRect(0,0,s,s);speck(x,s,26000,.35);for(let i=0;i<14;i++){x.fillStyle=`rgba(0,0,0,${.05+rr()*.07})`;x.beginPath();x.ellipse(rr()*s,rr()*s,20+rr()*60,10+rr()*30,rr()*3,0,7);x.fill()}}),
 grass:ctex(512,(x,s)=>{x.fillStyle='#4f7d38';x.fillRect(0,0,s,s);for(let i=0;i<30000;i++){x.fillStyle=`hsl(${80+rr()*35},${35+rr()*25}%,${20+rr()*25}%)`;x.fillRect(rr()*s,rr()*s,1,2+rr()*3)}}),
 brick:ctex(256,(x,s)=>{x.fillStyle='#d8d2c6';x.fillRect(0,0,s,s);const bh=16,bw=48;for(let r=0;r<s/bh;r++)for(let c=-1;c<s/bw+1;c++){const o=(r%2)*bw/2;x.fillStyle=`hsl(0,0%,${58+rr()*22}%)`;x.fillRect(c*bw+o+2,r*bh+2,bw-3,bh-3)}speck(x,s,4000,.2)}),
 roof:ctex(256,(x,s)=>{x.fillStyle='#8a8a8a';x.fillRect(0,0,s,s);for(let r=0;r<16;r++){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,r*16+13,s,3);for(let c=0;c<8;c++){x.fillStyle=`rgba(0,0,0,${rr()*.15})`;x.fillRect(c*32+(r%2)*16,r*16,30,13)}}}),
 snow:ctex(512,(x,s)=>{x.fillStyle='#eef2f6';x.fillRect(0,0,s,s);for(let i=0;i<9000;i++){x.fillStyle=rr()>.5?`rgba(255,255,255,${.6*rr()})`:`rgba(150,170,195,${.22*rr()})`;x.fillRect(rr()*s,rr()*s,1+rr()*3,1+rr()*3)}}),
 pave:ctex(256,(x,s)=>{x.fillStyle='#a3a29c';x.fillRect(0,0,s,s);speck(x,s,8000,.18);x.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<=4;i++){x.fillRect(i*64,0,2,s);x.fillRect(0,i*64,s,2)}})
};
function uvs(g,sx,sy){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*sx,u.getY(i)*sy);u.needsUpdate=true;return g}

// =============== MATERIALS ===============
const MC={};
function std(c,o){const k=c+JSON.stringify(o||{});return MC[k]||(MC[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0},o)))}
const M={
 road:new THREE.MeshStandardMaterial({color:0xffffff,map:TX.asphalt,roughness:.88,metalness:0}),
 grass:new THREE.MeshStandardMaterial({color:0xffffff,map:TX.grass,roughness:1}),
 pave:new THREE.MeshStandardMaterial({color:0xffffff,map:TX.pave,roughness:.9}),
 kerb:std(0xc9c9c4,{roughness:.8}),
 paint:new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.6,emissive:0x222222}),
 lamp:new THREE.MeshStandardMaterial({color:0xfff3d6,emissive:0xffd9a0,emissiveIntensity:0}),
 winLit:new THREE.MeshStandardMaterial({color:0x222222,emissive:0xffc985,emissiveIntensity:0,roughness:.2}),
 win:new THREE.MeshStandardMaterial({color:0x1d2630,roughness:.08,metalness:.85}),
 frame:std(0xf1f1ee,{roughness:.6}),
 head:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff4dc,emissiveIntensity:.2,roughness:.2}),
 tail:new THREE.MeshStandardMaterial({color:0x7a0d14,emissive:0xff1a26,emissiveIntensity:.2,roughness:.3}),
 tyre:std(0x161718,{roughness:.9}),rim:std(0xc4c8cc,{roughness:.3,metalness:1}),
 trim:std(0x2b2d31,{roughness:.6}),
 arch:new THREE.MeshStandardMaterial({color:0x0c0c0d,roughness:1,side:THREE.DoubleSide})
};

// =============== WORLD ===============
const RC={x:0,z:-220},RIN=10,ROUT=22.5,RLANE=16;
const ROADS=[
 {x0:-170,x1:-4,z0:-104,z1:-96,ax:'x',c:-100},
 {x0:-4,x1:4,z0:-201,z1:95,ax:'z',c:0},
 {x0:-4,x1:4,z0:-500,z1:-239,ax:'z',c:0},
 {x0:-125,x1:-19,z0:-224,z1:-216,ax:'x',c:-220},
 {x0:19,x1:125,z0:-224,z1:-216,ax:'x',c:-220},
 {x0:-10,x1:-4,z0:-110,z1:-90},
 {x0:-7,x1:7,z0:-205,z1:-196},
 {x0:-7,x1:7,z0:-244,z1:-235}
];
function flat(w,d,mat,x,y,z,uvScale){const g=new THREE.PlaneGeometry(w,d);if(uvScale)uvs(g,w/uvScale,d/uvScale);const m=new THREE.Mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m}
function box(w,h,d,mat,x,y,z,par,sh){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(sh!==false){m.castShadow=true;m.receiveShadow=true}(par||scene).add(m);return m}
flat(1600,1600,M.grass,0,0,-200,9);
ROADS.forEach((r,i)=>flat(r.x1-r.x0,r.z1-r.z0,M.road,(r.x0+r.x1)/2,0.02+i*0.0005,(r.z0+r.z1)/2,7));
{const g=new THREE.RingGeometry(RIN,ROUT,96,1);uvs(g,45/7,45/7);
 const ring=new THREE.Mesh(g,M.road);ring.rotation.x=-Math.PI/2;ring.position.set(RC.x,0.019,RC.z);ring.receiveShadow=true;scene.add(ring);
 const kerb=new THREE.Mesh(new THREE.CylinderGeometry(RIN+0.35,RIN+0.35,0.2,64),M.kerb);kerb.position.set(RC.x,0.1,RC.z);kerb.receiveShadow=true;scene.add(kerb);
 const isl=new THREE.Mesh(new THREE.CylinderGeometry(RIN,RIN,0.34,64),M.grass);isl.position.set(RC.x,0.17,RC.z);isl.receiveShadow=true;scene.add(isl)}
function pave(x0,x1,z0,z1){const w=x1-x0,d=z1-z0;const g=uvs(new THREE.BoxGeometry(w,0.14,d),w/2.5,d/2.5);const m=new THREE.Mesh(g,M.pave);m.position.set((x0+x1)/2,0.07,(z0+z1)/2);m.receiveShadow=true;scene.add(m)}
pave(4,6.6,-197,95);pave(-6.6,-4,-90,95);pave(-6.6,-4,-197,-110);
pave(-170,-10,-106.6,-104);pave(-170,-10,-96,-93.4);
pave(4,6.6,-500,-242);pave(-6.6,-4,-500,-242);
pave(24,125,-226.6,-224);pave(24,125,-216,-213.4);pave(-125,-24,-226.6,-224);pave(-125,-24,-216,-213.4);
for(let z=88;z>-192;z-=9){if(z<-88&&z>-112)continue;flat(0.14,3,M.paint,0,0.035,z)}
for(let z=-250;z>-495;z-=9)flat(0.14,3,M.paint,0,0.035,z);
for(let x=-165;x<-14;x+=9)flat(3,0.14,M.paint,x,0.035,-100);
for(let x=28;x<120;x+=9){flat(3,0.14,M.paint,x,0.035,-220);flat(3,0.14,M.paint,-x,0.035,-220)}
for(let z=-103.6;z<-100;z+=0.8){flat(0.3,0.45,M.paint,-4.6,0.036,z);flat(0.3,0.45,M.paint,-5.3,0.036,z)}
for(let x=-3.6;x<0;x+=0.8){flat(0.45,0.3,M.paint,x,0.036,-199.5);flat(0.45,0.3,M.paint,x,0.036,-200.2)}
for(const[x0,x1,z0,z1,ax]of[[-3.85,0,-196,95,'z'],[3.85,0,-196,95,'z'],[-3.85,0,-500,-243,'z'],[3.85,0,-500,-243,'z'],[-170,-11,-103.85,0,'x'],[-170,-11,-96.15,0,'x']]){if(ax==='z')flat(0.1,z1-z0,M.paint,x0,0.034,(z0+z1)/2);else flat(x1-x0,0.1,M.paint,(x0+x1)/2,0.034,z0)}
function stex(draw){const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=4;return tx}
const T30=stex(x=>{x.fillStyle='#fff';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.lineWidth=14;x.strokeStyle='#d7263d';x.beginPath();x.arc(64,64,54,0,7);x.stroke();x.fillStyle='#111';x.font='bold 56px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('30',64,68)});
const TGW=stex(x=>{x.fillStyle='#d7263d';x.beginPath();x.moveTo(4,12);x.lineTo(124,12);x.lineTo(64,118);x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(28,25);x.lineTo(100,25);x.lineTo(64,90);x.closePath();x.fill()});
const TRB=stex(x=>{x.fillStyle='#d7263d';x.beginPath();x.moveTo(64,6);x.lineTo(124,116);x.lineTo(4,116);x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(64,30);x.lineTo(102,100);x.lineTo(26,100);x.closePath();x.fill();x.strokeStyle='#111';x.lineWidth=7;x.beginPath();x.arc(64,78,14,0,6);x.stroke()});
const TL=stex(x=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#d7263d';x.fillRect(32,14,24,98);x.fillRect(32,88,68,24)});
function sign(tx,x,z,ry){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.4,8),std(0x8d949b,{metalness:.8,roughness:.4}));p.position.y=1.2;p.castShadow=true;g.add(p);const s=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshStandardMaterial({map:tx,transparent:true,side:THREE.DoubleSide,roughness:.5}));s.position.y=2.9;g.add(s);g.position.set(x,0,z);g.rotation.y=ry;scene.add(g)}
sign(T30,-150,-105.9,-Math.PI/2);sign(TGW,-8,-105.9,-Math.PI/2);sign(T30,-5.9,-125,0);sign(TRB,-5.9,-170,0);sign(T30,-5.9,-262,0);
const LAMPS=[];
function lamp(x,z,ry){const g=new THREE.Group();const pm=std(0x3a3f45,{metalness:.7,roughness:.45});const p=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.11,6.5,8),pm);p.position.y=3.25;p.castShadow=true;g.add(p);box(0.08,0.08,1.3,pm,0,6.45,-0.6,g);const h=box(0.32,0.12,0.6,M.lamp,0,6.38,-1.15,g,false);g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);g.updateMatrixWorld(true);const v=new THREE.Vector3();h.getWorldPosition(v);LAMPS.push(v)}
for(let z=80;z>-190;z-=32){lamp(6,z,-Math.PI/2);lamp(-6,z-16,Math.PI/2)}
for(let x=-160;x<-14;x+=32)lamp(x,-106,0);
for(let z=-260;z>-495;z-=32){lamp(6,z,-Math.PI/2);lamp(-6,z-16,Math.PI/2)}
const PL=[0,1,2,3].map(()=>{const l=new THREE.PointLight(0xffd9a0,0,26,2);scene.add(l);return l});
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function clear(x,z,m){for(const r of ROADS)if(x>r.x0-m&&x<r.x1+m&&z>r.z0-m&&z<r.z1+m)return false;return Math.hypot(x-RC.x,z-RC.z)>ROUT+m}
const BR=[0xc0644a,0xd48a6a,0xa9553d,0xf2e8d8,0xe4d2b4,0xb86c50,0xd8c8b0],RF=[0x6a6f78,0x7a4a3a,0x55595f,0x8a5a48],DR=[0x1d3557,0x7a1f2b,0x2a6041,0x222222,0xf2f2f2];
const brickM=BR.map(c=>new THREE.MeshStandardMaterial({color:c,map:TX.brick,roughness:.9})),roofM=RF.map(c=>new THREE.MeshStandardMaterial({color:c,map:TX.roof,roughness:.8}));
const HOUSES=[];
function house(x,z,ry){if(!clear(x,z,8))return;const g=new THREE.Group();const w=7,d=8,h=5.2;
 const b=new THREE.Mesh(uvs(new THREE.BoxGeometry(w,h,d),2.6,1.9),brickM[(rnd()*BR.length)|0]);b.position.y=h/2;b.castShadow=b.receiveShadow=true;g.add(b);
 const rg=uvs(new THREE.ConeGeometry(5,3,4,1),3,2);const roof=new THREE.Mesh(rg,roofM[(rnd()*RF.length)|0]);roof.rotation.y=Math.PI/4;roof.scale.set(7.8/7.07,1,8.8/7.07);roof.position.y=h+1.5;roof.castShadow=true;g.add(roof);
 box(1.1,2.05,0.12,std(DR[(rnd()*DR.length)|0],{roughness:.4}),0,1.03,d/2+0.06,g,false);
 for(const[wx,wy]of[[-2.2,3.6],[2.2,3.6],[-2.2,1.6],[2.2,1.6]]){box(1.45,1.25,0.08,M.frame,wx,wy,d/2+0.04,g,false);box(1.25,1.05,0.06,rnd()<.4?M.winLit:M.win,wx,wy,d/2+0.08,g,false)}
 box(0.9,1.6,0.9,brickM[2],2,h+2.2,-1,g);
 box(7,0.95,0.7,std(0x2f5f2a,{roughness:1}),0,0.48,d/2+4,g);
 g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);HOUSES.push([x,z])}
for(let z=80;z>-186;z-=12){house(17,z,-Math.PI/2);if(z>-80||z<-122)house(-17,z,Math.PI/2)}
for(let x=-160;x<-22;x+=12){house(x,-117,0);house(x,-83,Math.PI)}
for(let z=-256;z>-492;z-=12){house(17,z,-Math.PI/2);house(-17,z,Math.PI/2)}
for(let x=34;x<120;x+=12){house(x,-237,0);house(-x,-237,0);house(x,-203,Math.PI);house(-x,-203,Math.PI)}
const trunkM=std(0x5a4030,{roughness:1}),LEAFC=[0x2f5f28,0x3b6e2f,0x2a5325,0x4a7a35],leafM=LEAFC.map(c=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.95}));
function tree(x,z,s){const g=new THREE.Group();const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.18*s,0.3*s,3*s,7),trunkM);tr.position.y=1.5*s;tr.castShadow=true;g.add(tr);
 for(let i=0;i<3;i++){const lf=new THREE.Mesh(new THREE.IcosahedronGeometry((1.6+rnd()*0.9)*s,1),leafM[(rnd()*4)|0]);lf.position.set((rnd()-.5)*1.6*s,(3.4+rnd()*1.4)*s,(rnd()-.5)*1.6*s);lf.castShadow=true;g.add(lf)}
 g.position.set(x,0,z);scene.add(g)}
for(let i=0;i<300;i++){const x=-340+rnd()*560,z=-560+rnd()*720;if(!clear(x,z,9))continue;if(HOUSES.some(h=>Math.abs(h[0]-x)<9&&Math.abs(h[1]-z)<14))continue;tree(x,z,0.8+rnd()*0.7)}
tree(RC.x+3,RC.z-2,1.3);tree(RC.x-4,RC.z+3,1);
const hillM=new THREE.MeshStandardMaterial({color:0x4f6b45,roughness:1});
for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=520+rnd()*80;const h=new THREE.Mesh(new THREE.SphereGeometry(120+rnd()*80,16,8),hillM);h.scale.y=0.25+rnd()*0.15;h.position.set(Math.cos(a)*r,-10,-200+Math.sin(a)*r);scene.add(h)}

// =============== CARS + PEOPLE ===============
function carShape(){const s=new THREE.Shape();s.moveTo(-2.12,0.3);[[-2.17,0.52],[-2.08,0.74],[-1.7,0.86],[-1.02,0.94],[1.5,0.99],[2.05,0.93],[2.16,0.7],[2.12,0.3],[1.76,0.3]].forEach(p=>s.lineTo(p[0],p[1]));
 s.absarc(1.32,0.34,0.44,0,Math.PI,false);s.lineTo(0.88,0.3);s.lineTo(-0.88,0.3);s.absarc(-1.32,0.34,0.44,0,Math.PI,false);s.lineTo(-1.76,0.3);s.closePath();return s}
function glassShape(){const s=new THREE.Shape();s.moveTo(-1.02,0.9);s.lineTo(-0.28,1.37);s.quadraticCurveTo(0.4,1.43,1.02,1.4);s.lineTo(1.62,0.96);s.closePath();return s}
function extr(shape,w,bev){const g=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:4,curveSegments:10});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);g.computeVertexNormals();return g}
const BODYG=extr(carShape(),1.62,0.08),GLASSG=extr(glassShape(),1.44,0.06);
const ARCHG=new THREE.CylinderGeometry(0.45,0.45,1.74,24,1,true,0,Math.PI);ARCHG.rotateZ(Math.PI/2);
const TYREG=new THREE.CylinderGeometry(0.34,0.34,0.24,28),RIMG=new THREE.CylinderGeometry(0.22,0.22,0.25,18);
function makePerson(c){const g=new THREE.Group();const sk=std(new THREE.Color(SKIN[c.skin]).getHex(),{roughness:.6}),hc=std(new THREE.Color(HAIRC[c.hc]).getHex(),{roughness:.7}),tp=std(new THREE.Color(TOPC[c.top]).getHex(),{roughness:.8});
 const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.2,0.55,14),tp);torso.position.y=0.32;torso.rotation.x=0.15;g.add(torso);
 for(const sx of[-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.45,8),tp);arm.position.set(sx*0.21,0.3,-0.08);arm.rotation.x=0.9;g.add(arm)}
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.1,8),sk);neck.position.y=0.62;g.add(neck);
 const head=new THREE.Group();head.position.y=0.76;g.add(head);
 const face=Coach3D.makeHead(coachCfg(c),{shadow:true});face.scale.setScalar(0.1);face.position.y=0.005;head.add(face);g.userData.face=face;
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.head=head;return g}
function makeCar(color,player){const g=new THREE.Group();
 const paint=new THREE.MeshPhysicalMaterial({color,metalness:.55,roughness:.32,clearcoat:1,clearcoatRoughness:.06,side:player?THREE.DoubleSide:THREE.FrontSide});
 const glass=new THREE.MeshPhysicalMaterial({color:0x0c1216,metalness:.1,roughness:.04,transparent:true,opacity:player?0.28:0.62,envMapIntensity:1.6,depthWrite:false});
 const body=new THREE.Mesh(BODYG,paint);body.castShadow=body.receiveShadow=true;g.add(body);
 const gl=new THREE.Mesh(GLASSG,glass);gl.renderOrder=2;g.add(gl);
 const roof=box(1.42,0.05,1.18,paint,0,1.44,0.38,g);
 for(const z of[-1.32,1.32]){const a=new THREE.Mesh(ARCHG,M.arch);a.position.set(0,0.34,z);g.add(a)}
 const fw=[];for(const[sx,sz]of[[-0.84,-1.32],[0.84,-1.32],[-0.84,1.32],[0.84,1.32]]){const piv=new THREE.Group();piv.position.set(sx,0.34,sz);const w=new THREE.Group();const ty=new THREE.Mesh(TYREG,M.tyre);ty.rotation.z=Math.PI/2;ty.castShadow=true;w.add(ty);const rim=new THREE.Mesh(RIMG,M.rim);rim.rotation.z=Math.PI/2;w.add(rim);piv.add(w);g.add(piv);piv.userData.w=w;if(sz<0)fw.push(piv)}
 box(1.5,0.16,0.06,M.trim,0,0.46,-2.17,g,false);
 box(0.4,0.13,0.06,M.head,-0.6,0.72,-2.12,g,false);box(0.4,0.13,0.06,M.head,0.6,0.72,-2.12,g,false);
 box(0.44,0.13,0.06,M.tail,-0.62,0.76,2.14,g,false);box(0.44,0.13,0.06,M.tail,0.62,0.76,2.14,g,false);
 box(0.52,0.12,0.02,std(0xf4f4f0,{roughness:.5}),0,0.46,-2.21,g,false);box(0.52,0.12,0.02,std(0xf2c230,{roughness:.5}),0,0.56,2.17,g,false);
 for(const sx of[-1,1])box(0.12,0.1,0.2,paint,sx*0.95,1.0,-0.78,g);
 const iL=new THREE.MeshBasicMaterial({color:0x5a3a10}),iR=new THREE.MeshBasicMaterial({color:0x5a3a10});
 for(const z of[-2.12,2.13]){box(0.16,0.11,0.06,iL,-0.86,0.74,z,g,false);box(0.16,0.11,0.06,iR,0.86,0.74,z,g,false)}
 g.userData={fw,iL,iR,glass,roof,body,paint};
 if(player){const lm=new THREE.MeshBasicMaterial({map:TL});const f=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.36),lm);f.position.set(0.55,0.58,-2.2);f.rotation.y=Math.PI;g.add(f);const b=f.clone();b.position.set(-0.55,0.66,2.16);b.rotation.y=0;g.add(b);addInterior(g)}
 return g}
let DASH=null;
function addInterior(g){const I={};
 const dm=std(0x202226,{roughness:.8}),sm=std(0x2a2c31,{roughness:.95}),cm=std(0x111214,{roughness:.6}),pm=std(0x555555,{metalness:.6});
 box(1.62,0.04,2.2,std(0x18191b,{roughness:1}),0,0.42,0.2,g,false);
 box(1.62,0.22,0.5,dm,0,0.96,-0.86,g,false);box(1.62,0.08,0.3,dm,0,1.08,-0.98,g,false);
 for(const sx of[-1,1])box(0.06,0.5,1.9,std(0x2d2f33,{roughness:.9}),sx*0.8,0.72,0.1,g,false);
 for(const sx of[-0.38,0.38]){box(0.5,0.12,0.5,sm,sx,0.56,0.32,g);const bk=box(0.5,0.7,0.12,sm,sx,0.92,0.6,g);bk.rotation.x=0.14;box(0.26,0.18,0.1,sm,sx,1.36,0.66,g)}
 box(1.5,0.1,0.5,sm,0,0.56,1.05,g);box(1.5,0.6,0.12,sm,0,0.86,1.28,g);
 box(0.22,0.22,0.8,cm,0,0.53,-0.25,g,false);
 const col=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.04,0.32,10),cm);col.position.set(0.38,0.94,-0.56);col.rotation.x=1.15;g.add(col);
 const wheel=new THREE.Group();wheel.position.set(0.38,1.0,-0.44);wheel.rotation.x=-0.42;g.add(wheel);
 wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.18,0.022,10,32),cm));
 for(const a of[0,2.1,4.2]){const sp=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.03,0.02),cm);sp.position.set(Math.cos(a)*0.085,Math.sin(a)*0.085,0);sp.rotation.z=a;wheel.add(sp)}
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.04,16),cm);hub.rotation.x=Math.PI/2;wheel.add(hub);I.wheel=wheel;
 box(0.12,0.02,0.02,cm,0.58,0.98,-0.5,g,false);box(0.12,0.02,0.02,cm,0.18,0.98,-0.5,g,false);
 const dc=document.createElement('canvas');dc.width=512;dc.height=200;const dtx=new THREE.CanvasTexture(dc);dtx.encoding=THREE.sRGBEncoding;
 const dash=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.155),new THREE.MeshBasicMaterial({map:dtx,toneMapped:false}));dash.position.set(0.38,1.07,-0.64);dash.rotation.x=-0.25;g.add(dash);DASH={x:dc.getContext('2d'),tx:dtx};
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.26,0.16),new THREE.MeshBasicMaterial({color:0x1d3b5c,toneMapped:false}));scr.position.set(0,1.1,-0.73);scr.rotation.x=-0.3;g.add(scr);
 box(0.24,0.07,0.02,std(0x202020,{roughness:.2,metalness:.9}),0,1.33,-0.62,g,false);
 I.gearP=new THREE.Group();{const s=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.2,8),std(0x999999,{metalness:.9,roughness:.3}));s.position.y=0.1;I.gearP.add(s);const k=new THREE.Mesh(new THREE.SphereGeometry(0.035,14,10),cm);k.position.y=0.21;I.gearP.add(k);I.gearP.position.set(0.08,0.64,-0.3);g.add(I.gearP)}
 I.handP=box(0.05,0.05,0.3,cm,0.08,0.68,0.05,g,false);I.handP.rotation.x=-0.3;
 I.clutch=box(0.07,0.1,0.02,pm,0.24,0.32,-0.92,g,false);
 box(0.08,0.1,0.02,pm,0.36,0.32,-0.92,g,false);box(0.05,0.14,0.02,pm,0.5,0.32,-0.92,g,false);
 I.gearE=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.05,0.05,20),std(0x9aa0a6,{metalness:.9,roughness:.25}));I.gearE.position.set(0.08,0.67,-0.3);g.add(I.gearE);
 I.handE=box(0.05,0.02,0.04,std(0x333333),0.08,0.66,0.05,g,false);
 box(1.44,0.02,1.18,std(0x3a3b3f,{roughness:1}),0,1.405,0.38,g,false);
 I.bonnet=box(1.66,0.05,1.15,g.userData.paint,0,0.9,-1.58,g,false);I.bonnet.rotation.x=0.08;I.bonnet.visible=false;
 I.tutor=null;I.driver=makePerson({skin:2,hc:1,top:3,hair:'short',glasses:false});I.driver.position.set(0.38,0.52,0.38);g.add(I.driver);
 g.userData.I=I}
const car=makeCar(0xd9a514,true);scene.add(car);
function rebuildTutor(){const I=car.userData.I;if(I.tutor)car.remove(I.tutor);I.tutor=makePerson(SET.tutor);I.tutor.position.set(-0.38,0.52,0.38);car.add(I.tutor)}
function applyCar(){const I=car.userData.I,ev=SET.car==='ev';I.gearP.visible=I.handP.visible=I.clutch.visible=!ev;I.gearE.visible=I.handE.visible=ev}
function drawDash(){if(!DASH)return;const x=DASH.x,mph=Math.round(Math.abs(P.v)*2.237),ev=SET.car==='ev';x.fillStyle='#07090c';x.fillRect(0,0,512,200);x.textAlign='center';x.textBaseline='middle';
 const dial=(cx,val,max,lab,col)=>{x.strokeStyle='#30363d';x.lineWidth=10;x.beginPath();x.arc(cx,105,72,Math.PI*0.75,Math.PI*2.25);x.stroke();x.strokeStyle=col;x.beginPath();x.arc(cx,105,72,Math.PI*0.75,Math.PI*0.75+Math.PI*1.5*Math.min(1,val/max));x.stroke();x.fillStyle='#fff';x.font='bold 40px Arial';x.fillText(lab,cx,100)};
 if(!ev){dial(120,mph,80,mph,'#e8eef5');x.font='16px Arial';x.fillStyle='#9aa4ad';x.fillText('MPH',120,138);const rpm=800+(Math.abs(P.v)*190)%2600;dial(392,rpm,7000,(rpm/1000).toFixed(1),'#ff6b3d');x.fillStyle='#9aa4ad';x.font='16px Arial';x.fillText('RPM x1000',392,138);x.fillStyle='#ffd23f';x.fillRect(220,165,43,10);x.strokeStyle='#555';x.lineWidth=2;x.strokeRect(220,165,72,10)}
 else{x.fillStyle='#fff';x.font='bold 84px Arial';x.fillText(mph,256,90);x.font='18px Arial';x.fillStyle='#9aa4ad';x.fillText('MPH  ·  D',256,145);x.fillStyle='#38d39f';x.fillRect(40,170,109,12);x.strokeStyle='#555';x.strokeRect(40,170,140,12);x.fillStyle='#9aa4ad';x.textAlign='left';x.fillText('78%  212 mi',40,150);const pw=(K.ArrowUp||K.KeyW||TOUCH.gas)?0.6:(P.v>1?-0.3:0);x.fillStyle=pw<0?'#38d39f':'#4da3ff';x.fillRect(pw<0?380+pw*100:380,175,Math.abs(pw)*100,8);x.textAlign='center';x.fillText(pw<0?'REGEN':'POWER',420,152)}
 DASH.tx.needsUpdate=true}
const head=new THREE.SpotLight(0xfff4dc,0,80,0.5,0.55,1.2);head.position.set(0,0.8,-2.1);car.add(head);head.target.position.set(0,0,-30);car.add(head.target);
const AI=[];const AIC=[0x9b1c1c,0xe9e9e9,0x1e1f22,0x7d8790,0x2b6b4a,0xc9a227];
function addAI(o){o.m=makeCar(AIC[AI.length%AIC.length]);o.v=o.vt;o.vis=true;scene.add(o.m);AI.push(o)}
addAI({type:'n',x:-2,z:60,vt:11});addAI({type:'n',x:-2,z:-50,vt:11});
addAI({type:'s',x:2,z:-150,vt:11});addAI({type:'s',x:2,z:10,vt:11});
addAI({type:'r',phi:0.3,vt:7});addAI({type:'r',phi:0.3+Math.PI,vt:7});
const fwd=y=>[-Math.sin(y),-Math.cos(y)];
const nphi=(x,z)=>{let p=Math.atan2(z-RC.z,x-RC.x);return p<0?p+2*Math.PI:p};
const ROUTE=[[-140,-102],[-9,-102],[-2,-110],[-2,-200]];
for(let p=Math.PI/2;p<=1.5*Math.PI+0.01;p+=0.15)ROUTE.push([RC.x+RLANE*Math.cos(p),RC.z+RLANE*Math.sin(p)]);
ROUTE.push([-2,-240],[-2,-345]);
const RAIN_N=2600,rainG=new THREE.BufferGeometry(),rainP=new Float32Array(RAIN_N*6);
for(let i=0;i<RAIN_N;i++){const x=(rr()-.5)*70,y=rr()*30,z=(rr()-.5)*70;rainP.set([x,y,z,x+0.05,y-0.7,z],i*6)}
rainG.setAttribute('position',new THREE.BufferAttribute(rainP,3));
const rain=new THREE.LineSegments(rainG,new THREE.LineBasicMaterial({color:0xaabbcc,transparent:true,opacity:.45}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
const SNOW_N=2400,snowG=new THREE.BufferGeometry(),snowP=new Float32Array(SNOW_N*3),snowPh=new Float32Array(SNOW_N);
for(let i=0;i<SNOW_N;i++){snowP.set([(rr()-.5)*70,rr()*28,(rr()-.5)*70],i*3);snowPh[i]=rr()*6.28}
snowG.setAttribute('position',new THREE.BufferAttribute(snowP,3));
const flakeTx=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})();
const snow=new THREE.Points(snowG,new THREE.PointsMaterial({size:0.17,map:flakeTx,transparent:true,depthWrite:false,opacity:.95}));snow.frustumCulled=false;snow.visible=false;scene.add(snow);

// =============== ENVIRONMENT ===============
const TOD={day:{top:0x3a78cf,hor:0xcde2f1,grey:0x9aa3ab,sun:0xfff1dc,si:2.6,el:0.95,hemi:0.55,exp:0.9,lamp:0,stars:0},
 dusk:{top:0x2a3a74,hor:0xf09a55,grey:0x6e6670,sun:0xffa060,si:1.4,el:0.1,hemi:0.3,exp:1.0,lamp:0.8,stars:0},
 night:{top:0x02050f,hor:0x111b34,grey:0x0d1016,sun:0x9fb4ff,si:0.22,el:0.7,hemi:0.07,exp:1.2,lamp:1,stars:1}};
const WX={clear:{g:0,sk:1,fog:[150,460],rain:0,wet:0},cloudy:{g:0.7,sk:0.35,fog:[110,360],rain:0,wet:0},rain:{g:0.85,sk:0.2,fog:[45,220],rain:1,wet:1},fog:{g:0.75,sk:0.25,fog:[10,105],rain:0,wet:0.35},snow:{g:0.78,sk:0.42,fog:[50,230],rain:0,wet:0.15,snow:1}};
function applyEnv(){const a=TOD[SET.tod],w=WX[SET.wx];
 const top=new THREE.Color(a.top).lerp(new THREE.Color(a.grey),w.g),hor=new THREE.Color(a.hor).lerp(new THREE.Color(a.grey),w.g*0.85);
 skyU.top.value.copy(top);skyU.hor.value.copy(hor);skyU.sunC.value.set(a.sun);skyU.stars.value=a.stars*(1-w.g);skyU.grey.value=w.g;
 const az=2.3,el=a.el;const sd=new THREE.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az));skyU.sunDir.value.copy(sd);sun.userData.dir=sd;
 sun.color.set(a.sun);sun.intensity=a.si*w.sk;hemi.intensity=a.hemi*(1-w.g*0.3);hemi.color.copy(top).lerp(new THREE.Color(0xffffff),0.5);
 scene.fog.color.copy(hor).convertSRGBToLinear();scene.fog.near=w.fog[0];scene.fog.far=w.fog[1];
 R.toneMappingExposure=R2.toneMappingExposure=a.exp;
 const lampOn=Math.max(a.lamp,w.g>0.7&&SET.tod!=='day'?1:0);
 M.lamp.emissiveIntensity=lampOn*3;M.winLit.emissiveIntensity=lampOn*1.6;
 const lights=Math.max(a.lamp,(w.rain||SET.wx==='fog')?0.6:0);head.intensity=lights*3.2;M.head.emissiveIntensity=0.2+lights*3;M.tail.emissiveIntensity=0.2+lights*1.5;
 PL.forEach(l=>l.intensity=lampOn*1.5);
 M.road.roughness=0.88-w.wet*0.6;M.road.color.setScalar(1-w.wet*0.35);M.pave.roughness=0.9-w.wet*0.45;
 rain.visible=!!w.rain;
 const sn=!!w.snow;snow.visible=sn;G.grip=sn?0.55:w.rain?0.85:1;
 M.grass.map=sn?TX.snow:TX.grass;M.grass.needsUpdate=true;M.pave.color.setScalar(sn?1.22:1);
 roofM.forEach((m,i)=>{m.color.setHex(sn?0xffffff:RF[i]);m.map=sn?TX.snow:TX.roof;m.needsUpdate=true});
 leafM.forEach((m,i)=>m.color.copy(new THREE.Color(LEAFC[i])).lerp(new THREE.Color(0xe6edf2),sn?0.55:0));
 hillM.color.setHex(sn?0xdfe6ec:0x4f6b45);
 if(sn){M.road.color.setScalar(0.92);M.road.roughness=0.7}
 // reflection environment: equirect gradient of the current sky (robust on all GPUs)
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,0,256);
 gr.addColorStop(0,'#'+top.getHexString());gr.addColorStop(0.48,'#'+hor.getHexString());gr.addColorStop(0.52,'#'+new THREE.Color(0x3c4a32).lerp(hor,0.3).getHexString());gr.addColorStop(1,'#1e241a');
 x.fillStyle=gr;x.fillRect(0,0,512,256);if(w.g<0.6){const sx=(0.5-az/(2*Math.PI))*512%512,sy=(0.5-el/Math.PI)*256;const rg=x.createRadialGradient(sx,sy,0,sx,sy,40);rg.addColorStop(0,'rgba(255,245,220,'+(SET.tod==='night'?0.3:0.95)+')');rg.addColorStop(1,'rgba(255,245,220,0)');x.fillStyle=rg;x.fillRect(0,0,512,256)}
 const etx=new THREE.CanvasTexture(c);etx.mapping=THREE.EquirectangularReflectionMapping;etx.encoding=THREE.sRGBEncoding;
 if(envRT)envRT.dispose();envRT=PM.fromEquirectangular(etx);etx.dispose();scene.environment=envRT.texture}

// =============== TUTOR ENGINE ===============
let AC=null;
function tick(hi){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=hi?1400:900;g.gain.value=0.04;o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+0.025)}catch(e){}}
let sayT=-99,talkUntil=0;
function speakTxt(txt){const now=performance.now();talkUntil=now+Math.max(1300,txt.length*62/SET.rate);
 if(SET.voice&&'speechSynthesis'in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang=VOICE[LI];const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith(VOICE[LI].slice(0,2)));if(v)u.voice=v;u.rate=SET.rate;u.pitch=0.9;let started=false;
  u.onstart=()=>{started=true;talkUntil=performance.now()+Math.max(1300,txt.length*80/SET.rate)};
  u.onend=()=>{if(started)talkUntil=Math.min(talkUntil,performance.now()+120)};
  u.onboundary=()=>react('bump');speechSynthesis.speak(u)}catch(e){}}}
function react(kind){const f=PORT&&PORT.head();if(f)Coach3D.react(f,kind);const I=car.userData.I;if(I&&I.tutor&&I.tutor.userData.face)Coach3D.react(I.tutor.userData.face,kind)}
function say(k){const txt=t(k).replace('{n}',nm());$('bt').textContent=txt;$('bub').classList.remove('dim');sayT=performance.now();speakTxt(txt)}
const once=(k,line)=>{if(G.said[k])return false;G.said[k]=1;if(line)say(line);return true};
function fault(key,sev,line){if(G.cool[key+sev]>G.time)return;G.cool[key+sev]=G.time+5;G.faults.push({key,sev,t:G.time,x:P.x,z:P.z});G.lastFault=G.time;G.praised=false;
 if(G.mode!=='mock'){if(sev!=='minor'){setMood('angry',4);react('shake')}else{setMood('angry',2.2);if(rr()<0.4)react('roll')}if(line)say(line)}updFaults()}
function updFaults(){$('nmi').textContent=G.faults.filter(f=>f.sev==='minor').length;$('nse').textContent=G.faults.filter(f=>f.sev!=='minor').length}
function setDir(k){G.dirK=k;$('dir').textContent=k?t(k):''}
const hint=lvl=>G.mode==='lesson'&&D().hint>=lvl;

// =============== DRIVE FLOW ===============
function resetDrive(){Object.assign(P,{x:-140,z:-102,yaw:-Math.PI/2,v:0,steer:0,indL:false,indR:false,lastL:-99,lastR:-99,mirrorT:-99,offT:0,wsT:0,overT:0,idleT:0,wwT:0,flips:[],lastSIn:0});
 Object.assign(G,{time:0,stage:G.mode==='free'?-1:0,faults:[],said:{},cool:{},endAt:0,lastFault:-99,praised:true,t2:0,t5:0,entryT:0,slowT:0});updFaults();setDir('')}
function hideUI(){$('top').hidden=true;$('panes').hidden=true;$('res').hidden=true;$('pause').hidden=true;$('intro').hidden=true;$('tour').hidden=true}
function startDrive(){resetDrive();if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}
 countMe();hideUI();$('hud').hidden=false;G.tour=false;hsMark.visible=false;
 $('fc').hidden=G.mode==='mock';$('bn').textContent=G.mode==='mock'?t('examiner'):(SET.tutor.name||'Sam');
 LOOK.yaw=LOOK.ty=0;LOOK.pitch=LOOK.tp=-0.05;G.running=true;G.paused=false;
 say(G.mode==='lesson'?'moveOff':G.mode==='mock'?'mockHi':'freeHi');resize()}
function endDrive(line){if(G.endAt)return;if(line)say(line);G.endAt=G.time+1.6}
function showMenu(tab){G.running=false;G.paused=false;G.tour=false;hsMark.visible=false;$('hud').hidden=true;$('res').hidden=true;$('pause').hidden=true;$('tour').hidden=true;$('intro').hidden=true;$('top').hidden=false;$('panes').hidden=false;try{speechSynthesis.cancel()}catch(e){}resetDrive();setTab(tab||G.tab)}
function showResults(){G.running=false;$('hud').hidden=true;
 const mi=G.faults.filter(f=>f.sev==='minor').length,se=G.faults.length-mi,pass=se===0&&mi<=15;
 const grp={};for(const f of G.faults){const g=grp[f.key]||(grp[f.key]={mi:0,se:0});f.sev==='minor'?g.mi++:g.se++}
 const rows=Object.keys(grp).map(k=>`<tr><td>${FN[k][0][LI]}</td><td>${grp[k].mi||''}</td><td>${grp[k].se||''}</td><td><a href="${FN[k][1]}" target="_blank" rel="noopener">${t('theory')}</a></td></tr>`).join('');
 const tm=Math.round(G.time),mm=(tm/60|0)+':'+String(tm%60).padStart(2,'0');
 const fin=G.stage>=6;if(pass&&fin){if(G.mode==='lesson')['0-0','0-1','0-2','1-0','2-0'].forEach(setProg);if(G.mode==='mock')setProg('5-2')}
 const verdict=G.mode==='free'?'':t(pass?'resPass':'resFail');if(verdict){setMood(pass?'smug':'angry',6);speakTxt(verdict)}
 $('resc').innerHTML=`<h2>${G.mode==='free'?t('freeEnd'):t('report')}</h2>`+(G.mode==='free'?'':`<div class="big ${pass?'p':'f'}">${t(pass?'pass':'fail')}</div><div class="rhead"><div class="av" id="avRes"></div><p class="say">${verdict}</p></div>`)+
  `<div class="sum"><div><b>${mi}</b>${t('minors')}</div><div><b>${se}</b>${t('serious')}</div><div><b>${mm}</b>${t('time')}</div></div>`+(G.mode==='free'?'':`<p class="note">${t('passRule')}</p>`)+
  (rows?`<table><thead><tr><th>${t('fault')}</th><th>${t('minS')}</th><th>${t('serS')}</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:`<p>${t('noFaults')}</p>`)+
  `<p class="note">${t('saveNote')}</p><div class="btns"><button class="pr" id="ra">${t('again')}</button><button id="rm">${t('menu')}</button></div>`;
 $('res').hidden=false;$('ra').onclick=startDrive;$('rm').onclick=()=>showMenu()}
function setPause(p){if(!G.running)return;G.paused=p;$('pause').hidden=!p;if(p)try{speechSynthesis.cancel()}catch(e){}}
function mirror(){if(!G.running)return;P.mirrorT=G.time;const w=$('mirwrap');w.classList.add('chk');setTimeout(()=>w.classList.remove('chk'),700);
 if(hint(1)&&G.stage===0&&Math.abs(P.v)<0.5)once('gm','goodMirror')}
function indicator(side){if(!G.running)return;if(side==='L'){if(P.indL)P.lastL=G.time;P.indL=!P.indL;if(P.indR){P.lastR=G.time;P.indR=false}}else{if(P.indR)P.lastR=G.time;P.indR=!P.indR;if(P.indL){P.lastL=G.time;P.indL=false}}}
const leftOn=()=>P.indL||G.time-P.lastL<2;

// intro guide
let inStep=0,inThen=null;
const INTRO=[['i1t','i1b'],['i2t','keys'],['i3t','i3b'],['i4t','i4b']];
function showIntro(then){inStep=0;inThen=then||null;$('intro').hidden=false;drawIntro()}
function drawIntro(){const[a,b]=INTRO[inStep];$('inT').textContent=t(a);$('inB').textContent=(t(b)+(b==='keys'?' '+t('touchNote'):'')).replace('{n}',SET.tutor.name||'Sam');
 $('avIntro').style.display='';speakTxt(t(b==='keys'?'i2b':b).replace('{n}',nm()));
 $('inDots').innerHTML=INTRO.map((_,i)=>`<i class="${i===inStep?'on':''}"></i>`).join('');$('inNext').textContent=inStep===INTRO.length-1?t(inThen?'letsGo':'next'):t('next')}
function closeIntro(){$('intro').hidden=true;try{speechSynthesis.cancel()}catch(e){}talkUntil=0;try{localStorage.setItem('dc_intro','1')}catch(e){}if(inThen)inThen()}
$('inNext').onclick=()=>{if(inStep<INTRO.length-1){inStep++;drawIntro()}else closeIntro()};
$('inSkip').onclick=closeIntro;

// lesson 0 cockpit tour
let hsSel=null;const hsMark=new THREE.Mesh(new THREE.RingGeometry(0.035,0.05,32),new THREE.MeshBasicMaterial({color:0xffd23f,depthTest:false,transparent:true,side:THREE.DoubleSide}));hsMark.renderOrder=10;hsMark.visible=false;car.add(hsMark);
const EYE=new THREE.Vector3(0.38,1.2,0.32);
function openTour(){countMe();setProg('l0');resetDrive();hideUI();$('hud').hidden=true;$('tour').hidden=false;G.tour=true;G.running=false;LOOK.yaw=LOOK.ty=0;LOOK.pitch=LOOK.tp=-0.15;hsSel=null;drawTour()}
function hotList(){return HOT.filter(h=>!h[4]||h[4]===SET.car)}
function drawTour(){$('carCmp').textContent=t(SET.car==='ev'?'evC':'petrolC');
 $('hsList').innerHTML=hotList().map(h=>`<button data-h="${h[0]}" aria-pressed="${hsSel===h[0]}">${h[2][LI]}</button>`).join('');
 const h=hotList().find(h=>h[0]===hsSel);$('hsd').innerHTML=h?`<b>${h[2][LI]}</b>${h[3][LI]}`:'';
 hsMark.visible=!!h;if(h){hsMark.position.set(h[1][0],h[1][1],h[1][2]);const v=new THREE.Vector3(h[1][0],h[1][1],h[1][2]).sub(EYE);LOOK.ty=Math.atan2(-v.x,-v.z);LOOK.tp=Math.atan2(v.y,Math.hypot(v.x,v.z))}}
$('hsList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hsSel=b.dataset.h;drawTour()});
$('tourBack').onclick=()=>showMenu('journey');

// =============== SIMULATION + TUTOR RULES ===============
function onRoad(x,z){for(const r of ROADS)if(x>r.x0-0.4&&x<r.x1+0.4&&z>r.z0-0.4&&z<r.z1+0.4)return true;const d=Math.hypot(x-RC.x,z-RC.z);return d>=RIN&&d<=ROUT+0.3}
function step(dt){
 const thr=K.ArrowUp||K.KeyW||TOUCH.gas,brk=K.ArrowDown||K.KeyS||TOUCH.brake,lf=K.ArrowLeft||K.KeyA||TOUCH.left,rt=K.ArrowRight||K.KeyD||TOUCH.right;
 if(G.endAt){P.v*=Math.max(0,1-3*dt)}else{
  const gr=G.grip||1;if(thr)P.v+=(P.v<0?7:2.8*(1-P.v/31))*dt*(0.5+gr/2);
  if(brk){if(P.v>0.3)P.v-=8*gr*dt;else P.v=Math.max(P.v-2.2*dt,-4)}
  if(!thr&&!brk){const regen=SET.car==='ev'?0.5:0;P.v*=1-0.12*dt;const c=(0.35+regen)*dt;P.v=Math.abs(P.v)<c?0:P.v-Math.sign(P.v)*c}}
 const ms=0.58/(1+Math.abs(P.v)/14),tg=((lf?1:0)-(rt?1:0))*ms;P.steer+=(tg-P.steer)*Math.min(1,dt*6);
 P.yaw+=(P.v/2.6)*Math.tan(P.steer)*dt;
 const [fx,fz]=fwd(P.yaw);P.px=P.x;P.pz=P.z;P.x+=fx*P.v*dt;P.z+=fz*P.v*dt;
 const mph=Math.abs(P.v)*2.237,dr=Math.hypot(P.x-RC.x,P.z-RC.z),d=D();
 for(const a of AI){if(!a.vis)continue;const[ax,az]=fwd(a.yaw),dx=P.x-a.x,dz=P.z-a.z,al=dx*ax+dz*az,lat=dx*az-dz*ax;
  if(Math.abs(al)<4.1&&Math.abs(lat)<1.85&&!G.endAt){P.v=0;a.v=0;fault('awareness','dangerous');say('crash');endDrive();return}}
 if(G.endAt){if(G.time>=G.endAt)showResults();return}
 if(dr<RIN+0.2){if(P.offT===0)fault('control','serious','island');P.offT+=dt;P.v*=1-2*dt}
 else if(!onRoad(P.x,P.z)){if(P.offT===0)fault('control',mph>12?'serious':'minor','kerb');P.offT+=dt;P.v*=1-1.6*dt}
 else P.offT=0;
 if(mph>d.sp2)fault('speed','serious','speed2');
 if(mph>d.sp1){P.overT+=dt;if(P.overT>1.5)fault('speed','minor','speed')}else if(mph<d.sp1-2)P.overT=0;
 let wrong=false;
 if(P.v>2)for(const r of ROADS){if(!r.ax||P.x<r.x0||P.x>r.x1||P.z<r.z0||P.z>r.z1)continue;
  if(r===ROADS[0]&&P.x>-14)continue;if(r===ROADS[1]&&(P.z<-186||(P.z<-84&&P.z>-116)))continue;if(r===ROADS[2]&&P.z>-252)continue;if(r.ax==='x'&&r!==ROADS[0]&&Math.abs(P.x)<30)continue;
  if(r.ax==='z'&&Math.abs(fz)>0.7)wrong=fz<0?P.x>r.c+0.3:P.x<r.c-0.3;
  if(r.ax==='x'&&Math.abs(fx)>0.7)wrong=fx>0?P.z>r.c+0.3:P.z<r.c-0.3}
 if(wrong){P.wsT+=dt;if(P.wsT>d.lane){fault('position','minor','keepLeft');P.wsT=0}}else P.wsT=Math.max(0,P.wsT-dt);
 if(dr>RIN&&dr<ROUT+0.5&&P.v>2){const ph=nphi(P.x,P.z),tx=-Math.sin(ph),tz=Math.cos(ph);if(fx*tx+fz*tz<-0.5){P.wwT+=dt;if(P.wwT>1){fault('signs','serious','wrongWay');P.wwT=0}}else P.wwT=0}
 if(d.slow&&(G.stage===2||G.stage===5||G.stage===-1)&&mph>2&&mph<12&&!(P.z<-84&&P.z>-116)&&dr>40){G.slowT+=dt;if(G.slowT>6){fault('progress','minor','slowNag');G.slowT=0}}else G.slowT=0;
 if(G.mode==='lesson'&&Math.abs(P.v)<0.2&&!(G.stage===1&&P.x>-25)&&!(G.stage===3&&P.z<-185)){P.idleT+=dt;if(P.idleT>d.idle){say('idle');P.idleT=0}}else P.idleT=0;
 if(G.mode==='lesson'&&!G.praised&&G.time-G.lastFault>d.praise&&P.v>3){G.praised=true;say('nice');setMood('smug',3)}
 nag(d,mph,dr,brk,lf,rt);
 route();
}
// unprompted nagging: the coach's personality (timing knobs: DIFF.nag, DIFF.mirror)
function nag(d,mph,dr,brk,lf,rt){
 const sIn=(lf?1:0)-(rt?1:0);if(sIn&&sIn!==P.lastSIn&&P.lastSIn)P.flips.push(G.time);if(sIn)P.lastSIn=sIn;P.flips=P.flips.filter(x=>G.time-x<3);
 if(G.mode==='mock')return;
 if(!G.said.wx&&((G.stage>=1&&G.time>5)||(G.stage===-1&&G.time>4))){G.said.wx=1;const wk=SET.wx==='snow'?'wxSnow':SET.wx==='rain'?'wxRain':SET.wx==='fog'?'wxFog':SET.tod==='night'?'wxNight':null;if(wk){say(wk);return}}
 if(brk&&P.v>9&&G.time-(G.cool.brk||-99)>15){G.cool.brk=G.time;say('nagBrake');react('roll');return}
 const since=(performance.now()-sayT)/1000;if(P.v<2||since<d.nag||G.time<6)return;
 let k=null;
 if(G.time-P.mirrorT>d.mirror)k='nagMirror';
 else if(P.flips.length>=4)k='nagWobble';
 else if(mph>26&&mph<=d.sp1)k='nagLimit';
 else if(mph<14&&dr>40&&!(P.z<-84&&P.z>-116)&&(G.stage===2||G.stage===5||G.stage===-1))k='nagSlow';
 else if(rr()<0.6)k='nagGen';
 if(k){say(k);if(rr()<0.5)react('roll');if(k==='nagMirror')P.mirrorT=G.time-d.mirror+10;if(k==='nagWobble')P.flips=[]}else sayT=performance.now()-d.nag*500}
function route(){
 const L=G.mode==='lesson',X=G.mode==='mock';if(!L&&!X)return;const st=G.stage;
 if(st===0){if(P.v>1){if(G.time-P.mirrorT>15)fault('moveOff','minor','moveOffBad');G.stage=1;setDir(L?'tAheadX':'ahead')}}
 else if(st===1){
  if(P.x>-85&&once('ta')){if(L)say('tAhead');else{say('tAheadX');setDir('tAheadX')}}
  if(hint(2)&&P.x>-55&&G.time-P.mirrorT>10)once('mn1','mirNow');
  if(hint(1)&&P.x>-38&&!P.indL)once('sl','sigLeft');
  if(P.px<=-30&&P.x>-30&&G.time-P.mirrorT>10)fault('mirrors','minor','noMirror');
  if(hint(1)&&P.x>-26&&P.v>6)once('sw','slow');
  if(P.px<=-5&&P.x>-5){
   if(AI.some(a=>a.type==='n'&&a.vis&&a.z>-100&&a.z<-46&&a.v>2))fault('jObs','serious','emerged');
   else if(P.v>4.5)fault('jSpeed','minor','jSpeed');
   if(!leftOn())fault('signalsN','minor','noSig');
   G.stage=2;setDir('ahead')}}
 else if(st===2){
  if(P.z>-92&&P.x>-4){endDrive('wrongExit');return}
  if(P.z<-114){if(!G.t2)G.t2=G.time;if((P.indL||P.indR)&&G.time-G.t2>4)if(once('c2'))fault('signalsC','minor','cancel')}
  if(P.z<-135){G.stage=3;say(L?'rAhead':'rAheadX');setDir('rAheadX')}}
 else if(st===3){
  if(hint(2)&&P.z<-160&&G.time-P.mirrorT>10)once('mn2','mirNow');
  if(P.pz>=-185&&P.z<-185&&G.time-P.mirrorT>10)fault('mirrors','minor','noMirror');
  if(hint(1)&&P.z<-178&&P.v>8)once('rs','rSlow');
  if(P.pz>=-199.5&&P.z<-199.5){
   if(AI.some(a=>a.type==='r'&&a.phi%(2*Math.PI)>0.15&&a.phi%(2*Math.PI)<1.65))fault('jObs','serious','rGive');
   else if(P.v>7)fault('jSpeed','minor','jSpeed');
   if(P.indR)fault('signalsC','minor','wrongSig');
   G.stage=4;G.entryT=G.time}}
 else if(st===4){
  const ph=nphi(P.x,P.z);
  if(hint(1)&&ph>Math.PI+0.25&&ph<1.5*Math.PI&&!P.indL)once('rsg','rSig');
  if(P.z<-237&&Math.abs(P.x)<7){if(!leftOn())fault('signalsN','minor','exitNoSig');G.stage=5;G.t5=G.time;setDir('ahead')}
  else if(P.x<-23||P.x>23||(P.z>-196&&G.time-G.entryT>3))endDrive('wrongExit')}
 else if(st===5){
  if((P.indL||P.indR)&&G.time-G.t5>5)if(once('c5'))fault('signalsC','minor','cancel');
  if(P.z<-318&&once('pu')){say(L?'pull':'pullX');setDir('pullX')}
  if((P.z<-335&&Math.abs(P.v)<0.3)||P.z<-490){G.stage=6;endDrive('done')}}
}
function updAI(dt){
 const obs=[{x:P.x,z:P.z}].concat(AI.filter(a=>a.vis));
 for(const a of AI){
  if(!a.vis){if(a.type==='s'&&Math.hypot(P.x-2,P.z+197)>45&&!AI.some(b=>b!==a&&b.vis&&Math.hypot(b.x-2,b.z+197)<14)){a.vis=true;a.m.visible=true;a.z=-197;a.v=a.vt}else continue}
  const[fx,fz]=fwd(a.yaw||0);let tgt=a.vt;
  for(const o of obs){if(o===a)continue;const dx=o.x-a.x,dz=o.z-a.z,al=dx*fx+dz*fz,lat=Math.abs(dx*fz-dz*fx);if(al>0&&al<12&&lat<2.4)tgt=Math.min(tgt,Math.max(0,(al-5.5)*1.6))}
  if(a.type==='n'&&a.z<-194)tgt=0;
  a.v+=Math.max(-8*dt,Math.min(3*dt,tgt-a.v));
  if(a.type==='r'){a.phi+=a.v/RLANE*dt;a.x=RC.x+RLANE*Math.cos(a.phi);a.z=RC.z+RLANE*Math.sin(a.phi);a.yaw=Math.PI-a.phi}
  else if(a.type==='n'){a.z-=a.v*dt;a.yaw=0;if(a.z<-193&&Math.hypot(P.x+2,P.z+196)>45&&!AI.some(b=>b!==a&&b.type==='n'&&b.z>78)){a.z=92;a.v=a.vt}}
  else{a.z+=a.v*dt;a.yaw=Math.PI;if(a.z>92){a.vis=false;a.m.visible=false}}
  a.m.position.set(a.x,0,a.z);a.m.rotation.y=a.yaw;
  for(const c of a.m.children)if(c.userData.w)c.userData.w.rotation.x-=a.v*dt/0.34;
 }
}

// =============== CAMERA + RENDER ===============
let orbit=0;const tmpV=new THREE.Vector3(),tmpE=new THREE.Vector3();
function updCam(dt){
 car.position.set(P.x,0,P.z);car.rotation.y=P.yaw;for(const w of car.userData.fw)w.rotation.y=P.steer;
 for(const c of car.children)if(c.userData.w)c.userData.w.rotation.x-=P.v*dt/0.34;
 const I=car.userData.I;I.wheel.rotation.z=P.steer*4;
 const now=performance.now();if(I.tutor){const hd=I.tutor.userData.head;const tg=now<talkUntil?-0.95:(Math.sin(now/2300)>0.93?0.35:0);hd.rotation.y+=(tg-hd.rotation.y)*Math.min(1,dt*5)}
 const [fx,fz]=fwd(P.yaw);const inside=G.tour||(G.running&&G.cam===1);
 if(I.tutor&&I.tutor.userData.face&&(G.tour||(G.running&&G.cam>0)))Coach3D.animate(I.tutor.userData.face,now,dt,{talk:now<talkUntil,mood:curMood(),look:now<talkUntil?{x:0,y:0}:null});
 I.driver.visible=!inside;const cabin=inside||(G.running&&G.cam===2);car.userData.body.visible=!cabin;I.bonnet.visible=cabin;
 LOOK.yaw+=(LOOK.ty-LOOK.yaw)*Math.min(1,dt*5);LOOK.pitch+=(LOOK.tp-LOOK.pitch)*Math.min(1,dt*5);
 cam.fov=(inside||(G.running&&G.cam===2))?72:60;
 if(!G.running&&!G.tour){orbit+=dt*0.1;cam.position.set(P.x+Math.sin(orbit)*11,3.2,P.z+Math.cos(orbit)*11);cam.lookAt(P.x,1,P.z)}
 else if(inside){tmpE.copy(EYE);car.localToWorld(tmpE);cam.position.copy(tmpE);const a=P.yaw+LOOK.yaw,p=LOOK.pitch;cam.lookAt(tmpE.x-Math.sin(a)*Math.cos(p),tmpE.y+Math.sin(p),tmpE.z-Math.cos(a)*Math.cos(p))}
 else if(G.cam===2){tmpE.set(-0.3,1.24,-0.7);car.localToWorld(tmpE);cam.position.copy(tmpE);tmpV.set(-0.36,1.22,0.3);car.localToWorld(tmpV);cam.lookAt(tmpV)}
 else{const tx=P.x-fx*8.5,tz=P.z-fz*8.5,k=Math.min(1,dt*4);cam.position.x+=(tx-cam.position.x)*k;cam.position.z+=(tz-cam.position.z)*k;cam.position.y+=(3.4-cam.position.y)*k;cam.lookAt(P.x+fx*6,1.2,P.z+fz*6)}
 cam.updateProjectionMatrix();
 rcam.position.set(P.x-fx*0.3,1.45,P.z-fz*0.3);rcam.lookAt(P.x-fx*30,1.1,P.z-fz*30);
 const sd=sun.userData.dir||new THREE.Vector3(0,1,0);sun.position.set(P.x+sd.x*120,sd.y*120+5,P.z+sd.z*120);sun.target.position.set(P.x,0,P.z);
 sky.position.copy(cam.position);rain.position.set(cam.position.x,0,cam.position.z);
 if(rain.visible){const p=rainG.attributes.position.array;for(let i=0;i<RAIN_N;i++){const o=i*6;p[o+1]-=26*dt;p[o+4]-=26*dt;if(p[o+4]<0){const y=25+rr()*6;p[o+1]=y;p[o+4]=y-0.7}}rainG.attributes.position.needsUpdate=true}
 if(snow.visible){snow.position.set(cam.position.x,0,cam.position.z);const p=snowG.attributes.position.array,tt=now/1000;for(let i=0;i<SNOW_N;i++){const o=i*3;p[o+1]-=(1.6+(i%5)*0.25)*dt;p[o]+=Math.sin(tt*0.9+snowPh[i])*0.5*dt;if(p[o+1]<0){p[o+1]=26+rr()*3;p[o]=(rr()-.5)*70;p[o+2]=(rr()-.5)*70}}snowG.attributes.position.needsUpdate=true}
 if(PL[0].intensity>0){const near=LAMPS.map(v=>[v,(v.x-P.x)**2+(v.z-P.z)**2]).sort((a,b)=>a[1]-b[1]);PL.forEach((l,i)=>{l.position.copy(near[i][0]);l.position.y-=0.3})}
 const blink=(now/380|0)%2===0;
 if(G.running&&(P.indL||P.indR)&&blink!==G.lastBlink&&!G.paused)tick(blink);G.lastBlink=blink;
 car.userData.iL.color.setHex(P.indL&&blink?0xffa516:0x5a3a10);car.userData.iR.color.setHex(P.indR&&blink?0xffa516:0x5a3a10);
 if(hsMark.visible){hsMark.lookAt(cam.position);hsMark.scale.setScalar(1+0.25*Math.sin(now/180))}
}
const mm=$('mm'),mx=mm.getContext('2d');
function drawMap(){const W=mm.width,H=mm.height,s=1.5,X=x=>W/2+(x-P.x)*s,Y=z=>H/2+(z-P.z)*s;
 mx.fillStyle='#4d7a3a';mx.fillRect(0,0,W,H);mx.fillStyle='#2c3136';for(const r of ROADS)mx.fillRect(X(r.x0),Y(r.z0),(r.x1-r.x0)*s,(r.z1-r.z0)*s);
 mx.strokeStyle='#2c3136';mx.lineWidth=(ROUT-RIN)*s;mx.beginPath();mx.arc(X(RC.x),Y(RC.z),(RIN+ROUT)/2*s,0,7);mx.stroke();
 if(G.mode!=='free'){mx.strokeStyle='#ffd23f';mx.lineWidth=5;mx.setLineDash([10,7]);mx.beginPath();ROUTE.forEach((p,i)=>i?mx.lineTo(X(p[0]),Y(p[1])):mx.moveTo(X(p[0]),Y(p[1])));mx.stroke();mx.setLineDash([])}
 mx.fillStyle='#ff6b7d';for(const f of G.faults){mx.beginPath();mx.arc(X(f.x),Y(f.z),5,0,7);mx.fill()}
 mx.fillStyle='#f2f2f2';for(const a of AI)if(a.vis){mx.beginPath();mx.arc(X(a.x),Y(a.z),5,0,7);mx.fill()}
 mx.save();mx.translate(W/2,H/2);mx.rotate(-P.yaw);mx.fillStyle='#4da3ff';mx.strokeStyle='#fff';mx.lineWidth=3;mx.beginPath();mx.moveTo(0,-14);mx.lineTo(10,11);mx.lineTo(-10,11);mx.closePath();mx.fill();mx.stroke();mx.restore()}
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 const mc=$('mir');const w=mc.clientWidth||300,h=mc.clientHeight||84;R2.setSize(w,h,false);rcam.aspect=w/h;rcam.updateProjectionMatrix()}
addEventListener('resize',resize);
let last=performance.now(),fr=0,dashT=0;
function frame(now,dtOverride){const dt=dtOverride??Math.min(0.05,(now-last)/1000);last=now;
 if(G.running&&!G.paused){G.time+=dt;step(dt)}
 updAI(G.paused?0:dt);updCam(dt);R.render(scene,cam);
 if((G.tour||(G.running&&G.cam===1))&&now-dashT>200){dashT=now;drawDash()}
 if(G.running){fr++;if(fr%2===0){car.visible=false;sky.position.copy(rcam.position);R2.render(scene,rcam);sky.position.copy(cam.position);car.visible=true}drawMap();
  $('mph').textContent=Math.round(Math.abs(P.v)*2.237);
  const b=(now/380|0)%2===0;$('bl').className='ind'+(P.indL?' on'+(b?' bl':''):'');$('br').className='ind'+(P.indR?' on'+(b?' bl':''):'');
  if(now-sayT>8000)$('bub').classList.add('dim')}
 renderPortrait(now)}
function loop(now){requestAnimationFrame(loop);frame(now)}

// =============== UI ===============
const OPTS={tod:['day','dusk','night'],wx:['clear','cloudy','rain','fog','snow'],car:['petrol','ev'],diff:['calm','normal','strict'],voice:[true,false],theme:['auto','dark','light'],hair:['short','long','bun','curly','bald'],beard:['none','stubble','beard'],glasses:[true,false]};
const TK=['hair','glasses','beard'];
function getOpt(k){return TK.includes(k)?SET.tutor[k]:SET[k]}
function quip(k){const txt=t(k).replace('{n}',nm());$('setSay').textContent=txt;if(!$('p-settings').hidden)speakTxt(txt)}
const MQ=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):null;
function applyTheme(){const th=SET.theme==='auto'?(MQ&&MQ.matches?'light':'dark'):SET.theme;document.documentElement.dataset.theme=th}
if(MQ){const f=()=>{if(SET.theme==='auto')applyTheme()};MQ.addEventListener?MQ.addEventListener('change',f):MQ.addListener(f)}
function setOpt(k,v){if(TK.includes(k))SET.tutor[k]=v;else SET[k]=v;save();const inSet=!$('p-settings').hidden&&!$('panes').hidden;
 if(k==='tod'||k==='wx'){applyEnv();if(inSet)quip(v==='snow'?'qSnow':'qEnv')}
 if(k==='car'){applyCar();if(G.tour){hsSel=null;drawTour()}}
 if(TK.includes(k)){rebuildTutor();paintAvatars();setMood('smug',2.5);quip(k==='glasses'&&v?'qGlasses':'qLook')}
 if(k==='diff'&&inSet){setMood(v==='strict'?'smug':'grumpy',2.5);quip(v==='calm'?'qCalm':v==='strict'?'qStrict':'qNormal')}
 if(k==='theme'){applyTheme();quip('qTheme')}
 if(k==='voice')$('bv').setAttribute('aria-pressed',SET.voice);drawSettings()}
function drawSettings(){document.querySelectorAll('[data-set]').forEach(el=>{const k=el.dataset.set;el.innerHTML=OPTS[k].map(v=>`<button data-v="${v}" aria-pressed="${getOpt(k)===v}">${t(typeof v==='boolean'?(v?'on':'off'):v)}</button>`).join('')});
 $('diffNote').textContent=t(SET.diff+'D');
 const sw=(id,arr,key)=>{$(id).innerHTML=arr.map((c,i)=>`<button data-i="${i}" aria-pressed="${(SET.tutor[key]||0)===i}" aria-label="${c}" style="background:${c}"></button>`).join('')};
 sw('swSkin',SKIN,'skin');sw('swHair',HAIRC,'hc');sw('swTop',TOPC,'top');sw('swEye',EYEC,'eye');
 $('langs').innerHTML=LNAME.map((n,i)=>`<button data-l="${i}" aria-pressed="${i===LI}">${n}</button>`).join('');
 $('hearBtn').textContent=t('hear').replace('{n}',nm());if(!$('setSay').textContent)$('setSay').textContent=tf('hello').replace('{n}',nm());
 $('trate').value=SET.rate;if(document.activeElement!==$('tname'))$('tname').value=SET.tutor.name}
document.addEventListener('click',e=>{const b=e.target.closest('[data-set] button');if(!b)return;const k=b.parentElement.dataset.set;const v=OPTS[k].find(o=>String(o)===b.dataset.v);setOpt(k,v)});
for(const[id,key]of[['swSkin','skin'],['swHair','hc'],['swTop','top'],['swEye','eye']])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SET.tutor[key]=+b.dataset.i;save();rebuildTutor();paintAvatars();drawSettings();setMood('smug',2.5);quip('qLook')});
let nameT=0;$('tname').addEventListener('input',e=>{SET.tutor.name=e.target.value.slice(0,16);save();paintAvatars();$('hearBtn').textContent=t('hear').replace('{n}',nm());clearTimeout(nameT);nameT=setTimeout(()=>quip('qName'),900)});
$('hearBtn').onclick=()=>{const k=['nagGen','nagMirror','idle','speed','kerb','nagSlow','nagWobble'][Math.floor(Math.random()*7)];quip(k);if(Math.random()<0.6)react('roll')};
$('trate').addEventListener('input',e=>{SET.rate=+e.target.value;save()});
$('langs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;LI=+b.dataset.l;save();applyLang();updateSeo(G.tab);goUrl(G.tab,true)});
function prog(){try{return JSON.parse(localStorage.getItem('dc_prog')||'{}')}catch(e){return{}}}
function setProg(id){const p=prog();p[id]=1;try{localStorage.setItem('dc_prog',JSON.stringify(p))}catch(e){}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function drawJourney(){const p=prog();let total=0,done=0,next=null,curSet=false;
 const stations=[{n:'0',name:t('l0'),sk:[{id:'l0',name:t('l0s'),act:'tour'}]}].concat(JOURNEY.map((L,i)=>({n:String(i+1),name:L[0][LI],sk:L[1].map((s,j)=>({id:i+'-'+j,name:s[0][LI],act:s[1]===2?'mock':s[1]===1?'lesson':''}))})));
 $('jm').innerHTML=stations.map(st=>{let nd=0;const items=st.sk.map(s=>{total++;const d=!!p[s.id];if(d){done++;nd++}if(s.act&&!d&&!next)next=s;
   const btn=s.act?`<button data-act="${s.act}">${t(d?'replay':s.act==='tour'?'open':'practise')}</button>`:`<span class="chip">${t('soon')}</span>`;
   return `<li class="stop ${d?'d':s.act?'a':'s'}"><i class="dotS ${d?'d':s.act?'a':''}"></i><span>${esc(s.name)}</span>${btn}</li>`}).join('');
  const full=nd===st.sk.length,part=nd>0&&!full,cur=!curSet&&next&&st.sk.includes(next);if(cur)curSet=true;
  return `<li class="st ${full?'full':part?'part':''} ${cur?'cur':''}"><div class="node">${full?'✓':st.n}</div><h3><span>${esc(st.name)}</span><span class="cnt">${nd}/${st.sk.length}</span></h3><ul class="stops">${items}</ul></li>`}).join('');
 const pc=Math.round(done/total*100);
 $('jsum').innerHTML=`<h2>${t('jTitle')}</h2><div class="pwrap"><svg class="pcar" style="left:${Math.max(6,pc)}%" viewBox="-38 -42 76 52" aria-hidden="true"><g class="car"><rect x="-34" y="-20" width="68" height="20" rx="7" fill="#e9b824"/><path d="M-20 -20 L-12 -34 H14 L24 -20 Z" fill="#e9b824"/><path d="M-15 -21 L-9 -31 H0 V-21 Z M4 -21 V-31 H12 L19 -21 Z" fill="#cfe6f7"/><rect x="30" y="-15" width="5" height="5" rx="1" fill="#fff6c8"/><rect x="-35" y="-14" width="4" height="4" rx="1" fill="#e2473b"/><g class="wh" transform="translate(-19 1)"><circle r="8" fill="#1b1b1e"/><circle r="3.5" fill="#bbb"/><rect x="-1" y="-7" width="2" height="5" fill="#777"/></g><g class="wh" transform="translate(19 1)"><circle r="8" fill="#1b1b1e"/><circle r="3.5" fill="#bbb"/><rect x="-1" y="-7" width="2" height="5" fill="#777"/></g><rect x="-6" y="-40" width="14" height="7" rx="2" fill="#fff"/><path d="M-3 -38 v3 h4" stroke="#d7263d" stroke-width="1.6" fill="none"/></g></svg><span class="pflag" aria-hidden="true">🏁</span><div class="pbar"><i style="width:${pc}%"></i></div></div><p class="pct"><b>${pc}%</b>${t('jProg').replace('{d}',done).replace('{n}',total)}</p>`+
  (next?`<div class="next"><small>${t('jNext')}</small><b>${esc(next.name)}</b><button class="go" data-act="${next.act}">${t('jGo')}</button></div>`:`<div class="next"><b>${t('jAll')}</b></div>`)+
  `<div class="legend"><span><i class="dotS d"></i>${t('stDone')}</span><span><i class="dotS a"></i>${t('stAvail')}</span><span><i class="dotS"></i>${t('soon')}</span></div><p class="note">${t('jHow')}</p>`}
function jClick(e){const b=e.target.closest('button[data-act]');if(!b)return;const a=b.dataset.act;if(a==='tour')openTour();else{G.mode=a;applyMode();go()}}
$('jm').addEventListener('click',jClick);$('jsum').addEventListener('click',jClick);
function applyLang(){document.documentElement.lang=['en','vi','fr','de'][LI];$('langSel').value=String(LI);$('setSay').textContent='';$('top').querySelector('.gear').setAttribute('aria-label',t('tabSet'));$('top').querySelector('.gear').title=t('tabSet');
 document.querySelectorAll('[data-k]').forEach(e=>{const k=e.dataset.k;if(S[k])e.textContent=t(k)});
 drawJourney();drawSettings();paintAvatars();if(G.dirK)setDir(G.dirK);if(G.tour)drawTour();if(G.tab==='about')drawPlayers()}
function applyMode(){document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===G.mode))}
// =============== ROUTES + SEO ===============
// Every page has its own URL per language: /en/, /vi/journey/, /fr/settings/, /de/about/, /en/privacy/ …
const LCODE=['en','vi','fr','de'],SLUG={drive:'',journey:'journey',settings:'settings',about:'about',privacy:'privacy'},SEOK={drive:'home',journey:'journey',settings:'settings',about:'about',privacy:'privacy'};
const ROOT=new URL(document.documentElement.dataset.root||'./',location.href);
const EXPL=/index\.html$/.test(location.pathname);
const pageUrl=(tab,li)=>new URL(LCODE[li]+'/'+(SLUG[tab]?SLUG[tab]+'/':'')+(EXPL?'index.html':''),ROOT).href;
function goUrl(tab,replace){if(location.protocol==='file:')return;try{const u=pageUrl(tab,LI);if(u!==location.href)history[replace?'replaceState':'pushState']({tab},'',u)}catch(e){}}
function updateSeo(tab){const m=DC.SEO&&DC.SEO[SEOK[tab]];if(!m)return;document.title=m.t[LI];const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',m.d[LI])}
function setTab(tab,noPush){G.tab=tab;document.querySelectorAll('#top [data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
 for(const p of['drive','journey','settings','about','privacy'])$('p-'+p).hidden=p!==tab;$('panes').className=tab==='drive'?'':(tab==='about'||tab==='privacy')?'solid flat':'solid';if(tab==='journey')drawJourney();if(tab==='about')showPlayers();$('panes').scrollTop=0;
 updateSeo(tab);if(!noPush)goUrl(tab)}
addEventListener('popstate',e=>{const tb=e.state&&e.state.tab;if(tb&&SLUG[tb]!==undefined){if(G.running||G.tour)showMenu(tb);setTab(tb,true)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-nav-tab]');if(b)showMenu(b.dataset.navTab)});
document.addEventListener('click',e=>{const a=e.target.closest('a[data-nav]');if(!a)return;e.preventDefault();showMenu(a.dataset.nav)});
$('logo').addEventListener('click',e=>{e.preventDefault();showMenu('drive')});
$('top').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b){if(G.running||G.tour)showMenu(b.dataset.tab);else setTab(b.dataset.tab)}});
$('langSel').addEventListener('change',e=>{LI=+e.target.value;save();applyLang();updateSeo(G.tab);goUrl(G.tab,true)});
$('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;G.mode=b.dataset.m;applyMode()});
// =============== PLAYER COUNT (About page banner) ===============
// Each browser is counted once, the first time it starts a drive or Lesson 0. With no players yet, or no connection, the banner shows an invitation (plInvite) instead of a number.
const PLAYER_GOAL=1000; // the banner shows the road to this number, then the plain count. plInvite names it too: reword that line once it is reached
const PLAYERS_API=new URL('api/players',ROOT).href,PLAYED={n:0,raf:0,wait:false};
async function countMe(){if(PLAYED.wait)return;PLAYED.wait=true;
 try{if(localStorage.getItem('dc_counted'))return;
  let id=localStorage.getItem('dc_player');if(!id){id=crypto.randomUUID();localStorage.setItem('dc_player',id)}
  const r=await fetch(PLAYERS_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id})});
  if(r.ok){localStorage.setItem('dc_counted','1');PLAYED.n=(await r.json()).count}
 }catch(e){}finally{PLAYED.wait=false}}
async function showPlayers(){drawPlayers();try{const r=await fetch(PLAYERS_API);if(!r.ok)return;const n=(await r.json()).count;if(n>PLAYED.n){PLAYED.n=n;if(G.tab==='about')drawPlayers()}}catch(e){}}
function drawPlayers(){const n=PLAYED.n,box=$('played');cancelAnimationFrame(PLAYED.raf);if(!$('conf').firstChild)drawConfetti();
 $('plNum').hidden=!n;$('plLabel').classList.toggle('inv',!n);if(!n){$('plBar').hidden=true;$('plLabel').textContent=t('plInvite');box.setAttribute('aria-label',`${t('plInvite')}. ${t('plThanks')}`);return}
 const fmt=v=>v.toLocaleString(document.documentElement.lang),road=n<PLAYER_GOAL,label=road?t('plGoal').replace('{g}',fmt(PLAYER_GOAL)):t('plMany');$('plBar').hidden=!road;$('plFill').style.width=Math.max(2,n/PLAYER_GOAL*100)+'%';$('plLabel').textContent=label;box.setAttribute('aria-label',`${fmt(n)} ${label}. ${t('plThanks')}`);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){$('plNum').textContent=fmt(n);return}
 const t0=performance.now(),tick=now=>{const k=Math.min(1,Math.max(0,(now-t0)/1600));$('plNum').textContent=fmt(Math.round(n*(1-(1-k)**3)));if(k<1)PLAYED.raf=requestAnimationFrame(tick)};tick(t0)}
function drawConfetti(){const col=['#ff5a4e','#f6c300','#2fbf6f','#2b6fdc','#7a4fd3'],R=Math.random;
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 $('conf').innerHTML=Array.from({length:26},(_,i)=>{const w=6+R()*5,d=4+R()*4;return `<i style="left:${(i+R())/26*100}%;width:${w}px;height:${w*1.6}px;background:${col[i%5]};animation-duration:${d}s;animation-delay:${-R()*d}s${still?`;top:${R()*100}%;opacity:.35;transform:rotate(${R()*360}deg)`:''}"></i>`}).join('')+
  [['🎉',4,12,26],['✨',18,54,18,1],['🚗',84,10,26],['⭐',90,50,18,1],['🎊',76,68,20,1]].map(([c,x,y,s,w],i)=>`<b${w?' class="wide"':''} style="left:${x}%;top:${y}%;font-size:${s}px;animation-delay:${i*.26}s">${c}</b>`).join('')}
function go(){let seen=false;try{seen=!!localStorage.getItem('dc_intro')}catch(e){}if(seen)startDrive();else{hideUI();showIntro(startDrive)}}
$('go').onclick=go;$('guideBtn').onclick=()=>showIntro(null);
$('pr').onclick=()=>setPause(false);$('pm').onclick=()=>showMenu();
$('bp').onclick=()=>setPause(true);$('bc').onclick=()=>{G.cam=(G.cam+1)%3;LOOK.ty=0;LOOK.tp=-0.05};
$('bv').onclick=()=>{SET.voice=!SET.voice;save();$('bv').setAttribute('aria-pressed',SET.voice);if(!SET.voice)try{speechSynthesis.cancel()}catch(e){}};
$('bm').onclick=mirror;$('bl').onclick=()=>indicator('L');$('br').onclick=()=>indicator('R');
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(/^Arrow/.test(e.code))e.preventDefault();K[e.code]=true;if(e.repeat)return;
 if(e.code==='KeyQ')indicator('L');else if(e.code==='KeyE')indicator('R');else if(e.code==='KeyM')mirror();else if(e.code==='KeyC'&&G.running){G.cam=(G.cam+1)%3;LOOK.ty=0;LOOK.tp=-0.05}else if(e.code==='KeyP'||e.code==='Escape')setPause(!G.paused)});
addEventListener('keyup',e=>{K[e.code]=false});
addEventListener('blur',()=>{for(const k in K)K[k]=false});
document.querySelectorAll('#touch button').forEach(b=>{const c=b.dataset.ctl;
 b.addEventListener('pointerdown',e=>{e.preventDefault();TOUCH[c]=true;b.classList.add('act');try{b.setPointerCapture(e.pointerId)}catch(_){}});
 for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{TOUCH[c]=false;b.classList.remove('act')})});
let drag=null;
$('c').addEventListener('pointerdown',e=>{if(G.tour||(G.running&&G.cam===1))drag={x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!drag)return;LOOK.ty+=(e.clientX-drag.x)*0.005;LOOK.tp=Math.max(-1.2,Math.min(0.8,LOOK.tp+(e.clientY-drag.y)*0.004));drag={x:e.clientX,y:e.clientY}});
addEventListener('pointerup',()=>{drag=null});

function save(){try{localStorage.setItem('dc_set',JSON.stringify(SET));localStorage.setItem('dc_lang',LI)}catch(e){}}
function boot(d){d=d||{};try{const s=JSON.parse(localStorage.getItem('dc_set')||'null');if(s){Object.assign(SET,s);SET.tutor=Object.assign({name:'Sam',skin:1,hair:'short',hc:0,top:0,glasses:true,eye:0,beard:'none'},s.tutor)}const l=localStorage.getItem('dc_lang');if(l!==null)LI=+l}catch(_){}
 const hl=document.documentElement.dataset.lang;if(hl&&LCODE.includes(hl))LI=LCODE.indexOf(hl);
 const PG={home:'drive',journey:'journey',settings:'settings',about:'about',privacy:'privacy'}[document.documentElement.dataset.page]||'drive';
 if(d.SET){Object.assign(SET,d.SET)}if(typeof d.LI==='number')LI=d.LI;if(d.mode)G.mode=d.mode;
 if(DC.APP_URL)$('selfLink').href=DC.APP_URL;
 SET.tutor=Object.assign({name:'Sam',skin:1,hair:'short',hc:0,top:0,glasses:true,eye:0,beard:'none'},SET.tutor);applyTheme();
 try{PORT=Coach3D.Portrait()}catch(e){PORT=null}
 if(DC.FEEDBACK_URL){$('fbLink').href=DC.FEEDBACK_URL;$('fbLink').hidden=false}
 $('bv').setAttribute('aria-pressed',SET.voice);rebuildTutor();applyCar();applyEnv();applyLang();applyMode();setTab(d.tab||PG,true);try{history.replaceState({tab:G.tab},'',location.href)}catch(e){}resize();
 if(Object.keys(prog()).length)countMe(); // played before the counter existed
 talkUntil=performance.now()+2200;
 if(!window.__noLoop)requestAnimationFrame(loop)}
window.__dc={P,G,AI,SET,setOpt,openTour,startDrive,frame,setTab,scene,R,say,setProg,prog,showResults,get PORT(){return PORT}};
window.claude?.hot?.snapshot?.(()=>({LI,mode:G.mode,SET,tab:G.tab}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
}
