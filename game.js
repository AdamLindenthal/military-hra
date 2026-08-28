(() => {
  'use strict';

  const W = 1280;
  const H = 720;
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const ui = {
    score: document.querySelector('#score'), stars: document.querySelector('#stars'),
    message: document.querySelector('#message'), radio: document.querySelector('#radio'),
    start: document.querySelector('#start-screen'), complete: document.querySelector('#complete-screen'),
    startButton: document.querySelector('#start-button'), replayButton: document.querySelector('#replay-button'),
    pulse: document.querySelector('#pulse-button'), sound: document.querySelector('#sound-toggle'), motion: document.querySelector('#motion-toggle'),
    parentButton: document.querySelector('#parent-button'), parentScreen: document.querySelector('#parent-screen'),
    parentClose: document.querySelector('#parent-close'), buildNumber: document.querySelector('#build-number'),
    networkStatus: document.querySelector('#network-status'), workerStatus: document.querySelector('#worker-status'),
    diagnosticMessage: document.querySelector('#diagnostic-message'), checkUpdate: document.querySelector('#check-update'),
    clearCache: document.querySelector('#clear-cache'), clearConfirmation: document.querySelector('#clear-confirmation'),
    confirmClearCache: document.querySelector('#confirm-clear-cache'), updateOffer: document.querySelector('#update-offer'),
    applyUpdate: document.querySelector('#apply-update'), laterUpdate: document.querySelector('#later-update'),
    portrait: document.querySelector('#mica-portrait'), card: document.querySelector('#reading-card'),
    cardWord: document.querySelector('#reading-word'), cardIcon: document.querySelector('#reading-icon'),
    cardReplay: document.querySelector('#reading-replay'), settings: document.querySelector('.settings')
  };
  const BUILD_ID = document.querySelector('meta[name="app-build"]')?.content || 'dev';
  const GAME_CACHE_PREFIX = 'feline-patrol-';

  const SPRITES = {
    tank: { x: 26, y: 202, w: 1130, h: 730 },
    quad: { x: 36, y: 28, w: 445, h: 190, size: [164, 70] },
    wing: { x: 694, y: 14, w: 858, h: 350, size: [218, 89] },
    duct: { x: 1128, y: 385, w: 535, h: 285, size: [166, 88] }
  };
  const TYPES = ['quad', 'wing', 'duct'];
  const PRAISE = ['Přesný zásah!', 'Skvělé zaměření!', 'Výborně, veliteli!', 'Dron bezpečně přistává.', 'Parádní práce!'];
  const MICA_SPOT = ['Dron na obzoru.', 'Míca hlásí kontakt.', 'Vidím ho, veliteli.'];
  const MICA_MISS = ['To nevadí, zkusíme další.', 'Klid, přiletí další.'];
  const MICA_IDLE = ['Cvičiště je klidné.', 'Míca drží hlídku.'];
  // obrněné vozidlo: výřezy zdrojového bitmapu v podílech, aby zůstaly nezávislé na rozlišení assetu
  const TANK_RECT = { x: 492, y: 356, w: 735, h: 476 };
  const TURRET_SLICE = { x0: .296, y0: .108, x1: .672, y1: .415 };
  const EMITTER_SLICE = { x0: .293, y0: .112, x1: .492, y1: .238 };
  const EMITTER_CENTER = { x: .392, y: .175 };
  const LAMPS = [ { x: .60, y: .60, c: '#ff5a48' }, { x: .90, y: .50, c: '#ff5a48' }, { x: .625, y: .235, c: '#7fe4ff' } ];
  const READING_CARDS = [
    { word: 'DRON', icon: '🛸', hint: 'drone' },
    { word: 'TANK', icon: '🛡', hint: 'tank' },
    { word: 'KOČKA', icon: '🐾', hint: 'cat' }
  ];
  const SETTINGS_KEY = 'feline-patrol-settings';
  const SETTING_VALUES = { cards: ['on','off'], level: ['words','phrases','steps'], hint: ['strong','soft','off'], vehicle: ['on','off'] };
  const settings = { cards: 'on', level: 'words', hint: 'soft', vehicle: 'on' };
  const REWARDS = { 3: 'První hvězda získána!', 6: 'Nový odznak je blízko!', 9: 'Ještě jeden dron!' };

  const assets = {};
  const state = {
    mode: 'menu', score: 0, sequence: 0, drone: null, particles: [], rings: [], pulse: null,
    nextSpawn: Infinity, last: performance.now(), time: 0, sound: true, motion: true,
    aim: { x: W * .56, y: H * .35 }, shake: 0, messageTimer: 0, introShown: false,
    vehicle: { yaw: 0, pitch: 0, recoil: 0, tremor: 0, tremorSeed: Math.random() * 100, lamp: 0 },
    card: null, cardIndex: 0, micaTimer: 0, micaBlink: 3, micaBlinkPhase: 0, micaTalk: 0
  };
  const pwa = {
    registration: null, waiting: null, controllerChanged: false, applyRequested: false,
    updateDeferred: false, lastCheck: 0,
    hadController: Boolean(navigator.serviceWorker?.controller)
  };

  function loadSettings() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch { stored = null; }
    if (stored) for (const key of Object.keys(SETTING_VALUES)) {
      if (SETTING_VALUES[key].includes(stored[key])) settings[key] = stored[key];
    }
    reflectSettings();
  }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* soukromý režim: nastavení zůstane jen pro tuto relaci */ }
  }
  function reflectSettings() {
    ui.settings.querySelectorAll('button[data-setting]').forEach(button => {
      button.setAttribute('aria-pressed', String(settings[button.dataset.setting] === button.dataset.value));
    });
  }
  ui.settings.addEventListener('click', event => {
    const button = event.target.closest('button[data-setting]');
    if (!button || button.disabled) return;
    settings[button.dataset.setting] = button.dataset.value;
    if (button.dataset.setting === 'cards' && settings.cards === 'off') hideCard(true);
    saveSettings(); reflectSettings();
  });
  loadSettings();

  ui.buildNumber.textContent = BUILD_ID;

  for (let i = 0; i < 10; i++) ui.stars.append(document.createElement('span'));

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src;
    });
  }

  Promise.all([loadImage('assets/range.webp'), loadImage('assets/units.webp'), loadImage('assets/tank.webp')]).then(([range, units, tank]) => {
    assets.range = range; assets.units = units; assets.tank = tank; requestAnimationFrame(loop);
  }).catch(() => {
    showMessage('Obrázky se nepodařilo načíst.'); requestAnimationFrame(loop);
  });

  let audio;
  function audioContext() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  function tone(kind) {
    if (!state.sound) return;
    const ac = audioContext(); const t = ac.currentTime; const gain = ac.createGain(); gain.connect(ac.destination);
    if (kind === 'pulse') {
      const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(620, t); osc.frequency.exponentialRampToValueAtTime(170, t + .16);
      gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(.14, t + .015); gain.gain.exponentialRampToValueAtTime(.0001, t + .2); osc.connect(gain); osc.start(t); osc.stop(t + .22);
    } else if (kind === 'hit') {
      [760, 980].forEach((freq, i) => { const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq; const g = ac.createGain(); g.gain.setValueAtTime(.0001,t+i*.07); g.gain.exponentialRampToValueAtTime(.09,t+i*.07+.01); g.gain.exponentialRampToValueAtTime(.0001,t+i*.07+.12); osc.connect(g).connect(ac.destination); osc.start(t+i*.07); osc.stop(t+i*.07+.13); });
    } else {
      const osc = ac.createOscillator(); osc.type = 'triangle'; osc.frequency.setValueAtTime(430, t); osc.frequency.setValueAtTime(570, t + .1); osc.frequency.setValueAtTime(720, t + .2);
      gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(.08,t+.02); gain.gain.exponentialRampToValueAtTime(.0001,t+.36); osc.connect(gain); osc.start(t); osc.stop(t+.4);
    }
  }

  function showCard(card) {
    state.card = { ...card, age: 0, visible: true, hold: 3.2 };
    ui.cardWord.textContent = card.word; ui.cardIcon.textContent = card.icon;
    ui.card.hidden = false; ui.cardReplay.hidden = true;
    requestAnimationFrame(() => ui.card.classList.add('visible'));
  }
  function hideCard(full = false) {
    ui.card.classList.remove('visible');
    setTimeout(() => { if (!state.card || !state.card.visible) ui.card.hidden = true; }, 320);
    if (state.card) state.card.visible = false;
    ui.cardReplay.hidden = full || !state.card;
    if (full) { state.card = null; ui.cardReplay.hidden = true; ui.radio.classList.remove('cat-hint'); }
  }
  function maybeShowCard() {
    if (settings.cards !== 'on' || settings.level !== 'words') { state.card = null; ui.cardReplay.hidden = true; return; }
    showCard(READING_CARDS[state.cardIndex++ % READING_CARDS.length]);
  }
  ui.cardReplay.addEventListener('click', () => { if (state.card) showCard(state.card); });

  // jemný obrys správného cíle; nikdy neoznačuje chybu, jen pomáhá najít
  function hintStrength() {
    if (!state.card || settings.hint === 'off' || settings.cards !== 'on') return 0;
    const delay = settings.hint === 'strong' ? 1.4 : 3.6;
    const ramp = (state.card.age - delay) / .8;
    return Math.max(0, Math.min(1, ramp)) * (settings.hint === 'strong' ? 1 : .55);
  }

  function micaSay(lines) {
    showMessage(lines[Math.floor(Math.random() * lines.length)], 2.6);
  }

  function showMessage(text, seconds = 3) {
    state.micaTalk = Math.min(seconds, 1.6);
    ui.radio.classList.add('talking');
    ui.message.textContent = text; ui.radio.classList.remove('hidden'); state.messageTimer = seconds;
  }

  function startPatrol() {
    state.mode = 'running'; state.score = 0; state.sequence = 0; state.drone = null; state.particles.length = 0; state.rings.length = 0;
    state.nextSpawn = state.time + .8; state.introShown = false; state.cardIndex = 0; hideCard(true); updateScore();
    ui.start.classList.remove('visible'); ui.complete.classList.remove('visible');
    ui.updateOffer.hidden = true;
    showMessage('Skenuji obzor…', 2.2); tone('reward');
  }

  function spawnDrone() {
    state.sequence++;
    const type = TYPES[(state.sequence - 1) % TYPES.length];
    const fromLeft = state.sequence % 2 === 1;
    const easy = state.score < 4;
    const route = state.sequence % 4;
    state.drone = {
      type, status: 'active', x: fromLeft ? -130 : W + 130, dir: fromLeft ? 1 : -1,
      y: [205, 280, 155, 330][route], baseY: [205, 280, 155, 330][route],
      speed: (easy ? 53 : 65 + Math.min(16, state.score * 1.8)), age: 0,
      phase: Math.random() * Math.PI * 2, tilt: 0, alpha: 1, blink: 0, hitX: 0, hitY: 0
    };
    if (state.sequence === 1) showMessage('Dron na obzoru — klepni na něj!', 5);
    else micaSay(MICA_SPOT);
    maybeShowCard();
  }

  function update(dt) {
    state.time += dt;
    if (state.messageTimer > 0) { state.messageTimer -= dt; if (state.messageTimer <= 0 && state.mode === 'running') ui.radio.classList.add('hidden'); }
    if (state.micaTalk > 0) { state.micaTalk -= dt; if (state.micaTalk <= 0) ui.radio.classList.remove('talking'); }
    updateVehicle(dt); updateMica(dt);
    if (state.card) {
      state.card.age += dt;
      if (state.card.visible && state.card.age >= state.card.hold) hideCard();
      if (state.card.hint === 'cat') ui.radio.classList.remove('hidden');
    }
    if (state.mode === 'running' && !state.drone && state.messageTimer <= 0 && state.time - (state.lastIdle || 0) > 14) {
      state.lastIdle = state.time; micaSay(MICA_IDLE);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 13);
    if (state.mode !== 'running' && state.mode !== 'finishing') { updateEffects(dt); return; }
    if (state.mode === 'running' && !state.drone && state.time >= state.nextSpawn && state.score < 10) spawnDrone();

    const d = state.drone;
    if (d) {
      d.age += dt;
      if (d.status === 'active') {
        d.x += d.dir * d.speed * dt;
        d.y = d.baseY + Math.sin(d.age * (d.type === 'wing' ? .75 : 1.35) + d.phase) * (d.type === 'wing' ? 20 : 28);
        d.tilt += (Math.sin(d.age * .9 + d.phase) * .08 - d.tilt) * Math.min(1, dt * 3);
        state.aim.x += (d.x - state.aim.x) * Math.min(1, dt * 1.7);
        state.aim.y += (d.y - state.aim.y) * Math.min(1, dt * 1.7);
        if ((d.dir > 0 && d.x > W + 150) || (d.dir < 0 && d.x < -150)) {
          state.drone = null; state.nextSpawn = state.time + 1.5;
          micaSay(MICA_MISS); hideCard(true);
        }
      } else {
        d.blink += dt;
        d.x += d.dir * d.speed * .24 * dt;
        d.y += (520 - d.y) * Math.min(1, dt * .75);
        d.tilt += Math.sin(d.age * 8) * dt * .18;
        d.alpha = Math.max(0, 1 - Math.max(0, d.age - d.hitAge - 2.6) * 1.2);
        if (d.age - d.hitAge > 3.4) { state.drone = null; state.nextSpawn = state.time + 1.25; }
      }
    }
    updateEffects(dt);
  }

  // věž sleduje zaměřovač; pohyb je záměrně malý, aby nezhoršil míření do statického hitboxu
  function updateVehicle(dt) {
    const v = state.vehicle;
    const live = state.motion && settings.vehicle === 'on';
    const targetYaw = live ? Math.max(-1, Math.min(1, (state.aim.x - 800) / 520)) : 0;
    const targetPitch = live ? Math.max(-1, Math.min(1, (380 - state.aim.y) / 320)) : 0;
    v.yaw += (targetYaw - v.yaw) * Math.min(1, dt * 2.4);
    v.pitch += (targetPitch - v.pitch) * Math.min(1, dt * 2.1);
    v.recoil = Math.max(0, v.recoil - dt * 3.4);
    // nepravidelné chvění motoru, ne konstantní houpání
    const t = state.time + v.tremorSeed;
    v.tremor = live && state.mode === 'running' ? (Math.sin(t * 6.3) * .6 + Math.sin(t * 11.7) * .3 + Math.sin(t * 2.9) * .5) : 0;
    v.lamp = (v.lamp + dt) % 3.2;
  }

  function updateMica(dt) {
    state.micaBlink -= dt;
    if (state.micaBlink <= 0) { state.micaBlink = 2.4 + Math.random() * 3.4; state.micaBlinkPhase = .16; }
    if (state.micaBlinkPhase > 0) state.micaBlinkPhase -= dt;
  }

  function updateEffects(dt) {
    state.rings.forEach(r => { r.age += dt; r.radius += dt * 145; r.alpha = Math.max(0, 1 - r.age / .7); });
    state.rings = state.rings.filter(r => r.alpha > 0);
    state.particles.forEach(p => { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 18 * dt; p.alpha = Math.max(0, 1 - p.age / p.life); });
    state.particles = state.particles.filter(p => p.alpha > 0);
    if (state.pulse) { state.pulse.age += dt; if (state.pulse.age > .22) state.pulse = null; }
  }

  function hitDrone(d) {
    if (!d || d.status !== 'active') return;
    d.status = 'disabled'; d.hitAge = d.age; d.blink = 0; hideCard(true);
    state.score++; state.shake = state.motion ? 2.5 : 0; updateScore();
    showMessage(REWARDS[state.score] || PRAISE[(state.score - 1) % PRAISE.length], 3.2);
    tone('hit');
    if (state.motion && navigator.vibrate) navigator.vibrate(24);
    for (let i = 0; i < 18; i++) state.particles.push({ x:d.x, y:d.y, vx:Math.cos(i/18*Math.PI*2)*(35+Math.random()*70), vy:Math.sin(i/18*Math.PI*2)*(35+Math.random()*70), age:0, life:.5+Math.random()*.35, alpha:1 });
    state.rings.push({ x:d.x, y:d.y, age:0, radius:24, alpha:1 });
    if (state.score === 10) {
      state.mode = 'finishing'; showMessage('Hlídka hotová!', 4); tone('reward');
      setTimeout(() => { state.mode = 'complete'; ui.complete.classList.add('visible'); maybeOfferUpdate(); }, 2600);
    }
  }

  function updateScore() {
    ui.score.textContent = state.score;
    [...ui.stars.children].forEach((star, i) => star.classList.toggle('on', i < state.score));
  }

  function emitPulse(x, y, useAssist = true) {
    if (state.mode !== 'running') return;
    const d = state.drone;
    let targetX = x, targetY = y, hit = false;
    if (d && d.status === 'active') {
      const distance = Math.hypot(x - d.x, y - d.y);
      const visible = d.x > 60 && d.x < W - 60 && d.y > 70 && d.y < H - 120;
      if ((useAssist && visible) || distance < (state.score < 4 ? 145 : 115)) { targetX = d.x; targetY = d.y; hit = true; }
    }
    state.aim.x = targetX; state.aim.y = targetY;
    state.pulse = { x: targetX, y: targetY, age: 0 };
    state.rings.push({ x:targetX, y:targetY, age:0, radius:8, alpha:1 });
    ui.pulse.classList.add('active'); setTimeout(() => ui.pulse.classList.remove('active'), 130);
    state.vehicle.recoil = 1;
    tone('pulse'); if (hit) hitDrone(d);
  }

  function draw() {
    ctx.save();
    if (state.shake) ctx.translate((Math.random()-.5)*state.shake, (Math.random()-.5)*state.shake);
    drawBackground(); drawDroneShadow(); drawDrone(); drawTank(); drawEffects(); drawReticle(); drawGrade();
    ctx.restore();
  }

  function drawBackground() {
    if (assets.range) ctx.drawImage(assets.range, 0, 0, assets.range.width, assets.range.height, 0, 0, W, H);
    else { const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#5fa4cc');g.addColorStop(.6,'#adc7a4');g.addColorStop(1,'#576b3f');ctx.fillStyle=g;ctx.fillRect(0,0,W,H); }
    const haze = ctx.createLinearGradient(0, 250, 0, 500); haze.addColorStop(0, 'rgba(205,232,236,.12)'); haze.addColorStop(1,'rgba(12,31,25,0)'); ctx.fillStyle=haze;ctx.fillRect(0,230,W,290);
  }

  function drawDroneShadow() {
    const d=state.drone;if(!d)return; const groundY=540 + (d.x/W-.5)*28; const altitude=Math.max(70,groundY-d.y);
    ctx.save();ctx.globalAlpha=d.alpha*.22*Math.max(.2,1-altitude/600);ctx.filter='blur(7px)';ctx.fillStyle='#0b1711';ctx.beginPath();ctx.ellipse(d.x,groundY,58,12,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  function drawDrone() {
    const d=state.drone;if(!d||!assets.units)return;const s=SPRITES[d.type];
    ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.tilt + (d.dir<0?Math.PI:0));ctx.globalAlpha=d.alpha;
    if(d.status==='disabled' && Math.floor(d.blink*12)%2===0){ctx.shadowColor='#56d8ff';ctx.shadowBlur=24;ctx.filter='brightness(1.65) saturate(.7)';}
    ctx.drawImage(assets.units,s.x,s.y,s.w,s.h,-s.size[0]/2,-s.size[1]/2,s.size[0],s.size[1]);
    ctx.filter='none';ctx.shadowBlur=0;
    if(d.type==='quad'){ctx.strokeStyle='rgba(195,232,242,.42)';ctx.lineWidth=2;[-56,53].forEach(px=>{ctx.beginPath();ctx.ellipse(px,-9,36,7,d.age*8,0,Math.PI*2);ctx.stroke();});}
    if(d.type==='duct'){ctx.strokeStyle='rgba(127,222,255,.28)';ctx.lineWidth=3;[-52,52].forEach(px=>{ctx.beginPath();ctx.arc(px,1,26,0,Math.PI*2);ctx.stroke();});}
    ctx.restore();
  }

  function hullOffset() {
    const v = state.vehicle;
    const bob = state.mode === 'running' ? Math.sin(state.time * 1.6) * 1.2 : 0;
    return { x: v.tremor * .5 - v.recoil * 3.4, y: bob + v.tremor * .45 + v.recoil * 2.2 };
  }
  function emitterPoint() {
    const v = state.vehicle, h = hullOffset();
    return {
      x: TANK_RECT.x + EMITTER_CENTER.x * TANK_RECT.w + h.x + v.yaw * 9,
      y: TANK_RECT.y + EMITTER_CENTER.y * TANK_RECT.h + h.y - v.pitch * 5 + v.recoil * 2
    };
  }
  function drawSlice(slice, dx, dy, rotation = 0) {
    const img = assets.tank;
    const sx = slice.x0 * img.width, sy = slice.y0 * img.height;
    const sw = (slice.x1 - slice.x0) * img.width, sh = (slice.y1 - slice.y0) * img.height;
    const w = (slice.x1 - slice.x0) * TANK_RECT.w, h = (slice.y1 - slice.y0) * TANK_RECT.h;
    const x = TANK_RECT.x + slice.x0 * TANK_RECT.w, y = TANK_RECT.y + slice.y0 * TANK_RECT.h;
    ctx.save(); ctx.translate(x + w / 2 + dx, y + h / 2 + dy);
    if (rotation) ctx.rotate(rotation);
    ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function drawTank() {
    if(!assets.tank)return;
    const v = state.vehicle, h = hullOffset();
    ctx.save();ctx.globalAlpha=.28;ctx.filter='blur(9px)';ctx.fillStyle='#0b1510';ctx.beginPath();ctx.ellipse(862+h.x*.5,646,315,40,-.05,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(h.x,h.y);ctx.drawImage(assets.tank,0,0,assets.tank.width,assets.tank.height,TANK_RECT.x,TANK_RECT.y,TANK_RECT.w,TANK_RECT.h);ctx.restore();
    // věž a emitor jako samostatné vrstvy nad korbou; výchylka je malá, aby nevznikl viditelný šev
    drawSlice(TURRET_SLICE, h.x + v.yaw * 4, h.y - v.pitch * 1.6 + v.recoil * 1.8, v.yaw * .012);
    drawSlice(EMITTER_SLICE, h.x + v.yaw * 9, h.y - v.pitch * 5 + v.recoil * 3.2, v.yaw * .05);
    drawVehicleLights();
  }

  function drawVehicleLights() {
    const v = state.vehicle, h = hullOffset(), e = emitterPoint();
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    LAMPS.forEach((lamp, i) => {
      const blink = settings.vehicle === 'on' && state.motion ? (Math.sin((v.lamp + i * .7) * 2.1) * .5 + .5) : .5;
      ctx.globalAlpha = .18 + blink * .3;
      ctx.fillStyle = lamp.c; ctx.shadowColor = lamp.c; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(TANK_RECT.x + lamp.x * TANK_RECT.w + h.x, TANK_RECT.y + lamp.y * TANK_RECT.h + h.y, 4, 0, Math.PI * 2); ctx.fill();
    });
    const charge = .3 + Math.sin(state.time * 2.4) * .1 + state.vehicle.recoil * .7;
    const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 46);
    glow.addColorStop(0, `rgba(150,236,255,${.42 * charge})`); glow.addColorStop(1, 'rgba(60,190,255,0)');
    ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(e.x, e.y, 46, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawEffects() {
    if(state.pulse){const p=state.pulse;const fade=1-p.age/.22;const o=emitterPoint();ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=fade;const g=ctx.createLinearGradient(o.x,o.y,p.x,p.y);g.addColorStop(0,'rgba(89,213,255,.15)');g.addColorStop(.55,'#7ee5ff');g.addColorStop(1,'#e3fbff');ctx.strokeStyle=g;ctx.lineWidth=3+fade*5;ctx.shadowColor='#31c8ff';ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();}
    state.rings.forEach(r=>{ctx.save();ctx.globalAlpha=r.alpha;ctx.strokeStyle='#75ddff';ctx.lineWidth=3;ctx.shadowColor='#43cfff';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(r.x,r.y,r.radius,0,Math.PI*2);ctx.stroke();ctx.restore();});
    state.particles.forEach(p=>{ctx.save();ctx.globalAlpha=p.alpha;ctx.fillStyle='#9ceaff';ctx.shadowColor='#39c9ff';ctx.shadowBlur=8;ctx.fillRect(p.x-2,p.y-2,4,4);ctx.restore();});
  }

  function drawReticle() {
    if(state.mode!=='running')return;const {x,y}=state.aim;const locked=state.drone&&state.drone.status==='active'&&Math.hypot(x-state.drone.x,y-state.drone.y)<55;ctx.save();ctx.translate(x,y);ctx.strokeStyle=locked?'rgba(111,225,255,.88)':'rgba(220,240,245,.56)';ctx.lineWidth=2;ctx.shadowColor='#45cfff';ctx.shadowBlur=locked?10:0;
    const r=locked?35+Math.sin(state.time*4)*2:31;[[0,-1],[-1,0],[1,0],[0,1]].forEach(([dx,dy])=>{ctx.beginPath();ctx.moveTo(dx*(r+11),dy*(r+11));ctx.lineTo(dx*r,dy*r);ctx.stroke();});ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.stroke();ctx.restore();
    drawReadingHint();
    if(state.sequence===1&&state.score===0&&state.drone){ctx.save();ctx.font='800 14px system-ui';ctx.textAlign='center';ctx.fillStyle='white';ctx.shadowColor='#06202c';ctx.shadowBlur=5;ctx.fillText('KLEPNI NA DRON',state.drone.x,state.drone.y-64);ctx.restore();}
  }

  // nápověda je pouze jemný obrys; označení jiného cíle nikdy nevyvolá chybu
  function drawReadingHint() {
    const strength = hintStrength();
    ui.radio.classList.toggle('cat-hint', strength > 0 && state.card.hint === 'cat');
    if (strength <= 0) return;
    const pulse = .6 + Math.sin(state.time * 3.1) * .4;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = `rgba(158,238,255,${.5 * strength * pulse})`; ctx.lineWidth = 3;
    ctx.shadowColor = '#54cfff'; ctx.shadowBlur = 16;
    if (state.card.hint === 'drone' && state.drone && state.drone.status === 'active') {
      ctx.beginPath(); ctx.ellipse(state.drone.x, state.drone.y, 96, 58, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (state.card.hint === 'tank') {
      const h = hullOffset();
      ctx.beginPath(); ctx.ellipse(862 + h.x, 566 + h.y, 330, 120, -.04, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawGrade() {
    const vignette=ctx.createRadialGradient(W*.52,H*.42,170,W*.52,H*.42,760);vignette.addColorStop(.55,'rgba(2,13,18,0)');vignette.addColorStop(1,'rgba(2,13,18,.34)');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(8,31,39,.09)';for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
  }

  function pointerPosition(event) { const r=canvas.getBoundingClientRect();return {x:(event.clientX-r.left)/r.width*W,y:(event.clientY-r.top)/r.height*H}; }
  canvas.addEventListener('pointerdown', event => { event.preventDefault(); const p=pointerPosition(event); emitPulse(p.x,p.y,false); });
  canvas.addEventListener('pointermove', event => { if(event.pointerType==='mouse'){const p=pointerPosition(event);state.aim.x=p.x;state.aim.y=p.y;} });
  ui.pulse.addEventListener('pointerdown', event => { event.preventDefault(); emitPulse(state.aim.x,state.aim.y,true); });
  ui.startButton.addEventListener('click', startPatrol); ui.replayButton.addEventListener('click', startPatrol);
  ui.sound.addEventListener('click', () => { state.sound=!state.sound;ui.sound.classList.toggle('off',!state.sound);ui.sound.textContent=state.sound?'◖))':'◖×';ui.sound.setAttribute('aria-label',state.sound?'Vypnout zvuk':'Zapnout zvuk');if(state.sound)tone('reward'); });
  ui.motion.addEventListener('click', () => { state.motion=!state.motion;ui.motion.classList.toggle('off',!state.motion);ui.motion.setAttribute('aria-label',state.motion?'Vypnout jemné vibrace':'Zapnout jemné vibrace'); });

  function isUpdateSafe() {
    return state.mode === 'menu' || state.mode === 'complete';
  }

  function setDiagnosticMessage(message) {
    ui.diagnosticMessage.textContent = message;
  }

  function updateDiagnostics() {
    ui.networkStatus.textContent = navigator.onLine ? 'Online' : 'Offline';
    if (!('serviceWorker' in navigator)) ui.workerStatus.textContent = 'Nepodporováno';
    else if (navigator.serviceWorker.controller) ui.workerStatus.textContent = 'Aktivní';
    else if (pwa.registration) ui.workerStatus.textContent = 'Připravuje se';
    else ui.workerStatus.textContent = 'Neaktivní';
  }

  function maybeOfferUpdate() {
    const available = pwa.waiting || pwa.controllerChanged;
    ui.updateOffer.hidden = !(available && isUpdateSafe() && !pwa.updateDeferred);
  }

  function markUpdateReady(worker) {
    pwa.waiting = worker || pwa.registration?.waiting || null;
    pwa.updateDeferred = false;
    setDiagnosticMessage('Nová verze je připravena.');
    maybeOfferUpdate();
  }

  async function checkForUpdate(force = false) {
    if (!pwa.registration || !navigator.onLine) {
      setDiagnosticMessage(navigator.onLine ? 'Offline režim se ještě připravuje.' : 'Kontrolu provedeme po připojení.');
      return;
    }
    const now = Date.now();
    if (!force && now - pwa.lastCheck < 5 * 60 * 1000) return;
    pwa.lastCheck = now;
    setDiagnosticMessage('Kontroluji novou verzi…');
    try {
      await pwa.registration.update();
      if (pwa.registration.waiting) markUpdateReady(pwa.registration.waiting);
      else setDiagnosticMessage('Používáte aktuální verzi.');
    } catch {
      setDiagnosticMessage('Kontrola se nezdařila. Zkusíme ji později.');
    }
  }

  function watchInstallingWorker(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) markUpdateReady(worker);
      updateDiagnostics();
    });
  }

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) { updateDiagnostics(); return; }
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      pwa.registration = registration;
      if (registration.waiting) markUpdateReady(registration.waiting);
      watchInstallingWorker(registration.installing);
      registration.addEventListener('updatefound', () => watchInstallingWorker(registration.installing));
      updateDiagnostics();
      await checkForUpdate();
    } catch {
      setDiagnosticMessage('Offline režim se nepodařilo zapnout.');
      updateDiagnostics();
    }
  }

  function applyPreparedUpdate() {
    if (!isUpdateSafe()) { ui.updateOffer.hidden = true; return; }
    pwa.applyRequested = true;
    ui.applyUpdate.disabled = true;
    if (pwa.controllerChanged || !pwa.waiting) location.reload();
    else pwa.waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  async function clearGameCaches() {
    ui.confirmClearCache.disabled = true;
    setDiagnosticMessage('Čistím offline soubory…');
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key.startsWith(GAME_CACHE_PREFIX)).map(key => caches.delete(key)));
      ui.clearConfirmation.hidden = true;
      setDiagnosticMessage('Herní cache je vyčištěná. Stránka se znovu načte.');
      setTimeout(() => location.reload(), 700);
    } catch {
      ui.confirmClearCache.disabled = false;
      setDiagnosticMessage('Cache se nepodařilo vyčistit.');
    }
  }

  let parentHoldTimer = 0;
  function cancelParentHold() {
    clearTimeout(parentHoldTimer); parentHoldTimer = 0; ui.parentButton.classList.remove('holding');
  }
  function openParentDiagnostics() {
    cancelParentHold(); updateDiagnostics(); ui.clearConfirmation.hidden = true;
    ui.parentScreen.classList.add('visible'); ui.parentScreen.setAttribute('aria-hidden', 'false'); ui.parentClose.focus();
  }
  ui.parentButton.addEventListener('pointerdown', event => {
    event.preventDefault(); cancelParentHold(); ui.parentButton.classList.add('holding');
    parentHoldTimer = setTimeout(openParentDiagnostics, 1500);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => ui.parentButton.addEventListener(type, cancelParentHold));
  ui.parentButton.addEventListener('click', event => { if (event.detail === 0) openParentDiagnostics(); });
  ui.parentClose.addEventListener('click', () => { ui.parentScreen.classList.remove('visible'); ui.parentScreen.setAttribute('aria-hidden', 'true'); ui.parentButton.focus(); });
  ui.checkUpdate.addEventListener('click', () => checkForUpdate(true));
  ui.clearCache.addEventListener('click', () => { ui.clearConfirmation.hidden = false; ui.confirmClearCache.disabled = false; });
  ui.confirmClearCache.addEventListener('click', clearGameCaches);
  ui.applyUpdate.addEventListener('click', applyPreparedUpdate);
  ui.laterUpdate.addEventListener('click', () => { pwa.updateDeferred = true; ui.updateOffer.hidden = true; });
  window.addEventListener('online', () => { updateDiagnostics(); checkForUpdate(true); });
  window.addEventListener('offline', updateDiagnostics);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!pwa.hadController) { pwa.hadController = true; updateDiagnostics(); return; }
    pwa.controllerChanged = true; updateDiagnostics();
    if (pwa.applyRequested && isUpdateSafe()) location.reload();
    else { pwa.updateDeferred = false; maybeOfferUpdate(); }
  });

  // Míca je člen posádky: kreslí se do panelu jako vnitřní kamera, nikdy do herního hit-testu
  const portraitCtx = ui.portrait.getContext('2d');
  function drawMica() {
    const c = portraitCtx, S = 112, t = state.time;
    const sway = Math.sin(t * .8) * 2 + (state.micaTalk > 0 ? Math.sin(t * 9) * 1.2 : 0);
    c.clearRect(0, 0, S, S);
    const bg = c.createRadialGradient(56, 44, 6, 56, 60, 78);
    bg.addColorStop(0, '#123c47'); bg.addColorStop(1, '#04141b'); c.fillStyle = bg; c.fillRect(0, 0, S, S);
    c.save(); c.translate(56 + sway * .4, 66 + Math.sin(t * .7) * 1.4);
    c.fillStyle = '#6d6152';
    c.beginPath(); c.moveTo(-30, -14); c.lineTo(-20, -44); c.lineTo(-4, -20); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(30, -14); c.lineTo(20, -44); c.lineTo(4, -20); c.closePath(); c.fill();
    c.fillStyle = '#3c3125';
    c.beginPath(); c.moveTo(-25, -18); c.lineTo(-19, -37); c.lineTo(-9, -21); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(25, -18); c.lineTo(19, -37); c.lineTo(9, -21); c.closePath(); c.fill();
    const fur = c.createRadialGradient(-8, -12, 4, 0, 2, 42);
    fur.addColorStop(0, '#8d7f6c'); fur.addColorStop(1, '#4a4034'); c.fillStyle = fur;
    c.beginPath(); c.ellipse(0, 0, 31, 27, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(38,32,24,.55)'; c.lineWidth = 3; c.lineCap = 'round';
    [[-16,-16,-6,-22],[0,-19,0,-25],[16,-16,6,-22]].forEach(([x1,y1,x2,y2]) => { c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); });
    const open = state.micaBlinkPhase > 0 ? .12 : 1;
    [-12, 12].forEach(ex => {
      c.fillStyle = '#c8e97a'; c.beginPath(); c.ellipse(ex, -2, 7.5, 7.5 * open, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#131a10'; c.beginPath(); c.ellipse(ex + sway * .1, -2, 2.6, 6.4 * open, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(ex - 2.4, -4.6, 1.5 * open, 0, Math.PI * 2); c.fill();
    });
    c.fillStyle = '#d99a9a'; c.beginPath(); c.moveTo(0, 8); c.lineTo(-4, 4); c.lineTo(4, 4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,26,18,.5)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(-5, 13, -9, 10); c.moveTo(0, 8); c.quadraticCurveTo(5, 13, 9, 10); c.stroke();
    c.strokeStyle = 'rgba(226,238,240,.4)'; c.lineWidth = 1;
    [[-8,7,-34,2],[-8,9,-34,10],[8,7,34,2],[8,9,34,10]].forEach(([x1,y1,x2,y2]) => { c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); });
    c.fillStyle = '#2c4a52'; c.beginPath(); c.ellipse(0, 40, 34, 18, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    c.fillStyle = 'rgba(120,214,246,.14)'; c.fillRect(0, (t * 26) % S, S, 2);
  }

  function loop(now) { const dt=Math.min(.034,(now-state.last)/1000||0);state.last=now;update(dt);draw();drawMica();requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange',()=>{state.last=performance.now();if(!document.hidden)checkForUpdate();});
  updateDiagnostics();
  window.addEventListener('load', registerServiceWorker);
})();
