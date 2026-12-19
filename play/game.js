(() => {
  const canvas = document.querySelector('#world');
  const ctx = canvas.getContext('2d');
  const intro = document.querySelector('#intro');
  const hud = document.querySelector('#hud');
  const pausedOverlay = document.querySelector('#paused');
  const status = document.querySelector('#wind-status');
  const locationLabel = document.querySelector('#location');
  const cameraButton = document.querySelector('#camera');
  const pauseButton = document.querySelector('#pause');
  const notice = document.querySelector('#status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const locations = [
    { name: 'THE MEADOW', sky: '#b9d5c8', far: '#91b09b', near: '#729878', ground: '#4e755b', sun: '#f5dfae' },
    { name: 'THE HILLS', sky: '#becfd1', far: '#95aba1', near: '#718f7c', ground: '#536f5c', sun: '#f3d8a2' },
    { name: 'THE COAST', sky: '#b5d2d0', far: '#8db4ad', near: '#76a3a0', ground: '#d2bf96', sun: '#f3dfb4' },
  ];
  const state = { started: false, paused: false, view: 'follow', left: false, right: false, x: 0, y: 180, vx: 0, vy: 0, angle: 0, wind: 0, targetWind: 0, phase: 0, nextWind: 0, elapsed: 0, place: 0, last: 0, cameraX: 0 };
  let width = 0, height = 0, scale = 1;
  let render3d = null;
  import('./world3d.mjs').then(({ createWorld }) => createWorld(document.querySelector('#three-world'))).then(draw => { render3d = draw; canvas.hidden = true; document.querySelector('#three-world').hidden = false; window.dispatchEvent(new Event('resize')); }).catch(error => { console.error('3D scene failed:', error); notice.textContent = '3D unavailable: ' + error.message; });
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.min(width / 1000, height / 650);
  }
  function hill(color, base, amplitude, frequency, drift) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, height);
    for (let x = 0; x <= width + 12; x += 12) {
      const wx = x + state.cameraX * drift;
      const y = height * base + Math.sin(wx * frequency) * amplitude + Math.sin(wx * frequency * 0.37) * amplitude * 0.6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height); ctx.closePath(); ctx.fill();
  }
  function drawLeaf(x, y, size, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = '#d9a958'; ctx.beginPath(); ctx.moveTo(-size, 0); ctx.quadraticCurveTo(-size * .3, -size * .85, size, 0); ctx.quadraticCurveTo(-size * .3, size * .85, -size, 0); ctx.fill();
    ctx.strokeStyle = '#795c39'; ctx.lineWidth = Math.max(1, size * .035); ctx.beginPath(); ctx.moveTo(-size * 1.15, 0); ctx.lineTo(size * .82, 0); ctx.stroke(); ctx.restore();
  }
  function render() {
    const palette = locations[state.place];
    const gradient = ctx.createLinearGradient(0, 0, 0, height); gradient.addColorStop(0, palette.sky); gradient.addColorStop(1, '#e5e5c8'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = palette.sun; ctx.beginPath(); ctx.arc(width * .78, height * .2, Math.min(width, height) * .065, 0, Math.PI * 2); ctx.fill();
    hill(palette.far, .59, 28, .0025, .15); hill(palette.near, .72, 35, .004, .35); hill(palette.ground, .9, 14, .006, .7);
    const leafX = width * (state.view === 'follow' ? .55 : .5);
    const leafY = Math.max(height * .16, Math.min(height * .87, height * .87 - state.y * scale));
    if (state.view === 'follow') drawLeaf(leafX, leafY, Math.max(17, 38 * scale), state.angle);
    else {
      ctx.fillStyle = '#313f3430'; ctx.fillRect(0, height * .9, width, height * .1);
      drawLeaf(width * .5, height * .94, Math.max(35, 90 * scale), state.angle * .5);
    }
  }
  function update(dt) {
    state.elapsed += dt; state.nextWind -= dt;
    if (state.nextWind <= 0) {
      state.phase = (state.phase + 1) % 4;
      state.targetWind = state.phase === 0 ? 0 : 35 + Math.random() * 75;
      state.nextWind = state.phase === 0 ? 3 + Math.random() * 4 : 5 + Math.random() * 7;
    }
    state.wind += (state.targetWind - state.wind) * Math.min(1, dt * .35);
    const tilt = Number(state.right) - Number(state.left);
    state.angle += (tilt * .75 - state.angle) * Math.min(1, dt * 3);
    state.vx += (state.wind * (1 + tilt * .3) - state.vx) * Math.min(1, dt * .45);
    const lift = Math.max(0, state.wind - 32) * (.65 + tilt * .12);
    state.vy += (lift - 22 - state.vy * .8) * dt;
    state.y = Math.max(0, Math.min(420, state.y + state.vy * dt));
    if (state.y === 0 && state.vy < 0) state.vy = 0;
    state.x += state.vx * dt; state.cameraX += (state.x - state.cameraX) * Math.min(1, dt * 2);
    state.place = Math.floor(state.elapsed / 60) % locations.length;
    locationLabel.textContent = locations[state.place].name;
    status.textContent = state.wind < 8 ? (state.y < 2 ? 'Resting. Waiting for a breeze.' : 'The air is still') : state.wind > 70 ? 'A stronger gust is passing' : 'A breeze is passing';
  }
  function frame(time) {
    const dt = Math.min((time - (state.last || time)) / 1000, .05); state.last = time;
    if (state.started && !state.paused && !document.hidden) update(dt);
    if (render3d) render3d(state); else render(); requestAnimationFrame(frame);
  }
  function setPaused(value) { state.paused = value; state.left = false; state.right = false; pausedOverlay.hidden = !value; pauseButton.textContent = value ? 'Resume' : 'Pause'; }
  document.querySelector('#start').addEventListener('click', () => { state.started = true; state.targetWind = 55; state.nextWind = 6; intro.hidden = true; hud.hidden = false; });
  pauseButton.addEventListener('click', () => setPaused(!state.paused));
  document.querySelector('#resume').addEventListener('click', () => setPaused(false));
  cameraButton.addEventListener('click', () => { state.view = state.view === 'follow' ? 'leaf' : 'follow'; cameraButton.textContent = state.view === 'follow' ? 'Leaf view' : 'Follow view'; });
  document.querySelector('#fullscreen').addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.querySelector('#experience').requestFullscreen(); } catch { notice.textContent = 'Fullscreen is unavailable in this browser.'; } });
  function bindTilt(id, key) { const button = document.querySelector(id); button.addEventListener('pointerdown', event => { event.preventDefault(); state[key] = true; button.setPointerCapture(event.pointerId); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, () => { state[key] = false; })); }
  bindTilt('#left', 'left'); bindTilt('#right', 'right');
  window.addEventListener('keydown', event => { if (!state.started) return; if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); state[event.key === 'ArrowLeft' ? 'left' : 'right'] = true; } if (event.code === 'Space' && !event.repeat && event.target.tagName !== 'BUTTON') { event.preventDefault(); setPaused(!state.paused); } });
  window.addEventListener('keyup', event => { if (event.key === 'ArrowLeft') state.left = false; if (event.key === 'ArrowRight') state.right = false; });
  window.addEventListener('blur', () => { state.left = false; state.right = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.started && !state.paused) setPaused(true); });
  window.addEventListener('resize', resize); resize(); if (reducedMotion) notice.textContent = 'Reduced motion is enabled. Pause whenever you like.'; requestAnimationFrame(frame);
})();
