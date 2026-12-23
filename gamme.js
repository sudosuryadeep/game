const T=THREE,$=id=>document.getElementById(id);
const scene=new T.Scene();scene.background=new T.Color(0x8ec9ee);
const cam=new T.PerspectiveCamera(65,1,.3,4000),ren=new T.WebGLRenderer({antialias:true});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));ren.outputEncoding=T.sRGBEncoding;document.body.prepend(ren.domElement);
const resize=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize=resize;resize();
scene.add(new T.HemisphereLight(0xffffff,0x778899,1.6));const sun=new T.DirectionalLight(0xffffff,1.5);sun.position.set(40,80,30);scene.add(sun);
async function load(name){let buf;
 if(window.ASSETS)buf=Uint8Array.from(atob(ASSETS[name]),c=>c.charCodeAt(0)).buffer;
 else{const r=await fetch('assets/'+name+'.glb');if(!r.ok)throw Error(name+'.glb nahi mila');buf=await r.arrayBuffer()}
 return new Promise((ok,no)=>new T.GLTFLoader().parse(buf,'',g=>ok(g.scene),no))}
function fit(o,len){const g=new T.Group(),i=new T.Group();i.add(o);let b=new T.Box3().setFromObject(i),s=b.getSize(new T.Vector3());if(s.x>s.z)o.rotation.y+=Math.PI/2;i.scale.setScalar(len/Math.max(s.x,s.z));b.setFromObject(i);const c=b.getCenter(new T.Vector3());i.position.set(-c.x,-b.min.y,-c.z);g.add(i);return g}
// circuit
const city=new T.Group(),RX=70,RZ=45,HW=9;scene.add(city);
function flat(geo,color,y){const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:2}));m.rotation.x=-Math.PI/2;m.position.y=y;city.add(m);return m}
flat(new T.PlaneGeometry(700,700),0x3c8a3c,-.1);flat(new T.RingGeometry(1-HW/RX,1+HW/RX,140),0x33353a,0).scale.set(RX,RZ,1);
for(let i=0;i<72;i++){const a=i/72*6.283;for(const k of[-1,1]){const m=new T.Mesh(new T.BoxGeometry(1,.7,2.5),new T.MeshLambertMaterial({color:i%2?0xdd2222:0xffffff}));m.position.set((RX+k*(HW+1))*Math.cos(a),.3,(RZ+k*(HW+1)*RZ/RX)*Math.sin(a));m.rotation.y=Math.atan2(-RX*Math.sin(a),RZ*Math.cos(a));city.add(m)}}
// input
const key={gas:0,brake:0,nos:0};let steer=0,drag=false,keys={};
for(const id in key){const e=$(id);e.onpointerdown=ev=>{e.setPointerCapture(ev.pointerId);key[id]=1};e.onpointerup=e.onpointercancel=()=>key[id]=0}
const wh=$('wheel'),turn=ev=>{if(!drag)return;const r=wh.getBoundingClientRect();steer=Math.max(-1,Math.min(1,(ev.clientX-r.left-r.width/2)/55))};
wh.onpointerdown=e=>{wh.setPointerCapture(e.pointerId);drag=true;turn(e)};wh.onpointermove=turn;wh.onpointerup=wh.onpointercancel=()=>{drag=false;steer=0};
onkeydown=e=>keys[e.key]=1;onkeyup=e=>keys[e.key]=0;oncontextmenu=e=>e.preventDefault();
// sound
let ac,osc,gain,mute=false;
function audio(){if(ac)return ac.resume();ac=new AudioContext();osc=ac.createOscillator();gain=ac.createGain();osc.type='sawtooth';gain.gain.value=0;osc.connect(gain).connect(ac.destination);osc.start()}
// game
let cars=[],pick=0,snow,road,me,bots=[],map=0,paused=true,x,y,z,h,v,nos,time,lap,best,half,prev,wait,view=0,pts=[],spawn;
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const ground=(px,pz)=>{ray.set(new T.Vector3(px,500,pz),down);const hit=ray.intersectObject(road,true)[0];return hit?hit.point.y:null};
function setupSnow(s){snow=new T.Group();s.scale.setScalar(3);snow.add(s);scene.add(snow);
 s.traverse(o=>{if(/^MIST/.test(o.name))o.visible=false;if(!road&&/^SNOWY_ROAD/.test(o.name))road=o});
 if(!road)throw Error('Road mesh nahi mili');
 snow.updateMatrixWorld(true);const c=new T.Box3().setFromObject(road).getCenter(new T.Vector3());snow.position.sub(c);snow.updateMatrixWorld(true);
 road.traverse(m=>{if(!m.isMesh)return;m.material.side=2;const p=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:p.count;
  for(let i=0;i<n;i+=3){const q=new T.Vector3();for(let k=0;k<3;k++)q.add(new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+k):i+k));pts.push(q.divideScalar(3).applyMatrix4(m.matrixWorld))}});
 const first=pts.reduce((a,b)=>b.x<a.x?b:a),avg=(o,r)=>{const l=pts.filter(p=>Math.hypot(p.x-o.x,p.z-o.z)<r);return l.reduce((a,p)=>a.add(p),new T.Vector3()).divideScalar(l.length)};
 const st=avg(first,14),ahead=avg(st,40);spawn={x:st.x,z:st.z,h:Math.atan2(ahead.x-st.x,ahead.z-st.z)};
 if(ground(st.x,st.z)===null){spawn.x=first.x;spawn.z=first.z}}
