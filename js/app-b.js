/* ---------- 第三幕：祝福词逐个入场 ---------- */
const WORDS = [];
const ANIMS = ['pop','type','slideR','rotate','flip','rise','stamp','zoom','wipe','bounce','slideL','pop'];
let s3Layout = [], s3Boxes = [], s3Center = null;

function parseWords(){
  WORDS.length = 0;
  const lines = S.words.split('\n').map(s=>s.trim()).filter(Boolean);
  lines.forEach(line=>{
    const parts = line.split('|').map(s=>s.trim()).filter(Boolean);
    if(parts.length) WORDS.push({parts});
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
      s3Layout.push({x,y,size,rot:rand(-0.04,0.04),time:1.1+i*1.12,anim:ANIMS[i%ANIMS.length],w,mw:m.w,mh:m.h});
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
            s3Layout.push({x:xx,y:yy,size:s2,rot:0,time:1.1+i*1.12,anim:'rise',w,mw:m2.w,mh:m2.h});
            placed=true;
          }
        }
        if(placed) break;
      }
      if(!placed){
        s3Layout.push({x:W/2,y:H*0.865,size:size*0.5,rot:0,time:1.1+i*1.12,anim:'rise',w,mw:m.w,mh:m.h});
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

  /* 中央主体（按屏幕自动定字号，窄屏也不出画） */
  const cFit = fitText('2027', W*0.66, H*0.21, {maxLines:1});
  const upFit = fitText('好运常在', W*0.72, H*0.12, {maxLines:1});
  const cz = Math.min(cFit.size, M*0.235);
  goldText('2027', W/2, H*0.400, cz, {alpha:focA*.96*k, blur:Math.max(14,cz*0.12), glow:.8});
  ctx.save(); ctx.globalAlpha = focA*.45*k;
  const hg2 = ctx.createRadialGradient(W/2,H*0.400,0,W/2,H*0.400,cz*1.9);
  hg2.addColorStop(0,'rgba(255,198,110,.30)'); hg2.addColorStop(1,'rgba(255,198,110,0)');
  ctx.fillStyle=hg2; ctx.beginPath(); ctx.arc(W/2,H*0.400,cz*1.9,0,6.283); ctx.fill();
  ctx.restore();
  const us = Math.min(upFit.size*0.98, cz*0.62);
  goldText('好运常在', W/2, H*0.520, us, {alpha:focA*.94*k, blur:Math.max(10,us*0.12), glow:.6});
  ctx.save();
  ctx.globalAlpha = focA*.4*k;
  ctx.fillStyle='rgba(242,206,150,.95)';
  ctx.font='600 '+Math.max(9,M*0.014)+'px "Noto Serif SC", serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  if('letterSpacing' in ctx) ctx.letterSpacing='4px';
  ctx.fillText('G O O D   L U C K', W/2, H*0.578);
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

/* ---------- 第四幕：剧院红绒幕布双开 + 定格 ---------- */
let s4BurstDone=false;

/* 一片丝绒幕：竖向褶皱 + 上下明暗 */
function velvetPanel(x0, w, h, dir, t){
  const base = ctx.createLinearGradient(x0,0,x0+w,0);
  base.addColorStop(0,'rgba(34,3,8,1)');
  base.addColorStop(.16,'rgba(92,11,25,1)');
  base.addColorStop(.48,'rgba(146,24,44,1)');
  base.addColorStop(.80,'rgba(74,8,20,1)');
  base.addColorStop(1,'rgba(26,3,7,1)');
  ctx.fillStyle=base; ctx.fillRect(x0,0,w,h);
  const NF = Math.round(clamp(w/64, 8, 26));
  for(let i=0;i<NF;i++){
    const sx = x0 + w*i/NF, sw = w/NF*1.18;
    const lit = .5+.5*Math.sin(i/NF*Math.PI*3.2 + dir*0.9 + t*0.015);
    const g = ctx.createLinearGradient(sx,0,sx+sw,0);
    g.addColorStop(0,'rgba(20,3,7,'+(0.30-0.16*lit)+')');
    g.addColorStop(.42,'rgba(255,128,144,'+(0.05+0.10*lit)+')');
    g.addColorStop(.62,'rgba(255,150,160,'+(0.03+0.06*lit)+')');
    g.addColorStop(1,'rgba(16,2,5,'+(0.34-0.18*lit)+')');
    ctx.fillStyle=g; ctx.fillRect(sx,0,sw,h);
  }
  const vg=ctx.createLinearGradient(0,0,0,h);
  vg.addColorStop(0,'rgba(255,198,150,.18)');
  vg.addColorStop(.22,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(0,0,0,.58)');
  ctx.fillStyle=vg; ctx.fillRect(x0,0,w,h);
}

/* 金流苏边 */
function goldFringe(x, y0, y1, dir, t, alpha){
  ctx.strokeStyle='rgba(228,182,104,'+alpha+')';
  ctx.lineWidth=Math.max(2, M*0.0045);
  ctx.beginPath(); ctx.moveTo(x,y0); ctx.lineTo(x,y1); ctx.stroke();
  const n=Math.max(8, Math.round((y1-y0)/(M*0.030)));
  for(let i=0;i<n;i++){
    const y=y0+(i+.3)*(y1-y0)/n;
    const sway=Math.sin(t*1.5+i*0.55)*M*0.005;
    ctx.strokeStyle='rgba(244,206,140,'+(alpha*0.85)+')';
    ctx.lineWidth=Math.max(1,M*0.0016);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+sway*2.2, y+M*0.014, x+sway, y+M*0.027);
    ctx.stroke();
    ctx.fillStyle='rgba(250,216,156,'+(alpha*0.75)+')';
    ctx.beginPath(); ctx.arc(x+sway, y+M*0.029, Math.max(1.2,M*0.002),0,6.283); ctx.fill();
  }
}

/* 顶部垂幔 + 扇形垂饰 */
function drawValance(t, a){
  const h = H*0.132;
  ctx.save(); ctx.globalAlpha=a;
  velvetPanel(0, W, h, 1, t);
  const lobes = Math.max(6, Math.round(W/(M*0.155)));
  const lw = W/lobes;
  for(let i=0;i<lobes;i++){
    const cx0 = lw*(i+.5);
    const ry = lw*0.34;
    const g = ctx.createLinearGradient(0,h-ry,0,h+ry);
    g.addColorStop(0,'rgba(132,18,38,1)');
    g.addColorStop(.6,'rgba(86,10,24,1)');
    g.addColorStop(1,'rgba(38,4,10,.96)');
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.ellipse(cx0, h-ry*0.5, lw*0.492, ry, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle='rgba(228,182,104,.6)'; ctx.lineWidth=Math.max(1.2,M*0.0024);
    ctx.beginPath(); ctx.ellipse(cx0, h-ry*0.5, lw*0.492, ry, 0, 0, Math.PI); ctx.stroke();
    // 垂饰金珠
    const by = h-ry*0.5+ry;
    ctx.strokeStyle='rgba(240,200,130,.7)'; ctx.lineWidth=Math.max(1,M*0.0016);
    ctx.beginPath(); ctx.moveTo(cx0, by); ctx.lineTo(cx0, by+M*0.016); ctx.stroke();
    ctx.fillStyle='rgba(250,214,150,.9)';
    ctx.beginPath(); ctx.arc(cx0, by+M*0.021, Math.max(1.6,M*0.004), 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

function drawS4(t, localT){
  const po = clamp((localT-0.85)/4.2, 0, 1);
  const openE = po<0.30 ? 0.10*Math.pow(po/0.30,1.6) : 0.10+0.90*easeInOut((po-0.30)/0.70);  // 先憋住，再拉开
  const gone = clamp((localT-5.4)/1.0, 0, 1);        // 幕布退场
  const lightUp= clamp((localT-0.2)/3.2, 0, 1);
  const textA  = clamp((localT-2.0)/2.6, 0, 1);

  /* 舞台暖光 */
  const stg = ctx.createRadialGradient(W*0.5,H*0.60,0, W*0.5,H*0.60, Math.max(W,H)*0.66);
  stg.addColorStop(0,'rgba(255,196,132,'+(0.075*lightUp)+')');
  stg.addColorStop(.42,'rgba(170,80,56,'+(0.055*lightUp)+')');
  stg.addColorStop(1,'rgba(0,0,0,'+(0.38*lightUp)+')');
  ctx.fillStyle=stg; ctx.fillRect(0,0,W,H);

  /* 幕布：两扇对开 */
  const panelW = W*0.52;
  const shift = openE*(panelW + W*0.06);
  const gapL = -shift + panelW, gapR = W - panelW + shift;
  if(gone<1){
    const a = 1-gone;
    ctx.save(); ctx.globalAlpha = a;
    velvetPanel(-shift, panelW, H, -1, t);
    velvetPanel(W-panelW+shift, panelW, H, 1, t);
    goldFringe(-shift+panelW, H*0.128, H, -1, t, 0.55*a);
    goldFringe(W-panelW+shift, H*0.128, H, 1, t, 0.55*a);
    ctx.restore();
    drawValance(t, a*(1-t*0));
  }else{
    /* 幕布走后留下两道光柱 */
    ctx.save();
    ctx.globalAlpha = clamp((localT-4.2)/2,0,1)*0.5;
    for(const s of [-1,1]){
      const x = W*0.5 + s*W*0.30;
      const g = ctx.createLinearGradient(x,0,x+s*W*0.10,H);
      g.addColorStop(0,'rgba(255,206,150,.12)');
      g.addColorStop(1,'rgba(255,206,150,0)');
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.moveTo(x-s*M*0.02,0); ctx.lineTo(x+s*M*0.02,0);
      ctx.lineTo(x+s*M*0.30,H); ctx.lineTo(x+s*M*0.16,H);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* 主句：按屏幕自适应换行 + 自动放大 */
  let mainFit = fitText(S.s4a, W*0.84, H*0.32, {maxLines:2});
  if(mainFit.n===2 && S.s4a.indexOf('·')>=0){
    const parts = S.s4a.split('·').map(v=>v.trim()).filter(Boolean);   // 按 分隔点 断行，避免行尾只剩一个点
    if(parts.length===2){
      const widest = Math.max(textRatio(parts[0]), textRatio(parts[1]));
      const size = Math.min(W*0.84/widest, H*0.32/(2*1.06));
      mainFit = {lines:parts, size:size, widest:widest, n:2, score:size};
    }
  }
  if(textA>0.02){
    ctx.save();
    if(gone<1){ ctx.beginPath(); ctx.rect(gapL, 0, Math.max(0, gapR-gapL), H); ctx.clip(); }
    drawFitted(mainFit, W/2, H*0.435, {alpha:textA, halo:.5, glow:1, blur:Math.max(16,mainFit.size*0.15)});

    /* 顶部英文 */
    ctx.save();
    ctx.globalAlpha = textA*.5;
    ctx.fillStyle='rgba(240,206,150,.95)';
    ctx.font='600 '+Math.max(10,M*0.018)+'px "Noto Serif SC", serif';
    ctx.textAlign='center';
    if('letterSpacing' in ctx) ctx.letterSpacing='4px';
    ctx.fillText('H A P P Y   N E W   Y E A R   2 0 2 7', W/2,
      Math.max(H*0.30, H*0.435 - mainFit.n*mainFit.size*1.06*0.5 - H*0.075));
    ctx.restore();

    /* 副句 */
    const subA = clamp((localT-3.4)/2,0,1);
    const subMax = Math.max(14, Math.min(mainFit.size*0.50, H*0.085));
    const subFit = fitText(S.s4b, W*0.90, subMax*1.9, {maxLines:2, maxSize:subMax});
    const subY = Math.max(H*0.60, H*0.435 + mainFit.n*mainFit.size*1.06*0.5 + subMax*1.55);
    drawFitted(subFit, W/2, subY,
      {alpha:subA*.88, halo:.16, glow:.35, blur:Math.max(7,subFit.size*0.11)});

    /* 落款小印章 */
    const sealA = clamp((localT-5.2)/1.2,0,1);
    if(sealA>0){
      ctx.save();
      ctx.globalAlpha = sealA*.8;
      ctx.translate(W/2, Math.min(H*0.86, subY + subFit.size*1.5 + H*0.035));
      const stampSize = Math.max(12, Math.min(M*0.026, W*0.030));
      ctx.font='400 '+stampSize+'px "Ma Shan Zheng", serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      const stampTxt='二〇二七 · 新春';
      const sw = ctx.measureText(stampTxt).width + stampSize*1.5;
      const sh = stampSize*1.85;
      ctx.strokeStyle='rgba(226,180,102,.7)'; ctx.lineWidth=1.2;
      ctx.strokeRect(-sw/2,-sh/2,sw,sh);
      ctx.fillStyle='rgba(240,208,158,.92)';
      ctx.fillText(stampTxt, 0, 1);
      ctx.restore();
    }
    ctx.restore();   // 结束幕布缝隙裁剪
  }

  /* 舞台金尘 */
  if(S.density>0){
    const n = Math.round(60*[0,0.4,1,1.6][S.density]);
    for(let i=0;i<n;i++){
      const x = rand(0,W), y = rand(0,H);
      const a = (0.05+0.25*Math.abs(Math.sin(t*0.7+i)))*lightUp;
      ctx.fillStyle='rgba(255,226,170,'+a+')';
      ctx.fillRect(x, y, rand(.6,1.8), rand(.6,1.8));
    }
  }

  if(!s4BurstDone && localT>1.4){ s4BurstDone=true; burst(W*0.5,H*0.44,{n:80,spdMax:6,life:1.6}); }

  if(t > T.end-4){
    document.getElementById('endHint').classList.add('on');
    document.getElementById('soundHint').classList.remove('on');
  }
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
  // 文字轮廓迵散为金尘
  if(s2Particles && S.density>0){
    const cnt = Math.min(s2Particles.length, Math.round(180*[0,0.5,1,1.5][S.density]));
    for(let i=0;i<cnt;i++){
      const q = s2Particles[Math.floor(i*s2Particles.length/cnt)];
      const ang = Math.atan2(q.gy-H*0.455, q.gx-W/2) + rand(-0.35,0.35);
      const dist = easeOut(p)*rand(M*0.12, M*0.55);
      const x = q.gx + Math.cos(ang)*dist, y = q.gy + Math.sin(ang)*dist;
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
    return;
  }
}
/* 星空（CSS 层） */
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

/* ---------- 主循环 ---------- */
function frame(now){
  const dt = Math.min((now-lastFrame)/1000, 0.05);
  lastFrame = now;
  if(playing) clock += dt*S.speed;

  ctx.clearRect(0,0,W,H);
  drawBg();

  DUST.step(dt); DUST.draw();
  drawStars(clock);

  if(clock < T.t1[0]){
    drawS1(clock, clock - T.s1[0]);
  }else if(clock < T.s2[0]){
    drawT1(clock-T.t1[0], T.t1[1]-T.t1[0]);
  }else if(clock < T.t2[0]){
    drawS2(clock, clock-T.s2[0]);
  }else if(clock < T.s3[0]){
    drawT2(clock-T.t2[0], T.t2[1]-T.t2[0]);
  }else if(clock < T.t3[0]){
    drawS3(clock, clock-T.s3[0]);
  }else if(clock < T.s4[0]){
    drawT3(clock-T.t3[0], T.t3[1]-T.t3[0]);
  }else{
    drawS4(clock, clock-T.s4[0]);
    if(clock > T.end){ playing = false; }
  }

  stepParts(dt); drawParts();

  // 场景名 & 倒计时
  const nm = document.getElementById('sceneName');
  if(nm) nm.textContent = sceneName(clock);
  document.getElementById('countdown').classList.toggle('on', clock<T.t1[0]+0.4);
  document.getElementById('playbar').classList.toggle('on', true);

  requestAnimationFrame(frame);
}

/* ---------- 倒计时 ---------- */
function targetDate(){
  const d = new Date(S.target);
  return isNaN(d.getTime()) ? new Date('2027-01-01T00:00:00') : d;
}
function updateCountdown(){
  const el = document.getElementById('cdNum');
  if(!el) return;
  const d = targetDate().getTime() - Date.now();
  if(d <= 0){ el.textContent = '2027 新年快乐'; return; }
  const s = Math.floor(d/1000);
  const days = Math.floor(s/86400);
  const hh = String(Math.floor(s%86400/3600)).padStart(2,'0');
  const mm = String(Math.floor(s%3600/60)).padStart(2,'0');
  const ss = String(s%60).padStart(2,'0');
  el.textContent = days+' 天 '+hh+':'+mm+':'+ss;
}
setInterval(updateCountdown, 500);

/* ---------- 交互：烟花 ---------- */
let idleTimer=null;
fx.addEventListener('pointerdown', e=>{
  unlockAudio();
  const x = e.clientX, y = e.clientY;
  if(clock > 15 && clock < 62) firework(x,y);
});
window.addEventListener('pointermove', ()=>{
  document.body.classList.add('show-cursor');
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>document.body.classList.remove('show-cursor'), 1800);
});

/* ---------- UI 绑定 ---------- */
const panel = document.getElementById('panel');
const mask = document.getElementById('panelMask');
document.getElementById('btnSet').onclick = ()=>{ panel.classList.add('on'); mask.classList.add('on'); };
mask.onclick = ()=>{ panel.classList.remove('on'); mask.classList.remove('on'); };

const btnSound = document.getElementById('btnSound');
function syncSoundBtn(){
  btnSound.classList.toggle('off', !S.bgmOn);
  const on = S.bgmOn;
  document.getElementById('wave1').style.opacity = on?1:.2;
  document.getElementById('wave2').style.opacity = on?1:.2;
}
btnSound.onclick = ()=>{
  S.bgmOn = !S.bgmOn; saveSettings(); syncSoundBtn();
  if(S.bgmOn){ bgmStarted=false; tryPlayBgm(); } else { bgmEl.pause(); }
};

document.getElementById('btnHome').onclick = ()=>replay();
document.getElementById('btnSkip').onclick = ()=>skipToEnd();
document.getElementById('btnReplay').onclick = ()=>{ replay(); panel.classList.remove('on'); mask.classList.remove('on'); };
document.getElementById('btnSkip2').onclick = ()=>{ skipToEnd(); panel.classList.remove('on'); mask.classList.remove('on'); };
document.getElementById('btnFull').onclick = ()=>{
  if(!document.fullscreenElement){ (stage.requestFullscreen||stage.webkitRequestFullscreen||(()=>{})).call(stage); }
  else document.exitFullscreen();
};
document.getElementById('btnReset').onclick = ()=>{ localStorage.removeItem('ny2027'); location.reload(); };

function replay(){
  clock = 0; playing = true; dial.lastPct=-1; dial.bellDone=false; dial.burstDone=false;
  t1bDone=false; t2bDone=false; s2BurstDone=false; t3bDone=false; s4BurstDone=false;
  PARTS.length=0; s2Rig=null; s2Particles=null;
  for(const L of s3Layout) L.bursted=false;
  document.getElementById('endHint').classList.remove('on');
  bgmStarted=false; bgmEl.currentTime=0; tryPlayBgm();
}
function skipToEnd(){
  clock = T.end - 2; playing = true;
}

/* 设置项 */
const swBgm = document.getElementById('swBgm'), swSfx = document.getElementById('swSfx');
swBgm.classList.toggle('on', S.bgmOn); swSfx.classList.toggle('on', S.sfxOn);
swBgm.onclick = ()=>{ S.bgmOn=!S.bgmOn; swBgm.classList.toggle('on',S.bgmOn); syncSoundBtn(); saveSettings(); if(S.bgmOn){ bgmStarted=false; tryPlayBgm(); } else bgmEl.pause(); };
swSfx.onclick = ()=>{ S.sfxOn=!S.sfxOn; swSfx.classList.toggle('on',S.sfxOn); saveSettings(); };

const rgVol = document.getElementById('rgVol');
rgVol.value = S.volume;
rgVol.oninput = ()=>{ S.volume=+rgVol.value; saveSettings(); bgmEl.volume = Math.min(1, .55*vol()+.12); };

function bindSeg(id, key, after){
  const box = document.getElementById(id);
  box.querySelectorAll('button').forEach(b=>{
    b.classList.toggle('on', String(S[key])===b.dataset.v);
    b.onclick = ()=>{
      S[key] = (key==='density'||key==='speed') ? +b.dataset.v : b.dataset.v;
      box.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
      b.classList.add('on'); saveSettings(); DUST.init(); if(after) after();
    };
  });
}
bindSeg('segDensity','density');
bindSeg('segBg','bg',()=>{ drawStars.list=null; });
bindSeg('segSpeed','speed');
bindSeg('segDial','dialBase',()=>{ dial.lastPct=-1; dial.bellDone=false; dial.burstDone=false; });

const f1=document.getElementById('txtS1'), f2=document.getElementById('txtS2'),
      f4a=document.getElementById('txtS4a'), f4b=document.getElementById('txtS4b'),
      fw=document.getElementById('txtWords'), dt=document.getElementById('dtTarget');
f1.value=S.s1; f2.value=S.s2; f4a.value=S.s4a; f4b.value=S.s4b; fw.value=S.words; dt.value=S.target;
f1.oninput=()=>{S.s1=f1.value;saveSettings();};
f2.oninput=()=>{S.s2=f2.value;saveSettings(); s2Rig=null; s2Particles=null;};
f4a.oninput=()=>{S.s4a=f4a.value;saveSettings();};
f4b.oninput=()=>{S.s4b=f4b.value;saveSettings();};
fw.oninput=()=>{S.words=fw.value;saveSettings(); parseWords(); layoutScene3();};
dt.oninput=()=>{S.target=dt.value;saveSettings(); updateCountdown();};

document.getElementById('fileBgm').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  bgmEl.src = URL.createObjectURL(f); bgmStarted=false; tryPlayBgm();
};
document.getElementById('fileBg').onchange = e=>{
  const f = e.target.files[0]; if(!f) return;
  const img = new Image();
  img.onload = ()=>{ bgImage = img; S.bg='image'; };
  img.src = URL.createObjectURL(f);
};

/* ---------- 启动 ---------- */
function boot(){
  resize();
  parseWords(); layoutScene3();
  syncSoundBtn();
  updateCountdown();
  setTimeout(()=>{ if(S.bgmOn) tryPlayBgm(); }, 1200);
  requestAnimationFrame(t=>{ lastFrame=t; frame(t); });
}
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(()=>{ boot(); }).catch(()=>boot());
}else{
  window.addEventListener('load', boot);
}
