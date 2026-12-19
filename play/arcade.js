const cards = document.querySelector('#game-cards');
const panel = document.querySelector('#game-panel');
const gameTitle = document.querySelector('#game-title');
const gameProgress = document.querySelector('#game-progress');
const gamePrompt = document.querySelector('#game-prompt');
const gameOptions = document.querySelector('#game-options');
const feedback = document.querySelector('#game-feedback');
const next = document.querySelector('#game-next');
let activeGame;
let level = 0;

function renderLevel() {
  const current = activeGame.levels[level];
  gameTitle.textContent = current.title;
  gameProgress.textContent = `${activeGame.name} · Level ${level + 1} of ${activeGame.levels.length}`;
  gamePrompt.textContent = current.prompt;
  feedback.textContent = '';
  next.hidden = true;
  gameOptions.replaceChildren();
  current.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = option;
    button.addEventListener('click', () => {
      feedback.textContent = index === current.answer ? `Good choice. ${current.hint}` : `Try again. ${current.hint}`;
      if (index === current.answer) {
        gameOptions.querySelectorAll('button').forEach(item => { item.disabled = true; });
        next.textContent = level === activeGame.levels.length - 1 ? 'Finish journey →' : 'Next level →';
        next.hidden = false;
        next.focus();
      }
    });
    gameOptions.append(button);
  });
}
function startGame(game) {
  activeGame = game;
  level = 0;
  panel.hidden = false;
  renderLevel();
  panel.scrollIntoView({behavior: 'smooth', block: 'start'});
  gameTitle.focus({preventScroll: true});
}
next.addEventListener('click', () => {
  level += 1;
  if (level < activeGame.levels.length) { renderLevel(); gameTitle.focus(); return; }
  gameProgress.textContent = `${activeGame.name} · Journey complete`;
  gameTitle.textContent = 'Journey complete';
  gamePrompt.textContent = `You completed all ${activeGame.levels.length} levels of ${activeGame.name}. Choose another perspective or play again.`;
  feedback.textContent = '';
  gameOptions.replaceChildren();
  const replay = document.createElement('button');
  replay.className = 'choice';
  replay.textContent = 'Play again ↺';
  replay.addEventListener('click', () => startGame(activeGame));
  gameOptions.append(replay);
  next.hidden = true;
  gameTitle.focus();
});
games.forEach(game => {
  const card = document.createElement('article');
  card.className = 'game-card';
  const icon = document.createElement('span'); icon.className = 'game-icon'; icon.textContent = game.icon; icon.setAttribute('aria-hidden', 'true');
  const place = document.createElement('p'); place.className = 'eyebrow'; place.textContent = game.place;
  const name = document.createElement('h3'); name.textContent = game.name;
  const goal = document.createElement('p'); goal.textContent = game.goal;
  const button = document.createElement('button'); button.className = 'game-link'; button.textContent = 'Play 3 levels →'; button.addEventListener('click', () => startGame(game));
  card.append(icon, place, name, goal, button); cards.append(card);
});
