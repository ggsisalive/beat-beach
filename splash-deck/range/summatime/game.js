(() => {
  'use strict';
  const $=id=>document.getElementById(id), game=$('game'), canvas=$('view');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), T=window.THREE;
  try{boot();}catch(error){
    game.dataset.screen='error';$('loading').textContent='Pelican Pier needs WebGL. Open this game in a browser with hardware acceleration enabled.';
    console.error(error);
  }
  function boot(){
    const art=PierArt,C=SplashCourse, sound=new PierSound(), scene=new T.Scene();
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.autoClear=false;
    const worldTime=art.world(scene),camera=new T.PerspectiveCamera(65,1,.08,380);
    camera.rotation.order='YXZ';
    const gearScene=new T.Scene(),gearCam=new T.PerspectiveCamera(53,1,.025,8);
    const blasters=PierArmory.BLASTERS,arm=new PierArmory.Armory(weaponEvent);
    const studio=art.showroom(),stand=art.displayStand(),catalogCam=new T.OrthographicCamera(-1,1,1,-1,.01,12);
    catalogCam.position.set(-2.75,2.02,-2.70);catalogCam.lookAt(0,-.03,-.41);
    gearScene.add(stand);stand.visible=false;
    const models=blasters.map(def=>def.trick?TrickArt.toy(def.id):art.gun(def.id));
    let gun=models[0];
    for(const model of models){gearScene.add(model.root);model.root.visible=model===gun;}
    const rangeProps=art.practiceProps(scene);
    gearScene.add(new T.HemisphereLight(0xf1fdff,0xffc594,2.05));
    const keyLight=new T.DirectionalLight(0xfff5db,2.1);keyLight.position.set(-2,4,2);gearScene.add(keyLight);
    const floats=C.RANGE_PADS.map((_,id)=>{const tint=C.COLORS[id%C.COLORS.length];const imp=art.imp(tint,id);scene.add(imp.root);return imp;});
    const seaBubbles=[[1.0,2.4,.28,.19],[1.36,2.73,-.28,.103],[-.92,1.94,.51,.135],[-1.03,2.23,.32,.063],[.87,1.9,1.11,.068]].map(([x,y,z,r])=>{
      const mesh=art.orb(scene,art.bubbleMaterial,x,y,z,r);mesh.castShadow=false;return {mesh,x,y,z};
    });
    const keys=new Set(),player=new T.Vector3(),aimDir=new T.Vector3(),worldPoint=new T.Vector3();
    const muzzle=new T.Vector3();
    const wet=new T.MeshPhongMaterial({color:0x57dfea,specular:0xffffff,shininess:120});
    const waveMat=new T.MeshBasicMaterial({color:0xc3fff7,transparent:true,opacity:.62,depthWrite:false});
    const beadMat=new T.MeshPhongMaterial({color:0x45d9f1,emissive:0x1a9dbf,emissiveIntensity:.48,specular:0xffffff,shininess:110});
    const projectileMats={
      hammer:beadMat,fan:art.color(0xadfff2,112),pearl:art.color(0xffe8ff,125),melon:art.melonMaterial
    };
    const jet=new T.Mesh(new T.CylinderGeometry(1,1,1,10),new T.MeshBasicMaterial({color:0x8affe7,transparent:true,opacity:.76,depthWrite:false}));
    const jetEnd=new T.Vector3(),jetStart=new T.Vector3(),jetDirection=new T.Vector3(),up=new T.Vector3(0,1,0);
    let jetLife=0;
    jet.visible=false;scene.add(jet);
    const drops=[],waves=[],shots=[];
    for(let i=0;i<96;i++){
      const mesh=new T.Mesh(art.ball,i%4===0?art.bubbleMaterial:i%3===0?art.ivory:wet);mesh.visible=false;scene.add(mesh);
      drops.push({mesh,vel:new T.Vector3(),life:0,size:0});
    }
    for(let i=0;i<10;i++){
      const mesh=new T.Mesh(art.hoop,waveMat);mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);waves.push({mesh,age:1});
    }
    for(let i=0;i<72;i++){
      const mesh=new T.Mesh(art.ball,beadMat);mesh.visible=false;scene.add(mesh);
      shots.push({mesh,pos:new T.Vector3(),dir:new T.Vector3(),velocity:new T.Vector3(),originOffset:new T.Vector3(),age:0,active:false});
    }
    let screen='loading',hole=0,imps=[],result=[],spent=0,bestChain=0,cleared=0;
    let yaw=0,pitch=0,kick=0,tilt=0,bob=0,elapsed=0,clock=0,accumulator=0,finishWait=-1;
    let popTimer=0,hintTimer=0,hitTimer=0,actualLock=false,dropIndex=0,waveIndex=0,shotIndex=0;
    let practice=false,rangeTime=0,rackInSession=false,rackChoice=0,swapLift=0;
    const triggers=new Set();
    let savedBest=null,muted=false;
    try{savedBest=Number(localStorage.getItem('summatime-best'))||null;muted=localStorage.getItem('summatime-muted')==='yes';}catch{}
    const stick={x:0,y:0,id:null},touchLook={id:null,x:0,y:0};
    const coarse=window.matchMedia('(pointer:coarse)');
    const tricks=new TrickDeck(scene,arm,{targets:()=>imps,player,trace,aim:trickAim,impact,splash,
      mark:()=>{hitTimer=.16;},sound:name=>sound.effect(name),say});
    const bankFoam=imp=>tricks.bank(imp);
    const shelves=PierArmory.shelves,shelfOf=slot=>shelves.findIndex(s=>s.includes(slot));
    function cycle(slot,delta){return (slot+delta+blasters.length)%blasters.length;}
    function setMute(v){
      muted=v;sound.mute(v);$('mute').setAttribute('aria-pressed',String(v));
      $('mute').setAttribute('aria-label',v?'Enable sound':'Mute sound');$('mute-label').textContent=v?'Sound off':'Sound on';
      try{localStorage.setItem('summatime-muted',v?'yes':'no');}catch{}
    }
    function setScreen(next){
      screen=next;game.dataset.screen=next;triggers.clear();arm.cancel();tricks.cancelGesture();jetLife=0;jet.visible=false;
      $('rack').hidden=next!=='rack';
      keys.clear();stick.x=stick.y=0;stick.id=touchLook.id=null;$('stick').firstElementChild.style.transform='';
      $('modal').hidden=!['paused','help','clear','finish'].includes(next);
      if(next!=='play'&&document.pointerLockElement===canvas)document.exitPointerLock();
      sound.playMusic(['play','title','help','clear','finish'].includes(next)&&!!sound.ctx);
    }
    function resetEffects(){
      for(const d of drops){d.life=0;d.mesh.visible=false;}
      for(const w of waves){w.age=1;w.mesh.visible=false;}
      for(const s of shots){s.active=false;s.mesh.visible=false;}
    }
    function switchModel(slot){
      gun.root.visible=false;gun=models[slot];gun.root.visible=true;
    }
    function setupSession(index,range,slot=0){
      practice=range;game.dataset.mode=range?'range':'course';rangeProps.visible=range;
      tricks.reset();hole=index;imps=range?C.spawnRange():C.spawnCourse(index);
      floats.forEach((v,i)=>v.root.visible=i<imps.length);
      arm.reset(slot);switchModel(slot);triggers.clear();resetEffects();jetLife=0;jet.visible=false;
      spent=bestChain=cleared=0;rangeTime=0;finishWait=-1;swapLift=0;
      player.set(0,1.52,7.2);yaw=0;pitch=Math.atan2(-.51,7.2);kick=tilt=bob=elapsed=0;
      hitTimer=popTimer=0;accumulator=0;hintTimer=range?7:6;
      $('toast').textContent='';$('hint').textContent=range?arm.gun.hint:C.COURSES[hole].hint;
      $('course-label').textContent=range?'Splash Deck':C.COURSES[hole].name;
      $('hole').innerHTML=range?'FREE PRACTICE <span> · 5 s respawn</span>':'<small>HOLE</small> <b id="hole-number">'+String(hole+1).padStart(2,'0')+'</b><span> / 03</span>';
      $('score-label').textContent=range?'TOTAL POPS':'IMPS CLEARED';
      $('hotbar').hidden=$('alive').hidden=!range;$('imps').hidden=range;
      updateHud();pose(0);playCamera();
    }
    function loadHole(index){setupSession(index,false);}
    function updateHud(){
      const {gun:def,tank}=arm;
      $('gun-name').textContent=def.name.toUpperCase();$('imp-count').innerHTML=practice?String(cleared):cleared+' <em>/ 3</em>';
      $('ammo').innerHTML=arm.fill?'↻ <em>Refill</em>':tank.water+' <em>/ '+def.capacity+'</em>';
      $('alive').textContent=imps.filter(imp=>imp.state!=='popped').length+' / '+imps.length+' ON DECK';
      [...$('charge').children].forEach((e,i)=>e.classList.toggle('on',i<Math.ceil(tank.water/def.capacity*6)));
      [...$('imps').children].forEach((e,i)=>e.classList.toggle('on',i<cleared));
      $('action-toy').hidden=!practice||!def.alt;$('action-toy').textContent=def.alt||'Action';
      $('hotbar').querySelectorAll('.hot-slot').forEach((e,i)=>{e.hidden=shelfOf(i)!==shelfOf(arm.slot);e.setAttribute('aria-pressed',String(i===arm.slot));});
    }
    function selectSlot(slot){
      if(!practice||slot===arm.slot)return;
      tricks.cancelGesture();arm.select(slot);triggers.clear();switchModel(slot);jetLife=0;jet.visible=false;swapLift=1;kick=tilt=0;poseGun(0);
      $('hint').textContent=arm.gun.hint;hintTimer=5;
    }
    function showChoice(slot,audition=true){
      rackChoice=slot;switchModel(slot);
      if(audition){sound.unlock();sound.playMusic(true);sound.effect('select',slot);}
      [...$('rack-list').children].forEach((e,i)=>{e.hidden=shelfOf(i)!==shelfOf(slot);e.setAttribute('aria-pressed',String(i===slot));});
      [...$('rack-shelves').children].forEach((e,i)=>e.setAttribute('aria-pressed',String(i===shelfOf(slot))));
      $('rack-hint').textContent=blasters[slot].hint;
      $('rack-controls').hidden=!blasters[slot].alt||coarse.matches;
    }
    function rack(inSession=false){
      rackInSession=inSession;setScreen('rack');rangeProps.visible=true;
      $('course-label').textContent='Splash Deck';$('enter-range').querySelector('span').textContent=inSession?'Equip & resume':'Enter range';
      showChoice(inSession?arm.slot:rackChoice,false);
      $('rack-list').children[rackChoice].focus({preventScroll:true});
    }
    function leaveRack(equip){
      if(!equip&&!rackInSession){title();return;}
      if(rackInSession){
        switchModel(arm.slot);
        if(equip){selectSlot(rackChoice);activate();}
        else showPause();
      }else{setupSession(0,true,rackChoice);activate();}
    }
    blasters.forEach((def,i)=>{
      for(const [id,cls,choose] of [['rack-list','rack-slot',showChoice],['hotbar','hot-slot',selectSlot]]){
        const button=document.createElement('button');button.className=cls;button.style.setProperty('--paint',def.color);
        button.setAttribute('aria-label',def.key+' '+def.name);button.title=def.name+' · '+def.type;
        button.innerHTML=id==='rack-list'?'<b>'+String(i+1).padStart(2,'0')+'</b><strong>'+def.name+'</strong><small>'+def.type+'</small>':
          '<b>'+def.key+'</b><span>'+def.short+'</span>';
        button.onclick=()=>choose(i);if(id==='hotbar')$('hot-next').before(button);else $(id).append(button);
      }
    });
    [...$('rack-shelves').children].forEach((button,i)=>button.onclick=()=>showChoice(shelves[i][0]));
    $('hot-prev').onclick=()=>selectSlot(cycle(arm.slot,-1));$('hot-next').onclick=()=>selectSlot(cycle(arm.slot,1));
    function recordText(){return savedBest?'COURSE BEST  ·  '+savedBest+' SHOTS':'';}
    function title(){
      loadHole(0);setScreen('title');$('course-label').textContent='Pelican Pier';$('title-record').textContent=recordText();
      $('start').focus({preventScroll:true,focusVisible:false});titleCamera();
    }
    function activate(){
      setScreen('play');prev=performance.now();poseGun(0);sound.unlock();sound.playMusic(true);actualLock=false;canvas.focus({preventScroll:true});
      if(!coarse.matches){try{const pending=canvas.requestPointerLock?.();pending?.catch(()=>{});}catch{}}
    }
    function newGame(){result=[];loadHole(0);activate();}
    function modal(next,top,heading,body,cta,retry=false,home=false){
      setScreen(next);$('change-gun').hidden=true;$('modal-eyebrow').textContent=top;$('modal-title').textContent=heading;$('modal-body').innerHTML=body;
      $('continue').querySelector('span').textContent=cta;$('retry').hidden=!retry;$('home').hidden=!home;
      $('continue').focus({preventScroll:true});
    }
    function pause(){if(screen==='play')showPause();}
    function showPause(){
      if(practice){
        modal('paused','SPLASH DECK','Practice paused','<p>Each popped imp returns after five seconds. Switch toys with Q / E, the wheel, or the hotbar arrows. Use right click or F for a toy’s Action.</p>','Resume practice',false,true);
        $('change-gun').hidden=false;return;
      }
      modal('paused','PELICAN PIER','On a break','<p>'+C.COURSES[hole].hint+'</p>','Resume game',true,true);
    }
    function help(){
      sound.unlock();modal('help','COURSE GUIDE','How to play',
        '<p>Clear three imps with as few shots as you can. Hit the middle of a float to send it straight. Clip one side to send it the other way. The striped bumpers bounce imps back into play.</p>'+
        (coarse.matches?'<dl><div><dt>Move</dt><dd>Left pad</dd></div><div><dt>Aim</dt><dd>Drag the view</dd></div><div><dt>Shoot / refill</dt><dd>Right buttons</dd></div></dl>':
        '<dl><div><dt>Move</dt><dd>W A S D</dd></div><div><dt>Aim</dt><dd>Mouse or arrow keys</dd></div><div><dt>Fire</dt><dd>Click or Space</dd></div><div><dt>Refill / pause</dt><dd>R / Esc</dd></div></dl>'),'Back to title');
    }
    function conclude(){
      result[hole]={shots:spent,chain:bestChain};sound.effect('win');
      const split='<div class="split"><span>Shots used</span><b>'+spent+'</b></div><div class="split"><span>Biggest chain</span><b>'+bestChain+' / 3 imps</b></div>';
      if(hole+1<C.COURSES.length){modal('clear',C.COURSES[hole].name.toUpperCase(),spent===1?'Hole in one!':'Hole clear!',split,'Next hole',true,true);return;}
      const total=result.reduce((n,s)=>n+s.shots,0);
      if(!savedBest||total<savedBest){savedBest=total;try{localStorage.setItem('summatime-best',String(total));}catch{}}
      const scorecard=C.COURSES.map((c,i)=>'<div class="split"><span>'+c.name+'</span><b>'+result[i].shots+'</b></div>').join('');
      modal('finish','PELICAN PIER  /  SCORECARD',total===3?'Perfect round!':'Course clear!',scorecard+'<div class="split"><b>Total shots</b><b>'+total+'</b></div><p>Personal best · '+savedBest+' shots</p>','Play again',false,true);
    }
    function advance(){
      if(screen==='help')title();else if(screen==='paused')activate();else if(screen==='clear'){loadHole(hole+1);activate();}else if(screen==='finish')newGame();
    }
    function say(text,time=1){$('toast').textContent=text;popTimer=time;}
    function pulse(x,z,y=.05){
      const w=waves[waveIndex++%waves.length];w.age=0;w.mesh.visible=true;w.mesh.position.set(x,y,z);w.mesh.scale.set(.18,.18,.18);
    }
    function splash(x,y,z,n,force=1){
      for(let i=0;i<n;i++){
        const d=drops[dropIndex++%drops.length],a=Math.random()*Math.PI*2,s=(.6+Math.random()*2.8)*force;
        d.life=.23+Math.random()*.47;d.size=(.035+Math.random()*.07)*force;
        d.vel.set(Math.cos(a)*s,(1.2+Math.random()*3)*force,Math.sin(a)*s);
        d.mesh.position.set(x,y,z);d.mesh.visible=true;d.mesh.scale.set(d.size,d.size*1.6,d.size);
      }
    }
    function impact(type,imp){
      const chain=imp.chain;
      if(type==='soak'){splash(imp.x,1.0,imp.z,4,.65);return;}
      if(type==='launch'){
        bestChain=Math.max(bestChain,chain.count);sound.effect('launch',chain.count);
        splash(imp.x,1.05,imp.z,9);
        if(chain.count>1)say(chain.count===2?'Double splash!':chain.count===3?'Triple splash!':chain.count+'× splash!',1.1);
      }else if(type==='bank'){sound.effect('bank');splash(imp.x,.72,imp.z,9);if(chain.count<3)say('Bank shot!',.65);}
      else if(type==='pop'){
        cleared++;if(practice)imp.returnAt=rangeTime+C.RETURN_SECONDS;
        splash(imp.x,1.12,imp.z,22,1.35);pulse(imp.x,imp.z);sound.effect('pop');updateHud();
        if(!practice&&cleared===3)finishWait=1.0;
      }
    }
    function refillTank(){if(screen==='play'&&finishWait<0)arm.refill();}
    function action(){if(screen==='play'&&practice)arm.alternate();}
    function press(source){
      if(screen!=='play'||finishWait>=0||triggers.has(source))return;
      triggers.add(source);if(triggers.size===1)arm.press();
    }
    function release(source){if(triggers.delete(source)&&!triggers.size)arm.release();}
    function weaponEvent(kind,data){
      if(kind==='hud'){updateHud();return;}
      if(kind==='fill')tricks.cancelGesture();
      if(kind==='trick'){
        const before=arm.tank.water;tricks.input(data);
        if(before>arm.tank.water){tilt=Math.min(.82,tilt+.32);kick+=arm.gun.id==='lost'?.028:.006;}
        return;
      }
      if(kind!=='shot'){sound.effect(kind,data);return;}
      const {gun:def,power}=data;
      playCamera();camera.getWorldDirection(aimDir);
      // Read the animated nozzle in the weapon camera, then converge on the world reticle.
      gun.root.updateMatrixWorld(true);muzzle.copy(gun.tip).applyMatrix4(gun.root.matrixWorld).project(gearCam);
      worldPoint.set(muzzle.x,muzzle.y,.25).unproject(camera).sub(camera.position).normalize();
      const chain={count:0,banks:0},count=def.id==='fan'?8:1;
      for(let i=0;i<count;i++){
        const s=shots[shotIndex++%shots.length];
        s.active=true;s.age=0;s.power=power;s.def=def;s.chain=chain;s.pos.copy(camera.position);s.dir.copy(aimDir);
        if(count>1){
          const wide=(i-3.5)/3.5*.185,high=[-.035,.023,.055,-.012,.015,-.051,.03,-.018][i];
          s.dir.x+=Math.cos(yaw)*wide;s.dir.z-=Math.sin(yaw)*wide;s.dir.y+=high;s.dir.normalize();
        }
        s.velocity.copy(s.dir).multiplyScalar(def.id==='melon'?10+power*18:def.speed);
        if(def.id==='melon')s.velocity.y+=1.85;
        s.originOffset.copy(worldPoint).sub(aimDir);s.pos.addScaledVector(s.dir,.28);
        s.mesh.position.copy(s.pos).add(s.originOffset);
        s.mesh.material=projectileMats[def.id]||beadMat;
        const size=def.size*(def.id==='melon'?1+power*.30:1);
        s.mesh.scale.set(size,size,size*(def.id==='hammer'?3.2:def.id==='fan'?1.65:1.07));
        s.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),s.dir);
        s.mesh.visible=def.id!=='rotor';
        if(def.id==='rotor'){
          travel(s,33);jetEnd.copy(s.pos);jetLife=.11;s.active=false;
        }
      }
      spent++;kick=def.kick*(def.id==='melon'?.45+power*.65:1);
      tilt=Math.min(1.25,tilt+def.kick*16);hintTimer=0;$('hint').textContent='';
      sound.effect(def.id==='hammer'?'fire':def.id,power);
    }
    function soakArea(s,direct){
      const r=1.45+s.power*2.3;
      splash(s.pos.x,s.pos.y,s.pos.z,20,1.28);pulse(s.pos.x,s.pos.z);
      for(const imp of imps){
        if(imp.state!=='idle')continue;
        const x=imp.x-s.pos.x,z=imp.z-s.pos.z,d=Math.hypot(x,z,1-s.pos.y);
        if(imp!==direct&&d>r)continue;
        C.soak(imp,1,imp===direct?s.dir.x:x,imp===direct?s.dir.z:z,0,s.chain,impact);hitTimer=.16;
      }
    }
    function trickAim(){
      playCamera();gun.root.updateMatrixWorld(true);
      const tip=gun.tip.clone().applyMatrix4(gun.root.matrixWorld).project(gearCam);
      tip.z=.25;tip.unproject(camera).sub(camera.position).normalize().multiplyScalar(.97).add(camera.position);
      return {origin:camera.position.clone(),dir:camera.getWorldDirection(new T.Vector3()),muzzle:tip};
    }
    function trace(origin,dir,distance){
      let nearest=distance,hit=null,wallAxis=null;
      for(const [axis,bound] of [['x',-C.WALL],['x',C.WALL],['z',C.BACK],['z',C.FRONT],['y',0]]){
        if(Math.abs(dir[axis])<1e-7)continue;
        const k=(bound-origin[axis])/dir[axis];if(k<0||k>nearest)continue;
        if(axis!=='y'&&origin.y+dir.y*k>1.02)continue;
        nearest=k;wallAxis=axis;
      }
      for(const imp of imps){
        if(imp.state!=='idle')continue;
        const dx=(origin.x-imp.x)/.72,dy=(origin.y-.89)/.86,dz=(origin.z-imp.z)/.66;
        const ax=dir.x/.72,ay=dir.y/.86,az=dir.z/.66;
        const a=ax*ax+ay*ay+az*az,b=dx*ax+dy*ay+dz*az,c=dx*dx+dy*dy+dz*dz-1,disc=b*b-a*c;
        if(disc<0)continue;
        const k=Math.max(0,(-b-Math.sqrt(disc))/a);
        if((-b+Math.sqrt(disc))/a<0||k>nearest)continue;
        nearest=k;hit=imp;wallAxis=null;
      }
      return {point:origin.clone().addScaledVector(dir,nearest),distance:nearest,target:hit,wall:!!wallAxis,axis:wallAxis};
    }
    function travel(s,distance){
      const {point,target:hit,wall}=trace(s.pos,s.dir,distance);s.pos.copy(point);
      if(!hit&&!wall)return false;
      if(s.def.id==='melon')soakArea(s,hit);
      else if(hit){
        const len=Math.hypot(s.dir.x,s.dir.z)||1,dx=s.dir.x/len,dz=s.dir.z/len;
        const off=clamp(((-dz)*(s.pos.x-hit.x)+dx*(s.pos.z-hit.z))/.72,-1,1);
        C.soak(hit,s.def.dose,dx,dz,off,s.chain,impact);hitTimer=.16;
      }else{
        const spray=s.def.id==='fan'||s.def.id==='rotor';
        splash(s.pos.x,Math.max(.06,s.pos.y),s.pos.z,spray?3:11);
        if(!spray){pulse(s.pos.x,s.pos.z);sound.effect('wall');}
      }
      return true;
    }
    function updateShots(dt){
      for(const s of shots){
        if(!s.active)continue;
        if(s.def.id==='melon'){s.velocity.y-=10.8*dt;s.dir.copy(s.velocity).normalize();}
        s.age+=dt;
        const collided=travel(s,s.velocity.length()*dt);
        s.mesh.position.copy(s.pos).addScaledVector(s.originOffset,Math.max(0,1-s.age/.11));
        if(collided||s.age>2.5){s.active=false;s.mesh.visible=false;}
      }
    }
    function playCamera(){
      camera.position.copy(player);camera.position.y+=Math.sin(bob*2)*.021;
      camera.rotation.set(pitch+kick,yaw,0,'YXZ');camera.updateMatrixWorld();
    }
    function titleCamera(){
      const portrait=camera.aspect<.85;
      camera.position.set(portrait?-.83:-2.5,portrait?1.72:1.48,portrait?6.2:3.75);
      camera.lookAt(portrait?-.32:-.65,portrait?-2.15:1.56,-6.5);camera.updateMatrixWorld();
    }
    function pose(dt){
      const titleView=screen==='title'||screen==='help';
      seaBubbles.forEach(({mesh,x,y,z},i)=>{
        mesh.visible=titleView;
        if(titleView)mesh.position.set(x+.07*Math.sin(clock*.74+i),y+.095*Math.sin(clock*1.08+i),z);
      });
      for(let i=0;i<imps.length;i++){
        const imp=imps[i],v=floats[i],hero=titleView&&i===0,flying=imp.state==='flying';
        v.root.visible=imp.state!=='popped';if(!v.root.visible)continue;
        const idle=clock*2.4+i*1.93,inflate=flying?1+Math.min(imp.age*3,.32):1+imp.soak*.20;
        const scale=hero?(camera.aspect<.85?1.49:1.52):1;
        v.root.position.set(imp.x,flying?.24+Math.abs(Math.sin(imp.age*9))*.52:Math.sin(idle)*.036+.035,imp.z);
        v.root.scale.setScalar(scale);
        v.balloon.visible=flying;
        if(flying){
          v.balloon.scale.set(inflate*(.81+Math.sin(imp.age*16)*.05),inflate*.89,inflate*.82);
          v.balloon.rotation.z=Math.sin(imp.age*12)*.3;
        }
        v.body.scale.set(inflate,inflate*(1+Math.sin(idle)*.018),inflate);
        v.body.rotation.set(flying?-imp.age*6:.025*Math.sin(idle),flying?imp.age*1.8:(hero?-.34:-.07)+Math.sin(idle*.61)*.12,
          flying?-imp.vx*.046:Math.sin(idle)*.045);
      }
      for(const d of drops){if(d.life<=0)continue;d.life-=dt;d.mesh.visible=d.life>0;d.vel.y-=9.8*dt;d.mesh.position.addScaledVector(d.vel,dt);
        const v=d.size*clamp(d.life*6,0,1);d.mesh.scale.set(v,v*1.35,v);}
      for(const w of waves){if(w.age>=.52)continue;w.age+=dt;w.mesh.visible=w.age<.52;
        const s=.2+w.age*3.5;w.mesh.scale.set(s,s,Math.max(.012,.13*(1-w.age/.52)));}
    }
    function fullStep(dt){
      elapsed+=dt;arm.tick(dt);jetLife=Math.max(0,jetLife-dt);swapLift=Math.max(0,swapLift-dt*4.5);kick*=Math.exp(-dt*12);tilt*=Math.exp(-dt*8.2);
      yaw+=((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0))*1.46*dt;
      pitch=clamp(pitch+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0))*1.05*dt,-1.1,1.15);
      const side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stick.x;
      const forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-stick.y;
      const div=Math.max(1,Math.hypot(side,forward)),speed=4.45*dt/div;
      player.x=clamp(player.x+(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,-C.WALL+.32,C.WALL-.32);
      player.z=clamp(player.z+(-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed,C.BACK+.35,C.FRONT-.35);
      if(Math.abs(side)+Math.abs(forward)>.05)bob+=dt*8;
      if(practice){C.driftRangeTargets(imps,dt);tricks.tick(dt);}
      C.update(imps,dt,impact,practice?bankFoam:null);updateShots(dt);
      if(popTimer>0&&(popTimer-=dt)<=0)$('toast').textContent='';
      if(hintTimer>0&&(hintTimer-=dt)<=0)$('hint').textContent='';
      hitTimer=Math.max(0,hitTimer-dt);
      if(finishWait>=0&&(finishWait-=dt)<0)conclude();
    }
    function poseGun(dt){
      const display=screen==='rack',fraction=arm.tank.water/arm.gun.capacity;
      gun.hand.visible=!display;stand.visible=display;
      if(display){
        const turn=.33*Math.sin(clock*.52);
        gun.root.rotation.set(.015,turn,-.035);
        gun.root.position.set(.4*Math.sin(turn),.085+.016*Math.cos(clock*1.5),-.4+.4*Math.cos(turn));
        gun.root.scale.setScalar(1);
      }else{
        const sw=Math.min(1.05,camera.aspect*.55),pump=arm.fill?Math.sin(Math.PI*arm.fill/arm.gun.refill):0;
        gun.root.position.set(.365*sw+Math.sin(bob)*.009,-.30+Math.cos(bob*2)*.007-pump*.13-swapLift*.14,-.74+tilt*.105);
        gun.root.rotation.set(.066+tilt*.25-pump*.36,.31,-.105-tilt*.065-pump*.24);
        gun.root.scale.setScalar(.49);
      }
      if(gun.water){
        const fill=display?1:fraction;
        gun.water.position.y=.259+.021*fill+Math.sin(elapsed*18)*tilt*.025;
        gun.water.scale.y=.082+.067*fill;gun.water.rotation.x=Math.sin(elapsed*19)*tilt*.22;
      }
      gun.animate?.(arm,dt,display,tricks);
      gun.blast.visible=!display&&arm.flash>.2&&arm.gun.id!=='rotor';
      if(gun.blast.visible){
        const age=1-arm.flash;
        gun.blast.scale.set(.10+age*.19,.10+age*.19,.07*(1-age));gun.blast.position.z=gun.tip.z-age*.42;
      }
      jet.visible=!display&&jetLife>0;
      if(jet.visible){
        gun.root.updateMatrixWorld(true);muzzle.copy(gun.tip).applyMatrix4(gun.root.matrixWorld).project(gearCam);
        jetStart.set(muzzle.x,muzzle.y,.25).unproject(camera).sub(camera.position).normalize().multiplyScalar(.97).add(camera.position);
        jetDirection.copy(jetEnd).sub(jetStart);
        const width=.044+.014*Math.sin(elapsed*80);
        jet.scale.set(width,jetDirection.length(),width);
        jet.position.copy(jetStart).lerp(jetEnd,.5);jet.quaternion.setFromUnitVectors(up,jetDirection.normalize());
      }
    }
    function renderCatalog(){
      renderer.render(studio.scene,studio.cam);renderer.clearDepth();
      const w=game.clientWidth,h=game.clientHeight,tall=w/h<.8;
      const x=tall?0:w*.44,y=tall?h*.56:h*.11,cw=tall?w:w*.55,ch=tall?h*.38:h*.79;
      const aspect=cw/ch,half=Math.max(.62,.95/aspect);
      catalogCam.left=-half*aspect;catalogCam.right=half*aspect;catalogCam.top=half;catalogCam.bottom=-half;
      catalogCam.updateProjectionMatrix();renderer.setViewport(x,y,cw,ch);
      renderer.render(gearScene,catalogCam);renderer.setViewport(0,0,w,h);
    }
    function resize(){
      const w=game.clientWidth,h=game.clientHeight;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45,1700/w));
      renderer.setSize(w,h,false);camera.aspect=gearCam.aspect=w/h;
      camera.updateProjectionMatrix();gearCam.updateProjectionMatrix();
      if(screen==='title'||screen==='help')titleCamera();
    }
    function look(x,y){
      yaw-=clamp(x,-150,150)*.0022;const change=-clamp(y,-120,120)*.0021;pitch=clamp(pitch+change,-1.1,1.15);
      if(change<0)kick=Math.max(0,kick+change*.5);
    }
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===canvas){if(screen!=='play'){document.exitPointerLock();return;}actualLock=true;}
      else if(actualLock){actualLock=false;pause();}
    });
    canvas.addEventListener('mousemove',e=>{if(screen==='play'&&!coarse.matches)look(e.movementX,e.movementY);});
    document.addEventListener('mousemove',e=>{if(screen==='play'&&actualLock&&e.target!==canvas)look(e.movementX,e.movementY);});
    canvas.addEventListener('pointerdown',e=>{
      if(screen!=='play')return;
      if(e.pointerType==='touch'){if(touchLook.id===null){touchLook.id=e.pointerId;touchLook.x=e.clientX;touchLook.y=e.clientY;canvas.setPointerCapture(e.pointerId);}}
      else if(e.button===0)press('mouse');else if(e.button===2){e.preventDefault();action();}
    });
    window.addEventListener('pointerup',e=>{if(e.button===0)release('mouse');});
    canvas.addEventListener('wheel',e=>{if(screen==='play'&&practice&&e.deltaY){e.preventDefault();selectSlot((arm.slot+Math.sign(e.deltaY)+blasters.length)%blasters.length);}}, {passive:false});
    canvas.addEventListener('pointermove',e=>{if(screen==='play'&&e.pointerId===touchLook.id){look((e.clientX-touchLook.x)*2,(e.clientY-touchLook.y)*2);touchLook.x=e.clientX;touchLook.y=e.clientY;}});
    const releaseLook=e=>{if(touchLook.id===e.pointerId)touchLook.id=null;};canvas.addEventListener('pointerup',releaseLook);canvas.addEventListener('pointercancel',releaseLook);
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    const pad=$('stick');function padMove(e){if(stick.id!==e.pointerId)return;const r=pad.getBoundingClientRect();
      stick.x=clamp((e.clientX-r.left-r.width/2)/(r.width*.38),-1,1);stick.y=clamp((e.clientY-r.top-r.height/2)/(r.height*.38),-1,1);
      pad.firstElementChild.style.transform='translate('+stick.x*21+'px,'+stick.y*21+'px)';}
    pad.onpointerdown=e=>{stick.id=e.pointerId;pad.setPointerCapture(e.pointerId);padMove(e);};pad.onpointermove=padMove;
    pad.onpointerup=pad.onpointercancel=e=>{if(stick.id===e.pointerId){stick.id=null;stick.x=stick.y=0;pad.firstElementChild.style.transform='';}};
    $('squirt').onpointerdown=e=>{e.preventDefault();$('squirt').setPointerCapture(e.pointerId);press('touch');};
    $('squirt').onpointerup=()=>release('touch');$('squirt').onpointercancel=()=>{triggers.delete('touch');arm.cancel();tricks.cancelGesture();};$('refill').onpointerdown=e=>{e.preventDefault();refillTank();};
    $('action-toy').onpointerdown=e=>{e.preventDefault();action();};
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.code==='Escape'){if(screen==='help')title();else if(screen==='rack')leaveRack(false);else pause();return;}
      if(screen==='rack'||(screen==='play'&&practice)){
        const digit=e.code.match(/^(?:Digit|Numpad)([0-9])$/)?.[1];
        const key=digit||({Minus:'-',Equal:'=',Backslash:'\\'})[e.code];
        let slot=blasters.findIndex(g=>g.key===key);
        if(e.code==='KeyQ'||e.code==='KeyE')slot=cycle(screen==='rack'?rackChoice:arm.slot,e.code==='KeyQ'?-1:1);
        if(slot>=0){e.preventDefault();if(!e.repeat){if(screen==='rack')showChoice(slot);else selectSlot(slot);}return;}
      }
      if(screen!=='play')return;
      if(['Space','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyW','KeyA','KeyS','KeyD','KeyR','KeyP'].includes(e.code))e.preventDefault();
      keys.add(e.code);if(e.repeat)return;
      if(e.code==='Space')press('key');if(e.code==='KeyF')action();if(e.code==='KeyR')refillTank();if(e.code==='KeyP')pause();
    });
    window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')release('key');});
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    $('range-start').onclick=()=>rack(false);$('enter-range').onclick=()=>leaveRack(true);
    $('rack-back').onclick=()=>leaveRack(false);$('change-gun').onclick=()=>rack(true);
    $('start').onclick=newGame;$('how').onclick=help;$('continue').onclick=advance;$('pause').onclick=pause;
    $('retry').onclick=()=>{loadHole(hole);activate();};$('home').onclick=title;
    $('mute').onclick=()=>{sound.unlock();setMute(!muted);sound.playMusic(screen!=='paused');};
    window.addEventListener('resize',resize);
    let prev=performance.now();
    function frame(now){
      const realDt=Math.max(0,(now-prev)/1000),dt=Math.min(realDt,.10);prev=now;
      if(!document.hidden){
        if(screen!=='paused'){clock+=dt;worldTime.value=clock;}
        if(screen==='play'){
          if(practice){
            rangeTime+=realDt;
            C.returnTargets(imps,rangeTime,imp=>{pulse(imp.x,imp.z);splash(imp.x,.24,imp.z,7,.65);updateHud();});
          }
          accumulator+=dt;while(accumulator>=1/120&&screen==='play'){fullStep(1/120);accumulator-=1/120;}
          playCamera();$('hud').querySelector('.reticle').classList.toggle('hit',hitTimer>0);
          if(practice){
            const state=tricks.status(arm.gun.id).replace('Action',coarse.matches?(arm.gun.alt||'Action'):'F / RMB');
            if($('toy-status').textContent!==state)$('toy-status').textContent=state;
            rangeProps.userData.animate(elapsed);
          }
        }
        pose(screen==='paused'?0:dt);sound.update();
        const showGun=['play','paused','rack'].includes(screen);if(showGun)poseGun(screen==='paused'?0:dt);
        renderer.clear();
        if(screen==='rack')renderCatalog();
        else{
          renderer.render(scene,camera);
          if(showGun){renderer.clearDepth();renderer.render(gearScene,gearCam);}
        }
      }
      requestAnimationFrame(frame);
    }
    setMute(muted);resize();$('range-start').disabled=$('start').disabled=false;title();
    const query=new URLSearchParams(location.search);
    if(query.get('mode')==='range'){rackChoice=Math.max(0,blasters.findIndex(g=>g.id===query.get('toy')));rack(false);}
    requestAnimationFrame(frame);
  }
})();
