const $ = selector => document.querySelector(selector);
const canvas = $('#room');
const start = $('#start');
const status = $('#load-status');
const caption = $('#caption');
const hud = $('#hud');
const intro = $('#intro');
const overlay = $('#overlay');
const resume = $('#resume');
const replay = $('#replay');
let left = false, right = false, playing = false, paused = false, elapsed = 0, last = 0, angle = 0, variation = Math.random() < .5;
start.disabled = true;

try {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2220);
  scene.fog = new THREE.Fog(0x1b2220, 7, 30);
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 40);
  camera.position.set(0, 3.8, 8.7);
  const ambient = new THREE.HemisphereLight(0x9ba99c, 0x332721, .65); scene.add(ambient);
  const lamp = new THREE.PointLight(0xffbd77, 35, 18); lamp.position.set(-3.5, 2.8, -3); scene.add(lamp);
  const moon = new THREE.DirectionalLight(0x889eb2, .35); moon.position.set(5, 7, -3); scene.add(moon);
  const materials = {};
  function material(color) { return materials[color] ||= new THREE.MeshLambertMaterial({color}); }
  function box(x,y,z,w,h,d,color) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color)); mesh.position.set(x,y,z); scene.add(mesh); return mesh; }
  box(0,-.15,0,18,.3,20,0x594b3c); box(0,5,-9,18,10,.3,0x5a6258);
  box(-9,5,0,.3,10,20,0x474d44); box(9,5,0,.3,10,20,0x474d44); box(0,10,0,18,.3,20,0x333936);
  // Details across the room reward looking around during the longer story.
  box(-8,2,-4,.3,4,3,0x594537); for(let i=0;i<4;i++) box(-7.7,1+i*.7,-4,.4,.12,2.8,0x927454);
  box(7,2,-5,2.4,4,.4,0x6d5843); box(7,4.4,-5,2.7,.2,.7,0x42362d);
  box(-1,.08,-1,5,.12,3,0x746452); box(0,5,-8.6,2,1.5,.1,0x786a55);
  box(4,3,-8.7,3.4,6,.25,0x2f2722); box(4,3,-8.5,2.9,5.6,.15,0x45362b);
  const door = box(4,3,-8.25,2.6,5.4,.12,0x544436);
  box(5,3,-8.1,.13,.13,.13,0xc09b61);
  box(-5,5,-8.7,4,4,.2,0x272d2b); box(-5,5,-8.55,3.5,3.5,.1,0x778a88);
  box(-5,5,-8.42,.12,3.6,.1,0x352d25); box(-5,5,-8.41,3.5,.12,.1,0x352d25);
  box(-3.5,1,-3,3,.2,1.5,0x4c3428); for(const x of [-4.7,-2.3]) for(const z of [-3.5,-2.5]) box(x,.5,z,.15,1,.15,0x443026);
  box(-3.5,1.8,-3,.15,1.5,.15,0x8c704a); const shade=box(-3.5,2.65,-3,1,.5,1,0xb89a6b);
  const chair = new THREE.Group(); scene.add(chair);
  function chairPart(x,y,z,w,h,d) { const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(0x4a3328));mesh.position.set(x,y,z);chair.add(mesh); }
  chairPart(0,1,0,1.4,.2,1.3); chairPart(0,2,-.55,1.4,2,.18); for (const x of [-.55,.55]) for (const z of [-.45,.45]) chairPart(x,.5,z,.15,1,.15);
  chair.position.set(1,0,-4);
  const figure = new THREE.Group(); scene.add(figure);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.38,1.5,4,8),material(0x202322)); body.position.y=1.6; figure.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),material(0x292b28)); head.position.y=2.8; figure.add(head); figure.visible=false;
  function resize(){ const w=canvas.clientWidth,h=canvas.clientHeight; renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix(); }
  window.addEventListener('resize',resize); resize();
  const beats = [
    [0,'The room is quiet. The chair faces the window. Look around: the shelves are still full.'],
    [15,'A faint light crosses the floor. The room has not been opened in a long time.'],
    [30,'The door is moving. Someone is here.'],
    [45,'A visitor pauses in the doorway, looking toward the empty chair.'],
    [62,'The light falters. Something has changed.'],
    [80,'The visitor looks toward you. What do they remember?'],
    [100,'The door closes. You are alone again.'],
  ];
  function showEnding(){ playing=false; overlay.hidden=false; $('#overlay-title').textContent='The room is quiet again.'; $('#overlay-text').textContent='The photograph remembers. What did you notice?'; resume.hidden=true; replay.hidden=false; }
  function tick(time){
    const dt=Math.min((time-(last||time))/1000,.05);last=time;
    if(playing&&!paused&&!document.hidden){
      elapsed+=dt; const direction=Number(right)-Number(left); angle=THREE.MathUtils.clamp(angle+direction*dt*.5,-.55,.55);
      let line=beats[0][1]; for(const [at,text] of beats) if(elapsed>=at) line=text; caption.textContent=line;
      door.rotation.y=elapsed>30&&elapsed<100 ? -.5 : 0;
      figure.visible=elapsed>45&&elapsed<100;
      figure.position.set(variation ? 3.7 : 2.6,0,-7.5);
      if(elapsed>62) { chair.position.x=variation ? -0.3 : 2; chair.rotation.y=variation ? -.6 : .5; }
      const flicker=elapsed>62&&elapsed<64 ? .2+Math.abs(Math.sin(elapsed*22))*.5 : 1;
      lamp.intensity=35*flicker; shade.material=material(flicker<.5?0x665a4c:0xb89a6b);
      if(elapsed>=120) showEnding();
    }
    camera.lookAt(Math.sin(angle)*9,2.6,-8);renderer.render(scene,camera); requestAnimationFrame(tick);
  }
  function begin(){ elapsed=0;angle=0;chair.position.x=1;chair.rotation.y=0;variation=Math.random()<.5;playing=true;paused=false;intro.hidden=true;overlay.hidden=true;hud.hidden=false;resume.hidden=false;replay.hidden=true; }
  function setPause(value){paused=value;left=false;right=false;overlay.hidden=!value;$('#overlay-title').textContent='The room waits.';$('#overlay-text').textContent='Your story is paused.';resume.hidden=false;replay.hidden=true;}
  start.addEventListener('click',begin); replay.addEventListener('click',begin); $('#pause').addEventListener('click',()=>setPause(true));resume.addEventListener('click',()=>setPause(false));
  function bind(id,key){const button=$(id);button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);if(key==='left')left=true;else right=true;});['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,()=>{if(key==='left')left=false;else right=false;}));}
  bind('#left','left');bind('#right','right');
  window.addEventListener('keydown',event=>{if(!playing||paused)return;if(event.key==='ArrowLeft'){event.preventDefault();left=true;}if(event.key==='ArrowRight'){event.preventDefault();right=true;}});
  window.addEventListener('keyup',event=>{if(event.key==='ArrowLeft')left=false;if(event.key==='ArrowRight')right=false;});
  window.addEventListener('blur',()=>{left=false;right=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)setPause(true);});
  $('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#experience').requestFullscreen();}catch{caption.textContent='Fullscreen is unavailable on this browser.';}});
  status.textContent='';start.disabled=false;requestAnimationFrame(tick);
} catch (error) {
  console.error('The room could not load:',error);
  status.textContent='The room could not load. Check your connection and WebGL support, then refresh.';
}
