/* Carrot Pie Party — Animated pie visualization for LCM
   - Each Play click adds one pie for each bunny.
   - Lina's pie has linaStep slices, Max's pie has maxStep slices.
   - Pies are drawn as canvases and fill with smooth animation.
   - When total slices for both match, we celebrate and show LCM.
*/

// DOM refs
const linaArea = document.getElementById('linaArea');
const maxArea  = document.getElementById('maxArea');
const playBtn  = document.getElementById('playBtn');
const resetBtn = document.getElementById('resetBtn');
const hintBtn  = document.getElementById('hintBtn');
const narrText = document.getElementById('narrText');
const linaStepInput = document.getElementById('linaStep');
const maxStepInput  = document.getElementById('maxStep');
const linaTotalSpan = document.getElementById('linaTotal');
const maxTotalSpan  = document.getElementById('maxTotal');
const linaStepLabel = document.getElementById('linaStepLabel');
const maxStepLabel = document.getElementById('maxStepLabel');

let linaStep = parseInt(linaStepInput.value,10);
let maxStep = parseInt(maxStepInput.value,10);

// keep track of pies and totals
let linaPies = []; // each item {canvas, ctx, slices, progress}
let maxPies = [];
let linaTotal = 0;
let maxTotal = 0;
let finished = false;

// colors for slices
const linaColors = ['#ffd7a8','#ffb84d','#ff8c42','#ff6b00'];
const maxColors  = ['#d4ffd9','#9ef0a6','#5fe07b','#2ecc71'];

// update labels for current step
function updateStepLabels(){
  linaStep = Math.max(2, Math.min(8, parseInt(linaStepInput.value,10) || 3));
  maxStep = Math.max(2, Math.min(8, parseInt(maxStepInput.value,10) || 4));
  linaStepInput.value = linaStep;
  maxStepInput.value = maxStep;
  linaStepLabel.textContent = linaStep;
  maxStepLabel.textContent = maxStep;
}

// helper: create pie canvas element and return object
function createPie(slices, type){
  const wrapper = document.createElement('div');
  wrapper.className = 'pie-canvas';
  const canvas = document.createElement('canvas');
  canvas.width = 240; canvas.height = 240;
  canvas.style.width = '120px'; canvas.style.height = '120px';
  wrapper.appendChild(canvas);
  const label = document.createElement('div');
  label.className = 'pie-label';
  label.textContent = `${slices} slices`;
  wrapper.appendChild(label);

  // for accessibility: aria
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label', `${type} pie with ${slices} slices`);

  // default state: not filled
  const obj = { wrapper, canvas, ctx: canvas.getContext('2d'), slices, progress: 0 };
  return obj;
}

// draw a pie with 'slices' count and fill fraction [0..1]
function drawPie(ctx, slices, fillFraction, palette){
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const cx = cw/2, cy = ch/2, r = Math.min(cw,ch)*0.36;
  ctx.clearRect(0,0,cw,ch);

  // background circle (light)
  ctx.beginPath(); ctx.arc(cx,cy,r+6,0,Math.PI*2); ctx.fillStyle = '#fffaf0'; ctx.fill();

  // draw slice outlines
  const anglePer = (Math.PI * 2) / slices;
  for(let i=0;i<slices;i++){
    // slice sector shape path always drawn light base
    ctx.beginPath();
    const start = i * anglePer - Math.PI / 2;
    const end   = (i+1) * anglePer - Math.PI / 2;
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,start,end);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#ffe8d0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // fill portion
  const totalToFill = Math.floor(slices * fillFraction);
  const partial = (slices * fillFraction) - totalToFill;

  // fill each fully filled slice
  for(let i=0;i<totalToFill;i++){
    ctx.beginPath();
    const s = i * anglePer - Math.PI/2;
    const e = (i+1) * anglePer - Math.PI/2;
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,s,e);
    ctx.closePath();
    ctx.fillStyle = palette[i % palette.length];
    ctx.fill();
    ctx.strokeStyle = '#dca86a';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // partial fill for the next slice (smooth)
  if(partial > 0 && totalToFill < slices){
    const i = totalToFill;
    const s = i * anglePer - Math.PI/2;
    const e = s + anglePer * partial;
    ctx.beginPath();
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,s,e);
    ctx.closePath();
    ctx.fillStyle = palette[i % palette.length];
    ctx.fill();
    ctx.strokeStyle = '#dca86a';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // center label number (big)
  ctx.fillStyle = '#2a2a2a';
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const visible = Math.round(slices * fillFraction);
  ctx.fillText(visible, cx, cy);
}

