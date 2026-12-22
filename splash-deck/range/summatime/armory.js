(function (root) {
  'use strict';
  const BLASTERS = [
    { id:'hammer', name:'Water Hammer', type:'Bank-shot pistol', color:'#ff9435', capacity:6, refill:.82, interval:.32,
      hint:'Clip the side of a float to bank it off a bumper.', speed:43, dose:1, kick:.057, size:.10 },
    { id:'fan', name:'Reef Rake', type:'Eight-nozzle spread', color:'#ff998d', capacity:5, refill:.96, interval:.62,
      hint:'Get close. One squeeze sends eight droplets through a wide fan.', speed:35, dose:.38, kick:.09, size:.083 },
    { id:'pearl', name:'Pearl Diver', type:'Charge-and-release volley', color:'#d6a1ff', capacity:12, refill:.95, interval:.30,
      hint:'Hold to collect up to four pearls. Release to send them out in a row. You can steer the volley.', speed:42, dose:.55, kick:.027, size:.15 },
    { id:'rotor', name:'Riptide Rotor', type:'Turbine water jet', color:'#65f1d0', capacity:48, refill:1.12, interval:.075,
      hint:'Hold to spin up, then sweep the jet across the floats. A quick release keeps the turbine spinning.', speed:0, dose:.29, kick:.006, size:.047 },
    { id:'melon', name:'Melon Lobber', type:'Water-balloon sling', color:'#cce865', capacity:5, refill:.90, interval:.45,
      hint:'Hold to stretch the sling. Release to lob a melon balloon. A longer draw flies farther and splashes a wider area.', speed:0, dose:1, kick:.05, size:.22 },
    {id:'buddy', name:'Buddy System', type:'Twin-duck tether', color:'#ffd951', capacity:8, refill:.78, interval:.18,
      hint:'Tag two different imps, or an imp and a striped bumper. Fire a third time to reel them together.'},
    {id:'soap', name:'Soap Opera', type:'Directional bubble pop', color:'#f2a9e7', capacity:12, refill:.82, interval:.15, alt:'Blow bubble',
      hint:'Blow a bubble with Action. Squirt its center for a ring, or clip its cheek for a sideways sheet.'},
    {id:'shark', name:'Pool Shark', type:'Trail-following shark', color:'#85dcfa', capacity:24, refill:.86, interval:.16, alt:'Send shark',
      hint:'Hold Fire and draw a wet route across the deck. Action sends a wind-up shark down it. Break the trail to leave a dry gap.'},
    {id:'dollar', name:'Sand Dollar Special', type:'Skipping ricochet', color:'#ffbc87', capacity:14, refill:.85, interval:.15, alt:'Skip dollar',
      hint:'Skip a sand dollar with Action. Shoot it at the crest for a cap ricochet, or at the splash for a low ripple.'},
    {id:'rain', name:'Rain Check', type:'Catch-and-return canopy', color:'#b2a3ff', capacity:6, refill:.85, interval:.25,
      hint:'Hold Fire to catch the blue return shots or stand in the fountain shower. Release to throw the water back.'},
    {id:'noodle', name:'Noodle Press', type:'Paintable foam bumper', color:'#dfef74', capacity:22, refill:.8, interval:.12, alt:'Bank shot',
      hint:'Hold Fire and sweep across the deck to extrude a curved bumper. Release to set it. Action launches an imp into your creation.'},
    {id:'sprinkler', name:"Dad’s Sprinkler", type:'Oscillating sentry', color:'#7deab1', capacity:20, refill:.84, interval:.14, alt:'Plant sprinkler',
      hint:'Hold Fire for quick squirts. Action plants a sprinkler facing down your sightline. Bank imps into its fast return sweep.'},
    {id:'lost', name:'Lost & Found', type:'Overhead prize drain', color:'#ff9474', capacity:6, refill:1, interval:.56,
      hint:'Aim at a float or the deck to open a drain overhead. Your tank previews the next item: skipping flip-flop, folding chair, then orca.'}
  ];
  const shelves=[[0,1,2,3,4],[5,6,7,8],[9,10,11,12]];
  const shortcuts=['1','2','3','4','5','6','7','8','9','0','-','=','\\'];
  const shortNames=['Hammer','Rake','Pearl','Rotor','Melon','Buddy','Soap','Shark','Dollar','Rain','Noodle','Sprinkler','Lost'];
  BLASTERS.forEach((gun,i)=>{gun.short=shortNames[i];gun.key=shortcuts[i];gun.trick=i>=5;});
  const MAX_PEARLS=4;
  class Armory {
    constructor(emit){this.emit=emit;this.reset(0);}
    get gun(){return BLASTERS[this.slot];}
    get tank(){return this.tanks[this.slot];}
    reset(slot){
      this.tanks=BLASTERS.map(g=>({water:g.capacity,cooldown:0}));
      this.slot=slot;this.cancel();this.fill=0;this.spin=0;this.flash=0;
    }
    cancel(){this.held=false;this.charge=0;this.pearls=0;this.volley=0;this.volleyDelay=0;}
    select(slot){
      if(!BLASTERS[slot]||slot===this.slot)return;
      this.cancel();this.fill=0;this.spin=0;this.flash=0;this.slot=slot;this.emit('hud');
    }
    refill(){
      if(this.fill||this.tank.water===this.gun.capacity||this.volley)return;
      this.cancel();this.fill=this.gun.refill;this.emit('fill');this.emit('hud');
    }
    spend(amount=1,gate=this.gun.interval){
      if(this.fill||this.tank.cooldown>0)return false;
      if(this.tank.water<amount){this.refill();return false;}
      this.tank.water-=amount;this.tank.cooldown=gate;this.flash=1;this.emit('hud');return true;
    }
    alternate(){
      if(this.gun.alt&&!this.fill)this.emit('trick','alt');
    }
    press(){
      if(this.held||this.fill||this.volley||(this.tank.cooldown>0&&this.gun.id!=='rotor'))return;
      if(this.gun.id==='rain'&&!this.tank.water){this.refill();return;}
      if(this.gun.trick){this.held=true;this.emit('trick','press');return;}
      if(!this.tank.water){this.refill();return;}
      this.held=true;
      if(this.gun.id==='pearl'){this.pearls=1;this.emit('charge',1);}
      else if(this.gun.id==='rotor')this.emit('whirr');
      else if(this.gun.id!=='melon')this.shoot(1);
    }
    release(){
      if(!this.held)return;
      this.held=false;
      if(this.gun.trick){this.emit('trick','release');return;}
      if(this.gun.id==='pearl'&&this.pearls)this.startVolley();
      if(this.gun.id==='melon')this.shoot(this.charge);
      this.charge=0;this.pearls=0;this.emit('hud');
    }
    startVolley(){
      this.volley=Math.min(this.pearls,this.tank.water);this.pearls=0;this.charge=0;
      this.firePearl();
    }
    firePearl(){this.volley--;this.shoot(1);this.volleyDelay=.105;}
    shoot(power){
      if(this.tank.water<=0)return;
      this.tank.water--;this.tank.cooldown=this.gun.interval;this.flash=1;
      this.emit('shot',{gun:this.gun,power});this.emit('hud');
    }
    tick(dt){
      for(const tank of this.tanks)tank.cooldown=Math.max(0,tank.cooldown-dt);
      this.flash=Math.max(0,this.flash-dt*8);
      if(this.fill){
        this.fill=Math.max(0,this.fill-dt);
        if(!this.fill){this.tank.water=this.gun.capacity;this.emit('hud');}
        return;
      }
      if(this.volley){this.volleyDelay-=dt;if(this.volleyDelay<=0)this.firePearl();}
      const id=this.gun.id;
      if(id==='rotor'){
        const running=this.held&&this.tank.water>0;
        this.spin=Math.max(0,Math.min(1,this.spin+dt*(running?1.42:-.68)));
        if(running&&this.spin>=.95&&this.tank.cooldown===0)this.shoot(1);
        if(this.held&&!this.tank.water)this.refill();
      }else if(this.held&&id==='melon')this.charge=Math.min(1,this.charge+dt/.86);
      else if(this.held&&id==='pearl'&&this.pearls){
        this.charge+=dt;
        const ready=Math.min(MAX_PEARLS,this.tank.water,1+Math.floor(this.charge/.24));
        if(ready!==this.pearls){this.pearls=ready;this.emit('charge',ready);this.emit('hud');}
        if(ready===this.tank.water&&this.charge>=.24){this.held=false;this.startVolley();}
      }
    }
  }
  const api={BLASTERS,shelves,Armory};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.PierArmory=api;
})(globalThis);
