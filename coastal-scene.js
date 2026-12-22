// Build both sites in the same coordinate system. The aircraft travels along +Z.
function buildCoast(THREE, scene) {
  scene.background = new THREE.Color(0x87acbf);
  scene.fog = new THREE.FogExp2(0x87acbf, .016);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({
    uniforms: { time: {value: 0} },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform float time;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(43.2,79.3))) * 4521.45);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main() {
        vec2 p = world.xz;
        float wave = noise(p*vec2(2.,.48)+time*.57);
        float ripple = noise(p*vec2(8.,1.8)-time*.83+wave*2.);
        float foam = (1.-smoothstep(0.,1.8,abs(p.x-2.8+wave))) * (1.-smoothstep(-3.,0.,p.y));
        vec3 color = mix(vec3(.006,.06,.108),vec3(.045,.255,.31),wave*.65+ripple*.35);
        color += vec3(.42,.57,.62)*(smoothstep(.81,1.,ripple)*.6+foam*ripple);
        float haze = smoothstep(20.,85.,distance(world,cameraPosition));
        gl_FragColor = vec4(mix(color,vec3(.245,.412,.52),haze),1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x = -Math.PI/2;
  sea.position.y = 4;
  scene.add(sea);

  // Batch the concrete segments, pier caps, rails and cable stays.
  const blocks = [], stones = [];
  const vector = THREE.Vector3;
  const up = new vector(0,1,0);
  function block(x,y,z,w,h,d,color) {
    const part = new THREE.Object3D();
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    blocks.push({part,color});
    return part;
  }
  function beam(start,end,width,color) {
    const axis = end.clone().sub(start);
    const part = block(0,0,0,width,axis.length(),width,color);
    part.position.lerpVectors(start,end,.5);
    part.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function batch(parts,geometry) {
    const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.87}),parts.length);
    parts.forEach(({part,color},index) => {
      part.updateMatrix();
      mesh.setMatrixAt(index,part.matrix);
      mesh.setColorAt(index,new THREE.Color(color));
    });
    scene.add(mesh);
  }
  let seed = 712;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed/2147483647;
  }
  for (let z=-78; z<0; z+=3) {
    block(9,6.8,z+1.5,6,7.6,2.96,0x87949a);
    block(6.01,8.4,z,.05,4.4,.06,0x384854);
    block(9,10.85,z+1.5,6.5,.5,2.99,0xd0c9ba);
    block(6.1,11.35,z+1.5,.52,.52,2.99,0xc4bdb0);
    block(6.01,6,z+1.5,.13,3.5,2.97,0x445764);
    block(6.2,11.98,z+1.5,.08,.86,.08,0x536675);
    block(6.2,12.38,z+1.5,.09,.09,3,0x8398a5);
    for (let i=0;i<28;i++) {
      const rock = new THREE.Object3D();
      const x = 2.3+random()*4;
      rock.position.set(x,3.7+(x-2.3)*.73+random()*.51,z+random()*3);
      rock.rotation.set(random()*3,random()*3,random()*3);
      rock.scale.set(.55+random()*.66,.65+random()*.4,.55+random()*.58);
      stones.push({part:rock,color:[0x495960,0x637077,0x374650,0x899597][i%4]});
    }
  }
  // Twin planes of stays fan out from each pair of pylons.
  block(10,9.8,55,6,.65,110,0x536678);
  block(10,10.16,55,6,.08,110,0x35414e);
  for (const x of [7.08,12.92]) {
    block(x,10.39,55,.18,.4,110,0xcbd3d5);
    block(x,9.84,55,.22,.18,110,0xe88947);
    for (let z=0;z<110;z+=2) {
      block(x,10.84,z,.045,.6,.045,0xdce7ef);
    }
    block(x,11.1,55,.06,.06,110,0xe7eaed);
  }
  for(let z=0;z<110;z+=3) block(10,10.21,z,.1,.02,1.5,0xffffff);
  for(const z of [0,16,48,80]) {
    block(10,4.23,z,7,1.3,3,0x455763);
    block(10,9.28,z,6,.58,1.8,0xa9b5bb);
    for(const x of [7.6,12.4]) {
      block(x,7,z,1.1,5,1.4,0xa9b5bb);
      if (!z) continue;
      block(x,14.1,z,.62,8.2,1,0xe0dfd4);
      block(x,18.3,z,.18,.22,.18,0xff5425);
      for(const sign of [-1,1]) {
        for(let i=1;i<=10;i++) {
          beam(new vector(x,13.2+i*.45,z),new vector(x,10.45,z+sign*(2+i*1.28)),.052,0xf9ebd3);
        }
      }
    }
    if(z) block(10,16.9,z,5,.65,.8,0xdce3df);
  }
  batch(blocks,new THREE.BoxGeometry());
  batch(stones,new THREE.DodecahedronGeometry(1,0));
  return sea.material.uniforms.time;
}
