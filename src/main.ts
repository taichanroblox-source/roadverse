import {Engine,Scene,Vector3,Color3,Color4,MeshBuilder,StandardMaterial,HemisphericLight,DirectionalLight,ShadowGenerator,FreeCamera} from '@babylonjs/core';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const engine=new Engine(canvas,true);
const scene=new Scene(engine);scene.clearColor=new Color4(.55,.73,.88,1);
const camera=new FreeCamera('camera',new Vector3(0,5,-10),scene);camera.minZ=.1;
new HemisphericLight('sky',new Vector3(0,1,0),scene).intensity=.8;
const sun=new DirectionalLight('sun',new Vector3(-.5,-1,.4),scene);sun.position=new Vector3(40,80,-40);sun.intensity=1.6;
const shadows=new ShadowGenerator(2048,sun);shadows.useBlurExponentialShadowMap=true;
function mat(n:string,r:number,g:number,b:number){const m=new StandardMaterial(n,scene);m.diffuseColor=new Color3(r,g,b);return m;}
const grass=mat('grass',.25,.43,.22), asphalt=mat('asphalt',.12,.13,.15), white=mat('mark',.95,.95,.9), paint=mat('paint',.16,.32,.58), glass=mat('glass',.12,.18,.23), rubber=mat('rubber',.04,.04,.04);
function box(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial){const b=MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=m;b.receiveShadows=true;return b;}
box('terrain',1000,.2,1000,0,-.12,0,grass);box('road',12,.04,900,0,0,0,asphalt);
for(let z=-440;z<450;z+=12)box('stripe',.13,.01,5,0,.026,z,white);
const car=box('body',1.9,.65,4.3,2.8,.75,0,paint);shadows.addShadowCaster(car);
const cabin=box('cabin',1.65,.65,2,0,.55,-.2,glass);cabin.parent=car;shadows.addShadowCaster(cabin);
const wheels:any[]=[];
for(const x of [-.95,.95])for(const z of [-1.35,1.35]){const wheel=MeshBuilder.CreateCylinder('wheel',{diameter:.72,height:.28,tessellation:24},scene);wheel.rotation.z=Math.PI/2;wheel.parent=car;wheel.position.set(x,-.35,z);wheel.material=rubber;shadows.addShadowCaster(wheel);wheels.push(wheel);}
const keys=new Set<string>();let cockpit=false,speed=0;let velocity=Vector3.Zero(),turn=0,heading=0,roll=0,pitch=0;
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k==='c'&&!e.repeat)cockpit=!cockpit;});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
const hud=document.querySelector('#hud')!;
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
car.position.addInPlace(velocity.scale(dt));
for(const axis of ['x','z'] as const){if(Math.abs(car.position[axis])>490){car.position[axis]=Math.sign(car.position[axis])*490;velocity[axis]=0;}}
roll+=(-turn*Math.min(Math.abs(speed)/20,1)*.08-roll)*(1-Math.exp(-dt*6));
pitch+=(-acceleration*.006-pitch)*(1-Math.exp(-dt*5));
car.rotation.set(pitch,heading,roll);
for(const wheel of wheels)wheel.rotate(Vector3.Up(),speed*dt/.36);
const f=new Vector3(Math.sin(heading),0,Math.cos(heading));
const target=car.position.add(f.scale(cockpit?1:-9)).add(new Vector3(0,cockpit?1:4,0));
camera.position=Vector3.Lerp(camera.position,target,cockpit?1:1-Math.exp(-dt*5));
camera.setTarget(car.position.add(f.scale(cockpit?30:5)).add(new Vector3(0,1,0)));
hud.textContent=Math.round(velocity.length()*3.6)+' km/h | '+Math.round(engine.getFps())+' FPS'+(Math.abs(lateral)>2?' | SLIDE':'');
scene.render();});window.addEventListener('resize',()=>engine.resize());