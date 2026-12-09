"use strict";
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

  // 场景名 & 进度提示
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
  clock = 0; playing = true; dial.lastTick=-1; dial.bellDone=false; dial.burstDone=false;
  t1bDone=false; s2BurstDone=false; t3bDone=false; s4BurstDone=false;
  PARTS.length=0; s2Particles=null;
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
rgVol.oninput = ()=>{ S.volume=+rgVol.value; saveSettings(); bgmEl.volume = Math.min(1, .55*vol()+0.12); };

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

const f1=document.getElementById('txtS1'), f2=document.getElementById('txtS2'),
      f4a=document.getElementById('txtS4a'), f4b=document.getElementById('txtS4b'),
      fw=document.getElementById('txtWords'), dt=document.getElementById('dtTarget');
f1.value=S.s1; f2.value=S.s2; f4a.value=S.s4a; f4b.value=S.s4b; fw.value=S.words; dt.value=S.target;
f1.oninput=()=>{S.s1=f1.value;saveSettings();};
f2.oninput=()=>{S.s2=f2.value;saveSettings(); s2Particles=null; s2Points=null;};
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
  document.fonts.ready.then(()=>boot()).catch(()=>boot());
}else{
  window.addEventListener('load', boot);
}
