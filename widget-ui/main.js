// main.js — demo-mode UI logic + polished interactions
const DEMO = true;
let demoData = {};
let timer = { running:false, totalSec:1500, remainingSec:1500, intervalId:null };

// load demo data
fetch('mock/demo-data.json')
  .then(r => r.json())
  .then(d => {
    demoData = d;
    initUI();
  })
  .catch(e => {
    console.error('Failed to load demo-data', e);
    demoData = {
      userId:'demo', distractionScore:35, streakDays:0,
      today:{focusMinutes:0}, explain:{messages:0, mentions:0, switches:0}, gauge:45, spikes:0
    };
    initUI();
  });

function initUI(){
  // populate static UI
  updateMeter(demoData.distractionScore);
  document.getElementById('streakText').innerText = `🔥 ${demoData.streakDays} days`;
  document.getElementById('todayText').innerText = `${demoData.today.focusMinutes} min`;
  document.getElementById('spikesText').innerText = demoData.spikes ?? 0;
  document.getElementById('gaugeValue').innerText = demoData.gauge ?? 60;

  // event handlers
  document.getElementById('whyBtn').addEventListener('click', toggleExplain);
  document.getElementById('demoSpike').addEventListener('click', simulateSpike);
  document.querySelectorAll('.btn.mini').forEach(b => b.addEventListener('click', e => {
    const mins = Number(e.currentTarget.dataset.mins);
    startFocus(mins);
  }));
  document.getElementById('startBtn').addEventListener('click', ()=>startFocus(25));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('endBtn').addEventListener('click', endFocus);

  // set explain values
  setExplain(demoData.explain?.messages ?? 0, demoData.explain?.mentions ?? 0, demoData.explain?.switches ?? 0);
  // initial ring offset (no progress)
  setRingProgress(0);
}

function updateMeter(score){
  const fill = document.getElementById('meterFill');
  const text = document.getElementById('meterText');
  const scoreEl = document.getElementById('meterScore');

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  fill.style.width = clamped + '%';
  scoreEl.innerText = clamped;

  if (clamped >= 75){
    text.innerText = 'Highly distracted';
    fill.style.background = 'linear-gradient(90deg,#FF6B6B,#FF8A66)';
  } else if (clamped >= 45){
    text.innerText = 'Slightly distracted';
    fill.style.background = 'linear-gradient(90deg,var(--primary1),var(--primary2))';
  } else {
    text.innerText = 'Calm';
    fill.style.background = 'linear-gradient(90deg,#36D399,#00BFA6)';
  }
}

function setExplain(messages, mentions, switches){
  document.getElementById('expMessages').innerText = messages;
  document.getElementById('expMentions').innerText = mentions;
  document.getElementById('expSwitches').innerText = switches;
}

function toggleExplain(){
  const box = document.getElementById('explainBox');
  box.hidden = !box.hidden;
}

// ring helpers
function setRingProgress(percent){
  // ring circle r=48 => circumference = 2πr ≈ 301.59
  const circ = 2 * Math.PI * 48;
  const offset = circ * (1 - (percent/100));
  const ring = document.querySelector('.ring');
  ring.style.strokeDashoffset = offset;
}

// Timer functions
function startFocus(mins){
  if (timer.running) {
    // restart with new duration
    clearInterval(timer.intervalId);
  }
  timer.totalSec = mins * 60;
  timer.remainingSec = timer.totalSec;
  timer.running = true;
  document.getElementById('timeText').textContent = formatTime(timer.remainingSec);
  updateRingFromTime();

  timer.intervalId = setInterval(() => {
    timer.remainingSec--;
    if (timer.remainingSec <= 0){
      clearInterval(timer.intervalId);
      timer.running = false;
      onFocusComplete();
    }
    document.getElementById('timeText').textContent = formatTime(timer.remainingSec);
    updateRingFromTime();
  }, 1000);

  // UI immediate changes
  document.getElementById('startBtn').textContent = 'Running…';
  document.getElementById('startBtn').disabled = true;
  document.getElementById('pauseBtn').disabled = false;
  // show subtle confirmation
  showTempToast('Focus Mode Started — DND enabled (demo)');
}