function reset(){if(map){x=spawn.x;z=spawn.z;h=spawn.h;y=ground(x,z)||0}else{x=RX;y=0;z=2;h=0}
 v=0;nos=1;time=0;lap=1;best=0;half=false;prev=0;wait=3;bots.forEach((b,i)=>{b.a=.15+i*.12;b.g.visible=!map})}
$('car').onclick=()=>{pick=1-pick;$('car').textContent=pick?'Hover Car':'Wyvern'};
document.querySelectorAll('.go').forEach(b=>b.onclick=()=>{if(!snow)return;audio();map=+b.dataset.m;city.visible=!map;snow.visible=!!map;cars.forEach((c,i)=>c.visible=i==pick);reset();paused=false;$('menu').style.display='none'});
$('pause').onclick=()=>{paused=true;$('menu').style.display='flex'};$('cam').onclick=()=>view=(view+1)%3;
$('snd').onclick=()=>{mute=!mute;$('snd').textContent=mute?'🔇':'🔊'};
const mc=$('map').getContext('2d');
function minimap(){mc.clearRect(0,0,120,120);const dot=(px,pz,c,s)=>{mc.fillStyle=c;mc.fillRect(60+px*(map?.55:.68)-s/2,60+pz*(map?.55:.68)-s/2,s,s)};
 if(map)pts.forEach((p,i)=>i%3||dot(p.x,p.z,'#ccc',2));else for(let a=0;a<6.28;a+=.1)dot(RX*Math.cos(a),RZ*Math.sin(a),'#ccc',3);
 bots.forEach(b=>b.g.visible&&dot(b.g.position.x,b.g.position.z,'#f55',5));dot(x,z,'#3df',7)}
Promise.all(['player_car','hover_car','city_track','snow_road'].map(load)).then(([a,b,trk,s])=>{
 me=new T.Group();scene.add(me);cars=[fit(a,4.5),fit(b,5)];cars.forEach(c=>me.add(c));
 bots=[.36,.4,.33].map((sp,i)=>{const g=fit(a.clone(true),4.5);scene.add(g);return{g,sp,off:[-5,0,5][i],a:0}});
 const d=fit(trk,48);city.add(d);setupSnow(s);city.visible=true;snow.visible=false;x=RX;y=z=h=0;reset();$('st').textContent='Map chuniye';loop(performance.now())
}).catch(e=>$('st').textContent='Error: '+e.message);
let last=0;
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000||0,.05);last=now;
 if(!paused&&wait>0)wait-=dt;const run=!paused&&wait<=0;$('count').textContent=!paused&&wait>0?Math.ceil(wait):'';
 const st=keys.ArrowLeft?-1:keys.ArrowRight?1:steer;wh.style.transform=`rotate(${st*100}deg)`;
 if(run){time+=dt;const boost=key.nos&&nos>0;nos=Math.max(0,Math.min(1,nos+(boost?-.35:.07)*dt));
  v+=((key.gas||keys.ArrowUp?24:0)-(key.brake||keys.ArrowDown?32:0)+(boost?30:0))*dt-v*.5*dt;v=Math.max(-10,Math.min(v,boost?55:42));
  h-=st*1.9*dt*Math.max(-1,Math.min(v/10,1));
  const nx=x+Math.sin(h)*v*dt,nz=z+Math.cos(h)*v*dt;
  if(map){const g=ground(nx,nz);if(g===null){v*=-.25}else{x=nx;z=nz;y=g}}
  else{x=nx;z=nz;const r=Math.hypot(x/RX,z/RZ),lim=Math.max(1-HW/RX,Math.min(r,1+HW/RX));if(lim!==r){x*=lim/r;z*=lim/r;v*=.9}
   const a=Math.atan2(z/RZ,x/RX);if(Math.abs(a)>2.5)half=true;if(half&&prev<0&&a>=0&&Math.abs(a)<1){best=best?Math.min(best,time):time;time=0;lap++;half=false}prev=a;
   for(const b of bots){b.a+=b.sp*dt;const d=Math.hypot(x-b.g.position.x,z-b.g.position.z);if(d<3&&d>0){x+=(x-b.g.position.x)/d*(3-d);z+=(z-b.g.position.z)/d*(3-d);v*=.93}}}}
 if(!me)return;
 bots.forEach(b=>{b.g.position.set((RX+b.off)*Math.cos(b.a),0,(RZ+b.off)*Math.sin(b.a));b.g.rotation.y=Math.atan2(-RX*Math.sin(b.a),RZ*Math.cos(b.a))});
 me.position.set(x,y+(pick?.4+Math.sin(now/200)*.08:0),z);me.rotation.y=h;
 const [back,up]=[[11,5],[18,10],[.1,2.2]][view];cam.position.lerp(new T.Vector3(x-Math.sin(h)*back,y+up,z-Math.cos(h)*back),view==2?1:1-Math.pow(.002,dt));
 cam.lookAt(x+Math.sin(h)*6,y+1.5,z+Math.cos(h)*6);
 if(ac){osc.frequency.value=50+Math.abs(v)*5;gain.gain.value=run&&!mute?.04:0}
 $('kmh').textContent=Math.round(Math.abs(v)*5);$('nbar').style.width=nos*100+'%';
 $('info').textContent=map?'Time '+time.toFixed(1):'Lap '+lap+' · '+time.toFixed(1)+(best?' · Best '+best.toFixed(1):'');
 minimap();ren.render(scene,cam)}