// animate last pie's fill smoothly (duration ms)
function animatePie(pieObj, duration=700){
  return new Promise(resolve=>{
    const start = performance.now();
    function step(now){
      const t = Math.min(1, (now - start) / duration);
      pieObj.progress = t; // 0..1
      drawPie(pieObj.ctx, pieObj.slices, pieObj.progress, pieObj.palette);
      if(t < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

// add one pie to each bunny on Play
async function playStep(){
  if(finished) return;
  updateStepLabels();

  // create Lina's pie
  const linaPie = createPie(linaStep,'Lina');
  linaPie.palette = linaColors;
  linaArea.appendChild(linaPie.wrapper);
  linaPies.push(linaPie);

  // create Max's pie
  const maxPie = createPie(maxStep,'Max');
  maxPie.palette = maxColors;
  maxArea.appendChild(maxPie.wrapper);
  maxPies.push(maxPie);

  // animate the newly added pies (in parallel)
  const a1 = animatePie(linaPie, 800);
  const a2 = animatePie(maxPie, 800);
  // update totals gradually while animation runs
  linaTotal += linaStep;
  maxTotal += maxStep;
  updateTotals();

  narrText.innerHTML = `Lina got +${linaStep} slices (now ${linaTotal}). Max got +${maxStep} slices (now ${maxTotal}).`;

  await Promise.all([a1,a2]);

  // after animation: check for match
  if(linaTotal === maxTotal){
    finished = true;
    celebrateLCM(linaTotal);
  } else {
    // gentle hint for child
    narrText.innerHTML += ` &nbsp;Keep playing — watch for the first time both totals are the same.`;
  }
}

// update total displays
function updateTotals(){
  linaTotalSpan.textContent = linaTotal;
  maxTotalSpan.textContent = maxTotal;
}

// show hint: visually show multiples that might match soon
function showHint(){
  const lMultiples = linaPies.map((p,i)=> (i+1)*linaStep);
  const mMultiples = maxPies.map((p,i)=> (i+1)*maxStep);
  let nextCommon = null;
  // small search up to 12 pies each
  for(let i=1;i<13;i++){
    const L = i*linaStep;
    for(let j=1;j<13;j++){
      const M = j*maxStep;
      if(L===M){ nextCommon = L; break; }
    }
    if(nextCommon) break;
  }
  if(nextCommon){
    narrText.innerHTML = `Hint: The first number both can reach at the same time is <strong>${nextCommon}</strong>. Try to reach it by adding pies.`;
  } else {
    narrText.innerHTML = `Hint: Try adding more pies; sometimes it takes many pies to meet!`;
  }
}

// celebration: confetti and sound
function celebrateLCM(value){
  narrText.innerHTML = `🎉 Hooray! Both have <strong>${value}</strong> slices. This is the <strong>LCM</strong> — the first number both can share evenly!`;
  playSound();
  burstConfetti();
}

// simple beep using WebAudio
function playSound(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.value = 0.0001;
    o.start();
    // fade in
    g.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.02);
    // fade out
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.stop(ctx.currentTime + 0.6);
  }catch(e){}
}

// confetti: spawn colored pieces
function burstConfetti(){
  const container = document.getElementById('confetti');
  // create many pieces
  for(let i=0;i<60;i++){
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random()*100 + '%';
    piece.style.top  = (-10 - Math.random()*10) + 'vh';
    piece.style.background = randomColor();
    piece.style.width = (6 + Math.random()*12) + 'px';
    piece.style.height = (10 + Math.random()*18) + 'px';
    piece.style.opacity = 0.95;
    piece.style.transform = `rotate(${Math.random()*360}deg)`;
    const duration = 2000 + Math.random()*1800;
    piece.style.animationDuration = duration + 'ms';
    piece.style.animationDelay = Math.random()*200 + 'ms';
    container.appendChild(piece);
    // remove after animation
    setTimeout(()=> piece.remove(), duration + 300);
  }
}

function randomColor(){
  const palette = ['#ff9f43','#ffd166','#6ed076','#6fe7ff','#ff86c3','#c49bff'];
  return palette[Math.floor(Math.random()*palette.length)];
}

// reset everything
function resetGame(){
  linaPies = []; maxPies = [];
  linaTotal = 0; maxTotal = 0; finished = false;
  linaArea.innerHTML = ''; maxArea.innerHTML = '';
  updateTotals();
  narrText.innerHTML = 'Press Play to add one pie for each bunny. Watch how many slices each gets!';
}

// utility: compute LCM (for future use)
function gcd(a,b){ return b===0 ? a : gcd(b, a%b); }
function lcm(a,b){ return (a*b)/gcd(a,b); }

// event listeners
playBtn.addEventListener('click', playStep);
resetBtn.addEventListener('click', resetGame);
hintBtn.addEventListener('click', showHint);

linaStepInput.addEventListener('change', ()=>{
  updateStepLabels();
  resetGame();
});
maxStepInput.addEventListener('change', ()=>{
  updateStepLabels();
  resetGame();
});

// initial setup
updateStepLabels();
resetGame();