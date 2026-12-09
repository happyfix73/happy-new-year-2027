"use strict";
/* ==================================================================
   2027 跨年 · 四幕时间轴
   S1 0–13.5  刻度盘 + 指针 + 倒计时
   T1 13.5–16 粒子转场
   S2 16–27   粒子聚成「新年快乐」
   T2 27–29   文字化粒子
   S3 29–47   祝福词逐个入场
   T3 47–49.5 全场化粒子
   S4 49.5–    开幕揭示并定格
   ================================================================== */

const DEFAULTS = {
  bgmOn:true, sfxOn:true, volume:55, density:2, bg:'wine',
  s1:'愿新岁胜旧年',
  s2:'新年快乐',
  s4a:'2027 · 新年快乐',
  s4b:'祝愿大家 此刻 未来 都幸福',
  words:'平安喜乐|祝我 祝你 祝我们\n今朝多胜意|岁末常欢喜\n祝我们 一年四季都浪漫\n保持热爱 奔赴下一场山海\n2027|好运常在|GOOD LUCK\n愿一切美好都如期而至\n把鸡毛蒜皮 换成风和日丽\n羊年好景好前程\n奔向新的一岁\n一顺百顺千日顺|生福生财生长寿\n新的一年 祝你乘风破浪 一帆风顺\n和更好的自己碰面',
  target:'2027-01-01T00:00',
  speed:1, dialBase:'year'
};

const S = loadSettings();
const OPENED_AT = Date.now();       // 本次打开时刻（刻度基准=“打开时刻”时作 0%）
const AUDIO_SRC = "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/MRtjbGnT7oH9jwxcYgiccRCXnhB";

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
  s2Rig = null; s2Particles = null;     // 尺寸变了，字形骨架要重算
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

function goldGradient(y0,y1,alpha=1){
  const g = ctx.createLinearGradient(0,y0,0,y1);
  g.addColorStop(0,'rgba(255,246,214,'+alpha+')');
  g.addColorStop(.35,'rgba(247,221,158,'+alpha+')');
  g.addColorStop(.62,'rgba(226,180,102,'+alpha+')');
  g.addColorStop(.85,'rgba(190,140,66,'+alpha+')');
  g.addColorStop(1,'rgba(240,206,142,'+alpha+')');
  return g;
}

/* ---- 金箔字：渐变 + 手工金箔颗粒 + 擦痕，缓存成位图 ---- */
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

/* ---- 自适应排版：按可用宽高求解行数，换行后字号同步放大 ---- */
const mctx = document.createElement('canvas').getContext('2d');
function textRatio(str){
  mctx.font = '400 100px "Ma Shan Zheng", serif';
  return Math.max(.0001, mctx.measureText(str).width/100);
}
function fitText(text, maxW, maxH, opts){
  opts = opts||{};
  const chars = Array.from(String(text));
  const maxLines = Math.max(1, Math.min(opts.maxLines||3, chars.length));
  let best = null;
  for(let n=1; n<=maxLines; n++){
    const per = Math.ceil(chars.length/n);
    const lines=[];
    for(let i=0;i<chars.length;i+=per) lines.push(chars.slice(i,i+per).join(''));
    const widest = Math.max.apply(null, lines.map(textRatio));
    const byW = maxW/widest;
    const byH = maxH/(n*1.06);
    let size = Math.min(byW, byH);
    if(opts.maxSize) size = Math.min(size, opts.maxSize);
    const score = size*(1-0.075*(n-1));   // 行数越多略扣分，只有明显更大才换行
    if(!best || score>best.score) best = {lines, size, score, widest, n};
  }
  return best;
}

