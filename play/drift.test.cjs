const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handlers = {};
class Element {
  constructor() { this.handlers = {}; this.hidden = false; this.clientWidth = 1000; this.clientHeight = 650; this.textContent = ''; }
  addEventListener(type, fn) { this.handlers[type] = fn; }
  getContext() { return context; }
  setPointerCapture() {}
  requestFullscreen() { return Promise.resolve(); }
}
const context = new Proxy({}, { get: (_, key) => key === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {} , set: () => true });
const names = ['world','intro','hud','paused','wind-status','location','camera','pause','status','start','resume','fullscreen','experience','left','right'];
const elements = Object.fromEntries(names.map(name => [name, new Element()]));
const document = { hidden: false, querySelector: selector => elements[selector.slice(1)], addEventListener(type, fn) { handlers[type] = fn; } };
const window = { addEventListener(type, fn) { handlers[type] = fn; } };
let frame;
const source = fs.readFileSync(__dirname + '/game.js', 'utf8').replace('  function resize() {', '  globalThis.testState = state; globalThis.testUpdate = update;\n  function resize() {');
const sandbox = { document, window, matchMedia: () => ({matches:false}), devicePixelRatio:1, requestAnimationFrame: fn => { frame = fn; }, Math, console };
vm.runInNewContext(source, sandbox);
elements.start.handlers.click();
assert.equal(sandbox.testState.started, true);
assert.equal(elements.hud.hidden, false);
handlers.keydown({key:'ArrowRight', code:'ArrowRight', preventDefault(){}, target:{tagName:'BODY'}});
sandbox.testUpdate(.1);
assert(sandbox.testState.angle > 0);
handlers.keyup({key:'ArrowRight'});
assert.equal(sandbox.testState.right, false);
elements.camera.handlers.click(); assert.equal(sandbox.testState.view, 'leaf');
elements.camera.handlers.click(); assert.equal(sandbox.testState.view, 'follow');
elements.pause.handlers.click(); assert.equal(sandbox.testState.paused, true);
elements.resume.handlers.click(); assert.equal(sandbox.testState.paused, false);
sandbox.testState.y = 10; sandbox.testState.vy = 0; sandbox.testState.wind = 0; sandbox.testState.targetWind = 0; sandbox.testState.nextWind = 999;
for (let i=0; i<100; i++) sandbox.testUpdate(.05);
assert.equal(sandbox.testState.y, 0);
sandbox.testState.elapsed = 59.99; sandbox.testUpdate(.05); assert.equal(sandbox.testState.place, 1);
document.hidden = true; handlers.visibilitychange(); assert.equal(sandbox.testState.paused, true);
frame(1000);
console.log('Leaf start, tilt, camera, pause, calm landing, location change and background pause passed.');
