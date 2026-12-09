"use strict";
/* ==================================================================
   2027 跨年 · 四幕时间轴
   S1 0–13.5    刻度盘 + 指针 + 倒计时
   T1 13.5–16   金环金尘转场
   S2 16–27     粒子聚成「新年快乐」
   T2 27–29     文字化粒子
   S3 29–47     祝福词逐个入场
   T3 47–49.5   全场化粒子
   S4 49.5–     开幕揭示并定格
   ================================================================== */

const DEFAULTS = {
  bgmOn:true, sfxOn:true, volume:55, density:2, bg:'wine',
  s1:'愿新岁胜旧年',
  s2:'新年快乐',
  s4a:'2027 · 新年快乐',
  s4b:'祝愿大家 此刻 未来 都幸福',
  words:'平安喜乐|祝我 祝你 祝我们\n今朝多胜意|岁末常欢喜\n祝我们 一年四季都浪漫\n保持热爱 奔赴下一场山海\n2027|好运常在|GOOD LUCK\n愿一切美好都如期而至\n把鸡毛蒜皮 换成风和日丽\n羊年好景好前程\n奔向新的一岁\n一顺百顺千日顺|生福生财生长寿\n新的一年 祝你乘风破浪 一帆风顺\n和更好的自己碰面',
  target:'2027-01-01T00:00',
  speed:1
};

const S = loadSettings();

function loadSettings(){
  let o = {...DEFAULTS};
  try{
    const raw = localStorage.getItem('ny2027');
    if(raw) o = {...o, ...JSON.parse(raw)};
  }catch(e){}
  return o;
}
function saveSettings(){
  try{ localStorage.setItem('ny2027', JSON.stringify(S)); }catch(e){}
}

/* ---------- 画布 ---------- */
const stage = document.getElementById('stage');
const fx = document.getElementById('fx');
const ctx = fx.getContext('2d');
const starsCv = document.getElementById('stars');
const sctx = starsCv.getContext('2d');

let W=0,H=0,DPR=1,M=0;         // M = min(W,H) 作为尺寸基准
let bgImage = null;

function resize(){
  DPR = Math.min(window.devicePixelRatio||1, 2);
  W = stage.clientWidth; H = stage.clientHeight; M = Math.min(W,H);
  [fx, starsCv].forEach(c=>{
    c.width = Math.floor(W*DPR); c.height = Math.floor(H*DPR);
    c.style.width = W+'px'; c.style.height = H+'px';
  });
  ctx.setTransform(DPR,0,0,DPR,0,0);
  sctx.setTransform(DPR,0,0,DPR,0,0);
  layoutScene3();
  DUST.init();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', ()=>setTimeout(resize,180));

/* ---------- 工具 ---------- */
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const lerp=(a,b,t)=>a+(b-a)*t;
const easeOut=t=>1-Math.pow(1-t,3);
const easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const easeBack=t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};

/* ---- 金箔字：渐变 + 金箔颗粒 + 擦痕，缓存成位图 ---- */
const foilCache = new Map();
function foilCanvas(text, size, family, weight){
  const key = text+'|'+Math.round(size)+'|'+family+'|'+weight;
  const hit = foilCache.get(key); if(hit) return hit;
  const font = weight+' '+Math.round(size)+'px '+family;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const tw = Math.max(4, Math.ceil(meas.measureText(text).width) + Math.ceil(size*0.34));
  const th = Math.max(4, Math.ceil(size*1.42));
  const cv = document.createElement('canvas');
  const SS = 2;
  cv.width = tw*SS; cv.height = th*SS;
  const c = cv.getContext('2d');
  c.scale(SS,SS);
  c.font = font; c.textAlign='center'; c.textBaseline='middle';
  const grd = c.createLinearGradient(0,th*0.16,0,th*0.84);
  grd.addColorStop(0,'#fffef8');
  grd.addColorStop(.18,'#f9ecd0');
  grd.addColorStop(.40,'#f0ddb6');
  grd.addColorStop(.58,'#e6cb98');
  grd.addColorStop(.76,'#cfae74');
  grd.addColorStop(.9,'#f0dcb2');
  grd.addColorStop(1,'#fffbec');
  c.fillStyle = grd;
  c.fillText(text, tw/2, th/2);
  // 只作用于文字的纹理
  c.globalCompositeOperation='source-atop';
  const n = Math.round(tw*th/58);
  for(let i=0;i<n;i++){
    c.globalAlpha = rand(.08,.42);
    c.fillStyle = Math.random()<.58 ? '#fffdf0' : '#7d4f14';
    const s = rand(.6,2.0);
    c.fillRect(rand(0,tw), rand(0,th), s, s);
  }
  for(let i=0;i<16;i++){
    c.globalAlpha = rand(.04,.13);
    c.strokeStyle='#fffbe9'; c.lineWidth=rand(.6,1.5);
    const x0=rand(-tw*.2,tw), y0=rand(0,th);
    c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0+rand(-46,46),y0+rand(8,42)); c.stroke();
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='source-over';
  if(foilCache.size>240) foilCache.clear();
  foilCache.set(key,cv);
  return cv;
}
function goldText(txt,x,y,size,opts){
  opts = opts||{};
  if(!txt) return;
  const alpha = opts.alpha===undefined?1:opts.alpha;
  const rot = opts.rot||0;
  const family = opts.family||'"Ma Shan Zheng", serif';
  const weight = opts.weight||400;
  const glow = opts.glow===undefined?.4:opts.glow;
  const blur = Math.min(opts.blur===undefined?size*0.14:opts.blur, size*0.20);
  const cv = foilCanvas(txt, size, family, weight);
  const w = cv.width/2, h = cv.height/2;
  ctx.save();
  ctx.translate(x,y); if(rot) ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  if(glow>0){
    ctx.shadowColor='rgba(246,196,112,'+(0.42*glow*alpha)+')';
    ctx.shadowBlur=blur;
  }
  ctx.drawImage(cv,-w/2,-h/2,w,h);
  ctx.restore();
}

