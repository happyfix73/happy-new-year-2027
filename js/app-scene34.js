"use strict";
/* ---------- 第三幕：祝福词逐个入场 ---------- */
const WORDS = [];
const ANIMS = ['pop','type','slideR','rotate','flip','rise','stamp','zoom','wipe','bounce','slideL','pop'];
let s3Layout = [], s3Boxes = [], s3Center = null;

function parseWords(){
  WORDS.length = 0;
  const lines = S.words.split('\n').map(s=>s.trim()).filter(Boolean);
  lines.forEach(line=>{
    const parts = line.split('|').map(s=>s.trim()).filter(Boolean);
    if(parts.length) WORDS.push({parts:parts});
  });
  s3Center = WORDS.find(w=>w.parts.some(p=>p.indexOf('2027')>=0)) || null;
}

function measureWord(w,size){
  ctx.font = '400 '+Math.round(size)+'px "Ma Shan Zheng", serif';
  let mw = 0;
  w.parts.forEach((p,i)=>{
    const s = i===0?size:size*0.74;
    ctx.font = '400 '+Math.round(s)+'px "Ma Shan Zheng", serif';
    mw = Math.max(mw, ctx.measureText(p).width);
  });
  const h = size*(1 + 0.92*(w.parts.length-1));
  return {w:mw, h:h};
}

function overlapBox(b,o){
  return !(b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1);
}

function layoutScene3(){
  if(!WORDS.length) parseWords();
  s3Layout = []; s3Boxes = [];
  const center = {
    x0: W/2 - Math.min(W*0.30, M*0.46),
    x1: W/2 + Math.min(W*0.30, M*0.46),
    y0: H*0.245, y1: H*0.725
  };
  s3Boxes.push(center);
  s3Boxes.push({x0:-10,x1:W+10,y0:H*0.855,y1:H+10});   // 底部控制条
  s3Boxes.push({x0:-10,x1:W+10,y0:-10,y1:H*0.085});    // 顶部状态栏

  const base = clamp(M*0.034, 14, 40);
  const list = WORDS.filter(w=>w!==s3Center);
  list.forEach((w,i)=>{
    const size = base * (i===0?1.34 : i===1?1.16 : rand(0.74,1.0));
    const m = measureWord(w,size);
    const box = {x0:0,x1:0,y0:0,y1:0};
    let ok = false;
    for(let k=0;k<90;k++){
      const x = rand(W*0.07 + m.w/2, Math.max(W*0.07+m.w/2, W*0.93 - m.w/2));
      const y = rand(H*0.115 + m.h/2, Math.max(H*0.115+m.h/2, H*0.90 - m.h/2));
      box.x0 = x-m.w/2-12; box.x1 = x+m.w/2+12;
      box.y0 = y-m.h/2-10; box.y1 = y+m.h/2+10;
      if(box.x0 < W*0.03 || box.x1 > W*0.97) continue;
      if(box.y0 < H*0.09 || box.y1 > H*0.94) continue;
      let hit = false;
      for(const o of s3Boxes){ if(overlapBox(box,o)){ hit=true; break; } }
      if(hit) continue;
      s3Boxes.push({x0:box.x0,x1:box.x1,y0:box.y0,y1:box.y1});
      s3Layout.push({x:x,y:y,size:size,rot:rand(-0.04,0.04),time:1.1+i*1.12,anim:ANIMS[i%ANIMS.length],w:w,mw:m.w,mh:m.h});
      ok = true; break;
    }
    if(!ok){
      let placed=false;
      for(const sc of [0.92,0.8,0.66,0.54]){
        const s2 = size*sc, m2 = measureWord(w,s2);
        for(let yy=H*0.12; yy<H*0.92 && !placed; yy+=Math.max(18,m2.h*0.9)){
          for(let xx=W*0.06; xx<W*0.94 && !placed; xx+=22){
            const b2={x0:xx-m2.w/2-8,x1:xx+m2.w/2+8,y0:yy-m2.h/2-6,y1:yy+m2.h/2+6};
            if(b2.x0<W*0.03||b2.x1>W*0.97) continue;
            let hit2=false;
            for(const o of s3Boxes){ if(overlapBox(b2,o)){ hit2=true; break; } }
            if(hit2) continue;
            s3Boxes.push(b2);
            s3Layout.push({x:xx,y:yy,size:s2,rot:0,time:1.1+i*1.12,anim:'rise',w:w,mw:m2.w,mh:m2.h});
            placed=true;
          }
        }
        if(placed) break;
      }
      if(!placed){
        s3Layout.push({x:W/2,y:H*0.865,size:size*0.5,rot:0,time:1.1+i*1.12,anim:'rise',w:w,mw:m.w,mh:m.h});
      }
    }
  });
}

