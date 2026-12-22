/* Small toys share their forms between the rack, viewmodel and deployed objects. */
(function(){
  const T=THREE,A=PierArt,{box,orb,tube,ring,line,color,ivory,navy,aqua,chrome}=A;
  const PI=Math.PI,TAU=2*PI,orange=color(0xff7a31,82),pink=color(0xff91bc,80),lime=color(0xb8e84b,75);
  const blue=color(0x407cb3,72),purple=color(0x9b78d7,105),yellow=color(0xffd33d,92);
  const group=()=>new T.Group();
  function duck(){
    const p=group();
    orb(p,yellow,0,0,.035,.30,.22,.39);orb(p,yellow,0,.24,-.19,.23);
    orb(p,orange,0,.19,-.39,.15,.065,.14);
    for(const s of [-1,1]){
      orb(p,navy,s*.17,.28,-.326,.042);
      const wing=orb(p,yellow,s*.23,.03,.04,.09,.13,.24);wing.rotation.x=-.23;
    }
    orb(p,yellow,0,.10,.33,.115,.13,.13);return p;
  }
  function shark(){
    const p=group();
    orb(p,blue,0,.08,0,.24,.22,.58);orb(p,ivory,0,.025,-.11,.21,.11,.44);
    const fin=A.object(p,A.cone,blue,[0,.37,.06],[.13,.45,.28],[-.36,0,0]);fin.rotation.x=-.41;
    for(const s of [-1,1]){
      orb(p,navy,s*.167,.17,-.34,.044);orb(p,ivory,s*.185,.184,-.365,.017);
      orb(p,blue,s*.23,.035,.055,.22,.037,.14).rotation.y=-s*.43;
    }
    orb(p,blue,0,.12,.54,.06,.20,.16).rotation.x=-.27;
    tube(p,yellow,.25,.14,.21,.035,.19,0,PI/2);
    const key=ring(p,yellow,.36,.16,.21,.13,.07);key.rotation.y=PI/2;
    return p;
  }
  function dollar(){
    const p=group();tube(p,ivory,0,0,0,.34,.073);
    ring(p,orange,0,.041,0,.28,.28,PI/2).scale.z=.07;
    for(let i=0;i<5;i++){
      const a=i*TAU/5,petal=orb(p,color(0xd89476),Math.sin(a)*.105,.043,Math.cos(a)*.105,.034,.013,.095);
      petal.rotation.y=a;
    }
    return p;
  }
  function sprinkler(){
    const p=group();
    for(const s of [-1,1]){
      box(p,lime,s*.22,-.08,0,.10,.12,.60);
      orb(p,ivory,s*.22,-.08,-.28,.058,.064,.073);
    }
    const head=group();p.add(head);head.name='head';
    tube(head,aqua,0,.045,0,.24,.14);
    box(head,yellow,0,.185,0,.66,.125,.16);
    for(const s of [-1,1]){tube(head,orange,s*.245,.19,-.118,.060,.18,PI/2);}
    ring(head,navy,0,.26,0,.095,.095,PI/2);
    return p;
  }
  function prize(index){
    const p=group();
    if(index===0){
      orb(p,pink,0,.05,0,.34,.075,.72);
      line(p,yellow,[-.24,.10,.18],[0,.26,-.20],.048);
      line(p,yellow,[.24,.10,.18],[0,.26,-.20],.048);
      line(p,orange,[0,.26,-.20],[0,.1,-.23],.04);
    }else if(index===1){
      for(const side of [-1,1]){
        const x=side*.38;line(p,chrome,[x,0,-.36],[x,.95,.34],.045);
        line(p,chrome,[x,0,.42],[x,.48,-.38],.045);
      }
      box(p,aqua,0,.46,0,.8,.065,.64);
      for(let i=0;i<5;i++)box(p,i%2?ivory:orange,(i-2)*.145,.76,.26,.144,.59,.06,-.19);
    }else{
      orb(p,navy,0,.12,0,.42,.37,.86);orb(p,ivory,0,-.01,-.13,.34,.18,.66);
      for(const s of [-1,1]){
        orb(p,ivory,s*.31,.21,-.37,.09,.087,.19);
        orb(p,navy,s*.38,.03,.015,.30,.062,.145).rotation.z=s*.26;
        orb(p,navy,s*.15,.09,.78,.23,.055,.14).rotation.y=-s*.46;
      }
      A.object(p,A.cone,navy,[0,.51,.03],[.12,.42,.22],[-.32,0,0]);
    }
    return p;
  }
  function put(p,m,x,y,z,scale=1){
    m.position.set(x,y,z);m.scale.setScalar(scale);p.add(m);return m;
  }
  function toy(id){
    const root=group(),hand=group();root.add(hand);
    orb(hand,navy,.02,-.235,.15,.148,.16,.15);
    line(hand,aqua,[.05,-.28,.2],[.12,-.41,.36],.12);
    for(let j=0;j<3;j++)orb(hand,ivory,-.077,-.165-j*.055,.08,.066,.035,.083);
    line(root,navy,[0,-.29,.12],[0,-.035,-.08],.082);
    const tip=new T.Vector3(0,.03,-.89);
    let moving,load,umbrella,previews;
    if(id==='buddy'){
      orb(root,orange,0,.025,-.38,.22,.14,.46);
      for(const s of [-1,1]){
        box(root,aqua,s*.14,.12,-.39,.13,.075,.77);
        put(root,duck(),s*.148,.225,-.34,.46);
        tube(root,ivory,s*.14,.09,-.79,.081,.12,PI/2);
      }
      tube(root,pink,0,.06,.016,.16,.31,0,PI/2);
      for(const s of [-1,1])tube(root,yellow,s*.17,.06,.016,.183,.063,0,PI/2);
    }else if(id==='soap'){
      orb(root,purple,0,.015,-.34,.205,.17,.42);
      orb(root,A.bubbleMaterial,0,.21,-.26,.207,.18,.30);
      for(let j=0;j<4;j++)orb(root,j%2?aqua:pink,(j%2-.5)*.11,.18+(j%3)*.038,-.10-j*.089,.063+j*.008);
      line(root,pink,[0,.02,-.51],[0,.19,-.81],.05);
      moving=ring(root,pink,0,.276,-.80,.214,.222);ring(root,ivory,0,.276,-.81,.181,.185);
      tube(root,aqua,0,-.027,-.74,.065,.36,PI/2);tip.set(0,-.027,-.93);
    }else if(id==='shark'){
      box(root,aqua,0,-.005,-.32,.32,.19,.79);
      load=put(root,shark(),0,.19,-.38,.72);
      tube(root,yellow,0,.02,-.79,.093,.16,PI/2);
      for(const s of [-1,1])line(root,orange,[s*.17,.09,.01],[s*.17,.09,-.69],.041);
    }else if(id==='dollar'){
      orb(root,orange,0,.026,-.33,.20,.157,.48);
      for(let j=0;j<6;j++)put(root,dollar(),0,.13+j*.034,-.26,.48);
      for(const s of [-1,1])line(root,ivory,[s*.12,.105,-.39],[s*.10,.085,-.86],.036);
      tube(root,aqua,0,.02,-.81,.067,.23,PI/2);
    }else if(id==='rain'){
      line(root,purple,[0,-.20,.10],[0,.13,-.75],.068);
      umbrella=group();root.add(umbrella);umbrella.position.set(0,.14,-.65);
      const ribs=10,r=.49,panels=[aqua.clone(),purple.clone()];panels.forEach(m=>{m.side=T.DoubleSide;});
      for(let j=0;j<ribs;j++){
        const a=j*TAU/ribs,b=(j+1)*TAU/ribs;
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,-.25,r*Math.cos(a),r*Math.sin(a),.12,r*Math.cos(b),r*Math.sin(b),.12],3));
        geometry.computeVertexNormals();
        umbrella.add(new T.Mesh(geometry,panels[j%2]));
        line(umbrella,ivory,[0,0,-.25],[r*Math.cos(a),r*Math.sin(a),.12],.011);
      }
      load=orb(root,A.bubbleMaterial,0,.15,-.51,.23,.23,.19);
    }else if(id==='noodle'){
      orb(root,lime,0,0,-.33,.224,.164,.47);
      moving=group();root.add(moving);moving.position.set(0,.135,-.32);
      for(let j=0;j<5;j++)ring(moving,j%2?pink:orange,0,.025,-.09+j*.061,.146,.146);
      tube(root,aqua,0,.015,-.79,.11,.24,PI/2);
      for(let j=0;j<3;j++)tube(root,pink,0,.015,-.9-j*.034,.080,.039,PI/2);
      tip.z=-1.0;
    }else if(id==='sprinkler'){
      moving=put(root,sprinkler(),0,.11,-.37,.94);
      tube(root,aqua,0,.005,-.46,.12,.76,PI/2);
      tube(root,orange,0,.005,-.84,.105,.091,PI/2);
      for(let i=0;i<4;i++)tube(root,lime,0,.01,-.13-i*.050,.139,.027,PI/2);
    }else{
      const shell=color(0xff785c,93);
      box(root,shell,0,-.015,-.31,.39,.19,.81);
      orb(root,A.bubbleMaterial,0,.165,-.29,.245,.249,.396);
      previews=[0,1,2].map(i=>put(root,prize(i),0,.16,-.29,i===1?.31:.35));
      for(const z of [-.62,.046])ring(root,aqua,0,.14,z,.185,.18);
      tube(root,ivory,0,.02,-.79,.135,.24,PI/2);
      ring(root,orange,0,.02,-.92,.14);
    }
    const blast=ring(root,ivory,tip.x,tip.y,tip.z,.10);blast.visible=false;
    let previewTime=0;
    function animate(arm,dt,display,field){
      previewTime+=dt;
      if(umbrella){
        const open=display||field?.catching;umbrella.scale.set(open?1:.36,open?1:.36,open?1:1.5);
        load.visible=!display&&open&&field.caught>0;
        if(load.visible)load.scale.setScalar(.10+.032*field.caught);
      }
      if(id==='shark')load.rotation.z=Math.sin(previewTime*3)*.055;
      if(id==='soap')moving.rotation.z=arm.flash*.35;
      if(id==='noodle')moving.rotation.z+=dt*(arm.held?7:.55);
      if(id==='sprinkler')moving.getObjectByName('head').rotation.y=.35*Math.sin(previewTime*3);
      if(previews)previews.forEach((mesh,i)=>{mesh.visible=i===(display?Math.floor(previewTime/2)%3:field.prizeIndex);mesh.rotation.y=previewTime*.6;});
    }
    return {root,hand,tip,blast,animate};
  }
  window.TrickArt={toy,duck,shark,dollar,sprinkler,prize};
})();
