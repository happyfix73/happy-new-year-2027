"use strict";
/* ---------- 第一幕：刻度盘 ---------- */
const dial = { lastTick:-1, bellDone:false, burstDone:false };

function arcGeom(){
  const portrait = H > W*1.15;
  const apex = {x:W*(portrait?0.26:0.29), y:H*(portrait?0.20:0.205)};
  const end  = {x:W*(portrait?0.86:0.80), y:H*(portrait?0.56:0.72)};
  const dx = end.x-apex.x, dy = end.y-apex.y;
  const R = (dx*dx+dy*dy)/(2*Math.max(dy,1));
  return {
    cx:apex.x, cy:apex.y+R, R:R,
    phiStart: -Math.asin(clamp((apex.x - W*0.015)/R, -0.97, 0.97)),
    phiEnd:   Math.asin(clamp(dx/R, -0.97, 0.97))
  };
}
function arcPt(g,phi,off){
  off = off||0;
  return {x:g.cx+Math.sin(phi)*(g.R+off), y:g.cy-Math.cos(phi)*(g.R+off)};
}

function drawS1(t, localT){
  const g = arcGeom();
  const span = g.phiEnd - g.phiStart;
  const prog = easeInOut(clamp((localT-1.0)/9.6,0,1));
  const phiNow = g.phiStart + span*(0.055 + 0.945*prog);
  const fade = clamp(localT/1.3,0,1);

  ctx.save();
  ctx.globalAlpha = fade;

  /* 外弧：金尘点阵 */
  const N = Math.round(clamp(g.R*1.25, 620, 1400));
  for(let i=0;i<N;i++){
    const p=i/(N-1);
    const phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,Math.sin(i*2.1)*2.6+rand(-2,2));
    const a=rand(.16,.8)*(0.6+0.4*Math.sin(p*Math.PI));
    ctx.fillStyle='rgba(255,242,210,'+a+')';
    const s=rand(.7,2.3);
    ctx.fillRect(pt.x,pt.y,s,s);
  }
  const Nm=Math.round(N*0.7);
  for(let i=0;i<Nm;i++){
    const p=i/(Nm-1), phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,-M*0.013+rand(-1.4,1.4));
    ctx.fillStyle='rgba(252,226,172,'+rand(.1,.45)+')';
    const s=rand(.6,1.7);
    ctx.fillRect(pt.x,pt.y,s,s);
  }
  /* 内弧：细密点 */
  const Ni=Math.round(N*0.7);
  for(let i=0;i<Ni;i++){
    const p=i/(Ni-1), phi=g.phiStart+span*p;
    const pt=arcPt(g,phi,-M*0.046+rand(-1,1));
    ctx.fillStyle='rgba(248,214,152,'+rand(.08,.34)+')';
    const s=rand(.5,1.3);
    ctx.fillRect(pt.x,pt.y,s,s);
  }
  /* 刻度 */
  const TN=92;
  for(let i=0;i<TN;i++){
    const p=i/(TN-1), phi=g.phiStart+span*p;
    const major=(i%8===0);
    const len=major?M*0.032:M*0.014;
    const a0=arcPt(g,phi,-M*0.004);
    const a1=arcPt(g,phi,-M*0.004-len);
    ctx.beginPath();
    ctx.strokeStyle='rgba(250,226,176,'+(major?.55:.18)+')';
    ctx.lineWidth=major?1.5:1;
    ctx.moveTo(a0.x,a0.y); ctx.lineTo(a1.x,a1.y); ctx.stroke();
  }

  /* 指针：一笔毛笔（可视段长度受限，笔锋按可见段归一化） */
  const portraitMode = H > W*1.15;
  const P = portraitMode ? {x:g.cx, y:g.cy} : {x:W*0.125, y:H*0.885};
  const tip=arcPt(g,phiNow,-M*0.014);
  const ddx=tip.x-P.x, ddy=tip.y-P.y, L=Math.hypot(ddx,ddy);
  const ux=ddx/L, uy=ddy/L, px=-uy, py=ux;
  const VIS = portraitMode ? L : Math.min(L, Math.max(W,H)*0.58);
  if(portraitMode){
    const hg=ctx.createRadialGradient(P.x,P.y,0,P.x,P.y,M*0.16);
    hg.addColorStop(0,'rgba(255,238,190,.75)'); hg.addColorStop(.35,'rgba(255,230,175,.22)'); hg.addColorStop(1,'rgba(255,230,175,0)');
    ctx.beginPath(); ctx.fillStyle=hg; ctx.arc(P.x,P.y,M*0.16,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(P.x,P.y,M*0.012,0,Math.PI*2);
    ctx.fillStyle='rgba(255,246,216,.9)'; ctx.fill();
  }
  const f0=1-VIS/L;
  const STEPS=54;
  ctx.save();
  ctx.shadowColor='rgba(250,206,130,.45)'; ctx.shadowBlur=M*0.026;
  ctx.beginPath();
  for(let i=0;i<=STEPS;i++){
    const u=i/STEPS, tt=f0+(1-f0)*u;
    const ww=M*0.0090*Math.sin(Math.PI*Math.pow(u*0.96+0.04,0.72))*(1-0.18*u);
    const x=P.x+ddx*tt, y=P.y+ddy*tt;
    if(i===0) ctx.moveTo(x+px*ww,y+py*ww); else ctx.lineTo(x+px*ww,y+py*ww);
  }
  for(let i=STEPS;i>=0;i--){
    const u=i/STEPS, tt=f0+(1-f0)*u;
    const ww=M*0.0090*Math.sin(Math.PI*Math.pow(u*0.96+0.04,0.72))*(1-0.18*u);
    const x=P.x+ddx*tt, y=P.y+ddy*tt;
    ctx.lineTo(x-px*ww,y-py*ww);
  }
  ctx.closePath();
  const ng=ctx.createLinearGradient(P.x+ddx*f0,P.y+ddy*f0,tip.x,tip.y);
  ng.addColorStop(0,'rgba(255,238,196,.12)');
  ng.addColorStop(.32,'rgba(255,240,204,.55)');
  ng.addColorStop(.75,'rgba(255,246,220,.9)');
  ng.addColorStop(1,'rgba(255,251,232,.96)');
  ctx.fillStyle=ng; ctx.fill();
  ctx.restore();
  /* 笔锋金粉 */
  for(let i=0;i<70;i++){
    const tt=rand(Math.max(f0,.2),0.97);
    const jit=rand(-1,1)*M*0.014*Math.sin(Math.PI*(tt-f0)/(1-f0||1));
    const x=P.x+ddx*tt+px*jit, y=P.y+ddy*tt+py*jit;
    ctx.fillStyle='rgba(255,244,214,'+rand(.1,.5)+')';
    const sz=rand(.5,1.7);
    ctx.fillRect(x,y,sz,sz);
  }
  /* 箭头 */
  const ah=M*0.028;
  ctx.beginPath();
  ctx.moveTo(tip.x,tip.y);
  ctx.lineTo(tip.x-ux*ah+px*ah*.46, tip.y-uy*ah+py*ah*.46);
  ctx.lineTo(tip.x-ux*ah*0.75, tip.y-uy*ah*0.75);
  ctx.lineTo(tip.x-ux*ah-px*ah*.46, tip.y-uy*ah-py*ah*.46);
  ctx.closePath();
  ctx.fillStyle='rgba(255,248,222,.92)'; ctx.fill();

  /* 年份标签 */
  const l26=arcPt(g,g.phiStart+span*0.38,-M*0.075);
  goldText('2026', clamp(l26.x,70,W-70), clamp(l26.y,56,H-40), M*0.060,
    {alpha:clamp((localT-.7)/.9,0,1)*.9, blur:10, glow:.28});
  const l27=arcPt(g,g.phiEnd,-M*0.10);
  l27.x += M*0.035; l27.y += M*0.035;
  goldText('2027', clamp(l27.x,90,W-90), clamp(l27.y,56,H-70), M*0.088,
    {alpha:clamp((localT-1.5)/1.5,0,1), blur:16, glow:.45});

  /* 手绘小涂鸦 */
  const sheepPt=arcPt(g,g.phiStart+span*0.12,-M*0.10);
  ctx.globalAlpha=fade*.85;
  drawMoon(W*0.045,H*0.905,M*0.032);
  drawSun(W*(H>W*1.15?0.76:0.605),H*(H>W*1.15?0.78:0.925),M*0.030,localT);
  drawSheep(sheepPt.x,sheepPt.y,M*0.062,localT);
  ctx.globalAlpha=fade;

  /* 落款 */
  if(S.s1){
    goldText(S.s1,W*0.50,H*0.895,M*0.030,
      {alpha:clamp((localT-2.8)/1.2,0,1)*.62, blur:8, glow:.18});
  }
  ctx.restore();

  /* 滴答 */
  const step=Math.floor(prog*TN);
  if(step!==dial.lastTick){
    if(dial.lastTick>=0 && prog>0 && prog<1) beep('tick');
    dial.lastTick=step;
  }
  if(prog>=1 && !dial.bellDone){ dial.bellDone=true; beep('bell'); }
  if(prog>=1 && !dial.burstDone){
    dial.burstDone=true;
    burst(tip.x,tip.y,{n:60,spdMax:5.4,life:1.3});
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

/* ---------- 第二幕：粒子聚成新年快乐 ---------- */
let s2Points=null, s2Particles=null, s2BurstDone=false;

function buildTextPoints(text, fontSize, cx, cy, step){
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const c = off.getContext('2d');
  c.clearRect(0,0,W,H);
  c.fillStyle='#fff';
  c.textAlign='center'; c.textBaseline='middle';
  c.font = fontSize+'px "Ma Shan Zheng", serif';
  c.fillText(text, cx, cy);
  const img = c.getImageData(0,0,off.width,off.height).data;
  const pts=[];
  for(let y=0;y<H;y+=step){
    for(let x=0;x<W;x+=step){
      const i=(y*W+x)*4;
      if(img[i+3]>140) pts.push({x:x,y:y});
    }
  }
  return pts;
}

function initS2(){
  const size = Math.min(W*0.44, H*0.33, M*0.32)* (S.s2.length>=5?0.95:1);
  const pts = buildTextPoints(S.s2, size, W/2, H*0.46, Math.max(2, Math.round(M/430)));
  s2Points = pts;
  s2Particles = pts.map(p=>{
    const ang = rand(0,Math.PI*2), rad = rand(Math.max(W,H)*0.35, Math.max(W,H)*0.9);
    return {
      tx:p.x, ty:p.y,
      x: W/2+Math.cos(ang)*rad, y: H*0.46+Math.sin(ang)*rad,
      delay: rand(0,.7)
    };
  });
}

function drawS2(t, localT){
  if(!s2Particles || s2Particles.length===0) initS2();
  const size = Math.min(W*0.44, H*0.33, M*0.32)*(S.s2.length>=5?0.95:1);
  const settle = clamp((localT-2.4)/1.4,0,1);  // 文字实体浮现
  const dissolve = clamp((localT-8.6)/2.2,0,1); // 结尾散开

  // 粒子
  if(S.density>0 && dissolve<1){
    for(const p of s2Particles){
      const k = clamp((localT-0.2-p.delay)/1.9,0,1);
      const e = easeOut(k);
      const px = lerp(p.x,p.tx,e), py=lerp(p.y,p.ty,e);
      const a = (1-dissolve)*clamp(k*1.4,0,1);
      ctx.beginPath();
      ctx.fillStyle='rgba(250,222,164,'+(a*rand(.5,.95))+')';
      ctx.arc(px + (dissolve? rand(-1,1)*90*dissolve:0), py + (dissolve? -rand(0,120)*dissolve:0), rand(.7,1.9), 0, Math.PI*2);
      ctx.fill();
    }
  }

  // 文字本体
  const alpha = settle*(1-dissolve);
  if(alpha>0.01){
    goldText(S.s2, W/2, H*0.46, size, {alpha:alpha, blur:34, glow:.85});
  }

  // 涂鸦点缀
  const dA = clamp((localT-3.2)/1.2,0,1)*(1-dissolve);
  ctx.globalAlpha = dA*.7;
  drawHeart(W*0.5-size*1.75, H*0.46-size*0.55, M*0.020, localT);
  drawSparkle(W*0.5+size*1.62, H*0.46-size*0.52, M*0.024, localT);
  ctx.globalAlpha=1;

  // 散场烟花
  if(dissolve>0 && dissolve<0.2 && !s2BurstDone){ s2BurstDone=true; burst(W/2,H*0.46,{n:40,spdMax:4}); }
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
