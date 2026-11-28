import { Scene, MeshBuilder, StandardMaterial, PBRMaterial, DynamicTexture, Color3, Vector3, ShadowGenerator, TransformNode, Matrix, Quaternion } from '@babylonjs/core';

export type Collider = { x:number; z:number; w:number; d:number };
type SeedRandom = () => number;
function seeded(seed:number):SeedRandom { let s=seed>>>0; return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;} }

export function createCity(scene:Scene, shadows:ShadowGenerator, obstacles:Collider[]) {
  // City axis: the original driving road runs along Z. Add cross-streets while keeping the original driving spawn clear.
  const rng=seeded(20261128), parent=new TransformNode('Kobe-inspired city',scene);
  const materials=new Map<string,StandardMaterial>();
  function material(name:string,hex:string,rough=1):StandardMaterial {
    const key=name+hex;if(materials.has(key))return materials.get(key)!;
    const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.09,.09,.09);
    materials.set(key,m);return m;
  }
  // A physically based road with procedural fine-grain color variation.
  // Kept self-contained: no external texture host is required at runtime.
  const asphaltPBR=new PBRMaterial('micro-textured asphalt',scene);
  asphaltPBR.albedoColor=new Color3(.48,.49,.50);
  asphaltPBR.metallic=0;asphaltPBR.roughness=.92;
  const roadTex=new DynamicTexture('asphalt mineral grain',512,scene,false);
  const ctx=roadTex.getContext(),image=ctx.getImageData(0,0,512,512),pixels=image.data;
  const noise=seeded(9572);
  for(let p=0;p<pixels.length;p+=4){
    const n=43+Math.floor(noise()*26);
    pixels[p]=n;pixels[p+1]=n+1;pixels[p+2]=n+2;pixels[p+3]=255;
  }
  ctx.putImageData(image,0,0);roadTex.update();
  roadTex.uScale=8;roadTex.vScale=40;asphaltPBR.albedoTexture=roadTex;
  const road=material('asphalt dark','#383b40'),pavement=material('sidewalk slabs','#858681'),curb=material('curbstone','#b7b4ad'),
    white=material('road paint white','#e6e5d8'),yellow=material('road paint yellow','#d6a93d'),
    blockMat=material('road patch','#45464a'),steel=material('street furniture metal','#444a50'),
    lantern=material('warm street lantern','#fff0c9'),glass=material('window glass','#627d88');
  lantern.emissiveColor=new Color3(.6,.5,.27);
  const wallColors=['#c7c4ba','#b5aca1','#ddd5ca','#898f94','#c9c4bc','#a3abb0','#e1d7c7','#ae9288'];
  const walls=wallColors.map((c,i)=>material('facade '+i,c)),frames=material('dark window frames','#424a4b'),entrance=material('shopfront','#303b40'),
    greenery=material('urban tree leaves','#55704e'),trunkMat=material('urban tree bark','#55443b'),signalDark=material('traffic light housing','#282d30'),
    red=material('traffic signal red','#a13b35'),green=material('traffic signal green','#239c85'),roof=material('flat roof','#777975');

  // Batch non-interactive city cubes by material into GPU thin instances. Tens of thousands
  // of individual Babylon meshes would otherwise overwhelm draw-call performance.
  const batches=new Map<string,{material:StandardMaterial|PBRMaterial,cast:boolean,transforms:number[]}>();
  function box(name:string,w:number,h:number,d:number,x:number,y:number,z:number,mat:StandardMaterial|PBRMaterial,cast=false) {
    const key=mat.name+'|'+(cast?'shadow':'plain');
    let b=batches.get(key);
    if(!b){b={material:mat,cast,transforms:[]};batches.set(key,b);}
    const transform=Matrix.Compose(new Vector3(w,h,d),Quaternion.Identity(),new Vector3(x,y,z));
    for(const number of transform.m)b.transforms.push(number);
  }
  function planes(n:string,w:number,d:number,x:number,y:number,z:number,m:StandardMaterial|PBRMaterial) {
    return box(n,w,.018,d,x,y,z,m);
  }

  // Asphalt is continuous; street pieces are joined flush to avoid visible seams.
  planes('main boulevard',12,980,0,.015,0,asphaltPBR);
  // Junctions are 12 m wide; secondary roads go left/right through dense city blocks.
  const intersections=[-391,-278,-194,-63,0,94,247,367];
  const parallel=[-346,-207,-91,78,183,332];
  const crossWidth=(z:number)=>z===0?14:([ -391,-194,94,367].includes(z)?7:10);
  for(const z of intersections){
    planes('east-west street',960,crossWidth(z),0,.015,z,asphaltPBR);
    planes('intersection surface',12,crossWidth(z),0,.025,z,asphaltPBR);
    for(const side of [-1,1])for(let lane=0;lane<2;lane++){
      for(let j=0;j<5;j++){
        // Crosswalk bars are outside the intersection, not in its center.
        const x=(lane===0?-1:1)*(1+j*1.05);
        planes('crosswalk',.58,2.0,x,.061,z+side*7.5,white);
      }
      for(let j=0;j<5;j++){
        const zz=z+(lane===0?-1:1)*(1+j*.9);
        planes('crosswalk cross-street',2,.46,side*9,.062,zz,white);
      }
    }
    for(const zz of [z-6,z+6]){
      planes('stop line',10,.24,0,.062,zz,white);
    }
    // Asphalt patches add non-uniformity without fighting road geometry.
    for(let n=0;n<6;n++)planes('repaired tarmac',.75+rng()*1.8,.5+rng()*2,(rng()-.5)*8,.040,z+(rng()-.5)*7,blockMat);
  }
  for(let z=-470;z<480;z+=12){
    if(intersections.some(c=>Math.abs(z-c)<15))continue;
    planes('dashed lane center',.11,4,0,.057,z,white);
  }
  for(const side of [-1,1]){
    planes('yellow boundary line',.10,960,side*5.64,.057,0,yellow);
    
  }

  // Pavement and curbs stop at crossing streets instead of blocking the roads.
  const zCuts=[-490,...intersections.map(z=>z-crossWidth(z)/2),...intersections.map(z=>z+crossWidth(z)/2),490].sort((a,b)=>a-b);
  for(let i=0;i<zCuts.length-1;i++){
    const z0=zCuts[i],z1=zCuts[i+1],mid=(z0+z1)/2;
    if(intersections.some(z=>Math.abs(mid-z)<crossWidth(z)/2))continue;
    for(const side of [-1,1]){
      const x=side*8.1;
      box('sidewalk segment',4,.16,z1-z0,x,.07,mid,pavement);
      box('raised curb',.18,.18,z1-z0,side*6.04,.09,mid,curb);
      planes('tactile sidewalk strip',.55,z1-z0,side*6.65,.17,mid,yellow);
    }
  }

  // Extra parallel streets and walkable blocks create a connected Japanese-style street grid.
  for(const x of parallel){
    planes('parallel street',(Math.abs(x)>250?6:9),980,x,.015,0,asphaltPBR);
    for(const side of [-1,1]){
      for(let i=0;i<zCuts.length-1;i++){
        const z0=zCuts[i],z1=zCuts[i+1],mid=(z0+z1)/2;
        if(intersections.some(z=>Math.abs(mid-z)<crossWidth(z)/2))continue;
        box('parallel sidewalk',2,.15,z1-z0,x+side*6,.07,mid,pavement);
      }
    }
  }

  // Place realistic-ish facades around lots, with windows, entrances, balconies, roofs.
  // Main-road buildings never extend into the street. These colliders are used by the existing driving physics.
  function makeBuilding(x:number,z:number,w:number,d:number,levels:number,index:number) {
    const h=levels*3.05,wall=walls[index%walls.length];
    box('building solid '+index,w,h,d,x,h/2,z,wall,Math.abs(x)<150&&Math.abs(z)<165);
    obstacles.push({x,z,w,d});
    box('parapet roof '+index,w+.15,.43,d+.15,x,h+.2,z,roof);
    const rows=Math.min(levels,9), cols=Math.max(2,Math.floor(w/2.7));
    // Draw detail on street-facing Z faces (mainly side streets).
    for(const face of [-1,1]){
      for(let floor=0;floor<rows;floor++){
        const y=floor*3.05+1.8;
        for(let i=0;i<cols;i++){
          const px=x+(i-(cols-1)/2)*w/(cols+.3);
          const pz=z+face*(d/2+.016);
          box('window border',1.55,1.68,.06,px,y,pz,frames);
          box('window glass',1.37,1.47,.075,px,y,pz+face*.045,glass);
          box('window mullion',.06,1.45,.08,px,y,pz+face*.09,frames);
          box('window horizontal frame',1.37,.07,.08,px,y-.38,pz+face*.09,frames);
        }
      }
      if(levels>3){
        box('ground floor commercial frontage',w-.35,2.1,.15,x,1.2,z+face*(d/2+.08),entrance);
        box('frontage glazing',w-.75,1.6,.18,x,1.2,z+face*(d/2+.17),glass);
      }
    }
    // Windows on the facades facing the main boulevard.
    for(const face of [-1,1])for(let floor=0;floor<rows;floor++)for(let k=0;k<Math.max(2,Math.floor(d/3.6));k++){
      const zz=z+(k-(Math.max(2,Math.floor(d/3.6))-1)/2)*d/(Math.max(2,Math.floor(d/3.6))+.3);
      const yy=floor*3.05+1.8;
      const xx=x+face*(w/2+.045);
      box('side window frame',.09,1.6,1.35,xx,yy,zz,frames);
      box('side window glass',.1,1.38,1.19,xx+face*.04,yy,zz,glass);
    }
  }
  let buildingId=0;
  const bands:number[][]=[];let last=-485;
  for(const z of intersections){bands.push([last,z-crossWidth(z)/2-2]);last=z+crossWidth(z)/2+2;}bands.push([last,485]);
  const xBands:number[][]=[];let left=-480;
  for(const x of [...parallel,0].sort((a,b)=>a-b)){const margin=x===0?11:8;xBands.push([left,x-margin]);left=x+margin;}xBands.push([left,480]);
  const park=material('park soil','#738264'),parking=material('parking lot','#53565a'),awning=material('shop awning','#934c42'),sign=material('shop sign','#eee1b6'),ac=material('air conditioner','#b9bcb9');
  for(const [za,zb] of bands)for(const [xa,xb] of xBands){
    const minX=xa+2,maxX=xb-2,minZ=za+2,maxZ=zb-2;
    if(maxX-minX<12||maxZ-minZ<12)continue;
    const center=(xa+xb)/2, downtown=Math.max(0,1-Math.abs(center)/330);
    // Some blocks are parks or open parking lots rather than buildings.
    if(rng()<.13){const isPark=rng()<.55;planes('open lot',maxX-minX,maxZ-minZ,center,.03,(za+zb)/2,isPark?park:parking);
      if(!isPark)for(let x=minX+3;x<maxX-3;x+=3)planes('parking bay',.1,5,x,.055,minZ+4,white);
      continue;}
    for(let z=minZ;z<maxZ-10;){
      const rowDepth=Math.min(12+rng()*22,maxZ-z-2);
      for(let x=minX+rng()*5;x<maxX-8;){
        const w=Math.min(7+rng()*23,maxX-x-1),d=Math.min(rowDepth,8+rng()*rowDepth),xx=x+w/2,zz=z+d/2+rng()*Math.max(0,rowDepth-d);
        if(rng()>.17){
          const lvls=1+Math.floor(rng()*(3+downtown*13));
          makeBuilding(xx,zz,w,d,lvls,buildingId++);
          const h=lvls*3.05;
          if(rng()<.65)box('roof utility',w*.32,1.3,d*.28,xx,h+.85,zz,ac);
          if(lvls>2&&rng()<.65){box('store sign',w*.72,.65,.15,xx,2.8,zz-d/2-.14,sign);box('shop canopy',w*.78,.15,.85,xx,2.5,zz-d/2-.5,awning);}
          if(lvls>1&&rng()<.5)for(let floor=1;floor<Math.min(lvls,7);floor++){box('balcony slab',w*.7,.16,.55,xx,floor*3.05+.4,zz+d/2+.25,curb);box('balcony railing',w*.7,.65,.06,xx,floor*3.05+.8,zz+d/2+.52,steel);}
        }
        x+=w+2+rng()*8;
      }
      z+=rowDepth+3+rng()*10;
    }
  }

  // Traffic lights, poles, protective bollards, small trees.
  const signalRed=red,signalGreen=green;
  function pole(x:number,z:number){
    const m=box('traffic signal pole',.18,5.4,.18,x,2.7,z,steel);
    const head=box('traffic signal head',.55,1.2,.35,x,4.9,z,signalDark);
    for(let i=0;i<3;i++){const light=MeshBuilder.CreateSphere('traffic signal lens',{diameter:.27,segments:8},scene);
      light.position.set(x,5.27-i*.33,z+.205);light.material=i===0?signalRed:(i===2?signalGreen:yellow);light.parent=parent;}
    return [m,head];
  }
  for(const z of intersections){
    for(const side of [-1,1])pole(side*6.8,z+(side===1?-8:8));
    for(const side of [-1,1])for(const dz of [-17,17]){
      const x=side*9.7;
      box('crossing bollard',.14,.85,.14,x,.44,z+dz,steel);
    }
  }
  // Lightweight repeated tree meshes; street trees are along the sidewalks, away from vehicle lanes.
  const treeStem=MeshBuilder.CreateCylinder('tree stem template',{height:3.4,diameter:.26,tessellation:7},scene);treeStem.material=trunkMat;treeStem.isVisible=false;
  const treeCrown=MeshBuilder.CreateSphere('tree foliage template',{diameter:3.6,segments:7},scene);treeCrown.material=greenery;treeCrown.isVisible=false;
  let t=0;
  for(let z=-455;z<=455;z+=15+rng()*23) {
    if(intersections.some(a=>Math.abs(a-z)<18))continue;
    for(const side of [-1,1]){
      const x=side*9.45,stem=treeStem.createInstance('street tree '+t),crown=treeCrown.createInstance('street foliage '+t);
      stem.position.set(x,1.7,z);crown.position.set(x,4.7,z);stem.isVisible=true;crown.isVisible=true;t++;
    }
  }
  // Guardrail and roof utilities, bus-station-like shelters along the boulevard.
  for(let z=-430;z<=430;z+=40+rng()*40) {
    if(intersections.some(a=>Math.abs(a-z)<18))continue;
    for(const s of [-1,1]){
      const x=s*9.2;
      box('streetlight column',.13,7,.13,x,3.5,z,steel);
      box('streetlight arm',1.3,.11,.13,x-s*.54,6.96,z,steel);
      box('streetlight LED',.75,.06,.25,x-s*1,6.87,z,lantern);
    }
  }
  // Ground slabs unify all peripheral sections so that gaps do not reveal a void.
  const ground=material('urban ground','#6a706c');
  planes('city fill ground',998,998,0,-.105,0,ground);
  // One draw call per material / shadow group; the matrix buffer stores varied
  // scales and placements. Shadow casting is limited to the core city for performance.
  for(const [key,batch] of batches) {
    const mesh=MeshBuilder.CreateBox('batched city '+key,{size:1},scene);
    mesh.material=batch.material;mesh.receiveShadows=true;
    mesh.thinInstanceSetBuffer('matrix',new Float32Array(batch.transforms),16,true);
    if(batch.cast)shadows.addShadowCaster(mesh);
  }

  return {parent,buildings:buildingId,intersections:intersections.length,trees:t};
}