/* ---- 带金光的整块排版字（自动按 fit 分行，居中） ---- */
function drawFitted(fit, cx, cy, opts){
  opts = opts||{};
  const alpha = opts.alpha===undefined?1:opts.alpha;
  if(alpha<=.01 || !fit) return;
  const size = fit.size, n = fit.lines.length, LS = size*1.06;
  if(opts.halo!==0){
    const rad = Math.max(size*1.6, fit.widest*size*0.72);
    const yMid = cy;
    const hg = ctx.createRadialGradient(cx,yMid,0, cx,yMid,rad);
    const ha = (opts.halo===undefined?.28:opts.halo)*alpha;
    hg.addColorStop(0,'rgba(255,206,120,'+ha+')');
    hg.addColorStop(.42,'rgba(255,186,96,'+(ha*0.42)+')');
    hg.addColorStop(1,'rgba(255,186,96,0)');
    ctx.save(); ctx.fillStyle=hg;
    ctx.beginPath(); ctx.ellipse(cx,yMid,rad,rad*(n>1?0.92:0.72),0,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  for(let i=0;i<n;i++){
    goldText(fit.lines[i], cx, cy + (i-(n-1)/2)*LS, size,
      {alpha, blur:(opts.blur===undefined?Math.max(10,size*0.17):opts.blur), glow:(opts.glow===undefined?.9:opts.glow)});
  }
}

/* ---------- 音频 ---------- */
let ac=null, bgmEl=document.getElementById('bgm'), audioReady=false, bgmStarted=false;
function ensureAudio(){
  if(ac) return ac;
  try{ ac = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ ac=null; }
  return ac;
}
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
      o.frequency.value = 196*mul*(i===0?1:1);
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
  }else if(type==='swell'){
    const o=a.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(320,t);
    o.frequency.exponentialRampToValueAtTime(620,t+1.1);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.06*vol(),t+.7);
    g.gain.exponentialRampToValueAtTime(0.0001,t+1.4);
    o.connect(g); o.start(t); o.stop(t+1.5);
  }
}
function vol(){ return (S.volume/100); }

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
function burst(x,y,opt={}){
  const n = Math.round((opt.n||46) * [0,0.6,1,1.7][S.density]);
  const hue = opt.hue;
  for(let i=0;i<n;i++){
    const ang = opt.dir!==undefined ? opt.dir + rand(-.6,.6) : rand(0,Math.PI*2);
    const sp = rand(opt.spdMin||1.2, opt.spdMax||5.4);
    PARTS.push({
      x, y, vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp,
      life:0, max: rand(.6,1.5)*(opt.life||1),
      r: rand(.8,2.6), c: hue || (Math.random()<.35 ? '255,244,214' : '242,196,120'),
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
    PARTS.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:0,max:rand(.9,1.9),
      r:rand(.9,2.4),c,g:0.13});
  }
  // 尾迹
  for(let i=0;i<18;i++){
    const ang = rand(0,Math.PI*2), sp=rand(.4,1.6);
    PARTS.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:0,max:rand(1.2,2.2),
      r:rand(.5,1.2),c:'255,214,150',g:0.05});
  }
}

/* ---------- 时间轴 ---------- */
const T = {
  s1:[0, 13.5], t1:[13.5,16], s2:[16,27], t2:[27,29],
  s3:[29,47], t3:[47,49.5], s4:[49.5, 66], end:66
};
let clock = 0, playing = true, started = false;
const t0 = performance.now();
let lastFrame = performance.now();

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

/* ---------- 第一幕：四分之一刻度盘 + 年份进度指针 ---------- */
const dial = { lastPct:-1, bellDone:false, burstDone:false };

/* 弦长法构造真正的 1/4 圆（圆心落在弦的左下方），整盘铺满屏幕约 3/4 */
function arcGeom(){
  const portrait = H > W*1.15;
  const A = portrait ? {x:W*0.045, y:H*0.150} : {x:W*0.040, y:H*0.115};
  const B = portrait ? {x:W*0.860, y:H*0.800} : {x:W*0.800, y:H*0.820};
  const dx=B.x-A.x, dy=B.y-A.y, chord=Math.max(1, Math.hypot(dx,dy));
  const ux=dx/chord, uy=dy/chord;
  return {
    cx: (A.x+B.x)/2 - uy*chord/2,
    cy: (A.y+B.y)/2 + ux*chord/2,
    R: chord/Math.SQRT2,
    phiStart: Math.atan2(A.x-((A.x+B.x)/2 - uy*chord/2), -(A.y-((A.y+B.y)/2 + ux*chord/2))),
    phiEnd:   Math.atan2(B.x-((A.x+B.x)/2 - uy*chord/2), -(B.y-((A.y+B.y)/2 + ux*chord/2)))
  };
}
function arcPt(g,phi,off){
  off = off||0;
  return {x:g.cx+Math.sin(phi)*(g.R+off), y:g.cy-Math.cos(phi)*(g.R+off)};
}

