/* Interactive range props live in world space, so deployed toys survive a blaster swap. */
(function(){
  const T=THREE,C=SplashCourse,A=PierArt;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const up=v(0,1,0),clamp=T.MathUtils.clamp,PI=Math.PI;
  const white=A.ivory,jade=A.aqua,pink=A.color(0xff83ac),foam=A.color(0xfba640);
  const water=new T.MeshBasicMaterial({color:0x83efff,transparent:true,opacity:.76,depthWrite:false});
  const wash=new T.MeshBasicMaterial({color:0x47e4ee,transparent:true,opacity:.69,depthWrite:false});
  const rod=new T.CylinderGeometry(1,1,1,9),block=new T.BoxGeometry();
  function mesh(parent,geometry,material){const m=new T.Mesh(geometry,material);parent.add(m);return m;}
  function connect(m,a,b,r){
    m.position.copy(a).lerp(b,.5);const axis=v().subVectors(b,a);
    m.scale.set(r,Math.max(.001,axis.length()),r);if(axis.lengthSq())m.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function clampDeck(p){p.x=clamp(p.x,-C.WALL+.08,C.WALL-.08);p.z=clamp(p.z,C.BACK+.08,C.FRONT-.08);return p;}
  function deckRayEnd(start,dir,maxDistance){
    let distance=maxDistance;
    for(const [axis,lo,hi] of [['x',-C.WALL+.08,C.WALL-.08],['z',C.BACK+.08,C.FRONT-.08]]){
      const component=dir[axis];
      if(Math.abs(component)>1e-6)distance=Math.min(distance,((component>0?hi:lo)-start[axis])/component);
    }
    return start.clone().addScaledVector(dir,Math.max(0,distance));
  }
  function center(imp){return v(imp.x,.92,imp.z);}
  const chain=()=>({count:0,banks:0});
  function closestOnSegment(p,a,b){
    const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
    return v(a.x+dx*t,a.y,a.z+dz*t);
  }
  class TrickDeck{
    constructor(scene,arm,io){
      this.root=new T.Group();scene.add(this.root);this.arm=arm;this.io=io;this.reset();
    }
    reset(){
      if(this.anchors)this.clearAnchors();
      this.root.clear();this.effects=[];this.anchors=[];this.rope=null;this.reel=null;
      this.bubbles=[];this.coin=null;this.strokes=[];this.noodles=[];this.shark=null;this.sentry=null;
      this.gesture='';this.stroke=null;this.paintDelay=0;this.caught=0;this.catching=false;this.catchBeat=0;
      this.returns=[];this.returnDelay=.65;this.prizeIndex=0;this.spraying=false;this.routeUsed=false;
    }
    add(m,p){this.root.add(m);m.position.copy(p);return m;}
    remove(m){if(m)m.removeFromParent();}
    effect(m,duration,step){
      this.root.add(m);this.effects.push({m,age:0,duration,step});return m;
    }
    streak(a,b,mat=water,r=.04,duration=.12){
      const m=new T.Mesh(rod,mat);connect(m,a,b,r);
      this.effect(m,duration,(_,t)=>{m.scale.x=m.scale.z=r*(1-t*.8);});
    }
    ring(p,r,mat=white){
      const m=new T.Mesh(A.hoop,mat);m.position.copy(p);m.rotation.x=-PI/2;
      this.effect(m,.39,(_,t)=>m.scale.set(.12+t*r,.12+t*r,.12*(1-t)+.025));
    }
    flash(p,n=12,force=1){this.io.splash(p.x,p.y,p.z,n,force);}
    idle(){return this.io.targets().filter(t=>t.state==='idle');}
    wet(t,amount,dir,batch=chain()){
      if(t.state!=='idle')return;
      C.soak(t,amount,dir.x,dir.z,0,batch,this.io.impact);this.io.mark();
    }
    area(p,r,amount=1){
      const batch=chain();for(const t of this.idle()){
        const d=center(t).sub(p);if(d.length()>r)continue;
        if(Math.hypot(d.x,d.z)<.08)d.z=-1;this.wet(t,amount,d,batch);
      }
      this.flash(p,20,1.2);this.ring(v(p.x,.14,p.z),r);
    }
    aim(){const a=this.io.aim();return {...a,...this.io.trace(a.origin,a.dir,30)};}
    floor(a,max=23){
      const p=a.target?center(a.target):a.point.clone();
      const d=p.clone().sub(a.origin);if(d.length()>max)p.copy(a.origin).addScaledVector(d.normalize(),max);
      clampDeck(p);p.y=.085;return p;
    }
    fireLine(a,amount=1){
      this.streak(a.muzzle,a.point);this.flash(a.point,7,.7);
      if(a.target)this.wet(a.target,amount,a.dir);
    }
    pay(amount=1,gate){return this.arm.spend(amount,gate);}
    cue(name){this.io.sound(name);}
    cancelGesture(){this.gesture='';this.stroke=null;this.catching=false;this.caught=0;this.spraying=false;}
    status(id){
      switch(id){
        case 'buddy':return this.anchors.length===2?'Fire · Reel in':this.anchors.length===1?'Fire · Tag a second float or bumper':'Fire · Tag a float or bumper';
        case 'soap':return this.bubbles.length?'Fire · Pierce bubble':'Action · Blow bubble';
        case 'shark':return this.gesture==='shark'?'Painting trail':this.strokes.length?'Action · Send shark':'Hold fire · Paint trail';
        case 'dollar':return this.coin?'Fire · Hit the skipping dollar':'Action · Skip a dollar';
        case 'rain':return this.catching?'Caught '+this.caught+' / 6 · Release to return':'Hold fire · Catch blue volleys';
        case 'noodle':return this.gesture==='noodle'?'Drawing bumper · Release to set':'Hold fire · Draw foam  /  Action · Bank shot';
        case 'sprinkler':return this.sentry?'Sprinkler sweeping · Action to move':'Action · Plant sprinkler';
        case 'lost':return 'Next up · '+['Flip-flop','Folding chair','Inflatable orca'][this.prizeIndex];
        default:return '';
      }
    }
    input(phase){
      const id=this.arm.gun.id,a=this.aim();
      if(phase==='release'){
        if(id==='rain'&&this.catching)this.releaseRain(a);
        if(this.stroke)this.extendStroke(this.floor(a));
        this.gesture='';this.stroke=null;this.spraying=false;return;
      }
      const alt=phase==='alt';
      switch(id){
        case 'buddy':if(!alt)this.duckShot(a);break;
        case 'soap':if(alt)this.blowBubble(a);else this.pin(a);break;
        case 'dollar':if(alt)this.skip(a);else this.coinShot(a);break;
        case 'shark':case 'noodle':
          if(alt){
            if(id==='shark')this.sendShark();
            else if(this.pay()){this.fireLine(a);this.cue('fire');}
          }else this.startStroke(id,a);
          break;
        case 'rain':if(!alt){this.catching=true;this.catchBeat=0;this.cue('unfold');}break;
        case 'sprinkler':if(alt)this.plant(a);else{this.spraying=true;this.spritz(a);}break;
        case 'lost':if(!alt)this.openDrain(a);break;
      }
    }
    clearAnchors(){
      for(const a of this.anchors){this.remove(a.duck);if(a.target)a.target.tethered=false;}
      this.anchors=[];this.remove(this.rope);this.rope=null;this.reel=null;
    }
    anchorPos(a){return a.target?center(a.target):a.p;}
    duckShot(a){
      if(this.reel)return;
      if(this.anchors.length===2){
        this.reel={age:0,start:this.anchors.map(e=>this.anchorPos(e).clone()),dir:a.dir.clone()};
        this.cue('squeak');this.io.say('Reel them in!',.7);return;
      }
      if(!a.target&&(!a.wall||a.axis==='y')){this.io.say('Aim at an imp or a bumper',.8);return;}
      if(this.anchors.length&&(this.anchors[0].target===a.target||(!a.target&&!this.anchors[0].target))){this.io.say('Choose a different anchor',.7);return;}
      if(!this.pay())return;
      const p=a.target?center(a.target):a.point.clone();
      const duck=this.add(TrickArt.duck(),p);duck.scale.setScalar(.76);duck.rotation.y=-.45;
      if(a.target)a.target.tethered=true;
      this.anchors.push({target:a.target,p,duck});this.streak(a.muzzle,p,A.color(0xffdc60),.04);this.cue('squeak');
      if(this.anchors.length===2)this.rope=mesh(this.root,rod,A.color(0xf38d48));
    }
    updateDucks(dt){
      if(!this.anchors.length)return;
      if(this.anchors.some(a=>a.target&&a.target.state!=='idle')){this.clearAnchors();return;}
      if(this.reel){
        const r=this.reel;r.age+=dt;const k=clamp((r.age-.16)/.34,0,1),[a,b]=this.anchors;
        if(a.target&&b.target){
          const mid=r.start[0].clone().lerp(r.start[1],.5);
          this.anchors.forEach((e,i)=>{const p=r.start[i].clone().lerp(mid,k*.92);e.target.x=p.x;e.target.z=p.z;});
        }else{
          const moving=a.target?0:1,fixed=1-moving,d=r.start[moving].clone().sub(r.start[fixed]);
          const sign=Math.sign(d.x*r.dir.z-d.z*r.dir.x)||1;
          d.applyAxisAngle(up,sign*k*1.25).multiplyScalar(1-k*.53);
          const p=clampDeck(r.start[fixed].clone().add(d)),t=this.anchors[moving].target;t.x=p.x;t.z=p.z;
        }
        if(k===1){
          if(a.target&&b.target){
            const dir=r.start[1].clone().sub(r.start[0]).normalize();this.wet(a.target,1,dir);
          }else{
            const t=a.target||b.target;this.wet(t,1,r.dir);
          }
          this.flash(this.anchorPos(a),12);this.clearAnchors();return;
        }
      }
      for(const a of this.anchors)a.duck.position.copy(this.anchorPos(a));
      if(this.rope)connect(this.rope,this.anchorPos(this.anchors[0]),this.anchorPos(this.anchors[1]),this.reel?.065:.038);
    }
    blowBubble(a){
      if(!this.pay())return;
      if(this.bubbles.length===3)this.remove(this.bubbles.shift().m);
      const m=this.add(new T.Mesh(A.ball,A.bubbleMaterial),a.origin.clone().addScaledVector(a.dir,1.55));
      m.scale.setScalar(.60);const speed=a.dir.clone().multiplyScalar(2.9);speed.y*=.2;
      this.bubbles.push({m,speed,age:0});this.cue('bubble');
    }
    aimAt(p,a,r){
      const d=p.clone().sub(a.origin),along=d.dot(a.dir);
      if(along<0||along>a.distance+r)return null;
      const near=a.origin.clone().addScaledVector(a.dir,along);
      return near.distanceToSquared(p)<=r*r?{near,along}:null;
    }
    pin(a){
      if(!this.pay())return;
      let best=null;
      for(const b of this.bubbles){const contact=this.aimAt(b.m.position,a,.84);if(contact&&(!best||contact.along<best.along))best={b,...contact};}
      if(!best){this.fireLine(a,.35);this.cue('pearl');return;}
      const {b,near}=best,p=b.m.position.clone(),right=v(-a.dir.z,0,a.dir.x).normalize(),offset=near.sub(p).dot(right);
      this.streak(a.muzzle,p);this.cue('bubblePop');
      if(Math.abs(offset)<.25){this.area(p,3.3);this.io.say('Ring pop!',.65);}
      else{
        const d=right.multiplyScalar(-Math.sign(offset)),batch=chain();
        for(const t of this.idle()){
          const delta=center(t).sub(p),along=delta.dot(d);
          if(along>=-.6&&along<6.8&&delta.addScaledVector(d,-along).length()<1.6)this.wet(t,1,d,batch);
        }
        for(let j=-3;j<=3;j++){
          const end=p.clone().addScaledVector(d,5.4).add(v(a.dir.x*j*.38,j*.08,a.dir.z*j*.38));
          this.streak(p,end,water,.074,.22);
        }
        this.flash(p);this.io.say('Side splash!',.65);
      }
      this.remove(b.m);this.bubbles.splice(this.bubbles.indexOf(b),1);
    }
    skip(a){
      if(!this.pay())return;
      if(this.coin)this.remove(this.coin.m);
      const d=v(a.dir.x,0,a.dir.z).normalize(),p=a.origin.clone().addScaledVector(d,2.55);p.y=.39;
      const m=this.add(TrickArt.dollar(),p);m.scale.setScalar(1.1);
      this.coin={m,d,age:0,phase:0,skips:-1};this.cue('skip');
    }
    coinShot(a){
      if(!this.pay())return;
      const c=this.coin;
      if(!c||!this.aimAt(c.m.position,a,.67)){this.fireLine(a,.32);this.cue('pearl');return;}
      const p=c.m.position.clone();this.streak(a.muzzle,p,white);this.cue('ricochet');
      if(c.phase>.62){
        const t=this.idle().sort((x,y)=>center(x).distanceToSquared(p)-center(y).distanceToSquared(p))[0];
        if(t){const end=center(t);end.y=1.36;this.streak(p,end,white,.066,.25);this.wet(t,1,end.clone().sub(p));}
        this.io.say('Cap ricochet!',.8);
      }else{
        const end=deckRayEnd(p,c.d,18),batch=chain();
        for(const t of this.idle())if(closestOnSegment(center(t),p,end).distanceTo(v(t.x,p.y,t.z))<1.45)this.wet(t,1,c.d,batch);
        this.streak(v(p.x,.17,p.z),v(end.x,.17,end.z),water,.19,.30);
        for(let k=0;k<=4;k++)this.ring(p.clone().lerp(end,k/4).setY(.13),.9,jade);
        this.io.say('Low skipper!',.8);
      }
      this.remove(c.m);this.coin=null;
    }
    startStroke(kind,a){
      if(!this.pay(1,.11))return;
      const noodle=kind==='noodle',list=noodle?this.noodles:this.strokes;
      if(!noodle&&this.routeUsed){for(const s of list)this.remove(s.m);list.length=0;this.routeUsed=false;}
      if(list.length>=(noodle?4:6))this.remove(list.shift().m);
      const p=this.floor(a),m=this.add(new T.Group(),v());
      const stroke={m,pts:[],age:0,loose:0,kind};
      const start=p.clone();
      if(!noodle&&!list.length){start.copy(a.origin).addScaledVector(v(a.dir.x,0,a.dir.z).normalize(),.7);}
      start.y=noodle?.33:.10;
      stroke.pts.push(start);
      const dab=mesh(m,A.ball,noodle?pink:wash);dab.position.copy(start);dab.scale.set(noodle?.17:.32,noodle?.17:.022,noodle?.17:.32);
      list.push(stroke);this.gesture=kind;this.stroke=stroke;this.paintDelay=.22;
      this.extendStroke(p);this.cue(noodle?'extrude':'spritz');
    }
    extendStroke(p){
      const s=this.stroke;if(!s||s.pts.length>=96)return;
      const noodle=s.kind==='noodle';p.y=noodle?.33:.10;
      const last=s.pts.at(-1),d=last.distanceTo(p);if(d<.20)return;
      if(noodle){
        const bar=mesh(s.m,rod,s.pts.length%4===0?foam:pink);connect(bar,last,p,.16);
        const join=mesh(s.m,A.ball,pink);join.position.copy(p);join.scale.setScalar(.162);
      }else{
        const strip=mesh(s.m,block,wash);
        strip.position.copy(last).lerp(p,.5);strip.scale.set(.65,.023,d+.24);
        strip.rotation.y=Math.atan2(p.x-last.x,p.z-last.z);
        const wet=mesh(s.m,A.ball,wash);wet.position.copy(p);wet.scale.set(.325,.026,.325);
      }
      s.pts.push(p.clone());s.age=0;
    }
    paint(dt){
      if(!this.stroke||!this.gesture)return;
      this.paintDelay-=dt;if(this.paintDelay>0)return;
      this.paintDelay=.12;const p=this.floor(this.aim());
      const last=this.stroke.pts.at(-1);
      if(Math.hypot(p.x-last.x,p.z-last.z)<.22)return;
      if(this.stroke.pts.length>=96||!this.pay(1,.07)){this.stroke=null;this.gesture='';return;}
      this.extendStroke(p);
    }
    sendShark(){
      const routes=this.strokes.filter(s=>s.pts.length);
      if(!routes.length){this.io.say('Paint a trail first',.8);return;}
      if(!this.pay())return;
      if(this.shark)this.remove(this.shark.m);
      const pts=routes[0].pts.map(p=>p.clone());
      for(const route of routes.slice(1)){
        if(pts.at(-1).distanceTo(route.pts[0])>.94)break;
        pts.push(...route.pts.map(p=>p.clone()));
      }
      const m=this.add(TrickArt.shark(),pts[0]);m.scale.setScalar(1.55);
      this.shark={m,pts,index:1,age:0,stranded:0};this.routeUsed=true;this.cue('windup');
    }
    swim(dt){
      const s=this.shark;if(!s)return;
      s.age+=dt;
      if(s.stranded){
        s.stranded+=dt;s.m.rotation.z=Math.sin(s.age*24)*.38;s.m.position.y=.17;
        if(s.stranded>1.35){this.remove(s.m);this.shark=null;}return;
      }
      let remaining=8.2*dt;
      while(remaining>0&&s.index<s.pts.length){
        const to=s.pts[s.index],d=to.clone().sub(s.m.position);d.y=0;
        const len=d.length(),travel=Math.min(len,remaining);
        if(len>.001){s.m.position.addScaledVector(d,travel/len);s.m.rotation.y=Math.atan2(-d.x,-d.z);}
        remaining-=travel;if(len<=travel+.001)s.index++;
      }
      s.m.position.y=-.19+.04*Math.sin(s.age*18);
      const t=this.idle().find(t=>Math.hypot(t.x-s.m.position.x,t.z-s.m.position.z)<.98);
      if(t){
        const from=s.m.position.clone();this.area(v(t.x,.75,t.z),1.85);this.io.say('Shark breach!',.8);this.cue('squeak');
        this.effect(s.m,.5,(_,k)=>{s.m.position.y=from.y+2.8*Math.sin(PI*k);s.m.rotation.x=-1.6+3*k;});this.shark=null;
      }else if(s.index>=s.pts.length){s.stranded=.001;this.cue('squeak');this.io.say('Dry dock!',.7);}
    }
    bank(imp){
      for(const s of this.noodles){
        if(s===this.stroke||s.loose)continue;
        const p=center(imp);
        for(let i=1;i<s.pts.length;i++){
          const a=s.pts[i-1],b=s.pts[i],q=closestOnSegment(p,a,b);
          if(Math.hypot(p.x-q.x,p.z-q.z)>.83)continue;
          const n=v(b.z-a.z,0,a.x-b.x).normalize(),dot=imp.vx*n.x+imp.vz*n.z;
          imp.vx-=2*dot*n.x;imp.vz-=2*dot*n.z;imp.chain.banks++;
          s.loose=.001;s.floatDir=v(-imp.vx,0,-imp.vz).normalize();this.io.impact('bank',imp);this.io.say('Noodle bank!',.9);return;
        }
      }
    }
    catchDrop(){
      if(!this.catching||this.caught>=6)return;
      this.caught++;this.cue('catch');if(this.caught===6)this.io.say('Canopy full!',.75);
    }
    practiceReturns(dt){
      const {player}=this.io;
      this.returnDelay-=dt;
      if(this.arm.gun.id==='rain'&&this.returnDelay<=0){
        const targets=this.idle();
        if(targets.length){
          const t=targets[Math.floor(Math.random()*targets.length)];
          const start=center(t).setY(1.23),d=player.clone().sub(start).normalize();
          const m=this.add(new T.Mesh(A.ball,water),start);m.scale.setScalar(.14);
          this.returns.push({m,d,age:0});
        }
        this.returnDelay=.78;
      }
      for(let i=this.returns.length-1;i>=0;i--){
        const drop=this.returns[i];drop.age+=dt;drop.m.position.addScaledVector(drop.d,dt*8.4);
        if(drop.m.position.distanceTo(player)<1.05){this.catchDrop();this.flash(drop.m.position,4,.4);}
        else if(drop.age<4)continue;
        this.remove(drop.m);this.returns.splice(i,1);
      }
      if(this.catching&&Math.hypot(player.x+2.65,player.z-5.15)<1.45){
        this.catchBeat+=dt;if(this.catchBeat>=.28){this.catchBeat=0;this.catchDrop();}
      }
    }
    releaseRain(a){
      const caught=this.caught;this.catching=false;this.caught=0;
      if(!caught){this.io.say('Catch some water first',.8);return;}
      if(!this.pay())return;
      const start=a.muzzle.clone(),end=this.floor(a);if(a.target)end.copy(center(a.target));
      const m=new T.Mesh(A.ball,water);m.scale.setScalar(.18+caught*.082);
      this.cue('melon');this.effect(m,.42,(_,t)=>{
        m.position.copy(start).lerp(end,t);m.position.y+=Math.sin(PI*t)*1.35;
        if(t===1)this.area(end,1.4+caught*.56,Math.min(1,.50+caught*.20));
      });
    }
    spritz(a){if(this.pay(1,.145)){this.fireLine(a,.42);this.cue('spritz');}}
    plant(a){
      if(!this.pay(2,.28))return;
      if(this.sentry)this.remove(this.sentry.m);
      const p=this.floor(a,4.1);p.y=.21;
      const m=this.add(TrickArt.sprinkler(),p);m.scale.setScalar(1.35);
      this.sentry={m,base:Math.atan2(a.dir.x,-a.dir.z),age:0,beat:0,head:m.getObjectByName('head'),lastBank:new Map()};this.cue('plant');
    }
    sweep(dt){
      const s=this.sentry;if(!s)return;
      s.age+=dt;s.beat-=dt;
      if(s.age>16){this.remove(s.m);this.sentry=null;return;}
      const phase=(s.age%2.4)/2.4,fast=phase>.81;
      const angle=s.base-.78+1.56*(fast?(1-phase)/.19:phase/.81);
      s.head.rotation.y=-angle;
      if(s.beat>0)return;
      s.beat=fast?.054:.15;
      const p=s.m.position.clone().setY(.49),direction=v(Math.sin(angle),0,-Math.cos(angle));
      const end=deckRayEnd(p,direction,13);
      this.streak(p,end,water,fast?.058:.032,s.beat+.04);
      this.cue(fast?'ratchet':'tick');
      const batch=chain(),cycle=Math.floor(s.age/2.4);
      for(const t of this.io.targets()){
        if(t.state==='popped')continue;
        const q=closestOnSegment(center(t),p,end);
        if(Math.hypot(t.x-q.x,t.z-q.z)>=.76)continue;
        if(t.state==='idle')this.wet(t,fast?.70:.29,direction,batch);
        else if(fast&&s.lastBank.get(t.id)!==cycle){
          s.lastBank.set(t.id,cycle);t.vx=13.2*direction.x;t.vz=13.2*direction.z;
          t.chain.banks++;this.io.impact('bank',t);
        }
      }
    }
    openDrain(a){
      if(!this.pay())return;
      const p=this.floor(a);p.y=.15;
      const idx=this.prizeIndex;this.prizeIndex=(idx+1)%3;
      const portal=new T.Mesh(A.hoop,A.chrome);portal.position.copy(p).y+=3.65;portal.rotation.x=-PI/2;
      this.effect(portal,.86,(_,t)=>portal.scale.setScalar(.14+.85*Math.sin(PI*t)));
      const item=TrickArt.prize(idx),d=v(a.dir.x,0,a.dir.z).normalize();item.scale.setScalar([1.03,1.25,1.95][idx]);item.position.copy(portal.position);
      this.cue('drain');this.io.say(['Flip-flop!','Deck chair!','Orca drop!'][idx],.85);
      let impacts=0;
      this.effect(item,idx===0?1.62:1.08,(age,k)=>{
        if(age<.54){item.position.copy(p).y+=3.65*(1-(age/.54)**2);item.rotation.z=.38*(1-age/.54);return;}
        if(idx===0){
          const bounce=(age-.54)/.36,bc=Math.min(2,Math.floor(bounce));
          item.position.copy(p).addScaledVector(d,Math.min(6,bounce*2.2));clampDeck(item.position);
          item.position.y+=Math.abs(Math.sin(PI*bounce))*.9;
          if(bc>=impacts){this.area(item.position.clone().setY(.45),1.65);impacts++;}
          item.rotation.y=bounce*3;
        }else{
          item.position.copy(p);if(impacts===0){impacts++;this.area(p.clone().setY(.55),idx===1?2.15:5.35);this.cue('wall');}
          item.scale.multiplyScalar(k>.86?.93:1);
        }
      });
    }
    tick(dt){
      this.updateDucks(dt);this.paint(dt);this.swim(dt);this.sweep(dt);this.practiceReturns(dt);
      if(this.spraying&&this.arm.held&&!this.arm.fill&&this.arm.tank.cooldown<=0)this.spritz(this.aim());
      for(let i=this.bubbles.length-1;i>=0;i--){
        const b=this.bubbles[i];b.age+=dt;b.m.position.addScaledVector(b.speed,dt);clampDeck(b.m.position);
        b.m.position.y=clamp(b.m.position.y,.65,2.6);b.m.scale.setScalar(.60+Math.min(.20,b.age*.065));
        if(b.age>8){this.remove(b.m);this.bubbles.splice(i,1);}
      }
      if(this.coin){
        const c=this.coin;c.age+=dt;const bounce=c.age/.91;
        c.phase=Math.abs(Math.sin(PI*bounce));
        c.m.position.addScaledVector(c.d,dt*2.9);clampDeck(c.m.position);
        c.m.position.y=.18+1.34*c.phase;c.m.rotation.set(.26+Math.sin(bounce*TAU)*.4,bounce*3,0);
        if(Math.floor(bounce)>c.skips){c.skips=Math.floor(bounce);this.cue('skip');this.ring(c.m.position.clone().setY(.11),.59,jade);}
        if(c.age>3.8){this.remove(c.m);this.coin=null;}
      }
      for(const list of [this.strokes,this.noodles]){
        for(let i=list.length-1;i>=0;i--){
          const s=list[i];s.age+=dt;
          if(s.loose){s.loose+=dt;s.m.position.addScaledVector(s.floatDir,dt*1.25);s.m.position.y=-.1+.10*Math.sin(s.loose*5);}
          if(s!==this.stroke&&(s.age>28||s.loose>2.3)){this.remove(s.m);list.splice(i,1);}
        }
      }
      for(let i=this.effects.length-1;i>=0;i--){
        const e=this.effects[i];e.age+=dt;const t=Math.min(1,e.age/e.duration);e.step(e.age,t);
        if(t===1){this.remove(e.m);this.effects.splice(i,1);}
      }
    }
  }
  const TAU=2*PI;
  window.TrickDeck=TrickDeck;
})();
