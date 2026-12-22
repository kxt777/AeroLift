// Illustrative camera frustum and accumulated image footprint in wall coordinates.
function buildScan(T,scene) {
  const pts=new Float32Array(5*3);
  const geo=new T.BufferGeometry();
  const vertices=new T.BufferAttribute(pts,3);
  geo.setAttribute('position',vertices);
  geo.setIndex([0,1,2,0,2,3,0,3,4,0,4,1,1,2,3,1,3,4]);
  const mat=new T.MeshBasicMaterial({color:0x1fe8ff,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});
  const frustum=new T.Mesh(geo,mat);
  frustum.frustumCulled=false;
  const lines=new T.BufferGeometry();
  lines.setAttribute('position',vertices);
  lines.setIndex([0,1,0,2,0,3,0,4,1,2,2,3,3,4,4,1]);
  const rays=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x81f9ff,transparent:true,depthWrite:false}));
  rays.frustumCulled=false;
  const skin=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0x00daea,side:T.DoubleSide,transparent:true,depthWrite:false
  }));
  skin.rotation.y=-Math.PI/2;
  const strip=new T.Mesh(new T.BoxGeometry(.045,1,.07),new T.MeshBasicMaterial({color:0x84ffff,transparent:true}));
  scene.add(frustum,rays,skin,strip);
  return function(pos,t) {
    const bridge=t>=9, fade=bridge ? T.MathUtils.smoothstep(t,9,10)*(1-T.MathUtils.smoothstep(t,16,17.8)) : 1-T.MathUtils.smoothstep(t,8.3,9);
    frustum.visible=rays.visible=skin.visible=strip.visible=fade>0;
    if(!fade)return;
    const x=bridge?6.86:5.86,y=bridge?9.81:9.08,h=bridge?.46:1.38;
    const start=bridge?0:-38, end=pos.z+1.7;
    vertices.setXYZ(0,pos.x,pos.y-.53,pos.z);
    vertices.setXYZ(1,x,y-h,pos.z-1.7);
    vertices.setXYZ(2,x,y+h,pos.z-1.7);
    vertices.setXYZ(3,x,y+h,end);
    vertices.setXYZ(4,x,y-h,end);
    vertices.needsUpdate=true;
    mat.opacity=.115*fade;
    rays.material.opacity=.7*fade;
    skin.scale.set(end-start,h*2,1);
    skin.position.set(x+.01,y,(start+end)/2);
    skin.material.opacity=.27*fade;
    strip.position.set(x-.02,y,pos.z+1.64*Math.sin(5*t));
    strip.scale.y=2*h;
    strip.material.opacity=fade;
  };
}

// Offshore concept, with tapered towers, nacelles and three swept blades per rotor.
function addWindFarm(T,scene) {
  const blades=[];
  const white=new T.MeshStandardMaterial({color:0xf3f6fb,roughness:.6});
  const yellow=new T.MeshStandardMaterial({color:0xffb835});
  function part(parent,geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  const shape=new T.Shape();
  shape.moveTo(-.08,0);shape.lineTo(-.26,1.2);shape.quadraticCurveTo(-.52,2.1,-.08,7.95);
  shape.lineTo(.02,8.05);shape.quadraticCurveTo(.27,4,.19,1.6);shape.lineTo(.08,0);
  const blade=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false});
  for (const [x,z] of [[-4,51],[-4,81],[-4,111],[25,68],[25,38],[25,98]]) {
    const base=new T.Group();
    scene.add(base);base.position.set(x,4,z);base.rotation.y=-2.15;base.scale.setScalar(.81);
    part(base,new T.CylinderGeometry(.27,.61,15,24),white,0,7.5,0);
    part(base,new T.CylinderGeometry(.66,.71,2.2,24),yellow,0,1.08,0);
    part(base,new T.CylinderGeometry(.83,.83,.15,24),white,0,2.2,0);
    part(base,new T.BoxGeometry(.98,.9,2.38),white,0,15,-.45);
    const rotor=new T.Group();rotor.position.set(0,15,1);base.add(rotor);
    part(rotor,new T.SphereGeometry(.53,16,16),white,0,0,.08);
    for (let j=0;j<3;j++) part(rotor,blade,white,0,0,0).rotation.z=j*2*Math.PI/3;
    blades.push(rotor);
  }
  return t=>blades.forEach((r,i)=>r.rotation.z=t*.55+i*1.4);
}