/* 年份刻度基准：0% → 100% */
function dialRange(){
  const tgt = targetDate().getTime();
  let start;
  if(S.dialBase==='open'){
    start = OPENED_AT;
  }else{
    const d = new Date(tgt);
    d.setFullYear(d.getFullYear()-1); d.setMonth(0,1); d.setDate(1); d.setHours(0,0,0,0);
    start = d.getTime();
  }
  return {tgt, start, total: Math.max(1000, tgt-start)};
}
function realProgress(){
  const r = dialRange();
  return clamp((Date.now()-r.start)/r.total, 0, 1);
}

function drawS1(t, localT){
  const g = arcGeom();
  const span = g.phiEnd - g.phiStart;
  const dur = Math.max(1, (T.s1[1]-T.s1[0]) - 2.2);
  const p0 = realProgress();                                   // 打开那一刻的真实进度
  const k = clamp((localT-1.0)/dur, 0, 1);
  const prog = clamp(p0 + (1-p0)*easeInOut(k), 0, 1);          // 本幕内缓缓补齐到 2027
  const phiNow = g.phiStart + span*prog;
  const fade = clamp(localT/1.3,0,1);

  ctx.save();
  ctx.globalAlpha = fade;

  /* 弧内的盘面辉光，让四分之一盘有体积 */
  if(g.R>10){
    const disk = ctx.createRadialGradient(g.cx,g.cy,g.R*0.18, g.cx,g.cy,g.R*1.02);
    disk.addColorStop(0,'rgba(255,180,112,.10)');
    disk.addColorStop(.62,'rgba(255,150,96,.045)');
    disk.addColorStop(1,'rgba(255,150,96,0)');
    ctx.fillStyle=disk;
    ctx.beginPath(); ctx.arc(g.cx,g.cy,g.R,0,6.283); ctx.fill();
  }

  /* 外弧：金尘点阵 */
  const N = Math.round(clamp(g.R*1.25, 900, 1800));
  for(let i=0;i<N;i++){
    const p=i/(N-1);
    const phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,Math.sin(i*2.1)*3.4+rand(-2.6,2.6));
    const a=rand(.16,.8)*(0.6+0.4*Math.sin(p*Math.PI));
    ctx.fillStyle='rgba(255,242,210,'+a+')';
    const s=rand(.7,2.4);
    ctx.fillRect(pt.x,pt.y,s,s);
  }
  const Nm=Math.round(N*0.7);
  for(let i=0;i<Nm;i++){
    const p=i/(Nm-1), phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,-M*0.013+rand(-1.6,1.6));
    ctx.fillStyle='rgba(252,226,172,'+rand(.1,.45)+')';
    const s=rand(.6,1.7);
    ctx.fillRect(pt.x,pt.y,s,s);
  }
  /* 内弧：细密点 */
  const Ni=Math.round(N*0.7);
  for(let i=0;i<Ni;i++){
    const p=i/(Ni-1), phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,-M*0.046+rand(-1.2,1.2));
    ctx.fillStyle='rgba(248,214,152,'+rand(.08,.34)+')';
    const s=rand(.5,1.3);
    ctx.fillRect(pt.x,pt.y,s,s);
  }

  /* 刻度 */
  const TN=92;
  for(let i=0;i<TN;i++){
    const p=i/(TN-1), phi=g.phiStart+span*p;
    const major=(i%8===0);
    const len=major?M*0.036:M*0.016;
    const a0=arcPt(g,phi,-M*0.004);
    const a1=arcPt(g,phi,-M*0.004-len);
    ctx.beginPath();
    ctx.strokeStyle='rgba(250,226,176,'+(major?.6:.2)+')';
    ctx.lineWidth=major?1.6:1;
    ctx.moveTo(a0.x,a0.y); ctx.lineTo(a1.x,a1.y); ctx.stroke();
  }

  /* 已走过的进度带（像进度条一样把刻度盘“填满”） */
  const fp = clamp(prog,0,1);
  const FD = Math.round(30 + fp*260);
  for(let i=0;i<=FD;i++){
    const p=i/FD;
    const phi=g.phiStart+span*fp*p;
    const pt=arcPt(g,phi,-M*0.028);
    const a=(0.12+0.34*p)*0.9;
    ctx.fillStyle='rgba(255,228,168,'+a+')';
    ctx.beginPath(); ctx.arc(pt.x,pt.y,rand(.9,2.0),0,6.283); ctx.fill();
  }
  /* 进度带内的暖光晕 */
  if(fp>0.02){
    const midPhi = g.phiStart + span*fp*0.5;
    const mp = arcPt(g,midPhi,-M*0.030);
    const hg = ctx.createRadialGradient(mp.x,mp.y,0,mp.x,mp.y,g.R*0.52);
    hg.addColorStop(0,'rgba(255,196,104,'+(0.13*fp)+')');
    hg.addColorStop(1,'rgba(255,196,104,0)');
    ctx.fillStyle=hg; ctx.beginPath(); ctx.arc(mp.x,mp.y,g.R*0.52,0,6.283); ctx.fill();
  }
  /* 未走完的那一小段：呼吸高亮，提示“只差最后这点” */
  const rn = Math.round(6 + (1-fp)*90);
  for(let i=0;i<=rn;i++){
    const p=i/rn;
    const phi=g.phiStart + span*(fp + (1-fp)*p);
    const pt=arcPt(g,phi,-M*0.020);
    const pulse=.5+.5*Math.sin(t*3.4 - p*4);
    ctx.fillStyle='rgba(255,246,214,'+((0.30+0.42*pulse)*(1-fp<0.02?0.2:1))+')';
    ctx.beginPath(); ctx.arc(pt.x,pt.y,rand(1.0,2.4),0,6.283); ctx.fill();
  }

  /* 指针：一根毛笔，尾巴自动收在画面内，笔尖始终落在刻度弧上 */
  const tip = arcPt(g, phiNow, -M*0.006);
  const dxu = Math.sin(phiNow), dyu = -Math.cos(phiNow);
  const VIS = Math.min(g.R*0.66, Math.max(W,H)*0.58);
  const P = {x: tip.x - dxu*VIS, y: tip.y - dyu*VIS};
  const ddx=tip.x-P.x, ddy=tip.y-P.y, L=Math.max(1,Math.hypot(ddx,ddy));
  const ux=ddx/L, uy=ddy/L, px=-uy, py=ux;
  const f0=1-VIS/L;
  const STEPS=56;
  ctx.save();
  ctx.shadowColor='rgba(250,206,130,.5)'; ctx.shadowBlur=M*0.030;
  ctx.beginPath();
  for(let i=0;i<=STEPS;i++){
    const u=i/STEPS, tt=f0+(1-f0)*u;
    const ww=M*0.0105*Math.sin(Math.PI*Math.pow(u*0.96+0.04,0.72))*(1-0.18*u);
    const x=P.x+ddx*tt, y=P.y+ddy*tt;
    if(i===0) ctx.moveTo(x+px*ww,y+py*ww); else ctx.lineTo(x+px*ww,y+py*ww);
  }
  for(let i=STEPS;i>=0;i--){
    const u=i/STEPS, tt=f0+(1-f0)*u;
    const ww=M*0.0105*Math.sin(Math.PI*Math.pow(u*0.96+0.04,0.72))*(1-0.18*u);
    const x=P.x+ddx*tt, y=P.y+ddy*tt;
    ctx.lineTo(x-px*ww,y-py*ww);
  }
  ctx.closePath();
  const ng=ctx.createLinearGradient(P.x,P.y,tip.x,tip.y);
  ng.addColorStop(0,'rgba(255,238,196,.10)');
  ng.addColorStop(.30,'rgba(255,240,204,.55)');
  ng.addColorStop(.72,'rgba(255,246,220,.92)');
  ng.addColorStop(1,'rgba(255,251,232,.97)');
  ctx.fillStyle=ng; ctx.fill();
  ctx.restore();
  /* 笔锋金粉 */
  for(let i=0;i<90;i++){
    const tt=rand(Math.max(f0,.2),0.97);
    const jit=rand(-1,1)*M*0.015*Math.sin(Math.PI*(tt-f0)/((1-f0)||1));
    const x=P.x+ddx*tt+px*jit, y=P.y+ddy*tt+py*jit;
    ctx.fillStyle='rgba(255,244,214,'+rand(.1,.5)+')';
    const sz=rand(.5,1.8);
    ctx.fillRect(x,y,sz,sz);
  }
  /* 笔尖箭头 + 一点亮光 */
  const ah=M*0.032;
  ctx.beginPath();
  ctx.moveTo(tip.x,tip.y);
  ctx.lineTo(tip.x-ux*ah+px*ah*.46, tip.y-uy*ah+py*ah*.46);
  ctx.lineTo(tip.x-ux*ah*0.75, tip.y-uy*ah*0.75);
  ctx.lineTo(tip.x-ux*ah-px*ah*.46, tip.y-uy*ah-py*ah*.46);
  ctx.closePath();
  ctx.fillStyle='rgba(255,248,222,.94)'; ctx.fill();
  const tg=ctx.createRadialGradient(tip.x,tip.y,0,tip.x,tip.y,M*0.075);
  tg.addColorStop(0,'rgba(255,236,186,.55)'); tg.addColorStop(1,'rgba(255,236,186,0)');
  ctx.fillStyle=tg; ctx.beginPath(); ctx.arc(tip.x,tip.y,M*0.075,0,6.283); ctx.fill();

  /* 年份标签：0% 在弧起端，100% 在弧末端外侧，避开指针 */
  const l26=arcPt(g,g.phiStart+span*0.02,-M*0.135);
  const x26=clamp(l26.x,72,W-72), y26=clamp(l26.y,M*0.16,H*0.55);
  goldText('2026', x26, y26, M*0.052,
    {alpha:clamp((localT-.7)/.9,0,1)*.8, blur:10, glow:.26});
  goldText('已过 '+Math.round(prog*100)+'%', x26, y26+M*0.062, M*0.023,
    {alpha:clamp((localT-1.2)/1.0,0,1)*.42, blur:6, glow:.1});
  const l27=arcPt(g,g.phiEnd-span*0.085, M*0.105);
  const hw27=M*0.080*2.3;
  goldText('2027', clamp(l27.x, hw27+14, W-hw27-14), clamp(l27.y+M*0.02, M*0.16, H*0.72), M*0.080,
    {alpha:clamp((localT-1.5)/1.5,0,1), blur:16, glow:.5});

  /* 手绘小涂鸦 */
  const sheepPt=arcPt(g,g.phiStart+span*0.085,-M*0.245);
  ctx.globalAlpha=fade*.85;
  drawMoon(W*0.045,H*0.905,M*0.032);
  drawSun(W*(H>W*1.15?0.76:0.605),H*(H>W*1.15?0.845:0.925),M*0.030,localT);
  drawSheep(sheepPt.x,sheepPt.y,M*0.060,localT);
  ctx.globalAlpha=fade;

  /* 落款 */
  if(S.s1){
    goldText(S.s1,W*0.50,H*0.948,M*0.028,
      {alpha:clamp((localT-2.8)/1.2,0,1)*.55, blur:8, glow:.18});
  }
  ctx.restore();

  /* 滴答（每 0.5% 一格） + 归零钟声 */
  const pctStep=Math.floor(prog*200);
  if(pctStep!==dial.lastPct){
    if(dial.lastPct>=0 && prog<0.999) beep('tick');
    dial.lastPct=pctStep;
  }
  if(prog>=0.999 && !dial.bellDone){ dial.bellDone=true; beep('bell'); }
  if(prog>=0.999 && !dial.burstDone){
    dial.burstDone=true;
    burst(tip.x,tip.y,{n:70,spdMax:5.6,life:1.4});
  }
}

