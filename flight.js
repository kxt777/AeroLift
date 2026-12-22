function describeMission(stage,active,steps,reduced) {
  const missions = [
    ['Seawalls', 'Coastal survey firms', 'Seawalls protect coastal communities. We want crews to spot damage along every joint without returning to fill gaps in the images.'],
    ['Bridges', 'Bridge inspection teams', 'Bridge engineers need a clear view of each span to plan repairs. We’ll compare image coverage with a multirotor on the same route.'],
    ['Offshore wind', 'Wind farm operators  ·  Future use', 'Could crews use AeroLift to check wind turbine towers from a distance? This potential use in clean energy maintenance still needs offshore trials.']
  ];
  steps.forEach((b,i) => b.setAttribute('aria-pressed',i===active));
  const copy=stage.querySelector('.flight-copy');
  const [title,buyer,need]=missions[active];
  copy.querySelector('h2').textContent=title;
  copy.querySelector('.buyer').textContent=buyer;
  copy.querySelector('.narration').textContent=need;
  for(const item of copy.querySelectorAll('[data-fact]')) item.hidden=Number(item.dataset.fact)!==active;
  if (!reduced) copy.animate([{opacity:.2,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:360});
}


// Keep the same case studies navigable if this device cannot render WebGL.
function showFlightStills() {
  const stage=document.getElementById('flight');
  if(stage.classList.contains('stills')) return;
  stage.classList.add('stills');
  const viewport=stage.querySelector('.model-viewport');
  const steps=[...stage.querySelectorAll('[data-time]')];
  stage.querySelector('.mission-tag').textContent='Applications · Concept stills';
  stage.querySelector('.model-status').textContent='';
  function set(i){
    describeMission(stage,i,steps,true);
    viewport.style.backgroundImage='url("assets/mission-'+i+'.jpg")';
    viewport.setAttribute('aria-label',steps[i].textContent+' concept rendering');
  }
  steps.forEach((b,i)=>{b.disabled=false;b.onclick=()=>set(i)});
  set(0);
}
function mountFlight(scene, renderer, rig, stage, reduced) {
  const { aircraft, rotorsL, rotorsR, pulleys, props, rotorY, tipX } = rig;
  const viewport = stage.querySelector('.model-viewport');
  const camera = new THREE.PerspectiveCamera(40, 1, .08, 140);
  const toggle = stage.querySelector('.flight-play'), slider = stage.querySelector('.flight-progress');
  const steps = [...stage.querySelectorAll('[data-time]')];
  const camButtons = [...stage.querySelectorAll('[data-cam]')];
  let camMode = 'chase', camInit = false, camGlideUntil = 0;
  const curCamPos = new THREE.Vector3(), curCamLook = new THREE.Vector3();
  const targetCamPos = new THREE.Vector3(), targetCamLook = new THREE.Vector3();
  const wingOffset = new THREE.Vector3(), wingLookOff = new THREE.Vector3();
  renderer.domElement.style.touchAction = 'pan-y';
  renderer.domElement.setAttribute('aria-label','Illustrated seawall, bridge and offshore wind inspections');
  const smooth=THREE.MathUtils.smoothstep,V=THREE.Vector3;
  aircraft.scale.setScalar(.66);
  const seaClock = buildCoast(THREE, scene);
  const scan = buildScan(THREE,scene);
  const turbines = addWindFarm(THREE,scene);
  // Duration and scene coordinates are illustrative. Forward travel never stops.
  function route(t){
    return new V(-3*(1-THREE.MathUtils.smootherstep(t,-2,4.5))-5*THREE.MathUtils.smootherstep(t,8,13.5)-13*THREE.MathUtils.smootherstep(t,16,21),10+5*THREE.MathUtils.smootherstep(t,16,22),4*t-36);
  }
  function heading(t){
    return Math.atan2(route(t+.01).x-route(t-.01).x,.08);
  }
  function steer(t){return (heading(t+.12)-heading(t-.12))/.24}
  const fin=rig.byId.get('tail_fin');
  const horn=rig.byId.get('tail_horn');
  // The CAD file combines the tail surfaces. Split only this concept scene
  // into a fixed leading panel and a hinged trailing panel.
  const hinge=new THREE.Group();
  hinge.position.set(fin.position.x,fin.position.y,fin.position.z-.106);
  aircraft.add(hinge);
  fin.scale.z=.6;
  fin.position.z+=.212;
  const rudder=new THREE.Mesh(new THREE.BoxGeometry(.052,1.908,.416),fin.material);
  rudder.position.z=-.212;
  hinge.add(rudder);
  horn.position.sub(hinge.position);
  hinge.add(horn);
  const link=rig.byId.get('pushrod'),servo=rig.byId.get('servo_horn');
  const linkBase=link.position.clone(),servoBase=servo.position.clone();
  const hingePin=new V(linkBase.x,linkBase.y,linkBase.z-.595).sub(hinge.position);
  const armPin=new V(linkBase.x,linkBase.y,linkBase.z+.595);
  function steerTail(angle){
    hinge.rotation.y=angle;
    const end=hingePin.clone().applyQuaternion(hinge.quaternion).add(hinge.position);
    const dx=armPin.x-end.x;
    armPin.z=end.z+Math.sqrt(1.19**2-dx*dx);
    link.position.lerpVectors(end,armPin,.5);
    link.rotation.y=Math.atan2(dx,armPin.z-end.z);
    servo.rotation.y=-Math.asin(THREE.MathUtils.clamp((armPin.z-servoBase.z)/.15,-1,1));
    servo.position.z=servoBase.z+(armPin.z-servoBase.z)*.65;
  }
  const duration = 27, samples = duration * 30;
  const path = Array.from({ length: samples + 1 }, (_, i) => route(i / 30));
  const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),
    new THREE.LineBasicMaterial({ color: 0x8df9ff, transparent: true, opacity: .9 }));
  const planned = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), new THREE.LineDashedMaterial({ color: 0x8e8e93, dashSize: .16, gapSize: .19, transparent: true, opacity: .42 }));
  planned.computeLineDistances(); scene.add(trail, planned);
  const glow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), samples, .032, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14, depthWrite: false }));
  scene.add(glow);
  // Crisp silver vapor trails aligned to the real V6 rotor tips.
  const wakes = [-1, 1].map(side => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 48), 3));
    const colors = [];
    for (let i = 0; i < 48; i++) colors.push(.94, .95, .97, .52 * (1 - i / 47) ** 2);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }));
    line.frustumCulled = false;
    scene.add(line);
    return { side, line };
  });
  function attitude(t){
    return new THREE.Euler(0,heading(t),-.18*steer(t),'YXZ');
  }
  const arc = [0];
  for (let i = 1; i <= samples; i++) arc.push(arc[i - 1] + path[i].distanceTo(path[i - 1]));
  let elapsed = 0, running = !reduced, shown = false, last = 0, active = -1, frame;
  function paint(dt = 0.016) {
    const t=elapsed,pos=route(t);
    const att=attitude(t);
    steerTail(-.55*steer(t));
    seaClock.value = t;
    scan(pos,t);
    turbines(t);
    aircraft.position.copy(pos);
    aircraft.rotation.copy(att);
    for (const { side, line } of wakes) {
      const coords = line.geometry.attributes.position;
      line.material.opacity = smooth(t, 1, 4) * (1 - smooth(t, 24, 27));
      for (let i = 0; i < coords.count; i++) {
        const past = Math.max(0, t - i * .045);
        const tip = new V(tipX * side, rotorY, 0).multiplyScalar(.66).applyEuler(attitude(past)).add(route(past));
        coords.setXYZ(i, tip.x, tip.y, tip.z);
      }
      coords.needsUpdate = true;
    }
    // Slow the apparent rotation for legibility. Both sides share a single shaft.
    const shaftAngle=-4.1*t;
    for(const r of [...rotorsL,...rotorsR,...pulleys])r.rotation.x=shaftAngle;
    for(const p of props)p.rotation.z=-.17-9*t;
    const n = Math.round(t * 30);
    trail.geometry.setDrawRange(0, n + 1);
    planned.geometry.setDrawRange(n, samples + 1 - n);
    glow.geometry.setDrawRange(0, Math.floor(samples * arc[n] / arc[samples]) * 36);

    // Compute smooth cinema camera target across 4 selectable camera modes & all screen ratios.
    const vw = viewport.clientWidth || 1280;
    const vh = viewport.clientHeight || 720;
    const stacked = vw < 760 || (vw <= 900 && vh > vw);
    const tabletLand = !stacked && vw <= 1180;
    const safeAspect = Math.max(.45, camera.aspect || vw / vh);
    if (camMode === 'wingtip') {
      const wScale = stacked ? Math.min(2.65, Math.max(1.55, 1.38 / safeAspect)) : (tabletLand ? 1.32 : 1.16);
      wingOffset.set(-4.1, 1.95, 2.75).applyEuler(att).multiplyScalar(wScale);
      wingLookOff.set(0.12, 0.25, 0.1).applyEuler(att);
      targetCamPos.copy(pos).add(wingOffset);
      targetCamLook.copy(pos).add(wingLookOff);
    } else if (camMode === 'orbit') {
      const az = -1.57 + 1.48 * Math.sin(t * .46);
      const r = stacked ? Math.max(13.2, 8.0 / safeAspect) : (tabletLand ? 10.6 : 9.4);
      targetCamPos.set(pos.x + Math.sin(az) * r, pos.y + 2.3 + .7 * Math.sin(t * .5), pos.z + Math.cos(az) * r);
      targetCamLook.copy(pos);
    } else if (camMode === 'top') {
      const topH = stacked ? Math.max(19.5, 12.2 / safeAspect) : (tabletLand ? 19.2 : 17.5);
      targetCamPos.set(pos.x * .65, pos.y + topH, pos.z - 2.2);
      targetCamLook.set(pos.x, pos.y - .4, pos.z + .8);
    } else {
      const reveal = smooth(t,6,10.5) - smooth(t,11,16);
      const azimuth = -.78 - 1.68 * reveal + .14 * smooth(t,13,18);
      const range = stacked ? Math.max(vw < 380 ? 15.8 : 13.6, (vw < 380 ? 9.4 : 8.2) / safeAspect) : (tabletLand ? 13.0 : 11.8) + 2.3 * smooth(t,8,13);
      targetCamPos.set(pos.x + Math.sin(azimuth) * range, pos.y + 3.4 - 3.55 * smooth(t,8,14), pos.z + Math.cos(azimuth) * range);
      targetCamLook.copy(pos);
    }
    if (camMode==='chase') {
      const offshore=smooth(t,15,19.5);
      targetCamPos.lerp(new V(pos.x-11, pos.y+2.8, pos.z-12),offshore);
      targetCamLook.y+=offshore*.5;
    }
    if (!camInit || reduced) {
      curCamPos.copy(targetCamPos); curCamLook.copy(targetCamLook); camInit = true;
    } else {
      const k = 1 - Math.exp(-Math.max(0.016, dt) * 6.5);
      curCamPos.lerp(targetCamPos, k);
      curCamLook.lerp(targetCamLook, k);
    }
    camera.position.copy(curCamPos);
    camera.lookAt(curCamLook);
    const xShift = stacked ? 0 : -vw * (tabletLand ? (camMode === 'wingtip' ? .145 : .205) : (camMode === 'wingtip' ? .125 : .18));
    const yShift = stacked ? -vh*.04 : vh*.052;
    camera.setViewOffset(vw, vh, xShift, yShift, vw, vh);
    renderer.render(scene, camera);

    const current = Math.min(2, Math.floor(t / 9));
    if (current !== active) {
      active=current;
      describeMission(stage,active,steps,reduced);
    }
    slider.value = t;
    slider.style.setProperty('--done', 100 * t / duration + '%');
    slider.setAttribute('aria-valuetext', steps[current].textContent + ' · ' + t.toFixed(1) + ' s');
  }
  function tick(now) {
    const dt = last ? Math.min(.1, (now - last) / 1000) : .016;
    if (last && running) elapsed = Math.min(duration, elapsed + dt);
    last = now;
    paint(dt);
    if (elapsed >= duration && running) { running = false; sync(); }
    else if (shown && (running || now < camGlideUntil)) frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame); last = 0;
    toggle.classList.toggle('playing', running);
    toggle.classList.toggle('replay', elapsed === duration);
    toggle.setAttribute('aria-label', running ? 'Pause flight' : elapsed === duration ? 'Replay flight' : 'Play flight');
    if (shown && (running || performance.now() < camGlideUntil)) frame = requestAnimationFrame(tick);
  }
  camButtons.forEach(btn => btn.addEventListener('click', () => {
    camMode = btn.dataset.cam;
    camButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.cam === camMode));
    if (!running) {
      camGlideUntil = performance.now() + 950;
      sync();
    }
  }));
  toggle.onclick = () => { if (elapsed === duration) { elapsed = 0; camInit=false; paint(); } running = !running; sync(); };
  let resume = false;
  slider.onpointerdown = e => { slider.setPointerCapture(e.pointerId); resume = running; running = false; sync(); };
  slider.onlostpointercapture = () => {
    if (resume && elapsed < duration) running = true;
    resume = false; sync();
  };
  slider.oninput = () => { elapsed = +slider.value; running = false; camInit=false; paint(); sync(); };
  steps.forEach(b => b.onclick = () => { elapsed = +b.dataset.time + 3.2; camInit=false; running = false; paint(); sync(); });
  document.querySelector('.launch').addEventListener('click', () => { if (elapsed >= duration) {elapsed = 0;camInit=false;} running = true; sync(); });
  new IntersectionObserver(([entry]) => { shown = entry.intersectionRatio >= .35; sync(); }, { threshold: .35 }).observe(stage);
  new ResizeObserver(() => { camera.aspect = viewport.clientWidth / viewport.clientHeight; camera.updateProjectionMatrix(); paint(); }).observe(viewport);
  sync();
}


