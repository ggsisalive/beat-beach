// Positions are on the pier in metres. The camera faces down the negative Z axis.
(function (root) {
  const COURSES = [
    { name: 'Pelican Pier', hint: 'Line up the three imps.', spawns: [[0, 0], [0.12, -4.3], [-0.18, -8.7]] },
    { name: 'The Right Bank', hint: 'Send the first imp off the right bumper.', spawns: [[2.35, 0.4], [2.9, -3.9], [0.65, -8.3]] },
    { name: 'The Switchback', hint: 'Clip the lead imp to bend the chain.', spawns: [[-2.4, -0.15], [-2.75, -5], [0.15, -9.6]] }
  ];
  const WALL = 4.45, BACK = -16.8, FRONT = 10.2, RADIUS = 0.73;
  const COLORS = [0x43c5b3, 0xf7a94d, 0xc092ee];
  // Close neighbours catch the fan and balloon splash. The last float is a long shot.
  const RANGE_PADS = [[0,0],[-2.85,-3.1],[2.65,-4.2],[1.0,-5.15],[-1.9,-9.2],[.35,-14]];
  const RETURN_SECONDS = 5;
  function target(x,z,id){
    return {id,x,z,vx:0,vz:0,age:0,state:'idle',chain:null,tint:COLORS[id%COLORS.length],soak:0,returnAt:null};
  }
  function spawnCourse(index) {
    return COURSES[index].spawns.map(([x,z],id)=>target(x,z,id));
  }
  function spawnRange(){return RANGE_PADS.map(([x,z],id)=>target(x,z,id));}
  function driftRangeTargets(imps,dt){
    for(const imp of imps){
      if(imp.id<4||imp.state!=='idle'||imp.tethered)continue;
      imp.age+=dt;
      const [x]=RANGE_PADS[imp.id];
      imp.x=x+Math.sin(imp.age*(imp.id===4?.74:.51))*(imp.id===4?1.04:1.68);
    }
  }
  function returnTargets(imps,now,onReturn){
    for(const imp of imps){
      if(imp.state!=='popped'||imp.returnAt===null||now<imp.returnAt)continue;
      const [x,z]=RANGE_PADS[imp.id];
      Object.assign(imp,target(x,z,imp.id));onReturn(imp);
    }
  }
  function soak(imp,amount,dx,dz,offset,chain,emit){
    if(imp.state!=='idle')return;
    imp.soak=Math.min(1,imp.soak+amount);
    if(imp.soak>=1)hit(imp,dx,dz,offset,chain,emit);
    else emit('soak',imp);
  }
  function launch(imp, dx, dz, chain, emit) {
    if (imp.state !== 'idle') return;
    const len = Math.hypot(dx, dz) || 1;
    Object.assign(imp, { state: 'flying', vx: 13.2 * dx / len, vz: 13.2 * dz / len, age: 0, chain });
    chain.count++;
    emit('launch', imp);
  }
  function hit(imp, dx, dz, offset, chain, emit) {
    // Striking the side of the float steers it away from the point of contact.
    launch(imp, dx + dz * offset * 0.85, dz - dx * offset * 0.85, chain, emit);
  }
  function update(imps, dt, emit, bank) {
    for (const imp of imps) {
      if (imp.state !== 'flying') continue;
      imp.age += dt;
      imp.x += imp.vx * dt;
      imp.z += imp.vz * dt;
      if(bank)bank(imp);
      const limit = WALL - RADIUS;
      if (Math.abs(imp.x) > limit) {
        imp.x = Math.sign(imp.x) * limit;
        imp.vx = -Math.sign(imp.x) * Math.abs(imp.vx);
        imp.chain.banks++;
        emit('bank', imp);
      }
      if (imp.z <= BACK + RADIUS || imp.z >= FRONT - RADIUS) {
        imp.z = Math.max(BACK + RADIUS, Math.min(FRONT - RADIUS, imp.z));
        burst(imp, imps, emit);
        continue;
      }
      for (const next of imps) {
        if (next.state !== 'idle') continue;
        const x = next.x - imp.x, z = next.z - imp.z;
        const distance = Math.hypot(x, z);
        if (distance > RADIUS * 2) continue;
        launch(next, imp.vx / 13.2 + x / Math.max(0.1, distance) * 0.24,
          imp.vz / 13.2 + z / Math.max(0.1, distance) * 0.24, imp.chain, emit);
        burst(imp, imps, emit);
        break;
      }
      if (imp.state === 'flying' && imp.age >= 1.42) burst(imp, imps, emit);
    }
  }
  function burst(imp, imps, emit) {
    imp.state = 'popped';
    emit('pop', imp);
    for (const next of imps) {
      const dx = next.x - imp.x, dz = next.z - imp.z;
      if (next.state === 'idle' && Math.hypot(dx, dz) < 2.05)
        launch(next, dx, dz, imp.chain, emit);
    }
  }
  const api = { COURSES, COLORS, WALL, FRONT, BACK, RADIUS, RANGE_PADS, RETURN_SECONDS, spawnCourse, spawnRange, driftRangeTargets, returnTargets, soak, hit, update };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SplashCourse = api;
})(globalThis);
