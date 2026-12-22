// Dimensions are in scene units. The shoulder and elbow move in the XY plane.
(function buildCell(T) {
  const canvas = document.querySelector('#cell');
  if (!T || !canvas) return;
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!gl) return;
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.86,2.86,2.86,-2.86,.1,50);
  const face = document.querySelector('#about figure');
  const ui = face.querySelector('.cell-ui');
  const play = ui.querySelector('.play');
  const panel=face.querySelector('.controls');
  const slider=panel.querySelector('.scrub');
  const stepButton=panel.querySelector('.step');
  const stages=[[1,'Lower ↓'],[1.5,'Grip'],[2.5,'Lift ↑'],[3.55,'Move →'],[4.6,'Lower ↓'],[5.02,'Release'],[6,'Retract ↑']];
  let manual=false,goal=null,drag=null;
  function showPosition(){
    slider.value=Math.round(elapsed*100);
    const next=stages.find(([time])=>time>elapsed);
    stepButton.textContent=next?next[1]:'Again ↺';
    slider.setAttribute('aria-valuetext',next?'Next step: '+next[1]:'Transfer complete');
  }
  const status = ui.querySelector('.cycle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI;

  // Studio strip lights reflected in the machined surfaces.
  const studio = document.createElement('canvas');
  studio.width=512; studio.height=256;
  const ctx=studio.getContext('2d');
  ctx.fillStyle='#15161b'; ctx.fillRect(0,0,512,256);
  for (const [x,y,w,h,c] of [[0,0,512,72,'#cccfd6'],[22,85,42,98,'#ffffff'],[125,74,22,96,'#ffab70'],[223,95,110,38,'#eff4ff'],[359,66,13,96,'#ffffff'],[420,80,78,75,'#a2b5cc']]) {
    ctx.fillStyle=c; ctx.fillRect(x,y,w,h);
  }
  const env=new T.CanvasTexture(studio);
  env.mapping=T.EquirectangularReflectionMapping;
  env.colorSpace=T.SRGBColorSpace;
  scene.environment=env;
  function light(color,intensity,x,y,z){
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z); scene.add(l);
  }
  light(0xfff3e9,2.25,-4,7,4);
  light(0xd5eaff,3.1,3,4,-4);
  light(0xff773a,1.25,-5,1,-3);
  scene.add(new T.HemisphereLight(0xffffff,0x4c3228,.56));
  const surface=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const paint=surface(0xfa4c09,.34,.31), dark=surface(0x222329,.68,.32);
  const steel=surface(0xb0b5be,.86,.25), black=surface(0x101216,.28,.49);
  const bright=new T.MeshBasicMaterial({color:0xff682b});
  const insert=surface(0x6c7582,.83,.25);
  function mount(parent,item,x=0,y=0,z=0){
    item.position.set(x,y,z); parent.add(item);return item;
  }
  function mesh(p,g,m,...xyz){return mount(p,new T.Mesh(g,m),...xyz)}
  function box(p,m,w,h,d,x,y,z=0){
    return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function drum(p,m,r,h,x,y,z=0,front=false,top=r){
    const a=mesh(p,new T.CylinderGeometry(top,r,h,48),m,x,y,z);
    if(front)a.rotation.x=pi/2;
    return a;
  }
  function joint(p,x,r){
    drum(p,paint,r,r*1.54,x,0,0,true);
    for(const side of [-1,1]){
      for(const [a,b,c,m] of [[.94,.14,.8,dark],[.9,.04,.89,steel],[.86,.14,.97,dark],[.56,.05,1.06,insert],[.49,.03,1.1,steel],[.42,.02,1.13,insert]]){
        drum(p,m,a*r,b*r,x,0,c*r*side,true);
      }
    }
    for(let i=0;i<8;i++){
      const angle=i*pi/4;
      const screw=mesh(p,new T.CylinderGeometry(r*.056,r*.056,.035,6),steel,x+Math.cos(angle)*r*.72,Math.sin(angle)*r*.72,r*1.05);
      screw.rotation.x=pi/2;
    }
  }
  function link(p,length,r,tip,depth){
    const shape=new T.Shape();
    shape.moveTo(0,-r);
    shape.bezierCurveTo(length*.31,-r,length*.75,-tip,length,-tip);
    shape.lineTo(length,tip);
    shape.bezierCurveTo(length*.65,tip,length*.42,r,0,r);
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelThickness:.055,bevelSize:.05,bevelSegments:5});
    mesh(p,geo,paint,0,0,-depth/2);
    const wire=new T.CatmullRomCurve3([
      new T.Vector3(-.12,-r*.6,-depth*.6),new T.Vector3(.22,-r-.19,-depth*.62),
      new T.Vector3(length*.65,-tip-.13,-depth*.6),new T.Vector3(length-.2,-tip-.17,-depth*.63),
      new T.Vector3(length+.09,-tip*.32,-depth*.6)]);
    mesh(p,new T.TubeGeometry(wire,36,.052,10,false),black);
    for(let n=0;n<4;n++)box(p,dark,.038,.17,.02,.73+n*.085,0,depth/2+.056).rotation.z=-.3;
  }
  const sx=1.34,sy=1.04,L=2.29,F=2.35;
  for(const [r,h,y,m,top] of [[.81,.13,.065,dark],[.77,.055,.158,steel],[.71,.32,.345,dark,.57],[.59,.06,.535,steel],[.57,.08,.605,black],[.56,.32,.80,paint,.44]]){
    drum(scene,m,r,h,sx,y,0,false,top);
  }
  const upper=mount(scene,new T.Group(),sx,sy);
  const fore=mount(upper,new T.Group(),L);
  const hand=mount(fore,new T.Group(),F);
  link(upper,L,.32,.255,.52);
  link(fore,F,.235,.15,.36);
  joint(upper,0,.49); joint(fore,0,.414); joint(hand,0,.275);
  drum(hand,dark,.198,.26,0,-.30);
  drum(hand,steel,.19,.08,0,-.46);
  drum(hand,bright,.178,.023,0,-.51);
  box(hand,dark,1.04,.16,.36,0,-.61);
  box(hand,insert,.97,.07,.025,0,-.61,.185);
  const jaws=[-1,1].map(side=>{
    const g=mount(hand,new T.Group());
    box(g,steel,.104,.37,.24,0,-.84);
    box(g,black,.05,.18,.24,-side*.05,-.925);
    return g;
  });
  const stations=[-2.01,-.46];
  for(const x of stations){
    drum(scene,black,.59,.1,x,.05);
    drum(scene,insert,.54,.19,x,.195);
    drum(scene,bright,.532,.018,x,.294);
    drum(scene,dark,.54,.08,x,.343);
    drum(scene,steel,.435,.027,x,.396);
  }
  const part=mount(scene,new T.Group());
  drum(part,steel,.255,.31,0,0);
  drum(part,paint,.259,.105,0,0);
  drum(part,dark,.147,.014,0,.157);
  drum(part,insert,.09,.017,0,.158);
  // Each half-cycle reverses the pickup and placement stations.
  const ease=t=>t*t*t*(10+t*(-15+6*t));
  let elapsed=0, visible=false, paused=reduce.matches, frame=0, last=0;
  let angle=.23, desired=.23;
  function render(){
    const phase=elapsed%6;
    const from=Math.floor(elapsed/6)%2;
    const ramp=(start,end)=>ease(T.MathUtils.clamp((phase-start)/(end-start),0,1));
    const x=T.MathUtils.lerp(stations[from],stations[1-from],ramp(1.95,4.05));
    const height=1.03*(1-ramp(.12,1)+ramp(1.5,2.5)-ramp(3.55,4.54)+ramp(5.02,6));
    const grip=ramp(1.02,1.43)-ramp(4.6,4.98);
    const y=1.495+height;
    const dx=x-sx,dy=y-sy;
    // Two-link inverse kinematics keeps the tool vertical at both ends.
    const elbow=Math.acos(T.MathUtils.clamp((dx*dx+dy*dy-L*L-F*F)/(2*L*F),-1,1));
    const shoulder=Math.atan2(dy,dx)-Math.atan2(F*Math.sin(elbow),L+F*Math.cos(elbow));
    upper.rotation.z=shoulder; fore.rotation.z=elbow;
    hand.rotation.z=-shoulder-elbow;
    jaws.forEach((g,i)=>g.position.x=(i?1:-1)*(.455-.125*grip));
    part.position.set(x,.565+(phase>=1.5 && phase<4.6 ? height:0),0);
    angle+=(desired-angle)*.07;
    camera.position.set(11*Math.sin(angle),4.15,11*Math.cos(angle));
    camera.lookAt(0,1.78,0);
    const label=paused?'Paused':phase<1?'Approach':phase<1.5?'Grip':phase<2.5?'Lift':phase<3.55?'Transfer':phase<4.6?'Lower':phase<5.02?'Release':'Retract';
    const text='01 / '+label;
    if(status.textContent!==text)status.textContent=text;
    renderer.render(scene,camera);
  }
  function tick(now){
    if(last)elapsed+=Math.min(.06,(now-last)/1000);
    if(manual){
      elapsed=Math.min(elapsed,goal);
      if(elapsed===goal)goal=null;
      showPosition();
    }
    last=now; render();
    if(!manual || goal!==null)frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    play.textContent=paused?'▶':'Ⅱ';
    play.setAttribute('aria-label',(paused?'Play':'Pause')+' robot animation');
    if(!visible || document.hidden)return;
    render();
    if(manual?goal!==null:!paused)frame=requestAnimationFrame(tick);
  }
  function resize(){
    const size=Math.min(1152,Math.round(face.clientWidth*Math.min(2,devicePixelRatio)));
    renderer.setSize(size,size,false);
    render();
  }
  resize();
  canvas.hidden=false;ui.hidden=false;face.classList.add('live');
  play.onclick=()=>{paused=!paused;sync()};
  function seek(value){
    goal=null;
    elapsed=T.MathUtils.clamp(value,0,6);
    showPosition();sync();
  }
  ui.querySelector('.operate').onclick=()=>{
    manual=true;ui.hidden=true;panel.hidden=false;
    face.classList.add('manual');
    desired=.23;
    seek(0);
    stepButton.focus({preventScroll:true});
  };
  panel.querySelector('.automatic').onclick=()=>{
    manual=false;goal=null;panel.hidden=true;ui.hidden=false;
    face.classList.remove('manual');
    paused=false;sync();
    ui.querySelector('.operate').focus({preventScroll:true});
  };
  slider.oninput=()=>seek(Number(slider.value)/100);
  panel.querySelector('.reset').onclick=()=>seek(0);
  stepButton.onclick=()=>{
    if(goal!==null)return;
    const next=stages.find(([time])=>time>elapsed);
    if(!next || reduce.matches)return seek(next?next[0]:0);
    goal=next[0];sync();
  };
  canvas.onpointerdown=e=>{
    if(!manual)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,time:elapsed};
  };
  canvas.onpointermove=e=>{
    if(manual && drag)seek(drag.time+8*(e.clientX-drag.x)/canvas.clientWidth);
  };
  canvas.onlostpointercapture=()=>drag=null;
  face.addEventListener('pointermove',e=>{
    if(manual||e.pointerType!=='mouse'||reduce.matches)return;
    const bounds=face.getBoundingClientRect();
    desired=.23+((e.clientX-bounds.left)/bounds.width-.5)*.45;
  });
  face.addEventListener('pointerleave',()=>desired=.23);
  new ResizeObserver(resize).observe(face);
  const visibilityObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  visibilityObserver.observe(face);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});
  canvas.addEventListener('webglcontextlost',()=>{
    visibilityObserver.disconnect();
    visible=false;cancelAnimationFrame(frame);
    face.classList.remove('live','manual');canvas.hidden=true;ui.hidden=true;panel.hidden=true;
  });
})(window.THREE);
