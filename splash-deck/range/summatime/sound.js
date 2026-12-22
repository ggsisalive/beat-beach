// Original procedural score and water sounds. The look-ahead clock remains steady at low frame rates.
class PierSound {
  constructor() { this.muted=false;this.playing=false;this.step=0;this.next=0;this.tempo=154; }
  unlock() {
    if(!this.ctx) {
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      try{this.ctx=new Audio();}catch{return;}
      const ctx=this.ctx;this.master=ctx.createGain();this.master.gain.value=this.muted?0:.65;
      const limiter=ctx.createDynamicsCompressor();this.master.connect(limiter);limiter.connect(ctx.destination);
      this.music=ctx.createGain();this.music.gain.value=.30;this.music.connect(this.master);
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }
  mute(value){this.muted=value;if(this.ctx)this.master.gain.setTargetAtTime(value?0:.65,this.ctx.currentTime,.02);}
  playMusic(on) {
    if(this.playing===on)return;this.playing=on;
    if(on&&this.ctx){this.next=this.ctx.currentTime+.05;this.step=0;}
  }
  tone(freq,end,duration,level,type='sine',at=this.ctx.currentTime,out=this.master,attack=.004) {
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;
    o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),at+duration);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g);g.connect(out);o.start(at);o.stop(at+duration+.012);
  }
  hiss(freq,end,duration,level,at=this.ctx.currentTime,out=this.master,type='bandpass') {
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noise;f.type=type;f.Q.value=.72;f.frequency.setValueAtTime(freq,at);f.frequency.exponentialRampToValueAtTime(end,at+duration);
    g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);s.connect(f);f.connect(g);g.connect(out);
    s.start(at,Math.random()*.4);s.stop(at+duration);
  }
  effect(kind,n=1){
    if(!this.ctx||this.muted)return;const t=this.ctx.currentTime;
    if(kind==='select'){const f=[392,440,494,587,659][n%5];this.tone(f,f*1.5,.105,.12,'sine');}
    if(kind==='squeak'){this.tone(420,1530,.085,.22,'triangle');this.tone(1130,385,.12,.17,'triangle',t+.072);}
    if(kind==='bubble'||kind==='catch'){this.tone(kind==='catch'?680:280,kind==='catch'?940:750,.15,.23);}
    if(kind==='bubblePop'){this.tone(940,85,.19,.37);this.hiss(3400,430,.21,.40);}
    if(kind==='skip'||kind==='ricochet'){this.tone(1250,kind==='skip'?800:1960,.10,.16,'triangle');if(kind==='ricochet')this.tone(1680,740,.14,.12,'sine',t+.075);}
    if(kind==='extrude'||kind==='spritz'){this.hiss(kind==='spritz'?2400:960,530,.13,.32);this.tone(210,110,.10,.16);}
    if(kind==='windup'||kind==='unfold'||kind==='drain'){this.tone(kind==='drain'?680:130,kind==='drain'?82:490,.35,.23,'triangle');this.hiss(680,1680,.18,.15);}
    if(kind==='plant'){this.hiss(1250,260,.14,.32);this.tone(210,68,.16,.28);}
    if(kind==='tick'||kind==='ratchet')this.tone(kind==='tick'?700:1050,290,.052,.06,'triangle');
    if(kind==='fire'){this.tone(167,49,.16,.58);this.hiss(1900,510,.19,.53);this.tone(650,245,.075,.12,'sine',t+.034);}
    if(kind==='fan'){this.hiss(3900,380,.26,.69);this.tone(146,47,.16,.49);this.hiss(840,220,.10,.28,t+.16);}
    if(kind==='charge'){const f=[0,392,494,587,784][n];this.tone(f,f*1.5,.14,.17);this.tone(f*2,f*2,.19,.06,'sine',t+.028);}
    if(kind==='pearl'){this.tone(940,390,.12,.30);this.tone(1318,988,.16,.09,'triangle');}
    if(kind==='whirr'){this.tone(73,285,.69,.18,'triangle');this.hiss(560,2500,.55,.13);}
    if(kind==='rotor'){this.hiss(2800,1400,.105,.24);this.tone(136,102,.063,.12,'triangle');}
    if(kind==='melon'){this.tone(235+n*100,76,.19,.42,'triangle');this.tone(114,48,.22,.26);this.hiss(1250,480,.105,.21);}
    if(kind==='wall'||kind==='pop'){this.hiss(kind==='wall'?1700:3300,420,.23,.55);for(let i=0;i<4;i++)this.tone(390+i*141,640+i*178,.065,.12,'sine',t+i*.028);}
    if(kind==='launch'||kind==='bank'){
      const f=kind==='bank'?880:[440,554.37,659.25][Math.min(2,n-1)];
      const beat=60/this.tempo/4, pulse=this.playing?Math.max(t,Math.min(t+.075,this.next-Math.floor((this.next-t)/beat)*beat)):t;
      this.tone(f*.72,f,.14,.28,'triangle',t);this.tone(f*2,f*2,.16,.11,'sine',pulse+.023);
    }
    if(kind==='fill'){this.hiss(430,1700,.55,.27);for(let i=0;i<5;i++)this.tone(160+i*54,325+i*85,.095,.12,'sine',t+.07*i);}
    if(kind==='empty')this.tone(215,80,.07,.20,'triangle');
    if(kind==='win'){[0,4,7,11,14].forEach((v,i)=>this.tone(440*2**(v/12),440*2**(v/12),.37,.18,'triangle',t+i*.085));}
  }
  update() {
    if(!this.ctx||!this.playing||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime,beat=60/this.tempo/4;
    if(this.next<t-.2)this.next=t+.015;
    while(this.next<t+.16){
      if(!this.muted)this.note(this.step,this.next,beat);
      this.step=(this.step+1)%128;this.next+=beat;
    }
  }
  note(step,t,beat){
    const s=step%16,bar=Math.floor(step/16),root=[50,46,53,48,50,46,55,48][bar];
    const out=this.music,hz=m=>440*2**((m-69)/12);
    if([0,7,10].includes(s)||(bar%2&&s===14))this.tone(121,43,.15,.79,'sine',t,out);
    if(s===4||s===12||(bar%2&&s===15)){this.hiss(3100,1000,.13,s===15?.18:.63,t,out);this.tone(175,83,.11,.27,'triangle',t,out);}
    if(s%2===0||s===13)this.hiss(9200,5100,s===6?.12:.046,s%4===0?.24:.16,t,out,'highpass');
    if([0,3,6,10,14].includes(s)){
      const f=hz(root-12+(s===14?7:0));this.tone(f*1.025,f,beat*(s===0?2.5:1.7),.51,'triangle',t,out);
    }
    if(s===0||s===10){
      const intervals=bar===0||bar===3||bar===4||bar===6||bar===7?[0,3,7,10]:[0,4,7,11];
      for(const v of intervals){const f=hz(root+12+v);this.tone(f,f*.998,beat*(s===0?7:4),.088,'sine',t,out,.035);}
    }
    const notes=[7,14,12,19,16,14,7,12];
    if(s===2||s===9){const f=hz(root+24+notes[(bar+(s===9?3:0))%8]);this.tone(f,f,.18,.105,'sine',t,out);this.tone(f,f,.24,.037,'sine',t+beat*3,out);}
  }
}