function applyAnim(type,p){
  const e = easeOut(p);
  switch(type){
    case 'pop':     { const s=easeBack(clamp(p,0,1)); ctx.scale(0.55+0.45*s,0.55+0.45*s); ctx.globalAlpha=p; break; }
    case 'type':    { ctx.globalAlpha=p; break; }
    case 'slideR':  { ctx.translate((1-e)*W*0.20,0); ctx.globalAlpha=e; break; }
    case 'slideL':  { ctx.translate(-(1-e)*W*0.20,0); ctx.globalAlpha=e; break; }
    case 'rotate':  { ctx.rotate(-(1-e)*0.36); ctx.translate((1-e)*M*0.06,0); ctx.globalAlpha=e; break; }
    case 'flip':    { ctx.scale(1, Math.max(.06, Math.abs(Math.cos((1-e)*Math.PI*0.85)))); ctx.globalAlpha=p; break; }
    case 'rise':    { ctx.translate(0,(1-e)*M*0.10); ctx.globalAlpha=e; break; }
    case 'stamp':   { const s=1.28-0.28*easeOut(p); ctx.scale(s,s); ctx.globalAlpha=clamp(p*1.7,0,1); break; }
    case 'zoom':    { const s=0.58+0.42*easeOut(p); ctx.scale(s,s); ctx.globalAlpha=p; break; }
    case 'wipe':    { ctx.scale(0.45+0.55*e,1); ctx.globalAlpha=p; break; }
    case 'bounce':  { const s=0.68+0.32*easeBack(p); ctx.scale(s,s); ctx.globalAlpha=clamp(p*1.4,0,1); break; }
  }
}

function drawWordBlock(L, alpha){
  const n = L.w.parts.length;
  const size = L.size;
  const totalH = size*(1 + 0.92*(n-1));
  for(let j=0;j<n;j++){
    const s = j===0?size:size*0.74;
    const oy = -totalH/2 + size*0.5 + j*(size*0.92);
    goldText(L.w.parts[j], 0, oy, s, {alpha:alpha, blur:j===0?12:7, glow:j===0?.45:.25});
  }
}

function drawS3(t, localT){
  const dissolve = clamp((localT-15.4)/2.0, 0, 1);
  const k = 1-dissolve;
  const focA = clamp((localT-.5)/1.5,0,1);

  /* 中央主体 */
  const cz = Math.min(W*0.30, H*0.19, M*0.19);
  goldText('2027', W/2, H*0.395, cz, {alpha:focA*.94*k, blur:26, glow:.7});
  goldText('好运常在', W/2, H*0.545, cz*0.60, {alpha:focA*.92*k, blur:18, glow:.55});
  ctx.save();
  ctx.globalAlpha = focA*.4*k;
  ctx.fillStyle='rgba(242,206,150,.95)';
  ctx.font='600 '+Math.max(9,M*0.014)+'px "Noto Serif SC", serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  if('letterSpacing' in ctx) ctx.letterSpacing='4px';
  ctx.fillText('G O O D   L U C K', W/2, H*0.618);
  ctx.restore();

  /* 逐个祝福词 */
  for(let i=0;i<s3Layout.length;i++){
    const L = s3Layout[i];
    const lt = localT - L.time;
    if(lt < 0) continue;
    const p = clamp(lt/0.85, 0, 1);
    if(dissolve>0){
      ctx.save();
      ctx.globalAlpha = 1-dissolve;
      ctx.translate(L.x, L.y - dissolve*36);
      drawWordBlock(L, 1);
      ctx.restore();
      if(!L.bursted){ L.bursted=true; burst(L.x,L.y,{n:14,spdMax:2.4,life:.9}); }
      continue;
    }
    ctx.save();
    ctx.translate(L.x, L.y);
    if(L.rot) ctx.rotate(L.rot);
    applyAnim(L.anim, p);
    drawWordBlock(L, 1);
    ctx.restore();
  }
}

