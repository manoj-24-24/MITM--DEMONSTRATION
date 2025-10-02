// MITM Visualizer — frontend-only simulator

const msgInput = document.getElementById('msgInput');
const sendBtn  = document.getElementById('sendBtn');
const spamBtn  = document.getElementById('spamBtn');
const mitmToggle = document.getElementById('mitmToggle');

const clientLog = document.getElementById('clientLog');
const attackerLog = document.getElementById('attackerLog');
const serverLog = document.getElementById('serverLog');
const packetLayer = document.getElementById('packetLayer');
const status = document.getElementById('status');

const clientBox = document.getElementById('client');
const attackerBox = document.getElementById('attacker');
const serverBox = document.getElementById('server');

let mitmActive = mitmToggle.checked;

// utilities
function log(el, text){
  const p = document.createElement('p');
  p.textContent = text;
  el.appendChild(p);
  el.scrollTop = el.scrollHeight;
}

function updateStatus(){
  const dot = status.querySelector('.dot');
  if (mitmActive){
    status.innerHTML = 'Status: <span class="dot red"></span> MITM active';
  } else {
    status.innerHTML = 'Status: <span class="dot green"></span> Secure (HTTPS)';
  }
}

// get center coords of an element relative to packetLayer
function centerOf(el){
  const r = el.getBoundingClientRect();
  const layerR = packetLayer.getBoundingClientRect();
  return {
    x: r.left + r.width/2 - layerR.left,
    y: r.top + r.height/2 - layerR.top
  };
}

// create packet element
function makePacket(text){
  const p = document.createElement('div');
  p.className = 'packet';
  p.textContent = text;
  packetLayer.appendChild(p);
  return p;
}

// animate packet from start to end using CSS transforms
function animatePacket(packet, from, to, duration=700){
  packet.style.left = from.x + 'px';
  packet.style.top  = from.y + 'px';
  packet.style.opacity = '1';
  packet.style.transform = 'translate(-50%,-50%) scale(1)';

  // force style apply
  packet.getBoundingClientRect();

  // Use requestAnimationFrame to smoothly set final position by transitioning 'left'/'top'
  packet.style.transition = `left ${duration}ms linear, top ${duration}ms linear, transform 150ms linear, opacity 250ms linear`;
  packet.style.left = to.x + 'px';
  packet.style.top  = to.y + 'px';

  return new Promise(res => setTimeout(res, duration));
}

// simulate send sequence
async function sendFlow(rawMessage){
  const clientCenter = centerOf(clientBox);
  const attackerCenter = centerOf(attackerBox);
  const serverCenter = centerOf(serverBox);

  // log at client immediately
  log(clientLog, `Sent: "${rawMessage}"`);

  // Create packet and move from client to either attacker or server
  const packet = makePacket(rawMessage);

  if (mitmActive){
    // 1. client -> attacker (intercept)
    await animatePacket(packet, clientCenter, attackerCenter, 600);
    log(attackerLog, `Intercepted: "${rawMessage}"`);

    // simulate attacker modification
    let modified = rawMessage.replace(/secret/gi, '****');
    const isModified = modified !== rawMessage;

    if (isModified) {
      // visual change
      packet.classList.add('modified');
      packet.textContent = `⚠ ${modified}`;
      log(attackerLog, `Modified → "${modified}"`);
      await new Promise(r=>setTimeout(r, 300));
    } else {
      // small pause to show inspection
      await new Promise(r=>setTimeout(r, 220));
    }

    // 2. attacker -> server (deliver possibly modified)
    await animatePacket(packet, attackerCenter, serverCenter, 600);
    log(serverLog, isModified ? `Delivered (modified): "${modified}"` : `Delivered: "${rawMessage}"`);

  } else {
    // direct client -> server (no interception)
    await animatePacket(packet, clientCenter, serverCenter, 900);
    log(serverLog, `Delivered: "${rawMessage}"`);
  }

  // fade + remove
  packet.style.opacity = '0';
  await new Promise(r=>setTimeout(r, 280));
  packet.remove();
}

// UI events
sendBtn.addEventListener('click', ()=> {
  const msg = msgInput.value.trim();
  if(!msg) return;
  sendFlow(msg);
  msgInput.value = '';
});

msgInput.addEventListener('keydown', (e)=> {
  if (e.key === 'Enter') sendBtn.click();
});

mitmToggle.addEventListener('change', ()=>{
  mitmActive = mitmToggle.checked;
  updateStatus();
});

// demo spam
spamBtn.addEventListener('click', ()=>{
  const examples = [
    'hello server',
    'my secret password is 1234',
    'update: all good',
    'token=abc123secretxyz',
    'ping from client',
    'this contains SECRET info'
  ];
  let i=0;
  const iv = setInterval(()=>{
    if (i>=examples.length) { clearInterval(iv); return; }
    sendFlow(examples[i++]);
  }, 600);
});

// initial status
updateStatus();
