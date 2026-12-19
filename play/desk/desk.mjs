const $ = selector => document.querySelector(selector);
const start = $('#start');
try {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const canvas = $('#world'), renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe7c79f);
  const camera = new THREE.PerspectiveCamera(48,1,.1,80); camera.position.set(0,8,13); camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xfff3d9,0x957b6b,2.4));
  const sun = new THREE.DirectionalLight(0xffdf9f,2); sun.position.set(-5,10,8);scene.add(sun);
  function box(x,y,z,w,h,d,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));m.position.set(x,y,z);scene.add(m);return m;}
  box(0,-.5,0,38,1,28,0xa97450);
  // Simple geometry keeps the bigger play space light enough for mobile devices.
  box(-13,.3,-8,5,.6,4,0x708d7c); box(-13,.65,-8,4.7,.1,3.7,0xf0e4c9);
  box(12,.25,8,5,.5,3,0xa56e5b); box(12,.55,8,4.8,.1,2.8,0xf4dfbb);
  for(let i=0;i<5;i++) box(-12,.2+i*.25,8,3,.2,2.2,0x779182);
  box(12,1,-10,2,2,2,0xd5a574); box(12,2.1,-10,2.2,.2,2.2,0xe5c69a);
  box(1,.1,-1,5,.22,4,0xe6d7b7); box(1,.23,-1,4.7,.04,3.7,0xfff5de);
  for(let i=0;i<7;i++) box(1,.26,-2.4+i*.43,4,.02,.025,0xc6c6b8);
  box(-5,.1,-2,3,.3,4,0x638d83);box(-5,.28,-2,2.8,.05,3.8,0xf4e4c4);
  const plane = new THREE.Group(); scene.add(plane);
  const wingShape=new THREE.Shape();wingShape.moveTo(-1,0);wingShape.lineTo(1,0);wingShape.lineTo(0,2);wingShape.closePath();
  const wing=new THREE.Mesh(new THREE.ShapeGeometry(wingShape),new THREE.MeshLambertMaterial({color:0xfff5de,side:THREE.DoubleSide}));wing.rotation.x=-Math.PI/2;plane.add(wing);plane.position.set(12,.35,-7);
  const pencil = new THREE.Group();scene.add(pencil);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,3.1,6),new THREE.MeshLambertMaterial({color:0xe4ae54}));barrel.rotation.z=Math.PI/2;pencil.add(barrel);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.22,.6,6),new THREE.MeshLambertMaterial({color:0x493d36}));tip.rotation.z=-Math.PI/2;tip.position.x=1.85;pencil.add(tip); pencil.position.set(-2,.5,2);
  // A larger desk gives each stop its own visual landmark.
  box(-8,.3,-4,2,.6,2,0x9c6b59); box(-8,.65,-4,1.8,.1,1.8,0xffe5ba);
  box(0,.2,4,2,.4,1,0xc57b65); box(0,.45,4,1.8,.08,.8,0xf2d8ac);
  for(let i=0;i<4;i++) box(7,.2+i*.2,-3,2.5,.18,2,0x678d80+i*0x080505);
  box(6,.5,3,1.5,1,1.5,0xe4ad8b); box(6,1.05,3,1.1,.1,1.1,0xffe4be);
  const caption=$('#caption'),overlay=$('#overlay'); let running=false,paused=false,finished=false,left=false,right=false,up=false,down=false,x=-2,z=2,elapsed=0,last=0,planeLaunched=false;
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);resize();
  function reset(){running=true;paused=false;finished=false;elapsed=0;x=-2;z=2;planeLaunched=false;caption.textContent='Explore the desk in any direction. The paper plane is beyond the books.';plane.position.set(12,.35,-7);plane.rotation.set(0,0,0);$('#intro').hidden=true;$('#hud').hidden=false;overlay.hidden=true;$('#resume').hidden=false;$('#replay').hidden=true;}
  function pause(){paused=true;left=false;right=false;up=false;down=false;overlay.hidden=false;$('#title').textContent='A tiny break.';$('#message').textContent='The desk can wait.';$('#resume').hidden=false;$('#replay').hidden=true;}
  function tick(time){const dt=Math.min((time-(last||time))/1000,.05);last=time;if(running&&!paused&&!document.hidden){elapsed+=dt;const dx=Number(right)-Number(left), dz=Number(down)-Number(up);const length=Math.hypot(dx,dz)||1;
    x=THREE.MathUtils.clamp(x+dx/length*dt*3.5,-16,16);z=THREE.MathUtils.clamp(z+dz/length*dt*3.5,-11,11);
    pencil.position.set(x,.5,z);pencil.rotation.x+=dz*dt*4;pencil.rotation.z-=dx*dt*3;
    camera.position.lerp(new THREE.Vector3(x,10,z+13),.035);camera.lookAt(x,0,z-1);
    if(!planeLaunched&&Math.hypot(x-12,z+7)<2){planeLaunched=true;caption.textContent='The paper plane catches a little lift!';}
    if(planeLaunched){plane.position.y+=dt*1.5;plane.position.x+=dt*1.8;plane.rotation.z+=dt*.5;if(plane.position.y>4){finished=true;running=false;overlay.hidden=false;$('#title').textContent='A perfect flight.';$('#message').textContent='The notes can wait another minute.';$('#resume').hidden=true;$('#replay').hidden=false;}}
    
  }renderer.render(scene,camera);requestAnimationFrame(tick);}
  start.addEventListener('click',reset);$('#replay').addEventListener('click',reset);$('#pause').addEventListener('click',pause);$('#resume').addEventListener('click',()=>{paused=false;overlay.hidden=true;});
  function setDirection(side,value){if(side==='left')left=value;if(side==='right')right=value;if(side==='up')up=value;if(side==='down')down=value;}
  for(const side of ['left','right','up','down']){const b=$('#'+side);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setDirection(side,true);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>setDirection(side,false));}
  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  window.addEventListener('keydown',e=>{if(!running||paused||!keys[e.key])return;e.preventDefault();setDirection(keys[e.key],true);});window.addEventListener('keyup',e=>{if(keys[e.key])setDirection(keys[e.key],false);});window.addEventListener('blur',()=>{left=right=up=down=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused&&!finished)pause();});
  $('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#experience').requestFullscreen();}catch{caption.textContent='Fullscreen is unavailable in this browser.';}});
  $('#load').textContent='';start.disabled=false;requestAnimationFrame(tick);
}catch(error){console.error(error);$('#load').textContent='The desk could not load. Check your connection and WebGL support, then refresh.';}

