const scenes = {
  branch: { title: 'On the branch', label: 'THE WIND IS PICKING UP', text: 'You have been holding onto this branch for a long time. Below, a neighbourhood is waking up. The air begins to move.', choices: [['Let go', 'air']] },
  air: { title: 'A little lift', label: 'LOOK FOR THE GUST', text: 'You drift past a washing line. A loose thread lifts before the gust reaches you. How will you meet the wind?', choices: [['Turn broadside to the wind', 'roof'], ['Turn edge-on and slip below', 'courtyard']] },
  roof: { title: 'Above the rooftops', label: 'A WIDER VIEW', text: 'The gust catches your wide side and lifts you above the roof. Water tanks and terraces stretch into the distance. A warm breeze starts to soften.', choices: [['Settle on the terrace', 'terrace'], ['Follow the breeze onward', 'garden']] },
  courtyard: { title: 'Into the courtyard', label: 'CLOSER TO THE GROUND', text: 'You slip beneath the line. The air is quieter here. A bicycle rests beside a pot of marigolds, and someone has left a window open.', choices: [['Rest by the marigolds', 'garden'], ['Drift through the window', 'window']] },
  terrace: { title: 'A rooftop landing', label: 'YOUR JOURNEY ENDS HERE', text: 'You settle beside a row of sun-warmed pots. From here, the whole neighbourhood feels like a patchwork. For now, you are still.', choices: [['Try another path', 'branch']] },
  garden: { title: 'Among the flowers', label: 'YOUR JOURNEY ENDS HERE', text: 'You settle in the shade of a marigold. A little ant crosses your path. The world keeps moving, even when you are still.', choices: [['Try another path', 'branch']] },
  window: { title: 'A room with a view', label: 'YOUR JOURNEY ENDS HERE', text: 'You land on a windowsill beside an open book. Outside, the thread on the washing line begins to dance again.', choices: [['Try another path', 'branch']] },
};
const title = document.querySelector('#scene-title');
const label = document.querySelector('#scene-label');
const text = document.querySelector('#scene-text');
const choices = document.querySelector('#choices');
const illustration = document.querySelector('#scene');
function showScene(name) {
  const scene = scenes[name];
  if (!scene) return;
  title.textContent = scene.title;
  label.textContent = scene.label;
  text.textContent = scene.text;
  illustration.dataset.scene = name;
  choices.replaceChildren();
  scene.choices.forEach(([caption, destination]) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = caption + ' →';
    button.addEventListener('click', () => showScene(destination));
    choices.append(button);
  });
  try { localStorage.setItem('papershapers-play-scene', name); } catch { /* The story remains playable without storage. */ }
}
document.querySelector('#restart').addEventListener('click', () => showScene('branch'));
let initial = 'branch';
try { initial = localStorage.getItem('papershapers-play-scene') || initial; } catch { /* Storage is optional. */ }
showScene(scenes[initial] ? initial : 'branch');
