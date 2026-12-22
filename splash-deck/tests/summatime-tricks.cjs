const assert=require('node:assert/strict');
const T=global.THREE=require('../range/lib/three.min.js');
global.window=global;
const C=global.SplashCourse=require('../range/summatime/course.js');
const {Armory,BLASTERS}=require('../range/summatime/armory.js');
const material=new T.MeshBasicMaterial();
global.PierArt={color:()=>material,ivory:material,aqua:material,chrome:material,bubbleMaterial:material,
  ball:new T.SphereGeometry(),hoop:new T.TorusGeometry()};
const prop=()=>new T.Group();
global.TrickArt={duck:prop,dollar:prop,shark:prop,prize:prop,sprinkler:()=>{
  const root=prop(),head=prop();head.name='head';root.add(head);return root;
}};
require('../range/summatime/tricks.js');
const v=(x,y,z)=>new T.Vector3(x,y,z);
function range(id,positions){
  const player=v(0,1.52,7.2),imps=positions.map(([x,z],i)=>({...C.spawnRange()[i],x,z}));
  const events=[],words=[];let point=v(0,.9,0),target=null,axis=null,deck;
  const arm=new Armory((type,data)=>{if(type==='trick')deck.input(data);if(type==='fill')deck.cancelGesture();});
  arm.reset(BLASTERS.findIndex(g=>g.id===id));
  deck=new TrickDeck(new T.Scene(),arm,{
    targets:()=>imps,player,aim:()=>({origin:player.clone(),muzzle:player.clone(),dir:point.clone().sub(player).normalize()}),
    trace:()=>({point:point.clone(),target,axis,wall:!!axis,distance:target||axis?point.distanceTo(player):30}),
    sound(){},mark(){},splash(){},say:message=>words.push(message),impact:(type,t)=>events.push([type,t.id])
  });
  function aim(p,t=null,wall=null){point=p;target=t;axis=wall;}
  function aimImp(i){const t=imps[i];aim(v(t.x,.92,t.z),t);}
  function tick(sec){
    for(let i=0;i<Math.ceil(sec*120);i++){
      arm.tick(1/120);deck.tick(1/120);C.update(imps,1/120,deck.io.impact,imp=>deck.bank(imp));
    }
  }
  function tap(){arm.press();arm.release();}
  return {arm,deck,player,imps,events,words,tick,aim,aimImp,tap};
}
{
  const r=range('buddy',[[0,0],[2,-3]]);
  r.aimImp(0);r.tap();r.tick(.25);r.aimImp(1);r.tap();r.tick(.25);r.tap();r.tick(2);
  assert.deepEqual(r.events.filter(([e])=>e==='pop').map(e=>e[1]).sort(),[0,1]);
  assert.ok(r.imps.every(t=>!t.tethered));
  const b=range('buddy',[[1,-5]]);
  b.aim(v(4.45,.78,-6),null,'x');b.tap();b.tick(.25);b.aimImp(0);b.tap();b.tick(.25);b.tap();b.tick(.39);
  assert.ok(Math.abs(b.imps[0].z+5)>.3);b.tick(2);assert.equal(b.imps[0].state,'popped');
}
for(const side of [0,1,-1]){
  const r=range('soap',[[side===0?0:-side*3,2],[side===0?4:side*3,2]]);
  r.aim(v(0,1.52,-5));r.arm.alternate();r.tick(1.15);
  const center=r.deck.bubbles[0].m.position.clone();r.aim(center.clone().add(v(side*.48,0,0)));r.tap();
  assert.equal(r.words.at(-1),side?'Side splash!':'Ring pop!');assert.equal(r.imps[0].state,'flying');assert.equal(r.imps[1].state,'idle');
}
{
  const r=range('shark',[[2,0]]);
  r.aim(v(0,0,2));r.arm.press();r.tick(.24);r.aim(v(2,0,2));r.tick(.25);r.aim(v(2,0,0));r.tick(.25);r.arm.release();r.arm.alternate();r.tick(1.9);
  assert.ok(r.words.includes('Shark breach!'));assert.notEqual(r.imps[0].state,'idle');
  r.aim(v(-1,0,3));r.arm.press();r.tick(.25);r.arm.release();
  r.aim(v(3,0,-4));r.arm.press();r.tick(.25);r.arm.release();r.arm.alternate();r.tick(1.4);
  assert.ok(r.words.includes('Dry dock!'));assert.equal(r.deck.shark.pts.length,2);
}
for(const top of [true,false]){
  const r=range('dollar',[[top?1.7:0,-2],[top?-2.2:0,-7]]);
  r.aim(v(0,.5,-8));r.arm.alternate();r.tick(top?.44:.90);
  r.aim(r.deck.coin.m.position.clone());r.tap();
  assert.equal(r.words.at(-1),top?'Cap ricochet!':'Low skipper!');assert.equal(r.imps[0].state,'flying');
  assert.equal(r.imps[1].state,top?'idle':'flying');
}
{
  const r=range('dollar',[]);
  r.aim(v(5,0,2.2));r.arm.alternate();r.tick(.9);
  const direction=r.deck.coin.d.clone(),lines=[];
  r.deck.streak=(a,b)=>lines.push([a.clone(),b.clone()]);
  r.aim(r.deck.coin.m.position.clone());r.tap();
  const [a,b]=lines.at(-1);
  assert.ok(b.clone().sub(a).normalize().distanceTo(direction)<1e-6);
  assert.ok(Math.abs(b.x-(C.WALL-.08))<1e-6);
  const s=range('sprinkler',[]);
  s.aim(v(-2,.25,-8));s.arm.alternate();
  s.deck.streak=(a,b)=>{const d=b.clone().sub(a).normalize(),head=s.deck.sentry.head;
    assert.ok(d.distanceTo(v(-Math.sin(head.rotation.y),0,-Math.cos(head.rotation.y)))<1e-6);};
  s.tick(2.5);
}
for(const many of [false,true]){
  const r=range('rain',[[0,0],[3.4,0]]);
  r.player.set(-2.65,1.52,5.15);r.aimImp(0);r.arm.press();r.tick(many?2.2:.30);
  assert.equal(r.deck.caught,many?6:1);r.arm.release();r.tick(.45);
  assert.equal(r.imps[0].state,many?'flying':'idle');assert.equal(r.imps[1].state,many?'flying':'idle');
}
{
  const r=range('rain',[[0,0]]);
  r.arm.tank.water=0;r.arm.press();assert.ok(r.arm.fill);assert.equal(r.deck.catching,false);
  r.tick(1);r.arm.release();r.arm.press();assert.equal(r.deck.catching,true);assert.equal(r.arm.tank.water,6);
}
{
  const r=range('noodle',[[0,0]]);
  r.aim(v(-2,0,-2));r.arm.press();r.tick(.24);r.aim(v(0,0,-2));r.tick(.25);r.aim(v(2,0,-3));r.tick(.26);r.arm.release();
  r.arm.select(0);r.aimImp(0);C.hit(r.imps[0],0,-1,0,{count:0,banks:0},r.deck.io.impact);r.tick(.20);
  assert.ok(r.imps[0].vz>0);assert.ok(r.words.includes('Noodle bank!'));r.tick(2.5);assert.equal(r.deck.noodles.length,0);
}
{
  const r=range('noodle',[]);
  r.aim(v(-2,0,-2));r.arm.press();r.aim(v(2,0,-2));r.arm.release();
  assert.equal(r.deck.noodles[0].pts.length,2,'a quick sweep records the release position between paint ticks');
}
{
  const r=range('sprinkler',[[0,-3]]);
  r.aim(v(0,.25,-3));r.arm.alternate();r.tick(5);
  assert.ok(r.events.some(([e])=>e==='launch'));assert.ok(r.deck.sentry);
  r.tick(12);assert.equal(r.deck.sentry,null);
}
{
  const r=range('lost',[[0,0],[0,-5],[4,-1]]);
  r.aim(v(0,0,0));r.tap();assert.equal(r.deck.prizeIndex,1);r.tick(1.54);
  assert.ok(r.events.some(([e,id])=>e==='launch'&&id===1),'flip-flop skips along the deck');
  assert.equal(r.imps[2].state,'idle');r.tap();r.tick(1.1);assert.equal(r.deck.prizeIndex,2);
  assert.equal(r.imps[2].state,'idle','chair covers a smaller area');r.tap();r.tick(.60);assert.notEqual(r.imps[2].state,'idle');assert.equal(r.deck.prizeIndex,0);
  r.deck.reset();assert.equal(r.deck.root.children.length,0);
}
console.log('All eight trick toys passed directional, timing, targeting, bank and deployment checks.');
