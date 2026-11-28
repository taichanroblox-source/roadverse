import '@babylonjs/loaders/glTF';
import {Engine,Scene,Vector3,Color3,Color4,MeshBuilder,StandardMaterial,HemisphericLight,DirectionalLight,ShadowGenerator,FreeCamera,PBRMaterial,DynamicTexture,DefaultRenderingPipeline,TransformNode,Mesh,CubeTexture,VertexBuffer,VertexData,SceneLoader,ReflectionProbe} from '@babylonjs/core';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const engine=new Engine(canvas,true);
const scene=new Scene(engine);scene.clearColor=new Color4(.76,.79,.81,1);
const camera=new FreeCamera('camera',new Vector3(0,5,-10),scene);camera.minZ=.1;camera.maxZ=1500;scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.0018;scene.fogColor=new Color3(.76,.79,.81);const pipeline=new DefaultRenderingPipeline('cinema',true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.bloomEnabled=true;pipeline.bloomWeight=.12;pipeline.bloomThreshold=.85;
new HemisphericLight('sky',new Vector3(0,1,0),scene).intensity=.8;
const sun=new DirectionalLight('sun',new Vector3(-.5,-1,.4),scene);sun.position=new Vector3(40,80,-40);sun.intensity=2.0;sun.diffuse=new Color3(1,.88,.72);
const shadows=new ShadowGenerator(2048,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=24;shadows.bias=.0005;
function mat(n:string,r:number,g:number,b:number){const m=new StandardMaterial(n,scene);m.diffuseColor=new Color3(r,g,b);return m;}
const grass=mat('grass',.25,.43,.22), asphalt=mat('asphalt',.12,.13,.15), white=mat('mark',.95,.95,.9), paint=mat('paint',.16,.32,.58), glass=mat('glass',.12,.18,.23), rubber=mat('rubber',.04,.04,.04);
function box(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial|PBRMaterial){const b=MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=m;b.receiveShadows=true;return b;}
function texture(name:string,base:string,grain:number){const t=new DynamicTexture(name,512,scene,false);const c=t.getContext();c.fillStyle=base;c.fillRect(0,0,512,512);let seed=17;for(let i=0;i<18000;i++){seed=(seed*16807)%2147483647;const x=seed%512;seed=(seed*16807)%2147483647;const y=seed%512;c.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(0,0,0,.15)';c.fillRect(x,y,grain,grain);}t.update();return t;}
asphalt.diffuseTexture=texture('road grain','#34363a',2);asphalt.diffuseTexture.uScale=4;asphalt.diffuseTexture.vScale=180;
grass.diffuseTexture=texture('grass grain','#526b38',3);grass.diffuseTexture.uScale=100;grass.diffuseTexture.vScale=100;
const metal=new PBRMaterial('metallic blue',scene);metal.albedoColor=new Color3(.29,.33,.37);metal.metallic=.35;metal.roughness=.25;
const trim=mat('trim',.06,.07,.08),lamp=mat('lamp',.95,.95,.82),tail=mat('tail',.65,.025,.02);lamp.emissiveColor=new Color3(.35,.35,.25);tail.emissiveColor=new Color3(.3,.01,.01);
box('terrain',1000,.2,1000,0,-.12,0,grass);box('road',12,.04,900,0,0,0,asphalt);
for(let z=-440;z<450;z+=12)box('stripe',.13,.01,5,0,.026,z,white);
function rounded(n:string,w:number,h:number,d:number){const m=MeshBuilder.CreateSphere(n,{diameter:2,segments:32,updatable:true},scene);const p=m.getVerticesData(VertexBuffer.PositionKind)!;for(let i=0;i<p.length;i+=3){for(let j=0;j<3;j++){const v=p[i+j];p[i+j]=Math.sign(v)*Math.pow(Math.abs(v),.38)*[w/2,h/2,d/2][j];}}m.updateVerticesData(VertexBuffer.PositionKind,p);const normals:number[]=[];VertexData.ComputeNormals(p,m.getIndices()!,normals);m.updateVerticesData(VertexBuffer.NormalKind,normals);m.refreshBoundingInfo();return m;}
const car=rounded('body',1.9,.65,4.3);car.position.set(2.8,.75,0);car.material=metal;car.receiveShadows=true;
const shell=MeshBuilder.CreateGround('damage panel',{width:1.9,height:4.3,subdivisions:24,updatable:true},scene);shell.parent=car;shell.position.y=.335;shell.material=metal;
const original=Array.from(shell.getVerticesData(VertexBuffer.PositionKind)!);
let damage=0;function dent(localX:number,localZ:number){const p=shell.getVerticesData(VertexBuffer.PositionKind)!;for(let i=0;i<p.length;i+=3){const d=Math.hypot(original[i]-localX,original[i+2]-localZ);p[i+1]=Math.max(-.18,p[i+1]-.045*Math.exp(-d*d*7));}shell.updateVerticesData(VertexBuffer.PositionKind,p);const normals:number[]=[];VertexData.ComputeNormals(p,shell.getIndices()!,normals);shell.updateVerticesData(VertexBuffer.NormalKind,normals);damage=Math.min(100,damage+5);}
const obstacles:{x:number,z:number,w:number,d:number}[]=[];shadows.addShadowCaster(car);
const cabin=rounded('cabin',1.68,.78,2.65);cabin.position.set(0,.48,-.35);cabin.material=glass;glass.specularColor=new Color3(.65,.65,.65);cabin.parent=car;shadows.addShadowCaster(cabin);
const wheels:any[]=[];
for(const x of [-.95,.95])for(const z of [-1.35,1.35]){const wheel=MeshBuilder.CreateCylinder('wheel',{diameter:.72,height:.28,tessellation:24},scene);wheel.rotation.z=Math.PI/2;wheel.parent=car;wheel.position.set(x,-.35,z);wheel.material=rubber;shadows.addShadowCaster(wheel);wheels.push(wheel);}
for(const z of [-2.17,2.17])for(const x of [-.65,.65]){const light=box('light',.48,.16,.07,x,.03,z,z>0?lamp:tail);light.parent=car;}
for(const z of [-2.18,2.18]){const bumper=box('bumper',1.8,.18,.15,0,-.22,z,trim);bumper.parent=car;}
const roof=rounded('roof',1.52,.12,1.85);roof.position.set(0,.85,-.45);roof.material=metal;roof.parent=car;
const alloy=mat('alloy',.55,.57,.59);alloy.specularColor=new Color3(.8,.8,.8);
for(const wheel of wheels){const hub=MeshBuilder.CreateCylinder('hub',{diameter:.48,height:.29,tessellation:32},scene);hub.parent=wheel;hub.material=alloy;for(let i=0;i<8;i++){const a=i*Math.PI/4;const spoke=box('spoke',.045,.035,.19,Math.sin(a)*.12,.15,Math.cos(a)*.12,trim);spoke.parent=hub;spoke.rotation.y=a;}}
for(const side of [-1,1]){const mirror=rounded('mirror',.25,.16,.32);mirror.parent=car;mirror.position.set(side*.99,.44,.65);mirror.material=metal;for(const z of [-.75,.25]){const handle=box('door handle',.035,.045,.22,side*.94,.19,z,trim);handle.parent=car;}}
const bark=mat('bark',.26,.16,.08),leaf=mat('leaf',.13,.32,.11),concrete=mat('concrete',.52,.53,.51);
let rng=123;function random(){rng=(rng*16807)%2147483647;return rng/2147483647;}
const trunk=MeshBuilder.CreateCylinder('tree trunk',{height:3,diameter:.35,tessellation:7},scene);trunk.material=bark;trunk.isVisible=false;
const crown=MeshBuilder.CreateSphere('tree crown',{diameter:4,segments:8},scene);crown.material=leaf;crown.isVisible=false;
for(let i=0;i<240;i++){const x=(random()>.5?1:-1)*(16+random()*400),z=random()*850-425;const a=trunk.createInstance('trunk'+i),b=crown.createInstance('crown'+i);a.position.set(x,1.5,z);b.position.set(x,4,z);b.scaling.set(1,1.3,1);a.isVisible=true;b.isVisible=true;}
for(let z=-420;z<420;z+=40){for(const side of [-1,1]){const pole=box('pole',.15,6,.15,side*8,3,z,trim);const arm=box('street lamp',1.5,.12,.25,side*7.4,6,z,lamp);}}
for(const side of [-1,1])box('road edge',.12,.012,900,side*5.7,.027,0,white);
for(let i=0;i<35;i++){const x=(random()>.5?1:-1)*(35+random()*100),z=200+random()*210,h=5+random()*25;const w=10+random()*10;box('building',w,h,12,x,h/2,z,concrete);obstacles.push({x,z,w,d:12});}
const pavement=mat('pavement',.48,.47,.43),siding=mat('siding',.67,.58,.35),roofMat=mat('roof shingles',.19,.18,.17),windowMat=mat('house glass',.19,.25,.28);
const sidingTex=new DynamicTexture('siding texture',256,scene,false);const sc=sidingTex.getContext();sc.fillStyle='#c6b58c';sc.fillRect(0,0,256,256);for(let y=0;y<256;y+=12){sc.fillStyle='#85775e';sc.fillRect(0,y,256,2);}sidingTex.update();siding.diffuseTexture=sidingTex;
for(const side of [-1,1]){box('sidewalk',2,.15,900,side*7,.06,0,pavement);box('curb',.2,.2,900,side*6.05,.08,0,pavement);for(let z=-180;z<=160;z+=32){const x=side*19;const house=box('house',10,5,12,x,2.5,z,siding);shadows.addShadowCaster(house);obstacles.push({x,z,w:10,d:12});for(const slope of [-1,1]){const roof=box('roof',6,.2,13,x+slope*2.6,6,z,roofMat);roof.rotation.z=-slope*.38;shadows.addShadowCaster(roof);}for(const dz of [-4,0,4]){const frame=box('window frame',.14,1.5,1.65,x-side*5.04,3,z+dz,white);box('window',.16,1.25,1.4,x-side*5.12,3,z+dz,windowMat);}box('driveway',9,.035,3,side*11,.02,z,pavement);}}
// Public-domain Khronos ToyCar, Guido Odendahl and Eric Chadwick (CC0).
scene.environmentTexture=CubeTexture.CreateFromPrefilteredData('https://playground.babylonjs.com/textures/environment.env',scene);
scene.environmentIntensity=.85;
const probe=new ReflectionProbe('local scenery',128,scene);
probe.refreshRate=30;
probe.renderList=scene.meshes.filter(m=>m!==car&&!m.isDescendantOf(car)&&m.isVisible);
probe.attachToMesh(car);
metal.reflectionTexture=probe.cubeTexture;
metal.clearCoat.isEnabled=true;
metal.clearCoat.intensity=.8;
const originalVisuals=[car,...car.getChildMeshes()];let externalVisuals:any[]=[];
const modelStatus=document.createElement('div');modelStatus.style.cssText='position:fixed;top:12px;right:12px;background:#111d;color:white;padding:10px;font:13px sans-serif;z-index:9999';modelStatus.textContent='RV sedan-fix-2 | Loading GLB…';document.body.appendChild(modelStatus);
let sedanLoaded=false;
const sedanWheels: {node:TransformNode,baseY:number,side:number,front:boolean}[]=[];
let sedanRoll=0;
SceneLoader.ImportMeshAsync('', '/models/', 'executive-sedan.glb',scene).then(result=>{
 const pivot=new TransformNode('Executive Sedan',scene);pivot.parent=car;pivot.position.y=-.75;
 for(const n of [...result.meshes,...result.transformNodes])if(!n.parent)n.parent=pivot;
 const nodes=[...result.meshes,...result.transformNodes];
 for(const [i,name] of ['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'].entries()){
 const n=nodes.find(n=>n.name===name);if(n){n.rotationQuaternion=null;sedanWheels.push({node:n,baseY:n.rotation.y+(i%2?Math.PI:0),side:i%2?-1:1,front:i<2});}}
 externalVisuals=result.meshes.filter(m=>m.getTotalVertices()>0);
 if(!externalVisuals.length){pivot.dispose();throw Error('GLB contains no visible geometry');}
 for(const m of externalVisuals){shadows.addShadowCaster(m);m.receiveShadows=true;}
 for(const m of originalVisuals)m.isVisible=false;
 pivot.parent=null;pivot.position.set(0,0,0);pivot.computeWorldMatrix(true);
const bounds=pivot.getHierarchyBoundingVectors(true);const size=bounds.max.subtract(bounds.min);const length=Math.max(size.x,size.z);if(!Number.isFinite(length)||length<.00001)throw Error('Invalid model bounds');
const scale=5.01/length;const center=bounds.min.add(bounds.max).scale(.5);pivot.scaling.setAll(scale);pivot.position.set(-center.x*scale,-bounds.min.y*scale-.75,-center.z*scale);
const alignment=new TransformNode('sedan alignment',scene);alignment.parent=car;pivot.parent=alignment;if(size.x>size.z)alignment.rotation.y=Math.PI/2;
sedanLoaded=true;modelStatus.textContent='RV sedan-fix-2 | GLB loaded: '+externalVisuals.length+' meshes';
 const credit=document.createElement('a');credit.textContent='Executive Sedan by vinish.dev · CC BY 4.0';credit.href='https://vinish.dev/free-3d-models/realistic-cars';credit.target='_blank';credit.rel='noopener';credit.style.cssText='position:fixed;bottom:8px;right:12px;color:white;background:#0009;padding:5px;font:11px sans-serif;z-index:20';document.body.appendChild(credit);
}).catch(e=>(()=>{modelStatus.textContent='RV sedan-fix-2 | ERROR: '+String(e);console.error('Sedan unavailable',e);const msg=document.createElement('div');msg.textContent='3Dモデル読み込み失敗: '+String(e);msg.style.cssText='position:fixed;top:8px;left:8px;background:#222;color:white;padding:10px;z-index:100';document.body.appendChild(msg);})());
let audio:AudioContext|undefined,osc:OscillatorNode|undefined,engineGain:GainNode|undefined,windGain:GainNode|undefined,filter:BiquadFilterNode|undefined;
function startAudio(){if(audio){void audio.resume();return;}audio=new AudioContext();osc=audio.createOscillator();osc.type='triangle';engineGain=audio.createGain();engineGain.gain.value=0;filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350;osc.connect(filter).connect(engineGain).connect(audio.destination);osc.start();const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const noise=audio.createBufferSource();noise.buffer=buffer;noise.loop=true;const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=500;windGain=audio.createGain();windGain.gain.value=0;noise.connect(low).connect(windGain).connect(audio.destination);noise.start();void audio.resume();}
window.addEventListener('pointerdown',startAudio);window.addEventListener('keydown',startAudio);
window.addEventListener('blur',()=>{if(audio)void audio.suspend();});
const keys=new Set<string>();let cockpit=false,speed=0;let velocity=Vector3.Zero(),turn=0,heading=0,roll=0,pitch=0;
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k==='c'&&!e.repeat)cockpit=!cockpit;});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
const hud=document.querySelector('#hud')!;
const interior=new TransformNode('cockpit interior',scene);interior.parent=car;
const dash=box('dashboard',1.65,.18,.55,0,.22,.82,trim);dash.parent=interior;
const wheelView=MeshBuilder.CreateTorus('steering wheel',{diameter:.34,thickness:.035,tessellation:32},scene);wheelView.parent=interior;wheelView.position.set(-.38,.38,.58);wheelView.rotation.x=Math.PI/2-.35;wheelView.material=trim;
const hoodView=rounded('visible hood',1.75,.17,1.3);hoodView.parent=interior;hoodView.position.set(0,.24,1.5);hoodView.material=metal;
interior.setEnabled(false);
engine.runRenderLoop(()=>{
const dt=Math.min(engine.getDeltaTime()/1000,.05);
const throttle=keys.has('w')||keys.has('arrowup'),brake=keys.has('s')||keys.has('arrowdown'),slide=keys.has(' ');
const steer=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
turn+=(steer-turn)*(1-Math.exp(-dt*5));
const forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
const right=new Vector3(Math.cos(heading),0,-Math.sin(heading));
speed=Vector3.Dot(velocity,forward);
const lateral=Vector3.Dot(velocity,right);
const acceleration=(throttle?5:0)-(brake?8:0);
velocity.addInPlace(forward.scale(acceleration*dt));
velocity.scaleInPlace(Math.exp(-dt*(slide?1.2:.15)));
velocity.subtractInPlace(right.scale(lateral*(1-Math.exp(-dt*(slide?1.5:7)))));
if(velocity.length()>35)velocity.normalize().scaleInPlace(35);
heading+=turn*Math.min(Math.abs(speed)/5,1)*Math.sign(speed)*dt*.55;
const previous=car.position.clone();
const axes=[new Vector3(1,0,0),new Vector3(0,0,1),new Vector3(Math.cos(heading),0,-Math.sin(heading)),new Vector3(Math.sin(heading),0,Math.cos(heading))];
function contact(pos:Vector3,o:{x:number,z:number,w:number,d:number}){const delta=new Vector3(pos.x-o.x,0,pos.z-o.z);let depth=Infinity,normal=Vector3.Zero();for(const axis of axes){const radius=(sedanLoaded?1.085:.95)*Math.abs(Vector3.Dot(axis,axes[2]))+(sedanLoaded?2.505:2.15)*Math.abs(Vector3.Dot(axis,axes[3]));const obstacle=o.w/2*Math.abs(axis.x)+o.d/2*Math.abs(axis.z);const projection=Vector3.Dot(delta,axis);const overlap=radius+obstacle-Math.abs(projection);if(overlap<=0)return null;if(overlap<depth){depth=overlap;normal=axis.scale(projection>=0?1:-1);}}return {depth,normal};}
const steps=Math.max(1,Math.ceil(velocity.length()*dt/.15));
for(let step=0;step<steps;step++){car.position.addInPlace(velocity.scale(dt/steps));for(const o of obstacles){const hit=contact(car.position,o);if(!hit)continue;car.position.addInPlace(hit.normal.scale(hit.depth+.002));const inward=Vector3.Dot(velocity,hit.normal);if(inward<0){if(inward<-1){const lx=-Vector3.Dot(hit.normal,axes[2]),lz=-Vector3.Dot(hit.normal,axes[3]);dent(lx*.95,lz*2.15);}velocity.subtractInPlace(hit.normal.scale(inward));}}}
for(const axis of ['x','z'] as const){if(Math.abs(car.position[axis])>490){car.position[axis]=Math.sign(car.position[axis])*490;velocity[axis]=0;}}
roll+=(-turn*Math.min(Math.abs(speed)/20,1)*.08-roll)*(1-Math.exp(-dt*6));
pitch+=(-acceleration*.006-pitch)*(1-Math.exp(-dt*5));
car.rotation.set(pitch,heading,roll);
for(const wheel of wheels)wheel.rotate(Vector3.Up(),speed*dt/.36);
const f=new Vector3(Math.sin(heading),0,Math.cos(heading));
const visuals=externalVisuals.length?externalVisuals:originalVisuals;
for(const m of visuals)m.isVisible=sedanLoaded||!cockpit;
interior.setEnabled(cockpit&&!sedanLoaded);sedanRoll+=speed*dt/.345;for(const w of sedanWheels){w.node.rotation.set(sedanRoll*w.side,w.baseY+(w.front?turn*.35:0),0);}
const target=cockpit?car.position.add(right.scale(-.38)).add(f.scale(.05)).add(new Vector3(0,.69,0)):car.position.add(f.scale(-7.5)).add(new Vector3(0,2.8,0));
camera.position=Vector3.Lerp(camera.position,target,cockpit?1:1-Math.exp(-dt*5));
camera.setTarget(cockpit?target.add(f.scale(30)):car.position.add(f.scale(5)).add(new Vector3(0,1,0)));
hud.textContent=Math.round(velocity.length()*3.6)+' km/h | '+Math.round(engine.getFps())+' FPS | DAMAGE '+damage+'%'+(Math.abs(lateral)>2?' | SLIDE':'');
if(audio&&osc&&engineGain&&windGain&&filter){const t=audio.currentTime;osc.frequency.setTargetAtTime(38+Math.abs(speed)*3,t,.12);filter.frequency.setTargetAtTime(250+Math.abs(speed)*18,t,.12);engineGain.gain.setTargetAtTime(throttle?.11:.05,t,.12);windGain.gain.setTargetAtTime(Math.min(.075,velocity.length()*.0022),t,.15);}scene.render();});window.addEventListener('resize',()=>engine.resize());