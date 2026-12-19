const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const gameModule = { exports: {} };
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, 'games.js'), 'utf8'), { module: gameModule });
const games = gameModule.exports;
class Element {
  constructor() { this.children = []; this.hidden = false; this.textContent = ''; this.handlers = {}; }
  append(...items) { this.children.push(...items); }
  replaceChildren() { this.children = []; }
  setAttribute() {}
  addEventListener(type, handler) { this.handlers[type] = handler; }
  click() { if (!this.disabled) this.handlers.click?.(); }
  querySelectorAll() { return this.children; }
  scrollIntoView() {}
  focus() {}
}
const ids = Object.fromEntries(['#game-cards','#game-panel','#game-title','#game-progress','#game-prompt','#game-options','#game-feedback','#game-next'].map(id => [id, new Element()]));
const document = { querySelector: id => ids[id], createElement: () => new Element() };
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, 'arcade.js'), 'utf8'), { document, games });
assert.equal(games.length, 6);
assert.equal(ids['#game-cards'].children.length, games.length);
for (const [index, game] of games.entries()) {
  assert.equal(game.levels.length, 3);
  ids['#game-cards'].children[index].children.at(-1).click();
  for (const item of game.levels) {
    assert.equal(ids['#game-title'].textContent, item.title);
    const options = ids['#game-options'].children;
    options[1 - item.answer].click();
    assert.match(ids['#game-feedback'].textContent, /Try again/);
    assert.equal(ids['#game-next'].hidden, true);
    options[item.answer].click();
    assert.match(ids['#game-feedback'].textContent, /Good choice/);
    assert.equal(ids['#game-next'].hidden, false);
    ids['#game-next'].click();
  }
  assert.equal(ids['#game-title'].textContent, 'Journey complete');
  ids['#game-options'].children[0].click();
  assert.equal(ids['#game-title'].textContent, game.levels[0].title);
}
console.log('All six journeys passed wrong-answer, retry, progression, completion and replay checks.');


