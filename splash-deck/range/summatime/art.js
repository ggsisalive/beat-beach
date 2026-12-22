/* Original models and procedural textures for the Pelican Pier course. */
(function () {
  const T = THREE, PI = Math.PI, TAU = 2 * PI;
  const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 20, 14);
  const barrel = new T.CylinderGeometry(1, 1, 1, 20);
  const cone = new T.ConeGeometry(1, 1, 10);
  const hoop = new T.TorusGeometry(1, 0.16, 10, 36);
  const mats = new Map();
  const color = (hex, shine = 35) => {
    const key = hex + '/' + shine;
    if (!mats.has(key)) mats.set(key, new T.MeshPhongMaterial({color: hex, shininess: shine, specular: shine > 60 ? 0x8096a0 : 0x283346}));
    return mats.get(key);
  };
  const navy = color(0x173958), ivory = color(0xffeac6), orange = color(0xff7021, 85);
  const blue = color(0x196b9a), aqua = color(0x37cdc4, 90), yellow = color(0xffce36, 80);
  function object(parent, geo, material, xyz, scale, rot) {
    const m = new T.Mesh(geo, material);
    m.position.set(...xyz); m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0) => object(p,cube,m,[x,y,z],[w,h,d],[rx,ry,rz]);
  const orb = (p,m,x,y,z,w,h=w,d=w) => object(p,ball,m,[x,y,z],[w,h,d]);
  const tube = (p,m,x,y,z,r,h,rx=0,rz=0) => object(p,barrel,m,[x,y,z],[r,h,r],[rx,0,rz]);
  const ring = (p,m,x,y,z,w,h=w,rx=0,rz=0) => object(p,hoop,m,[x,y,z],[w,h,Math.min(w,h)],[rx,0,rz]);
  function line(p,m,a,b,r) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), delta = end.clone().sub(start);
    const mesh = tube(p,m,0,0,0,r,delta.length());
    mesh.position.copy(start).lerp(end,0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return mesh;
  }
  function canvas(w,h) {
    const el = document.createElement('canvas'); el.width=w; el.height=h; return el;
  }
  function tex(el, repeat = false) {
    const t = new T.CanvasTexture(el); t.colorSpace=T.SRGBColorSpace;
    if (repeat) t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=4;return t;
  }
  function random(seed) {
    return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; };
  }
  // Bake the sky's tileable noise and the pool caustics once. Both scroll at runtime.
  function noiseTexture() {
    const n=256, el=canvas(n,n),ctx=el.getContext('2d'), img=ctx.createImageData(n,n);
    const rng=random(7701);
    const grids=[4,8,16,32,64].map(size=>({size, v:Array.from({length:size*size},rng)}));
    const fade=t=>t*t*(3-2*t);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let sum=0,weight=.51;
      for(const {size,v} of grids){
        const sx=x*size/n,sy=y*size/n,ix=Math.floor(sx),iy=Math.floor(sy),fx=fade(sx-ix),fy=fade(sy-iy);
        const id=(a,b)=>v[(b%size)*size+a%size];
        sum+=weight*((id(ix,iy)*(1-fx)+id(ix+1,iy)*fx)*(1-fy)+(id(ix,iy+1)*(1-fx)+id(ix+1,iy+1)*fx)*fy);
        weight*=.53;
      }
      const i=(y*n+x)*4;
      img.data[i]=img.data[i+1]=img.data[i+2]=sum*255;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);const t=tex(el,true);t.colorSpace=T.NoColorSpace;return t;
  }
  function caustics() {
    const el=canvas(256,256),ctx=el.getContext('2d'),im=ctx.createImageData(256,256),rng=random(184);
    const n=10, points=Array.from({length:n*n},()=>[rng()*.8+.1,rng()*.8+.1]);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const u=x/256*n,v=y/256*n;let a=9,b=9;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const cx=Math.floor(u)+i,cy=Math.floor(v)+j,pt=points[((cy+n)%n)*n+(cx+n)%n];
        const dx=cx+pt[0]-u,dy=cy+pt[1]-v,ds=dx*dx+dy*dy;
        if(ds<a){b=a;a=ds;}else if(ds<b)b=ds;
      }
      const edge=Math.max(0,1-(Math.sqrt(b)-Math.sqrt(a))*9);
      const idx=4*(y*256+x);im.data[idx]=im.data[idx+1]=im.data[idx+2]=edge*edge*250;im.data[idx+3]=255;
    }
    ctx.putImageData(im,0,0);const map=tex(el,true);map.colorSpace=T.NoColorSpace;return map;
  }
  const vertex = 'varying vec3 world; void main(){vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}';
  const noise=noiseTexture(), caustic=caustics();
  function atmosphere(scene) {
    const time={value:0};
    const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cloud:{value:noise},t:time},vertexShader:vertex,fragmentShader:`
      varying vec3 world; uniform sampler2D cloud; uniform float t;
      void main(){
        vec3 d=normalize(world-cameraPosition);float h=max(.0,d.y);
        vec3 col=mix(vec3(.64,.91,.96),vec3(.075,.52,.87),smoothstep(0.,.21,h));
        col=mix(col,vec3(.055,.25,.67),smoothstep(.16,.79,h));
        vec2 uv=d.xz/(h+.105)*.31+vec2(.42+t*.00065,.78);
        float base=texture2D(cloud,uv).r;
        float detail=texture2D(cloud,uv*4.21+vec2(.32,.61)).r;
        float field=base*.78+detail*.22;
        float cover=smoothstep(.535,.64,field)*smoothstep(.015,.095,h);
        float edge=texture2D(cloud,uv+vec2(.009,-.016)).r;
        vec3 clouds=mix(vec3(.68,.82,.94),vec3(1.,.994,.955),smoothstep(.47,.68,edge+.09*detail));
        col=mix(col,clouds,cover*.97);
        float glint=pow(max(0.,dot(d,normalize(vec3(-.53,.39,-.76)))),80.);col+=vec3(.30,.23,.10)*glint;
        gl_FragColor=vec4(col,1.);
      }`});
    const dome=new T.Mesh(new T.SphereGeometry(245,32,20),sky);dome.renderOrder=-10;scene.add(dome);
    const sea=new T.ShaderMaterial({uniforms:{cloud:{value:noise},lightMap1:{value:caustic},t:time},vertexShader:vertex,fragmentShader:`
      varying vec3 world;uniform sampler2D cloud;uniform sampler2D lightMap1;uniform float t;
      void main(){
        vec2 p=world.xz;float far=distance(cameraPosition.xz,p);
        vec2 uv=p*.052;vec2 warp=vec2(sin(uv.y*12.+t*.64)+sin(uv.x*5.-t*.28),cos(uv.x*12.+t*.52))*.021;
        float depth=texture2D(cloud,p*.023).r;
        vec3 col=mix(vec3(.025,.60,.68),vec3(.31,.89,.77),smoothstep(.32,.69,depth));
        col=mix(col,vec3(.035,.49,.72),smoothstep(12.,62.,far));
        float foam=texture2D(lightMap1,uv+warp+vec2(t*.005,0.)).r;
        col+=vec3(.35,.31,.20)*foam*(1.-smoothstep(14.,63.,far));
        float ripple=texture2D(cloud,p*vec2(.064,.49)+vec2(t*.009,t*.024)).r;
        col+=vec3(.56,.66,.62)*smoothstep(.63,.77,ripple)*(.6+foam);
        col=mix(col,vec3(.60,.86,.93),smoothstep(63.,193.,far)*.92);gl_FragColor=vec4(col,1.);
      }`});
    const plane=new T.Mesh(new T.PlaneGeometry(440,440),sea);plane.rotation.x=-PI/2;plane.position.y=-.84;scene.add(plane);
    return time;
  }
  function environment() {
    const faces=[];
    for(let face=0;face<6;face++){
      const n=96,el=canvas(n,n),ctx=el.getContext('2d'),im=ctx.createImageData(n,n);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=x/(n-1)*2-1,b=1-y/(n-1)*2;
        const dirs=[[1,b,-a],[-1,b,a],[a,1,-b],[a,-1,b],[a,b,1],[-a,b,-1]];
        const [dx,dy,dz]=dirs[face],len=Math.hypot(dx,dy,dz),h=dy/len,ang=Math.atan2(dx,dz);
        const land=.016+.035*(Math.sin(ang*5)+Math.sin(ang*11)*.4);
        let rgb=h<land?(h<-.17?[38,157,169]:[25,72,104]):[60+85*(1-h),132+83*(1-h),225];
        const band=h>.19&&h<.28+.08*Math.sin(ang*5);
        if(band)rgb=[234,245,249];
        const sun=Math.max(0,(-dx*.48+dy*.7-dz*.5)/len);
        const k=Math.pow(sun,50)*2,idx=(y*n+x)*4;
        for(let j=0;j<3;j++)im.data[idx+j]=rgb[j]+k*245;
        im.data[idx+3]=255;
      }
      ctx.putImageData(im,0,0);faces.push(el);
    }
    const e=new T.CubeTexture(faces);e.colorSpace=T.SRGBColorSpace;e.needsUpdate=true;return e;
  }
  const env=environment();
  const chrome=new T.MeshPhongMaterial({color:0xcce1f0,envMap:env,combine:T.MixOperation,reflectivity:.88,specular:0xffffff,shininess:125});
  const tintedChrome=new T.MeshPhongMaterial({color:0x568caa,envMap:env,combine:T.MixOperation,reflectivity:.44,shininess:95});
  function melonSkin(){
    const el=canvas(256,128),c=el.getContext('2d');
    c.fillStyle='#a7df50';c.fillRect(0,0,256,128);
    for(let j=-1;j<9;j++){
      c.beginPath();
      for(let y=0;y<=128;y+=2){
        const x=j*32+4*Math.sin(y*.084+.7*j)+2*Math.cos(y*.16+j);
        if(y===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      for(let y=128;y>=0;y-=2){
        const x=j*32+4*Math.sin(y*.084+.7*j)+2*Math.cos(y*.16+j)+4+5*Math.sin(Math.PI*y/128);
        c.lineTo(x,y);
      }
      c.fillStyle='#389864';c.fill();
    }
    return new T.MeshPhongMaterial({map:tex(el),shininess:100,specular:0xa3d8ba});
  }
  const melonMaterial=melonSkin();
  const bubbleMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec3 normalW; varying vec3 eye; void main(){vec4 w=modelMatrix*vec4(position,1.); normalW=normalize(mat3(modelMatrix)*normal); eye=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 normalW;varying vec3 eye;void main(){
      vec3 n=normalize(normalW),v=normalize(eye);float rim=pow(1.-max(dot(n,v),0.),2.1);
      vec3 r=reflect(-v,n);float horizon=1.-smoothstep(.015,.12,abs(r.y-.09));
      float shine=smoothstep(.91,.984,dot(r,normalize(vec3(-.48,.72,.51))));
      float second=smoothstep(.975,.996,dot(r,normalize(vec3(.72,.38,.58))));
      vec3 c=mix(vec3(.30,.89,1.),vec3(.84,.72,1.),smoothstep(-.85,-.1,r.y));
      c=mix(c,vec3(1.,1.,.95),shine+second*.8);
      gl_FragColor=vec4(c,.045+rim*.69+shine*.81+second*.69+horizon*.15);
    }`
  });
  function label(p,text,x,y,z,w,h,bg,fg) {
    const el=canvas(640,128),c=el.getContext('2d');if(bg){c.fillStyle=bg;c.fillRect(0,0,640,128);}
    c.fillStyle=fg;c.font='italic 900 88px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,320,68,610);
    const m=new T.MeshBasicMaterial({map:tex(el),transparent:!bg,side:T.DoubleSide,alphaTest:.12});
    return object(p,new T.PlaneGeometry(w,h),m,[x,y,z],[1,1,1]);
  }
  function deckMaterial() {
    const el=canvas(512,512),c=el.getContext('2d'),rng=random(552);c.fillStyle='#f3cd99';c.fillRect(0,0,512,512);
    for(let row=0;row<8;row++){
      const y=row*64;c.fillStyle=['#dbb88e','#eac79e','#e6c49a','#efd0a2'][row%4];c.fillRect(0,y,512,62);
      c.fillStyle='#a0866d';c.fillRect(0,y+62,512,2);
      for(let j=0;j<95;j++){c.fillStyle=rng()<.5?'rgba(255,248,213,.25)':'rgba(153,106,74,.16)';c.fillRect(rng()*512,y+rng()*61,3+rng()*86,1+rng());}
      for(const x of [16,496]){c.fillStyle='#948a79';c.fillRect(x,y+14,3,3);c.fillRect(x,y+48,3,3);}
    }
    const map=tex(el,true);map.repeat.set(2,9);
    return new T.MeshPhongMaterial({map,shininess:7,specular:0x171514});
  }
  function palm(p,x,y,z,s,seed,lean) {
    const rng=random(seed),grp=new T.Group();grp.position.set(x,y,z);grp.scale.setScalar(s);p.add(grp);
    const pos=[],colors=[],col=new T.Color(),a=[0,0,0];const brown=color(0x927253);
    for(let i=0;i<7;i++){
      const k=(i+1)/7,b=[lean*k*k,5*k,.27*k*k];line(grp,brown,a,b,.21-.08*k);
      tube(grp,color(0xbe9b70),b[0],b[1]-.06,b[2],.212-.08*k,.085,0,-lean*.16*k);a.splice(0,3,...b);
    }
    function tri(v1,v2,v3,hex){pos.push(...v1,...v2,...v3);col.setHex(hex);for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);}
    const greens=[0x277959,0x238254,0x399448,0x69ad4d,0x54aa52,0x247c50];
    for(let i=0;i<12;i++){
      const angle=i*TAU/12+rng()*.23,len=2.7+rng()*1.65,rise=.65+rng()*.8,fall=1.25+rng()*1.15,leaf=greens[i%greens.length];
      const point=(t,side)=>[a[0]+Math.cos(angle)*len*t-Math.sin(angle)*side,a[1]+rise*Math.sin(t*PI)-fall*t*t-Math.abs(side)*.28,a[2]+Math.sin(angle)*len*t+Math.cos(angle)*side];
      for(let j=0;j<10;j++){
        const u=j/10,v=(j+1)/10,w=Math.sin((u+.04)*PI)*.46+.035;
        for(const sign of [-1,1]) {
          tri(point(u,0),point(v,0),point(Math.min(1,v+.055),w*sign),leaf);
          tri(point(u,0),point(Math.min(1,v+.055),w*sign),point(u+.025,w*.73*sign),leaf);
        }
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const leaves=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));leaves.castShadow=true;grp.add(leaves);
  }
  function umbrella(p,x,y,z,s,accent){
    tube(p,ivory,x,y+1.2*s,z,.047*s,2.4*s);
    for(let i=0;i<10;i++){
      const a=i*TAU/10,b=(i+1)*TAU/10,verts=[0,.58*s,0,Math.cos(b)*1.4*s,0,Math.sin(b)*1.4*s,Math.cos(a)*1.4*s,0,Math.sin(a)*1.4*s];
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
      const m=i%2?ivory:accent;m.side=T.DoubleSide;object(p,geo,m,[x,y+2.3*s,z],[1,1,1]);
    }
    orb(p,ivory,x,y+2.92*s,z,.085*s);
  }
  function hotel(p) {
    const shell=color(0xffdeb8), glass=color(0x36879f,75), shade=color(0xe69d83),coral=color(0xec735c);
    const g=new T.Group();g.position.set(24,-.04,-23);g.rotation.y=-.29;p.add(g);
    for(let j=0;j<5;j++){
      const w=19-j*1.2,d=9-j*.62,y=j*1.65;
      box(g,shell,0,y+.82,0,w,1.65,d);box(g,glass,0,y+.91,d/2+.02,w-.85,.94,.07);
      box(g,shade,0,y+.12,d/2+.38,w+.18,.32,1.22);box(g,ivory,0,y+.28,d/2+.83,w+.24,.18,.23);
      box(g,shell,0,y+1.57,d/2+.21,w+.42,.17,.86);
      for(let k=-3;k<=3;k++)box(g,shell,k*(w/8),y+.92,d/2+.12,.17,1.24,.27);
    }
    box(g,coral,0,8.55,0,7,.43,2.1);label(g,'L I D O',0,9.18,.15,6,1.55,'#f07457','#fff1bd');
  }
  function island(p,x,z,sz,seed) {
    const rng=random(seed),peaks=Array.from({length:6},()=>[rng()*1.2-.6,rng()*.54-.27,.08+rng()*.24,.12+rng()*.19]);
    const g=new T.PlaneGeometry(2.2,1.6,48,32);g.rotateX(-PI/2);
    const pos=g.getAttribute('position'),colors=[],c=new T.Color();
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getZ(i),r=Math.hypot(u,v*1.46);
      const coast=1+.043*Math.sin(u*20+v*13)+.027*Math.cos(v*27-u*12);
      let h=.065*(coast-r);
      for(const [px,pz,height,spread] of peaks)h+=height*Math.exp(-((u-px)**2+(v-pz)**2)/(spread*spread));
      h+=.013*Math.sin(u*34+v*9)*Math.cos(v*21)*Math.max(0,1-r);
      pos.setXYZ(i,u*sz,h*sz-.88,v*sz);
      c.setHex(h<.032?0xf3d7a1:h<.061?0x91bd84:h<.17?0x489678:0x338578);
      c.multiplyScalar(.94+.053*Math.sin(i*2.1));colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    object(p,g,new T.MeshLambertMaterial({vertexColors:true}),[x,0,z],[1,1,1]);
  }
  // Static props sharing geometry and material use one draw call.
  function batch(group) {
    group.updateWorldMatrix(true,true);
    const batches=new Map(), singles=[];
    group.traverse(m=>{
      if(!m.isMesh)return;
      const key=m.geometry.uuid+'/'+m.material.uuid;
      if(!batches.has(key))batches.set(key,[]);batches.get(key).push(m);
    });
    for(const meshes of batches.values()){
      if(meshes.length<2)continue;
      const first=meshes[0],mesh=new T.InstancedMesh(first.geometry,first.material,meshes.length);
      meshes.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrixWorld);singles.push(v);});
      mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;group.add(mesh);
    }
    for(const m of singles)m.removeFromParent();
  }
  function world(scene) {
    const time=atmosphere(scene),staticProps=new T.Group();scene.add(staticProps);
    const p=staticProps, C=SplashCourse;
    const sun=new T.DirectionalLight(0xffeed0,2.15);sun.position.set(-13,22,9);
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-23,right:24,top:27,bottom:-24,near:1,far:85});
    sun.shadow.normalBias=.035;sun.shadow.bias=-.00045;sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun,new T.HemisphereLight(0xd8f3ff,0xf6ca9f,1.8));
    scene.fog=new T.FogExp2(0xbceaf1,.0084);
    const deck=deckMaterial(), joist=color(0x37768a);
    const glass=new T.MeshPhongMaterial({color:0x66dcc9,transparent:true,opacity:.23,depthWrite:false,envMap:env,reflectivity:.32,shininess:105});
    for(const side of [-1,1]){
      box(p,color(0xab7862),side*3.9,-.31,-3.2,1.85,.55,30.5);
      object(p,new T.PlaneGeometry(1.85,30.5),deck,[side*3.9,-.022,-3.2],[1,1,1],[-PI/2,0,0]);
      box(p,tintedChrome,side*2.98,-.055,-3.2,.14,.12,30.5);
      box(p,joist,side*2.82,-.41,-3.2,.12,.25,30.5);
    }
    for(let j=0;j<10;j++){
      const z=10.52-j*3.05;
      const pane=box(p,glass,0,-.09,z,5.94,.085,2.94);pane.castShadow=false;
      box(p,joist,0,-.28,z-1.48,6,.41,.12);
      box(p,tintedChrome,0,-.025,z-1.48,6,.035,.075);
      for(const side of [-1,1]){
        box(p,ivory,side*2.72,-.032,z-1.36,.31,.012,.036);
        box(p,ivory,side*2.85,-.032,z-1.23,.036,.012,.29);
      }
    }
    const castOnGlass=object(p,new T.PlaneGeometry(5.9,30.5),new T.ShadowMaterial({opacity:.21,depthWrite:false}),[0,-.024,-3.2],[1,1,1],[-PI/2,0,0]);
    castOnGlass.castShadow=false;castOnGlass.renderOrder=2;
    for(const sign of [-1,1]){
      const x=sign*4.68;
      box(p,ivory,x,.18,-3.2,.45,.42,30.5);
      for(let k=0;k<10;k++){
        const z=10.4-k*3.03;box(p,k%2?aqua:ivory,x,.55,z,.42,.67,2.98);
        box(p,k%2?blue:orange,x,.89,z,.46,.105,3.0);
        tube(p,navy,x,-.45,z,.15,1.65);
      }
      box(p,ivory,sign*3.9,.003,-3,.085,.014,28.6);
      for(let i=0;i<27;i++)box(p,orange,sign*3.66,.006,10-i,.10,.016,.29);
    }
    for(const z of [8, -12.3])for(let j=0;j<16;j++)for(let k=0;k<2;k++)
      box(p,(k+j)%2?ivory:blue,(j-7.5)*.48,.004,z+k*.44,.48,.016,.44);
    box(p,ivory,0,.42,-17.08,9.54,.87,.5);box(p,aqua,0,.9,-17.08,9.65,.13,.56);
    for(const side of [-1,1]){
      tube(p,ivory,side*4.7,2.8,-15.85,.135,5.6);
      tube(p,orange,side*4.7,1.19,-15.85,.19,1.8);orb(p,chrome,side*4.7,5.7,-15.85,.27);
    }
    box(p,aqua,0,4.94,-15.85,9.68,.95,.4);
    box(p,ivory,0,5.46,-15.85,10.05,.14,.59);
    label(p,'PELICAN PIER',0,4.94,-15.63,6.6,.78,'#157c92','#fff2b9');
    // Pennants follow a shallow catenary between the finish posts.
    for(let j=0;j<18;j++){
      const x=-4.65+j*.52,y=4.29-.62*(1-(x/4.65)**2);
      line(p,navy,[x,y,-15.7],[x+.52,4.29-.62*(1-((x+.52)/4.65)**2),-15.7],.016);
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-.01,0,0,.46,0,0,.28,-.62,.12],3));geo.computeVertexNormals();
      const m=[yellow,orange,ivory,aqua][j%4];m.side=T.DoubleSide;object(p,geo,m,[x,y,-15.7],[1,1,1]);
    }
    island(p,-48,-56,22,41);island(p,35,-79,24,543);island(p,-13,-96,41,34);
    // Resort island, sand spit and an offshore chrome tide observatory.
    orb(p,color(0xffdda0),25,-1.55,-19,19,2.15,24);hotel(p);
    const palms=[[9.9,-9,1.12,.72],[11.4,-21,1.39,-.7],[18,-13,1.25,-.5],[23,-4,1.55,-.9],[29,-7,1.4,.5],[8.8,-26,1.25,-.9],[15,-34,1.2,.7],[-36,-49,1,.9],[-40,-45,.85,-.6]];
    palms.forEach(([x,z,s,l],i)=>palm(p,x,.1,z,s,i*62+8,l));
    for(let j=0;j<5;j++){
      const x=11+j*2.7,z=-10+(j%2)*3.6;
      umbrella(p,x,.53,z,.9,j%2?orange:blue);
      box(p,ivory,x-.6,.82,z+1.1,.7,.17,1.7,-.16);box(p,aqua,x+.46,.82,z+1.05,.67,.15,1.78,-.16);
    }
    const bx=-14,bz=-26;orb(p,color(0xe5c384),bx,-1.3,bz,5.2,1.45,4.6);
    tube(p,ivory,bx,1.1,bz,.8,2.4);tube(p,tintedChrome,bx,3.2,bz,.41,4.2);
    ring(p,orange,bx,3.8,bz,1.35,1.35,PI/2);orb(p,chrome,bx,6.55,bz,2.13);
    const orbit=ring(p,ivory,bx,6.55,bz,2.72,2.72,1.12,.47);orbit.rotation.y=-.48;
    for(let i=0;i<8;i++){const x=-9-i*2.8,z=-3-i*.95;tube(p,i%2?orange:ivory,x,-.55,z,.15,.65);orb(p,i%2?orange:ivory,x,-.19,z,.19);}
    batch(p); return time;
  }
  function imp(tint,id) {
    const root=new T.Group(),body=new T.Group();root.add(body);
    const skin=new T.MeshPhongMaterial({color:tint,envMap:env,combine:T.MixOperation,reflectivity:.14,specular:0xa2e0e1,shininess:103});
    const sole=color(0x156685),face=color(0xffe4a8,64),dark=color(0x142f47,90);
    orb(body,skin,0,.84,0,.56,.6,.49);
    for(const s of [-1,1]){
      const ear=object(body,cone,skin,[s*.49,1.19,.01],[.17,.43,.15],[0,0,-s*.98]);ear.rotation.x=.18;
      const arm=orb(body,skin,s*.60,.69,.05,.16,.27,.17);arm.rotation.z=s*.83;
      orb(body,sole,s*.27,.15,.12,.20,.14,.29);
    }
    const collar=[orange,aqua,color(0xf89c45,70)][id%3];
    const float=ring(body,collar,0,.45,.01,.58,.57,PI/2);
    float.scale.z=.95; // inflated inner tube
    for(const s of [-1,1]){
      orb(body,ivory,s*.48,.49,.27,.14,.13,.12);
      orb(body,face,s*.185,.96,.40,.226,.228,.12);
      orb(body,dark,s*.185,.966,.495,.143,.161,.074);
      orb(body,color(0xffffff),s*.185-.041,1.027,.558,.045,.045,.023);
      const cheek=orb(body,color(0xffaa83),s*.348,.80,.346,.081,.035,.022);cheek.rotation.y=s*.60;
      for(let j=0;j<3;j++)orb(body,ivory,s*(.315+.036*j),.807+Math.sin(j)*.016,.365-j*.021,.011);
    }
    const smile=new T.CatmullRomCurve3([new T.Vector3(-.099,.755,.476),new T.Vector3(-.045,.719,.488),new T.Vector3(.026,.718,.49),new T.Vector3(.087,.76,.48)]);
    object(body,new T.TubeGeometry(smile,9,.016,7,false),dark,[0,0,0],[1,1,1]);
    orb(body,ivory,0,1.325,-.02,.43,.22,.40);
    orb(body,collar,0,1.46,-.03,.28,.11,.24);
    orb(body,collar,0,1.337,.29,.34,.037,.18);
    line(body,navy,[.0,1.48,-.01],[.07,1.67,-.04],.032);orb(body,yellow,.07,1.68,-.04,.085);
    const balloon=orb(root,bubbleMaterial,0,.88,0,.9,.97,.78);balloon.visible=false;balloon.castShadow=false;
    return {root,body,balloon};
  }
  function gun() {
    const root=new T.Group(),shell=color(0xff792a,94),dark=color(0x20465d,75),handle=color(0xe55422,83);
    // Local negative Z points downrange.
    box(root,handle,0,-.24,.12,.21,.49,.24,-.28);
    for(let j=0;j<4;j++)box(root,shell,0,-.33+j*.066,.225,.219,.025,.045,-.26);
    box(root,shell,0,-.015,-.23,.36,.218,.88);
    orb(root,shell,0,.016,-.32,.217,.167,.54);
    tube(root,ivory,0,.004,-.81,.11,.42,PI/2);
    tube(root,orange,0,.004,-1.03,.145,.16,PI/2);
    tube(root,navy,0,.004,-1.116,.094,.018,PI/2);
    tube(root,aqua,0,.004,-1.128,.057,.016,PI/2);
    for(let j=0;j<3;j++)tube(root,yellow,0,.004,-.99-j*.038,.15,.017,PI/2);
    for(const s of [-1,1]) {
      box(root,dark,s*.17,.06,-.30,.051,.05,.59);
      box(root,yellow,s*.18,-.016,-.41,.035,.049,.18);
    }
    line(root,shell,[0,-.095,-.24],[0,-.27,-.17],.042);line(root,shell,[0,-.27,-.17],[0,-.27,.05],.042);
    tube(root,ivory,0,.169,-.27,.15,.56,PI/2);
    const fluid=new T.MeshPhongMaterial({color:0x21cbe0,envMap:env,combine:T.MixOperation,reflectivity:.24,specular:0xffffff,shininess:105});
    const water=orb(root,fluid,0,.278,-.27,.152,.14,.345);
    orb(root,bubbleMaterial,0,.29,-.27,.184,.177,.407);
    tube(root,shell,0,.28,-.61,.143,.07,PI/2);
    // A clear rounded tail lets the water sit right in the player's sightline.
    ring(root,aqua,0,.29,.019,.154,.148);
    box(root,orange,0,.404,-.07,.062,.09,.12,-.18);
    ring(root,yellow,0,.474,-.09,.066,.038,0,.12);
    for(let j=0;j<4;j++)box(root,ivory,.15,.28,-.48+j*.105,.025,.016,j%2?.046:.075);
    const badge=label(root,'WH',.185,.016,-.19,.16,.063,'#134b68','#ffe98a');badge.rotation.y=PI/2;
    const glove=color(0x26486b),trim=color(0xe7cfa7),cuff=color(0x2a9ea6);
    const hand=new T.Group();root.add(hand);
    orb(hand,glove,.021,-.27,.186,.161,.173,.17);
    for(let i=0;i<3;i++)orb(hand,trim,-.089,-.20-i*.055,.114,.077,.042,.105);
    line(hand,cuff,[.03,-.34,.23],[.12,-.44,.38],.14);
    const blast=ring(root,ivory,0,.004,-1.15,.12,.12);
    blast.visible=false;
    return {root,hand,water,blast,tip:new T.Vector3(0,.004,-1.15)};
  }
  function practiceProps(scene){
    const group=new T.Group();scene.add(group);
    const painted=color(0x1689ab),melon=color(0xc5ec62),coral=color(0xff7866);
    label(group,'SPLASH DECK',0,4.94,-15.59,6.7,.81,'#144c72','#fff4bd');
    for(const [i,[x,z]] of SplashCourse.RANGE_PADS.entries()){
      const mat=[coral,melon,aqua][i%3];
      const pad=ring(group,mat,x,.034,z,.77,.77,PI/2);pad.scale.z=.16;
      for(const s of [-1,1])box(group,ivory,x+s*.94,.033,z,.21,.02,.085);
    }
    for(const [z,number] of [[0,'07'],[-7,'14'],[-14,'21']]){
      for(const side of [-1,1]){
        const x=side*4.27;
        box(group,painted,x,.83,z,.67,1.2,.26);
        box(group,yellow,x,1.47,z,.78,.10,.34);
        label(group,number+' m',x,1.05,z+.141,.63,.32,'#144c72','#ffe38c');
      }
    }
    for(const side of [-1,1]){
      const x=side*4.78;
      for(const z of [3,-6,-15]){
        tube(group,ivory,x,1.85,z,.09,2.2);
        orb(group,coral,x,2.98,z,.14);
      }
      line(group,painted,[x,2.85,3],[x,2.85,-15],.041);
      for(let i=0;i<24;i++)orb(group,[coral,ivory,aqua][i%3],x,2.81,2.65-i*.75,.077);
    }
    tube(group,chrome,-3.16,1.22,5.15,.073,2.43);
    line(group,chrome,[-3.16,2.41,5.15],[-2.65,2.41,5.15],.071);
    tube(group,aqua,-2.65,2.35,5.15,.28,.10);
    ring(group,aqua,-2.65,.055,5.15,.73,.73,PI/2);
    label(group,'SHOWER',-3.16,1.9,5.25,.77,.24,'#144c72','#dcfff1');
    batch(group);
    const shower=[];
    for(let i=0;i<18;i++){
      const angle=i*2.40,r=.25+.18*Math.sin(i);
      shower.push(orb(group,i%3? aqua:ivory,-2.65+Math.sin(angle)*r,1,5.15+Math.cos(angle)*r,.024,.086,.024));
    }
    group.userData.animate=time=>shower.forEach((drop,i)=>{drop.position.y=.14+2.10*(1-(time*1.22+i/18)%1);});
    group.visible=false;return group;
  }
  function practiceGun(id){
    if(id==='hammer')return gun();
    const root=new T.Group(),grape=color(0x8654bc,84),pink=color(0xf489aa,90),lime=color(0xb9e64e,85);
    const sea=color(0x197e8b,86),mint=color(0x57ded3,92),salmon=color(0xff856e,90),ink=color(0x234664,65);
    const plum=color(0x613d8e,64),cream=color(0xffefb6,80);
    let tip=new T.Vector3(),rotor,pearls,balloon,bands,pouch,slide;
    // A neoprene mitt and wristband anchor the toys in the same pair of hands.
    const hand=new T.Group();root.add(hand);
    orb(hand,ink,.03,-.22,.14,.155,.155,.15);line(hand,mint,[.04,-.29,.20],[.13,-.42,.38],.13);
    for(let j=0;j<3;j++)orb(hand,ivory,-.08,-.165-j*.052,.09,.067,.035,.088);
    if(id!=='melon'){
      const handle=id==='fan'?salmon:id==='pearl'?grape:sea;
      line(root,handle,[0,-.29,.12],[0,-.035,-.07],.105);
      for(let j=0;j<3;j++)orb(root,id==='pearl'?pink:mint,0,-.245+j*.06,.091-j*.039,.108,.027,.10);
      line(root,handle,[0,-.21,.019],[0,-.225,-.215],.034);
      line(root,handle,[0,-.225,-.215],[0,-.044,-.31],.034);
    }
    if(id==='fan'){
      // A ribbed scallop with an actual nozzle at the end of each of its eight flutes.
      box(root,salmon,0,-.06,-.18,.24,.25,.65,-.04);
      orb(root,salmon,0,.035,-.50,.33,.16,.48);orb(root,cream,0,.10,-.54,.30,.105,.37);
      for(let i=0;i<8;i++){
        const u=(i-3.5)/3.5,x=u*.405,y=.10+(1-u*u)*.11,z=-.94+.17*u*u;
        line(root,i%2?salmon:pink,[u*.055,.10,-.25],[x,y,z],.071);
        tube(root,cream,x,y,z,.072,.084,PI/2);tube(root,sea,x,y,z-.046,.045,.011,PI/2);
      }
      slide=orb(root,mint,0,-.115,-.58,.22,.097,.25);
      for(let j=0;j<3;j++)tube(slide,ink,0,.03,-.52+j*.48,.85,.08,PI/2);
      tip.set(0,.20,-1.01);
    }else if(id==='pearl'){
      // An open oyster cradles four luminous pearls along its spiral channel.
      orb(root,plum,0,-.01,-.36,.25,.18,.54);
      orb(root,pink,0,.12,-.35,.23,.13,.45);
      for(const side of [-1,1]){
        const lip=orb(root,grape,side*.196,.13,-.37,.093,.19,.46);lip.rotation.z=-side*.56;
        line(root,cream,[side*.205,.227,.034],[side*.222,.235,-.70],.026);
        for(let j=0;j<5;j++){
          const z=-.08-j*.135,x=side*(.246+.022*Math.sin(j*.77));
          line(root,pink,[x,.055,z+.035],[x+side*.024,.198,z-.055],.021);
        }
      }
      pearls=[];
      for(let j=0;j<4;j++){
        const bead=orb(root,cream,0,.30,-.08-j*.16,.103);
        orb(bead,bubbleMaterial,0,0,0,1.13);pearls.push(bead);
      }
      for(let j=0;j<3;j++){const z=-.74-j*.10;tube(root,j===1?pink:grape,0,.038,z,.135-j*.019,.13,PI/2);}
      ring(root,cream,0,.038,-1.016,.09);tip.set(0,.038,-1.035);
    }else if(id==='rotor'){
      orb(root,sea,0,.018,-.33,.245,.20,.51);
      for(const side of [-1,1]){
        orb(root,mint,side*.175,.092,-.20,.105,.14,.34);
        orb(root,bubbleMaterial,side*.175,.102,-.20,.124,.16,.36);
        tube(root,yellow,side*.175,.094,.087,.099,.062,PI/2);
      }
      rotor=new T.Group();rotor.position.set(0,.033,-.57);root.add(rotor);
      for(let j=0;j<6;j++){
        const a=j*TAU/6,x=Math.cos(a)*.155,y=Math.sin(a)*.155;
        tube(rotor,j%2?mint:cream,x,y,-.21,.067,.47,PI/2);
        tube(rotor,sea,x,y,-.452,.061,.032,PI/2);
      }
      ring(rotor,yellow,0,0,-.38,.205);orb(rotor,chrome,0,0,-.44,.081,.081,.14);
      // The external impeller reads in silhouette as it winds up.
      for(let j=0;j<3;j++){
        const a=j*TAU/3;const vane=orb(rotor,lime,Math.cos(a)*.175,Math.sin(a)*.175,-.03,.14,.052,.10);vane.rotation.z=a+.38;
      }
      tip.set(0,.033,-1.055);
    }else{
      // A forked pool-toy sling. Both rubber bands follow the balloon through the draw.
      line(root,lime,[0,-.30,.11],[0,.03,-.31],.12);
      for(const side of [-1,1]){
        line(root,sea,[0,.02,-.28],[side*.29,.30,-.57],.072);
        line(root,lime,[side*.29,.30,-.57],[side*.33,.41,-.61],.082);
        orb(root,pink,side*.33,.41,-.61,.087);
      }
      pouch=new T.Group();root.add(pouch);
      balloon=orb(pouch,melonMaterial,0,.32,-.41,.180,.195,.183);
      balloon.rotation.z=.27;
      for(let j=0;j<3;j++)line(root,sea,[-.05,-.27+j*.037,.10-j*.048],[.06,-.27+j*.037,.10-j*.048],.028);
      ring(root,pink,0,-.33,.13,.078,.052);
      orb(pouch,pink,0,.135,-.41,.048,.047,.042);
      bands=[-1,1].map(()=>tube(root,salmon,0,0,0,.022,1));
      tip.set(0,.33,-.65);
    }
    const blast=ring(root,cream,tip.x,tip.y,tip.z,.12,.12);blast.visible=false;
    const up=new T.Vector3(0,1,0),end=new T.Vector3(),delta=new T.Vector3();
    function animate(arm,dt,display){
      if(rotor)rotor.rotation.z+=(display?1.5:arm.spin*22)*dt;
      if(slide)slide.position.z=-.58+arm.flash*.19;
      if(pearls)pearls.forEach((p,j)=>{
        const loaded=display||j<(arm.held?arm.pearls:Math.min(arm.tank.water,1));
        p.scale.setScalar(loaded?.103:.046);
        p.position.y=.30+(arm.held&&loaded?.032:0);
      });
      if(bands){
        const draw=display?.35:arm.charge;pouch.position.z=draw*.39;
        pouch.visible=display||arm.tank.water>0;
        end.set(0,.30,-.30+pouch.position.z);
        bands.forEach((b,i)=>{
          const x=i?.33:-.33;delta.set(end.x-x,end.y-.41,end.z+.61);
          b.position.set(x,.41,-.61).addScaledVector(delta,.5);
          b.scale.y=delta.length();b.quaternion.setFromUnitVectors(up,delta.normalize());
        });
      }
    }
    return {root,hand,tip,blast,animate};
  }
  function displayStand(){
    const p=new T.Group();
    const dark=color(0x236e87,98);
    tube(p,dark,0,-.463,-.40,.80,.063);
    tube(p,tintedChrome,0,-.431,-.40,.82,.032);
    tube(p,color(0x9be2da,110),0,-.410,-.40,.797,.026);
    ring(p,ivory,0,-.388,-.40,.72,.72,PI/2).scale.z=.035;
    for(let j=0;j<24;j++){
      const a=j*TAU/24;
      box(p,j%6?dark:yellow,.755*Math.cos(a),-.388,-.4+.755*Math.sin(a),j%6?.024:.052,.012,.009,0,-a,0);
    }
    return p;
  }
  function showroom(){
    const scene=new T.Scene(),cam=new T.Camera();
    const bg=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{mist:{value:noise}},
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 st;uniform sampler2D mist;
      void main(){
        float glow=exp(-3.1*length((st-vec2(.76,.68))*vec2(1.,.84)));
        vec3 c=mix(vec3(.026,.18,.34),vec3(.12,.67,.76),glow);
        float horizon=.30+.07*st.x;
        c+=vec3(.13,.25,.24)*exp(-abs(st.y-horizon)*13.)*smoothstep(.18,.85,st.x);
        float fog=texture2D(mist,st*vec2(1.4,2.7)).r;
        c+=vec3(.09,.15,.11)*(fog-.44)*smoothstep(.18,.82,st.x);
        gl_FragColor=vec4(c,1.);
      }`});
    scene.add(new T.Mesh(new T.PlaneGeometry(2,2),bg));return {scene,cam};
  }
  window.PierArt={world,practiceProps,displayStand,showroom,imp,gun:practiceGun,ball,hoop,color,orb,box,tube,ring,line,cone,object,navy,aqua,ivory,chrome,bubbleMaterial,melonMaterial};
})();