/* ---------- 音频 ---------- */
let ac=null, bgmEl=document.getElementById('bgm'), bgmStarted=false;
function ensureAudio(){
  if(ac) return ac;
  try{ ac = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ ac=null; }
  return ac;
}
function vol(){ return (S.volume/100); }
function beep(type){
  if(!S.sfxOn) return;
  const a = ensureAudio(); if(!a) return;
  if(a.state==='suspended') a.resume();
  const t = a.currentTime;
  const g = a.createGain();
  g.connect(a.destination);
  if(type==='tick'){
    const o = a.createOscillator();
    o.type='triangle'; o.frequency.setValueAtTime(1180,t);
    o.frequency.exponentialRampToValueAtTime(760,t+.05);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.16*vol(),t+.008);
    g.gain.exponentialRampToValueAtTime(0.0001,t+.11);
    o.connect(g); o.start(t); o.stop(t+.14);
  }else if(type==='bell'){
    [1,2.02,3.1,4.6].forEach((mul,i)=>{
      const o=a.createOscillator(); o.type='sine';
      o.frequency.value = 196*mul;
      const gg=a.createGain(); gg.connect(g);
      gg.gain.setValueAtTime(0.0001,t);
      gg.gain.exponentialRampToValueAtTime((0.30/(i+1.4))*vol(),t+0.02+i*0.01);
      gg.gain.exponentialRampToValueAtTime(0.0001,t+2.4+i*0.25);
      o.connect(gg); o.start(t); o.stop(t+2.8+i*0.3);
    });
    // 低频余韵
    const lo=a.createOscillator(); lo.type='sine'; lo.frequency.value=98;
    const lg=a.createGain(); lg.gain.setValueAtTime(0.22*vol(),t);
    lg.gain.exponentialRampToValueAtTime(0.0001,t+2.2);
    lo.connect(lg); lg.connect(a.destination); lo.start(t); lo.stop(t+2.3);
  }
}

function tryPlayBgm(){
  if(!S.bgmOn || bgmStarted) return;
  bgmEl.volume = Math.min(1, 0.55*vol()+0.12);
  const p = bgmEl.play();
  if(p && p.then){
    p.then(()=>{ bgmStarted=true; hideHint(); }).catch(()=>{ showHint(); });
  }
}
function showHint(){
  const h=document.getElementById('soundHint');
  h.classList.add('on');
  clearTimeout(showHint._t);
  showHint._t=setTimeout(()=>h.classList.remove('on'), 5200);
}
function hideHint(){ document.getElementById('soundHint').classList.remove('on'); }

function unlockAudio(){
  ensureAudio();
  const a = ac; if(a && a.state==='suspended') a.resume();
  tryPlayBgm();
}
window.addEventListener('pointerdown', unlockAudio, {once:false});
window.addEventListener('keydown', unlockAudio, {once:false});