function togglePause(){
  if (!timer.running) return;
  if (timer.intervalId){
    clearInterval(timer.intervalId);
    timer.intervalId = null;
    showTempToast('Paused');
    document.getElementById('pauseBtn').textContent = '▶ Resume';
  } else {
    // resume
    timer.intervalId = setInterval(() => {
      timer.remainingSec--;
      if (timer.remainingSec <= 0){
        clearInterval(timer.intervalId);
        timer.running = false;
        onFocusComplete();
      }
      document.getElementById('timeText').textContent = formatTime(timer.remainingSec);
      updateRingFromTime();
    }, 1000);
    document.getElementById('pauseBtn').textContent = '⏸ Pause';
    showTempToast('Resumed');
  }
}

function endFocus(){
  if (timer.running || timer.remainingSec < timer.totalSec){
    const focusedSec = timer.totalSec - timer.remainingSec;
    clearInterval(timer.intervalId);
    timer.running = false;
    timer.remainingSec = timer.totalSec;
    setRingProgress(0);
    document.getElementById('timeText').textContent = formatTime(timer.totalSec);
    document.getElementById('startBtn').textContent = '▶ Start 25m';
    document.getElementById('startBtn').disabled = false;
    showTempToast(`Focus ended — you focused ${Math.round(focusedSec/60)} min (demo)`);
    // update demo totals
    demoData.today.focusMinutes += Math.round(focusedSec/60);
    document.getElementById('todayText').innerText = `${demoData.today.focusMinutes} min`;
  } else {
    showTempToast('No active session');
  }
}

function onFocusComplete(){
  showTempToast('Focus session complete — great work! 🎯');
  document.getElementById('startBtn').textContent = '▶ Start 25m';
  document.getElementById('startBtn').disabled = false;
  // increment demo totals
  demoData.today.focusMinutes += Math.round(timer.totalSec/60);
  document.getElementById('todayText').innerText = `${demoData.today.focusMinutes} min`;
  // small confetti effect (very light)
  burstConfetti();
}

function updateRingFromTime(){
  const percent = 100 - Math.round((timer.remainingSec / timer.totalSec) * 100);
  setRingProgress(percent);
}

function formatTime(sec){
  const mm = String(Math.floor(sec/60)).padStart(2,'0');
  const ss = String(sec % 60).padStart(2,'0');
  return `${mm}:${ss}`;
}

function showTempToast(text){
  // subtle browser alert replacement: small fading label near footer
  const el = document.createElement('div');
  el.textContent = text;
  el.style.position = 'fixed';
  el.style.left = '50%';
  el.style.transform = 'translateX(-50%)';
  el.style.bottom = '36px';
  el.style.background = 'rgba(16,24,40,0.9)';
  el.style.color = '#fff';
  el.style.padding = '8px 14px';
  el.style.borderRadius = '10px';
  el.style.fontSize = '13px';
  el.style.zIndex = 9999;
  document.body.appendChild(el);
  setTimeout(()=> el.style.opacity = '0.0', 1600);
  setTimeout(()=> el.remove(), 2200);
}

function burstConfetti(){
  // simple colored dot burst
  for (let i=0;i<12;i++){
    const d = document.createElement('div');
    d.style.position='fixed';
    d.style.left = (50 + (Math.random()*240-120)) + '%';
    d.style.bottom = (35 + Math.random()*40) + 'px';
    d.style.width = '8px'; d.style.height='8px';
    d.style.background = ['#2F80ED','#00BFA6','#FF6B6B'][Math.floor(Math.random()*3)];
    d.style.borderRadius='50%';
    d.style.opacity=1;
    d.style.zIndex=9999;
    document.body.appendChild(d);
    setTimeout(()=> d.style.transform = 'translateY(-80px)', 10);
    setTimeout(()=> d.style.opacity='0', 900);
    setTimeout(()=> d.remove(), 1200);
  }
}

// simulate message spike (demo)
function simulateSpike(){
  const newScore = Math.min(100, (demoData.distractionScore || 20) + 35);
  demoData.explain = { messages: (demoData.explain?.messages||5) + 8, mentions: (demoData.explain?.mentions||1) + 2, switches: (demoData.explain?.switches||1)+2 };
  setExplain(demoData.explain.messages, demoData.explain.mentions, demoData.explain.switches);
  updateMeter(newScore);
  document.getElementById('meterScore').innerText = newScore;
  // bot suggestion simulation
  showTempToast('Suggestion: High chat detected — start 25m Focus?');
}