/* ---------- 第四幕：开幕 + 定格 ---------- */
let s4BurstDone=false;
function drawS4(t, localT){
  const curtain = easeInOut(clamp(localT/2.4,0,1));   // 幕布拉开
  const light = clamp((localT-.6)/2.2,0,1);
  const textA = clamp((localT-1.6)/2.2,0,1);

  // 幕布（两侧深红）
  if(curtain<1){
    const wC = W*0.5*(1-curtain);
    const g1 = ctx.createLinearGradient(0,0,wC,0);
    g1.addColorStop(0,'rgba(28,3,7,.98)'); g1.addColorStop(0.5,'rgba(68,10,22,.95)'); g1.addColorStop(1,'rgba(28,3,7,.2)');
    ctx.fillStyle=g1; ctx.fillRect(0,0,wC,H);
    const g2 = ctx.createLinearGradient(W,0,W-wC,0);
    g2.addColorStop(0,'rgba(28,3,7,.98)'); g2.addColorStop(0.5,'rgba(68,10,22,.95)'); g2.addColorStop(1,'rgba(28,3,7,.2)');
    ctx.fillStyle=g2; ctx.fillRect(W-wC,0,wC,H);
    // 幕布边缘金线
    ctx.strokeStyle='rgba(226,180,102,'+(.5*(1-curtain))+')'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(wC,0); ctx.lineTo(wC,H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W-wC,0); ctx.lineTo(W-wC,H); ctx.stroke();
  }

  // 聚光灯扫过
  if(light<1){
    const lx = lerp(W*0.5-W*0.6, W*0.5+W*0.6, light);
    const rg = ctx.createRadialGradient(lx,H*0.5,0,lx,H*0.5,W*0.55);
    rg.addColorStop(0,'rgba(255,226,170,'+(0.22*(1-light))+')');
    rg.addColorStop(1,'rgba(255,226,170,0)');
    ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
  }

  // 主句
  const size = Math.min(W*0.72/(Math.max(4,S.s4a.length)*0.78), H*0.30, M*0.185);
  if(textA>0.02){
    goldText(S.s4a, W/2, H*0.44, size, {alpha:textA, blur:34, glow:.8});
    goldText(S.s4a, W/2+1.5, H*0.44, size, {alpha:textA*.55, blur:0, glow:0});
    // 顶部英文
    ctx.save();
    ctx.globalAlpha = textA*.5;
    ctx.fillStyle='rgba(240,206,150,.95)';
    ctx.font='600 '+Math.max(10,M*0.018)+'px "Noto Serif SC", serif';
    ctx.textAlign='center'; ctx.letterSpacing='4px';
    ctx.fillText('H A P P Y   N E W   Y E A R   2 0 2 7', W/2, H*0.30);
    ctx.restore();

    // 副句
    const subA = clamp((localT-2.9)/2,0,1);
    goldText(S.s4b, W/2, H*0.60, Math.min(W*0.9/(S.s4b.length*0.9), M*0.052), {alpha:subA*.85, blur:14, glow:.35});

    // 落款小印章
    const sealA = clamp((localT-4.2)/1.2,0,1);
    if(sealA>0){
      ctx.save();
      ctx.globalAlpha = sealA*.8;
      ctx.translate(W/2, H*0.72);
      const stampSize = Math.max(12, Math.min(M*0.026, W*0.030));
      ctx.font='400 '+stampSize+'px "Ma Shan Zheng", serif';
      const stampTxt='二〇二七 · 新春';
      const sw = ctx.measureText(stampTxt).width + stampSize*1.5;
      const sh = stampSize*1.85;
      ctx.strokeStyle='rgba(226,180,102,.7)'; ctx.lineWidth=1.2;
      ctx.strokeRect(-sw/2,-sh/2,sw,sh);
      ctx.fillStyle='rgba(240,208,158,.92)';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(stampTxt, 0, 1);
      ctx.restore();
    }
  }

  if(!s4BurstDone && localT>1.4){ s4BurstDone=true; burst(W*0.5,H*0.44,{n:80,spdMax:6,life:1.6}); }

  // 定格后提示
  if(t > 62){ document.getElementById('endHint').classList.add('on'); }
}

/* ---------- 转场粒子 ---------- */
let t1bDone = false, t3bDone = false;

function drawT1(localT, dur){
  const p = clamp(localT/dur, 0, 1);
  ctx.save();
  ctx.globalAlpha = clamp(1-p*1.25, 0, 1);
  drawS1(T.s1[1], T.s1[1]-T.s1[0]);
  ctx.restore();
  // 金色扩散环
  const rr = easeOut(p)*Math.max(W,H)*0.95;
  ctx.save();
  ctx.beginPath(); ctx.arc(W*0.55,H*0.52,rr,0,Math.PI*2);
  ctx.lineWidth = Math.max(1, M*0.03*(1-p));
  ctx.strokeStyle = 'rgba(255,228,166,'+(0.45*(1-p))+')';
  ctx.stroke(); ctx.restore();
  // 上扬金尘
  const n = Math.round(200*[0,0.45,1,1.55][S.density]);
  for(let i=0;i<n;i++){
    const a = rand(0,Math.PI*2), r = rand(0,Math.max(W,H)*0.55)*easeOut(p);
    const x = W*0.55+Math.cos(a)*r, y = H*0.52+Math.sin(a)*r*0.72 - p*M*0.12;
    ctx.fillStyle = 'rgba(255,238,190,'+(rand(.08,.6)*(1-p*0.5))+')';
    const s = rand(.8,2.6);
    ctx.fillRect(x,y,s,s);
  }
  if(p>0.42){ ctx.fillStyle='rgba(16,3,6,'+((p-0.42)/0.58*0.96)+')'; ctx.fillRect(0,0,W,H); }
}