/* ---------- 环境粒子（金尘） ---------- */
const DUST = {
  ps:[], inited:false,
  init(){
    const n = Math.round(clamp(M/6, 60, 220) * [0,0.5,1,1.8][S.density]);
    this.ps = [];
    for(let i=0;i<n;i++) this.ps.push(this.make(true));
    this.inited = true;
  },
  make(anywhere){
    return {
      x: rand(0,W), y: anywhere? rand(0,H) : H+rand(0,40),
      r: rand(.5,2.1), vy: rand(-.35,-.08), vx: rand(-.12,.12),
      a: rand(.15,.7), tw: rand(0,Math.PI*2), tws: rand(.6,2.2)
    };
  },
  step(dt){
    if(S.density===0){ return; }
    for(const p of this.ps){
      p.x += p.vx*dt*60; p.y += p.vy*dt*60; p.tw += p.tws*dt;
      if(p.y < -20) Object.assign(p, this.make(false));
      if(p.x < -20) p.x = W+15; if(p.x > W+20) p.x = -15;
    }
  },
  draw(){
    if(S.density===0) return;
    for(const p of this.ps){
      const a = p.a * (0.55+0.45*Math.sin(p.tw));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(247,214,150,'+a+')';
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fill();
    }
  }
};

/* ---------- 爆散粒子池 ---------- */
const PARTS = [];
function burst(x,y,opt){
  opt = opt||{};
  const n = Math.round((opt.n||46) * [0,0.6,1,1.7][S.density]);
  for(let i=0;i<n;i++){
    const ang = opt.dir!==undefined ? opt.dir + rand(-.6,.6) : rand(0,Math.PI*2);
    const sp = rand(opt.spdMin||1.2, opt.spdMax||5.4);
    PARTS.push({
      x:x, y:y, vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp,
      life:0, max: rand(.6,1.5)*(opt.life||1),
      r: rand(.8,2.6), c: opt.hue || (Math.random()<.35 ? '255,244,214' : '242,196,120'),
      g: opt.grav===undefined?0.10:opt.grav
    });
  }
}
function stepParts(dt){
  for(let i=PARTS.length-1;i>=0;i--){
    const p = PARTS[i];
    p.life += dt;
    p.x += p.vx*dt*60; p.y += p.vy*dt*60;
    p.vy += p.g*dt*60; p.vx *= 0.985; p.vy *= 0.985;
    if(p.life>p.max) PARTS.splice(i,1);
  }
}
function drawParts(){
  for(const p of PARTS){
    const k = 1-p.life/p.max;
    ctx.beginPath();
    ctx.fillStyle = 'rgba('+p.c+','+(k*k)+')';
    ctx.arc(p.x,p.y,p.r*k+.3,0,Math.PI*2);
    ctx.fill();
  }
}

/* ---------- 烟花 ---------- */
function firework(x,y){
  if(S.density===0) return;
  const n = Math.round(64*[0,0.65,1,1.5][S.density]);
  const cols = ['255,238,196','246,196,112','255,168,120','250,232,255'];
  const c = cols[Math.floor(rand(0,cols.length))];
  for(let i=0;i<n;i++){
    const ang = rand(0,Math.PI*2), sp = rand(1.2,6.2);
    PARTS.push({x:x,y:y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:0,max:rand(.9,1.9),
      r:rand(.9,2.4),c:c,g:0.13});
  }
  // 尾迹
  for(let i=0;i<18;i++){
    const ang = rand(0,Math.PI*2), sp=rand(.4,1.6);
    PARTS.push({x:x,y:y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:0,max:rand(1.2,2.2),
      r:rand(.5,1.2),c:'255,214,150',g:0.05});
  }
}

/* ---------- 时间轴 ---------- */
const T = {
  s1:[0, 13.5], t1:[13.5,16], s2:[16,27], t2:[27,29],
  s3:[29,47], t3:[47,49.5], s4:[49.5, 66], end:66
};
let clock = 0, playing = true;
let lastFrame = performance.now();

// 调试入口：?t=秒 或 ?scene=1|2|3|4，?still=1 冻结播放
const qs = new URLSearchParams(location.search);
if(qs.get('t')) clock = parseFloat(qs.get('t'))||0;
if(qs.get('scene')){
  const sc = qs.get('scene');
  clock = ({'1':0,'2':16.1,'3':29.1,'4':49.6})[sc] || 0;
}
if(qs.get('still')) playing=false;

function sceneName(t){
  if(t<T.t1[0]) return '序章 · 刻度';
  if(t<T.s2[0]) return '转场';
  if(t<T.t2[0]) return '第二幕 · 新年快乐';
  if(t<T.s3[0]) return '转场';
  if(t<T.t3[0]) return '第三幕 · 祝福';
  if(t<T.s4[0]) return '转场';
  return '终幕 · 大吉';
}