function drawMoon(x,y,r){
  ctx.save(); ctx.translate(x,y); ctx.rotate(-.28);
  ctx.strokeStyle='rgba(240,206,150,.5)'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.arc(r*0.42,0,r*0.92,0,Math.PI*2);
  ctx.strokeStyle='rgba(240,206,150,.16)'; ctx.stroke();
  ctx.restore();
}
function drawSun(x,y,r,t){
  ctx.save(); ctx.translate(x,y);
  ctx.strokeStyle='rgba(240,206,150,.42)'; ctx.lineWidth=1.1;
  ctx.beginPath(); ctx.arc(0,0,r*.55,0,Math.PI*2); ctx.stroke();
  for(let i=0;i<10;i++){
    const a=i/10*Math.PI*2 + t*0.05;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a)*r*.78, Math.sin(a)*r*.78);
    ctx.lineTo(Math.cos(a)*r*1.18, Math.sin(a)*r*1.18);
    ctx.stroke();
  }
  ctx.restore();
}
function drawSheep(x,y,r,t){
  ctx.save(); ctx.translate(x,y);
  ctx.strokeStyle='rgba(246,214,150,.42)'; ctx.lineWidth=1;
  // 身体：一团云
  ctx.beginPath();
  ctx.ellipse(0,0,r*.44,r*.26,0,0,Math.PI*2); ctx.stroke();
  // 背上卷毛
  for(let i=-1;i<=1;i++){
    ctx.beginPath();
    ctx.arc(i*r*.22,-r*.20,r*.14,0.2*Math.PI,1.3*Math.PI); ctx.stroke();
  }
  // 头
  ctx.beginPath(); ctx.arc(r*.40,-r*.06,r*.14,0,Math.PI*2); ctx.stroke();
  // 眼
  ctx.beginPath(); ctx.arc(r*.43,-r*.09,r*.022,0,Math.PI*2); ctx.stroke();
  // 腿
  ctx.beginPath(); ctx.moveTo(-r*.14,r*.24); ctx.lineTo(-r*.14,r*.44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r*.12,r*.24); ctx.lineTo(r*.12,r*.44); ctx.stroke();
  ctx.restore();
}
/* ---------- 第二幕：金尘聚字 → 转成外轮廓描边光 ---------- */
let s2Rig=null, s2Particles=null, s2BurstDone=false;