function drawT2(localT,dur){
  const p = clamp(localT/dur, 0, 1);
  // 文字放大淡出
  ctx.save();
  ctx.globalAlpha = clamp(1-p*1.55, 0, 1);
  const sc = 1 + p*0.10;
  ctx.translate(W/2,H*0.46); ctx.scale(sc,sc); ctx.translate(-W/2,-H*0.46);
  drawS2(T.s2[0], 9.0);
  ctx.restore();
  // 文字轮廓迸散为金尘
  if(s2Particles && S.density>0){
    const cnt = Math.min(s2Particles.length, Math.round(180*[0,0.5,1,1.5][S.density]));
    for(let i=0;i<cnt;i++){
      const q = s2Particles[Math.floor(i*s2Particles.length/cnt)];
      const ang = Math.atan2(q.ty-H*0.46, q.tx-W/2) + rand(-0.35,0.35);
      const dist = easeOut(p)*rand(M*0.12, M*0.55);
      const x = q.tx + Math.cos(ang)*dist, y = q.ty + Math.sin(ang)*dist;
      const len = rand(2,10)*p;
      ctx.strokeStyle = 'rgba(255,238,196,'+(0.5*(1-p))+')';
      ctx.lineWidth = rand(.8,2.2);
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-Math.cos(ang)*len, y-Math.sin(ang)*len); ctx.stroke();
    }
  }
  // 中心金光 + 收黑
  if(p>0.35){
    const rg = ctx.createRadialGradient(W/2,H*0.46,0,W/2,H*0.46,M*0.7);
    rg.addColorStop(0,'rgba(255,232,178,'+(0.30*Math.sin(Math.PI*Math.min(1,(p-0.35)/0.5))+')'));
    rg.addColorStop(1,'rgba(255,232,178,0)');
    ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
  }
  if(p>0.5){ ctx.fillStyle='rgba(16,3,6,'+((p-0.5)/0.5*0.9)+')'; ctx.fillRect(0,0,W,H); }
}

function drawT3(localT,dur){
  const p = clamp(localT/dur, 0, 1);
  drawS3(T.s3[0], 15.6 + p*1.9);
  if(!t3bDone){
    t3bDone = true;
    burst(W/2, H*0.5, {n:50, spdMax:4, life:1.2});
  }
  // 向心汇聚的金尘
  const n = Math.round(120*[0,0.5,1,1.6][S.density]);
  for(let i=0;i<n;i++){
    const ang = rand(0,Math.PI*2);
    const rad = lerp(Math.max(W,H)*0.75, M*0.06, easeInOut(p))*rand(.75,1.1);
    const x = W/2+Math.cos(ang)*rad, y = H*0.48+Math.sin(ang)*rad*0.8;
    ctx.fillStyle = 'rgba(255,234,182,'+(.75*(1-Math.pow(p,2.5))+0.05)+')';
    ctx.beginPath(); ctx.arc(x,y,rand(.8,2.2),0,Math.PI*2); ctx.fill();
  }
  if(p>0.62){ ctx.fillStyle='rgba(16,3,6,'+((p-0.62)/0.38*0.92)+')'; ctx.fillRect(0,0,W,H); }
}

/* ---------- 背景绘制 ---------- */
function drawBg(){
  if(S.bg==='stars'){ starsCv.classList.add('on'); } else { starsCv.classList.remove('on'); }
  if(bgImage){
    ctx.save(); ctx.globalAlpha=.55;
    const k = Math.max(W/bgImage.width, H/bgImage.height);
    const w = bgImage.width*k, h = bgImage.height*k;
    ctx.drawImage(bgImage,(W-w)/2,(H-h)/2,w,h);
    ctx.restore();
    ctx.fillStyle='rgba(30,4,10,.45)'; ctx.fillRect(0,0,W,H);
  }
}

/* 星空（独立画布层） */
function drawStars(t){
  if(S.bg!=='stars') return;
  sctx.clearRect(0,0,W,H);
  if(!drawStars.list){
    drawStars.list=[];
    for(let i=0;i<90;i++) drawStars.list.push({x:rand(0,W),y:rand(0,H),r:rand(.3,1.6),a:rand(.2,.9),tw:rand(0,6.28)});
  }
  for(const s of drawStars.list){
    const a = s.a*(.4+.6*Math.abs(Math.sin(t*0.5+s.tw)));
    sctx.beginPath(); sctx.fillStyle='rgba(255,236,196,'+a+')'; sctx.arc(s.x,s.y,s.r,0,6.283); sctx.fill();
  }
}
