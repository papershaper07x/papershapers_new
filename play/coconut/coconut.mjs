const $ = selector => document.querySelector(selector);
const start = $('#start'), caption = $('#caption'), overlay = $('#overlay');
try {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const canvas = $('#world');
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9d8d5); scene.fog = new THREE.Fog(0xa9d8d5, 48, 110);
  const camera = new THREE.PerspectiveCamera(50,1,.1,140);
  scene.add(new THREE.HemisphereLight(0xfff8de,0x7a9990,2));
  const sun = new THREE.DirectionalLight(0xffedc4,2); sun.position.set(-15,25,12); scene.add(sun);
  const materials = new Map();
  function material(color){if(!materials.has(color)) materials.set(color,new THREE.MeshLambertMaterial({color}));return materials.get(color);}
  function box(x,y,z,w,h,d,color){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));mesh.position.set(x,y,z);scene.add(mesh);return mesh;}
  function ball(x,y,z,r,color,scale=[1,1,1]){const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),material(color));mesh.position.set(x,y,z);mesh.scale.set(...scale);scene.add(mesh);return mesh;}
  box(-10,-.65,0,32,1.2,36,0xe8c68b); // shoreline ends at x=6
  const sea=box(27,-.8,0,44,.8,60,0x64aaa9);
  ball(39,-.8,0,8,0xe4c48a,[1,.18,1]);
  // Palms, rocks and beach grass make landmarks without textures or heavy assets.
  function palm(x,z,scale=1){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.32*scale,.6*scale,7*scale,7),material(0x9c7153));trunk.position.set(x,3.5*scale,z);trunk.rotation.z=-.12;scene.add(trunk);
    for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(1.1*scale,5*scale,4),material(i%2?0x63895f:0x779a68));leaf.position.set(x+Math.cos(i*Math.PI*2/7)*2*scale,7.2*scale,z+Math.sin(i*Math.PI*2/7)*2*scale);leaf.rotation.set(Math.sin(i*Math.PI*2/7)*1.1,0,-Math.cos(i*Math.PI*2/7)*1.1);scene.add(leaf);}
  }
  palm(-14,0);palm(-20,-9,.8);palm(40,0,.8);
  for(const [x,z,r] of [[-7,-7,.9],[-2,8,1.2],[2,-11,.7],[-18,8,1]]) ball(x,.1,z,r,0xb8a789,[1,.55,.8]);
  for(let i=0;i<18;i++){const x=-23+(i*7)%28,z=-14+(i*11)%28;box(x,.3,z,.08,.6,.08,0x8b9d69);}
  const coconut=ball(-14,7.4,0,.7,0x81543a,[1,1.1,1]);
  let running=false,paused=false,finished=false,left=false,right=false,up=false,down=false,x=-14,z=0,y=7.4,elapsed=0,last=0,atSea=false;
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);resize();
  function clearInput(){left=right=up=down=false;}
  function reset(){x=-14;z=0;y=7.4;elapsed=0;atSea=false;running=true;paused=false;finished=false;clearInput();coconut.position.set(x,y,z);coconut.rotation.set(0,0,0);caption.textContent='The palm sways. Down you go!';$('#intro').hidden=true;$('#hud').hidden=false;overlay.hidden=true;$('#resume').hidden=false;$('#replay').hidden=true;}
  function pause(){paused=true;clearInput();overlay.hidden=false;$('#title').textContent='The tide can wait.';$('#message').textContent='Your journey is paused.';$('#resume').hidden=false;$('#replay').hidden=true;}
  function finish(){running=false;finished=true;clearInput();overlay.hidden=false;$('#title').textContent='Land, at last.';$('#message').textContent='From one palm to another. Your little ocean crossing is complete.';$('#resume').hidden=true;$('#replay').hidden=false;}
  function tick(time){const dt=Math.min((time-(last||time))/1000,.05);last=time;
    if(running&&!paused&&!document.hidden){elapsed+=dt;
      if(y>.72 && !atSea){y=Math.max(.72,y-dt*(2+elapsed*4));coconut.rotation.z+=dt*2;if(y===.72)caption.textContent='You landed on the sand. Explore the beach, then roll right toward the water.';}
      else {const dx=Number(right)-Number(left),dz=Number(down)-Number(up),length=Math.hypot(dx,dz)||1; x=THREE.MathUtils.clamp(x+dx/length*dt*(atSea?3:4),-24,46);z=THREE.MathUtils.clamp(z+dz/length*dt*3,-16,16);
        if(x>6&&!atSea){atSea=true;caption.textContent='The tide lifts you. Steer right across the water toward the island.';}
        if(x<=6&&atSea){atSea=false;caption.textContent='Back on the beach. The island is across the water to the right.';}
        y=atSea?.25+Math.sin(elapsed*2)*.12:.72;coconut.rotation.z-=dx*dt*3;coconut.rotation.x+=dz*dt*3;
        if(x>34&&Math.abs(z)<6)finish();
      }
      coconut.position.set(x,y,z);sea.position.y=-.8+Math.sin(elapsed*1.2)*.08;
    }
    camera.position.lerp(new THREE.Vector3(x-9,8,z+12),.045);camera.lookAt(x+5,1,z);renderer.render(scene,camera);requestAnimationFrame(tick);
  }
  function setDirection(side,value){if(side==='left')left=value;if(side==='right')right=value;if(side==='up')up=value;if(side==='down')down=value;}
  for(const side of ['left','right','up','down']){const b=$('#'+side);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setDirection(side,true);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>setDirection(side,false));}
  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  window.addEventListener('keydown',e=>{if(!running||paused||!keys[e.key])return;e.preventDefault();setDirection(keys[e.key],true);});window.addEventListener('keyup',e=>{if(keys[e.key])setDirection(keys[e.key],false);});window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused&&!finished)pause();});
  start.addEventListener('click',reset);$('#replay').addEventListener('click',reset);$('#pause').addEventListener('click',pause);$('#resume').addEventListener('click',()=>{paused=false;overlay.hidden=true;});
  $('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#experience').requestFullscreen();}catch{caption.textContent='Fullscreen is unavailable in this browser.';}});
  camera.position.set(-23,8,12);camera.lookAt(-9,1,0);$('#load').textContent='';start.disabled=false;requestAnimationFrame(tick);
}catch(error){console.error(error);$('#load').textContent='The shore could not load. Check your connection and WebGL support, then refresh.';}