/* 渲染字形蒙版，同时取出“字内部采样点”和“外轮廓点（带外法线偏移）” */
function buildGlyphRig(text){
  const fit = fitText(text, W*0.82, H*0.42, {maxLines:2});
  const cx = W/2, cy = H*0.455, size = fit.size;
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const c = off.getContext('2d');
  c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle';
  for(let i=0;i<fit.lines.length;i++){
    c.font = '400 '+Math.round(size)+'px "Ma Shan Zheng", serif';
    c.fillText(fit.lines[i], cx, cy + (i-(fit.lines.length-1)/2)*size*1.06);
  }
  const step = Math.max(2, Math.round(M/360));
  const data = c.getImageData(0,0,W,H).data;
  const A = (x,y)=>{
    if(x<0||y<0||x>=W||y>=H) return 0;
    return data[((y|0)*W+(x|0))*4+3];
  };
  const inner=[], rim=[];
  const r = step*2;
  for(let y=0;y<H;y+=step){
    for(let x=0;x<W;x+=step){
      if(A(x,y)<=140) continue;
      inner.push({x,y});
      const l=A(x-r,y), rr=A(x+r,y), u=A(x,y-r), d=A(x,y+r);
      if(l<100||rr<100||u<100||d<100){
        let gx=l-rr, gy=u-d;
        const len=Math.hypot(gx,gy);
        let nx,ny;
        if(len<1.2){ const dx=x-cx, dy=y-cy, dl=Math.hypot(dx,dy)||1; nx=-dx/dl; ny=-dy/dl; }
        else { nx=-gx/len; ny=-gy/len; }        // 外法线
        const o2 = size*0.055 + rand(2,6);
        rim.push({x:x+nx*o2, y:y+ny*o2});
      }
    }
  }
  // 轮廓点去重，保证沿字形外缘大致等距
  const cell = Math.max(5, size*0.055);
  const seen = new Set(), rim2 = [];
  for(const q of rim){
    const key = ((q.x/cell)|0)+','+((q.y/cell)|0);
    if(seen.has(key)) continue;
    seen.add(key); rim2.push(q);
  }
  rim2.sort((p,q)=>Math.atan2(p.y-cy,p.x-cx)-Math.atan2(q.y-cy,q.x-cx));
  return {fit, cx, cy, size, inner, rim:rim2};
}

