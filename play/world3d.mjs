export async function createWorld(canvas) {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc0d6c9, 35, 120);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 150);
  const ambient = new THREE.HemisphereLight(0xe8f4e9, 0x596a51, 2);
  scene.add(ambient);
  const light = new THREE.DirectionalLight(0xffe1a8, 2);
  light.position.set(12, 25, 10); scene.add(light);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 120), new THREE.MeshLambertMaterial({ color: 0x789679 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; scene.add(ground);
  const mountainMaterial = new THREE.MeshLambertMaterial({ color: 0x91a99a });
  for (let i = 0; i < 20; i++) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(10 + (i % 3) * 3, 14 + (i % 4) * 4, 5), mountainMaterial);
    peak.position.set(i * 25 - 180, 6, -42 - (i % 2) * 9); scene.add(peak);
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .4, 4, 6), new THREE.MeshLambertMaterial({ color: 0x705d48 }), 70);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(2.5, 7, 7), new THREE.MeshLambertMaterial({ color: 0x547c60 }), 70);
  const tree = new THREE.Object3D();
  for (let i = 0; i < 70; i++) {
    const x = (i % 35) * 12 - 180, z = i < 35 ? -12 - (i % 3) * 5 : 15 + (i % 3) * 5;
    tree.position.set(x, 2, z); tree.updateMatrix(); trunks.setMatrixAt(i, tree.matrix);
    tree.position.y = 6; tree.updateMatrix(); crowns.setMatrixAt(i, tree.matrix);
  }
  scene.add(trunks, crowns);
  const leafShape = new THREE.Shape(); leafShape.moveTo(-1, 0); leafShape.quadraticCurveTo(-.2, 1, 1, 0); leafShape.quadraticCurveTo(-.2, -1, -1, 0);
  const leaf = new THREE.Mesh(new THREE.ShapeGeometry(leafShape), new THREE.MeshLambertMaterial({color:0xdca75b, side:THREE.DoubleSide}));
  scene.add(leaf);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 8), new THREE.MeshBasicMaterial({color:0xffe4ab})); scene.add(sun);
  const windGeometry = new THREE.BufferGeometry();
  const particles = new Float32Array(120 * 3); windGeometry.setAttribute('position', new THREE.BufferAttribute(particles, 3));
  const wind = new THREE.Points(windGeometry, new THREE.PointsMaterial({color:0xeef4df, size:.12, transparent:true, opacity:.65})); scene.add(wind);
  const direction = new THREE.Vector3();
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); resize();
  return function render(state) {
    const worldX = (state.x * .035) % 300 - 150;
    const altitude = 1 + state.y * .035;
    const sway = Math.sin(state.elapsed * .65) * 1.8 + Math.sin(state.elapsed * .19) * 2;
    leaf.position.set(worldX, altitude, sway); leaf.rotation.set(Math.sin(state.elapsed * 1.7) * .3, .4, state.angle + Math.sin(state.elapsed * 2) * .18);
    const day = .5 + .5 * Math.sin(state.elapsed / 38 + 1.1);
    const sky = new THREE.Color(0x283b5b).lerp(new THREE.Color(0xc1dbd0), day);
    scene.background = sky; scene.fog.color.copy(sky); ambient.intensity = .35 + day * 1.6; light.intensity = .15 + day * 2;
    sun.position.set(worldX + 30, 12 + day * 32, -65);
    const target = new THREE.Vector3(worldX + 5, altitude - 1, sway);
    if (state.view === 'follow') camera.position.lerp(new THREE.Vector3(worldX - 9, altitude + 4, sway + 12), .035);
    else camera.position.lerp(new THREE.Vector3(worldX + .1, altitude + .5, sway + .1), .08);
    camera.lookAt(target); leaf.visible = state.view === 'follow';
    ground.position.x = worldX;
    for (let i = 0; i < 120; i++) { const j = i * 3; particles[j] = worldX + ((i * 13.37 + state.elapsed * state.wind * .035) % 35) - 17; particles[j+1] = (i * 7.3 % 18) + 1; particles[j+2] = (i * 11.1 % 24) - 12; }
    windGeometry.attributes.position.needsUpdate = true; wind.material.opacity = Math.min(.7, state.wind / 120);
    renderer.render(scene, camera);
  };
}
