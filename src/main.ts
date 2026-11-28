import '@babylonjs/loaders/glTF';
import {createCity} from './city';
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
const roadGrain=texture('road grain','#34363a',2);roadGrain.uScale=4;roadGrain.vScale=180;asphalt.diffuseTexture=roadGrain;
const grassGrain=texture('grass grain','#526b38',3);grassGrain.uScale=100;grassGrain.vScale=100;grass.diffuseTexture=grassGrain;
const metal=new PBRMaterial('metallic blue',scene);metal.albedoColor=new Color3(.29,.33,.37);metal.metallic=.35;metal.roughness=.25;
const trim=mat('trim',.06,.07,.08),lamp=mat('lamp',.95,.95,.82),tail=mat('tail',.65,.025,.02);lamp.emissiveColor=new Color3(.35,.35,.25);tail.emissiveColor=new Color3(.3,.01,.01);
box('terrain',1000,.2,1000,0,-.22,0,grass);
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
const city=createCity(scene,shadows,obstacles);
// Public-domain Khronos ToyCar, Guido Odendahl and Eric Chadwick (CC0).
scene.environmentTexture=CubeTexture.CreateFromPrefilteredData('https://playground.babylonjs.com/textures/environment.env',scene);
scene.environmentIntensity=.85;
const probe=new ReflectionProbe('local scenery',128,scene);
probe.refreshRate=30;
probe.renderList=scene.meshes.filter(m=>m!==car&&!m.isDescendantOf(car)&&m.isVisible);
probe.attachToMesh(car);
metal.reflectionTexture=probe.cubeTexture;
metal.clearCoat.isEnabled=true;
metal.clearCoat.intensity=.9;
metal.clearCoat.roughness=.16;
const originalVisuals=[car,...car.getChildMeshes()];let externalVisuals:any[]=[];
const modelStatus=document.createElement('div');modelStatus.style.cssText='position:fixed;top:12px;right:12px;background:#111d;color:white;padding:10px;font:13px sans-serif;z-index:9999';modelStatus.textContent='RV sedan-fix-2 | Loading GLB…';document.body.appendChild(modelStatus);
let sedanLoaded=false;
const sedanWheels: {node:TransformNode,baseY:number,side:number,front:boolean}[]=[];
let sedanRoll=0;
const suspension=[0,0,0,0], suspensionVelocity=[0,0,0,0], wheelSpin=[0,0,0,0];
const deformable:{mesh:Mesh,rest:Float32Array}[]=[];
function deformBody(x:number,z:number,strength:number){
 for(const {mesh,rest} of deformable){
 const p=mesh.getVerticesData(VertexBuffer.PositionKind);if(!p)continue;
 const world=mesh.computeWorldMatrix(true), inverse=world.clone().invert();
 const carInverse=car.computeWorldMatrix(true).clone().invert();
 for(let i=0;i<p.length;i+=3){
 const v=Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(p[i],p[i+1],p[i+2]),world),carInverse);
 const weight=Math.exp(-((v.x-x)**2+(v.z-z)**2)*2.5)*strength;
 v.x-=Math.sign(x)*weight*.12;v.z-=Math.sign(z)*weight*.22;
 const q=Vector3.TransformCoordinates(Vector3.TransformCoordinates(v,car.getWorldMatrix()),inverse);
 p[i]=q.x;p[i+1]=q.y;p[i+2]=q.z;
 }
 mesh.updateVerticesData(VertexBuffer.PositionKind,p,true);
 const indices=mesh.getIndices();if(indices){const n:number[]=[];VertexData.ComputeNormals(p,indices,n);mesh.updateVerticesData(VertexBuffer.NormalKind,n);}
 }
}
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
for(const m of externalVisuals){
 if(!(m instanceof Mesh)||sedanWheels.some(w=>m===w.node||m.isDescendantOf(w.node)))continue;
 const p=m.getVerticesData(VertexBuffer.PositionKind);if(!p)continue;
 m.makeGeometryUnique();m.setVerticesData(VertexBuffer.PositionKind,p,true);
 const normals=m.getVerticesData(VertexBuffer.NormalKind);if(normals)m.setVerticesData(VertexBuffer.NormalKind,normals,true);
 deformable.push({mesh:m,rest:new Float32Array(p)});
}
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
const gaugeTexture=new DynamicTexture('instrument cluster',{width:512,height:256},scene,false);
const gaugeMaterial=new StandardMaterial('instrument display',scene);gaugeMaterial.diffuseTexture=gaugeTexture;gaugeMaterial.emissiveTexture=gaugeTexture;
const gauge=MeshBuilder.CreatePlane('instrument cluster',{width:.48,height:.24},scene);gauge.parent=interior;gauge.position.set(-.38,.39,.86);gauge.rotation.y=Math.PI;gauge.material=gaugeMaterial;
let gaugeTime=0;
const armMat=mat('driver sleeves',.12,.15,.19), handMat=mat('driver hands',.65,.43,.31);
const arms=[-1,1].map(side=>{
 const arm=MeshBuilder.CreateCylinder('driver forearm',{diameter:.095,height:1,tessellation:16},scene);arm.parent=interior;arm.material=armMat;
 const hand=MeshBuilder.CreateSphere('driver hand',{diameter:.105,segments:12},scene);hand.parent=interior;hand.material=handMat;
 const upper=MeshBuilder.CreateCylinder('upper arm',{diameter:.12,height:1,tessellation:20},scene);upper.parent=interior;upper.material=armMat;
 const fingers=Array.from({length:4},(_,i)=>{const finger=MeshBuilder.CreateCapsule('finger',{radius:.012,height:.055,tessellation:12},scene);finger.parent=hand;finger.position.set((i-1.5)*.022,.035,.025);finger.material=handMat;return finger;});
 return {side,arm,hand,upper,fingers};
});
const skidMat=mat('rubber marks',.045,.045,.045);skidMat.alpha=.65;
const marks:Mesh[]=[];let markTime=0;
interior.setEnabled(false);
engine.runRenderLoop(()=>{
const dt=Math.min(engine.getDeltaTime()/1000,.05);
const throttle=keys.has('w')||keys.has('arrowup'),brake=keys.has('s')||keys.has('arrowdown'),slide=keys.has(' ');
const steer=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
turn+=(steer-turn)*(1-Math.exp(-dt*5));
let forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
let right=new Vector3(Math.cos(heading),0,-Math.sin(heading));
let acceleration=0;
const physicsSteps=Math.max(1,Math.ceil(dt*120)), h=dt/physicsSteps;
for(let i=0;i<physicsSteps;i++){
 forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
 right=new Vector3(Math.cos(heading),0,-Math.sin(heading));
 speed=Vector3.Dot(velocity,forward);
 const slip=Vector3.Dot(velocity,right);
 let traction=0;
 for(let j=0;j<4;j++){
 const front=j<2, side=j%2===0?-1:1;
 const target=(front?-1:1)*acceleration*.006+side*turn*Math.min(Math.abs(speed),20)*.002;
 suspensionVelocity[j]+=(target-suspension[j])*90*h-suspensionVelocity[j]*12*h;
 suspension[j]+=suspensionVelocity[j]*h;
 const load=Math.max(.35,1+suspension[j]*5);
 traction+=Math.min(load,1.2)*(slide&&!front?.35:1)/4;
 wheelSpin[j]+=speed*h/.345;
 }
 const reversing=keys.has('r')&&!brake&&!throttle&&speed<=.15;
 const drive=throttle?3.6*traction:reversing&&speed>-5?-2.2*traction:0;
 const braking=brake?Math.min(Math.abs(speed)/Math.max(h,.001),6)*Math.sign(speed):0;
 acceleration=drive-braking-.018*speed*Math.abs(speed)-.12*Math.sign(speed);
 if(brake&&!reversing&&Math.abs(speed)<.15&&!throttle)velocity.setAll(0);
 else velocity.addInPlace(forward.scale(acceleration*h));
 velocity.subtractInPlace(right.scale(slip*(1-Math.exp(-h*(slide?2:9)))));
 heading+=Math.tan(turn*.48/(1+Math.abs(speed)*.035))*speed/2.85*h;
}
forward=new Vector3(Math.sin(heading),0,Math.cos(heading));
right=new Vector3(Math.cos(heading),0,-Math.sin(heading));
speed=Vector3.Dot(velocity,forward);
const lateral=Vector3.Dot(velocity,right);
const previous=car.position.clone();
const axes=[new Vector3(1,0,0),new Vector3(0,0,1),new Vector3(Math.cos(heading),0,-Math.sin(heading)),new Vector3(Math.sin(heading),0,Math.cos(heading))];
function contact(pos:Vector3,o:{x:number,z:number,w:number,d:number}){const delta=new Vector3(pos.x-o.x,0,pos.z-o.z);let depth=Infinity,normal=Vector3.Zero();for(const axis of axes){const radius=(sedanLoaded?1.085:.95)*Math.abs(Vector3.Dot(axis,axes[2]))+(sedanLoaded?2.505:2.15)*Math.abs(Vector3.Dot(axis,axes[3]));const obstacle=o.w/2*Math.abs(axis.x)+o.d/2*Math.abs(axis.z);const projection=Vector3.Dot(delta,axis);const overlap=radius+obstacle-Math.abs(projection);if(overlap<=0)return null;if(overlap<depth){depth=overlap;normal=axis.scale(projection>=0?1:-1);}}return {depth,normal};}
const steps=Math.max(1,Math.ceil(velocity.length()*dt/.15));
for(let step=0;step<steps;step++){car.position.addInPlace(velocity.scale(dt/steps));for(const o of obstacles){if(Math.abs(car.position.x-o.x)>o.w*.5+3||Math.abs(car.position.z-o.z)>o.d*.5+4)continue;const hit=contact(car.position,o);if(!hit)continue;car.position.addInPlace(hit.normal.scale(hit.depth+.002));const inward=Vector3.Dot(velocity,hit.normal);if(inward<0){if(inward<-1){const lx=-Vector3.Dot(hit.normal,axes[2]),lz=-Vector3.Dot(hit.normal,axes[3]);dent(lx*.95,lz*2.15);deformBody(lx*1.05,lz*2.35,Math.min(1,Math.abs(inward)/12));}velocity.subtractInPlace(hit.normal.scale(inward));}}}
for(const axis of ['x','z'] as const){if(Math.abs(car.position[axis])>490){car.position[axis]=Math.sign(car.position[axis])*490;velocity[axis]=0;}}
const rollTarget=-turn*Math.min(Math.abs(speed)/15,1)*.055;
const pitchTarget=-acceleration*.008;
roll+=(rollTarget-roll)*(1-Math.exp(-dt*5));
pitch+=(pitchTarget-pitch)*(1-Math.exp(-dt*5));
car.rotation.set(pitch,heading,roll);
for(const wheel of wheels)wheel.rotate(Vector3.Up(),speed*dt/.36);
const f=new Vector3(Math.sin(heading),0,Math.cos(heading));
const visuals=externalVisuals.length?externalVisuals:originalVisuals;
for(const m of visuals)m.isVisible=sedanLoaded||!cockpit;
interior.setEnabled(cockpit);
wheelView.rotation.z=-turn*1.25;
for(const {side,arm,hand,upper} of arms){
 const angle=(side<0?Math.PI:0)-turn*1.25;
 const grip=new Vector3(-.38+Math.cos(angle)*.16,.38+Math.sin(angle)*.14,.58);
 const shoulder=new Vector3(-.38+side*.19,.24,-.18);
 const reach=grip.subtract(shoulder),distance=Math.max(.001,reach.length()),axis=reach.scale(1/distance);
 const bend=new Vector3(side*.65,-1,0);bend.subtractInPlace(axis.scale(Vector3.Dot(bend,axis)));bend.normalize();
 const elbow=shoulder.add(axis.scale(distance*.5)).add(bend.scale(Math.sqrt(Math.max(.002,.36**2-distance**2*.25))));
 const u=elbow.subtract(shoulder);upper.position.copyFrom(elbow.add(shoulder).scale(.5));upper.scaling.y=u.length();upper.rotation.x=Math.atan2(u.z,u.y);upper.rotation.z=-Math.atan2(u.x,Math.hypot(u.y,u.z));
 hand.position.copyFrom(grip);arm.position.copyFrom(grip.add(elbow).scale(.5));
 const delta=grip.subtract(elbow);arm.scaling.y=delta.length();arm.rotationQuaternion=null;arm.rotation.x=Math.atan2(delta.z,delta.y);arm.rotation.z=-Math.atan2(delta.x,Math.hypot(delta.y,delta.z));
}
gaugeTime+=dt;
if(cockpit&&gaugeTime>.08){gaugeTime=0;const ctx=gaugeTexture.getContext();ctx.fillStyle='#10151c';ctx.fillRect(0,0,512,256);ctx.fillStyle='#fff';ctx.font='bold 74px sans-serif';ctx.fillText(String(Math.round(Math.abs(speed)*3.6)),35,110);ctx.font='24px sans-serif';ctx.fillText('km/h',45,145);const rpm=Math.min(6500,800+Math.abs(speed)*135+(throttle?500:0));ctx.fillText(Math.round(rpm)+' RPM (sim)',265,110);ctx.fillStyle='#51c8ff';ctx.fillRect(265,135,210*rpm/6500,12);gaugeTexture.update();}
markTime+=dt;
if(markTime>.065&&(slide||Math.abs(lateral)>1.8||(brake&&Math.abs(speed)>7))&&Math.abs(speed)>2){
 markTime=0;
 for(const side of [-1,1]){
 const pos=car.position.add(right.scale(side*.83)).subtract(forward.scale(1.35));
 const mark=MeshBuilder.CreateGround('skid',{width:.19,height:Math.max(.22,Math.abs(speed)*.065)},scene);
 mark.position.set(pos.x,.018,pos.z);mark.rotation.y=heading;mark.material=skidMat;marks.push(mark);
 }
 while(marks.length>600)marks.shift()!.dispose();
}sedanRoll+=speed*dt/.345;for(const [i,w] of sedanWheels.entries()){w.node.rotation.set(wheelSpin[i]*w.side,w.baseY-(w.front?turn*.35:0),0);}
const target=cockpit?car.position.add(right.scale(-.38)).add(f.scale(.05)).add(new Vector3(0,.69,0)):car.position.add(f.scale(-7.5)).add(new Vector3(0,2.8,0));
camera.position=Vector3.Lerp(camera.position,target,cockpit?1:1-Math.exp(-dt*5));
camera.setTarget(cockpit?target.add(f.scale(30)):car.position.add(f.scale(5)).add(new Vector3(0,1,0)));
hud.textContent=Math.round(velocity.length()*3.6)+' km/h | '+Math.round(engine.getFps())+' FPS | DAMAGE '+damage+'%'+(Math.abs(lateral)>2?' | SLIDE':'');
if(audio&&osc&&engineGain&&windGain&&filter){const t=audio.currentTime;osc.frequency.setTargetAtTime(38+Math.abs(speed)*3,t,.12);filter.frequency.setTargetAtTime(250+Math.abs(speed)*18,t,.12);engineGain.gain.setTargetAtTime(throttle?.11:.05,t,.12);windGain.gain.setTargetAtTime(Math.min(.075,velocity.length()*.0022),t,.15);}scene.render();});window.addEventListener('resize',()=>engine.resize());