function initS2(){
  s2Rig = buildGlyphRig(S.s2);
  const inner = s2Rig.inner, rim = s2Rig.rim;
  if(!inner.length){ s2Particles=[]; return; }
  const want = [0,520,1100,1900][S.density] || 1100;
  const n = Math.min(inner.length, Math.max(140, want));
  const maxd = Math.max(W,H);
  const parts=[];
  for(let i=0;i<n;i++){
    const gp = inner[Math.floor(i*inner.length/n)];
    const rp = rim.length ? rim[Math.floor(i*rim.length/n)] : {x:gp.x, y:gp.y-s2Rig.size*0.1};
    const ang = rand(0,Math.PI*2), rad = rand(maxd*0.34, maxd*0.95);
    parts.push({
      gx:gp.x, gy:gp.y,
      rx:rp.x+rand(-2.5,2.5), ry:rp.y+rand(-2.5,2.5),
      sx:s2Rig.cx+Math.cos(ang)*rad, sy:s2Rig.cy+Math.sin(ang)*rad,
      delay:rand(0,.75), tw:rand(0,6.283)
    });
  }
  s2Particles = parts;
}

function drawS2(t, localT){
  if(!s2Rig) initS2();
  const size = s2Rig.size, cx = s2Rig.cx, cy = s2Rig.cy;
  const MIG = 2.35;                                     // 粒子移向外轮廓的时刻
  const settle = clamp((localT-MIG)/1.45, 0, 1);        // 文字随粒子让位而浮现
  const dissolve = clamp((localT-8.6)/2.2, 0, 1);

  /* 粒子：先聚成字，再滑到字外轮廓，最终只做字外的一圈光，不压在笔画上 */
  if(S.density>0 && s2Particles && dissolve<1){
    for(const p of s2Particles){
      const k = clamp((localT-0.2-p.delay)/1.9, 0, 1);
      const e = easeOut(k);
      let x,y;
      if(localT < MIG){
        x = lerp(p.sx,p.gx,e);  y = lerp(p.sy,p.gy,e);
      }else{
        const m = easeOut(clamp((localT-MIG)/1.3,0,1));
        x = lerp(p.gx,p.rx,m) + Math.sin(t*2.1+p.tw)*2.0;
        y = lerp(p.gy,p.ry,m) + Math.cos(t*1.7+p.tw)*2.0;
      }
      const a = (1-dissolve)*(localT<MIG ? clamp(k*1.4,0,1) : (0.55+0.45*Math.sin(t*5+p.tw)));
      ctx.beginPath();
      ctx.fillStyle='rgba(255,228,170,'+(a*0.9)+')';
      ctx.arc(x,y, localT<MIG?rand(1.1,2.4):rand(0.9,2.1), 0, 6.283); ctx.fill();
      if(localT>=MIG){
        ctx.beginPath();
        ctx.fillStyle='rgba(255,246,212,'+(a*0.15)+')';
        ctx.arc(x,y,rand(3,5.2),0,6.283); ctx.fill();
      }
    }
  }

  /* 文字本体：干净锐利，带金光 */
  if(settle>0.01 && dissolve<1){
    drawFitted(s2Rig.fit, cx, cy, {alpha:settle*(1-dissolve), halo:.38*(1-dissolve),
      glow:.95, blur:Math.max(12,size*0.14)});
  }

  /* 涂鸦点缀 */
  const dA = clamp((localT-3.4)/1.2,0,1)*(1-dissolve);
  const halfW = s2Rig.fit.widest*size*0.5;
  ctx.globalAlpha = dA*.7;
  drawHeart(cx-halfW-size*0.30, cy-size*0.58, M*0.020, localT);
  drawSparkle(cx+halfW+size*0.26, cy-size*0.54, M*0.024, localT);
  ctx.globalAlpha=1;

  if(dissolve>0 && dissolve<0.2 && !s2BurstDone){ s2BurstDone=true; burst(cx,cy,{n:40,spdMax:4}); }
}

function drawHeart(x,y,r,t){
  ctx.save(); ctx.translate(x,y);
  ctx.strokeStyle='rgba(248,206,150,.9)'; ctx.lineWidth=1.4;
  ctx.beginPath();
  ctx.moveTo(0,r*0.5);
  ctx.bezierCurveTo(-r*1.6,-r*0.3,-r*0.5,-r*1.2,0,-r*0.35);
  ctx.bezierCurveTo(r*0.5,-r*1.2,r*1.6,-r*0.3,0,r*0.5);
  ctx.stroke();
  ctx.restore();
}
function drawSparkle(x,y,r,t){
  ctx.save(); ctx.translate(x,y); ctx.rotate(t*.2);
  ctx.strokeStyle='rgba(248,206,150,.8)'; ctx.lineWidth=1.2;
  for(let i=0;i<4;i++){
    const a=i/4*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0,0,r*.35,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}

