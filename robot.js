// Dimensions are in scene units. The shoulder and elbow move in the XY plane.
(function buildCell(T) {
  const canvas = document.querySelector('#cell');
  if (!T || !canvas) return;
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!gl) return;
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.12,3.12,3.12,-3.12,.1,50);
  const face = document.querySelector('#about figure');
  const ui = face.querySelector('.cell-ui');
  const play = ui.querySelector('.play');
  const panel=face.querySelector('.controls');
  const slider=panel.querySelector('.scrub');
  const stepButton=panel.querySelector('.step');
  const batch=productionLine.pitch;
  const stages=[[1,'Lower ↓'],[1.5,'Grip'],[2.25,'Lift ↑'],[3.35,'Move →'],[4.15,'Lower ↓'],[4.55,'Release'],[5.22,'Retract ↑'],[batch,'Send ↓']];
  const counter=face.querySelector('.load-count');
  const [partCount]=counter.querySelectorAll('strong');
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
  const turret=mount(scene,new T.Group(),sx,sy);
  const upper=mount(turret,new T.Group());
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
  // Incoming parts arrive on the rear line. A descending carrier feeds the lower conveyor.
  const pickup=-1.98, lane=1.42;
  const rubber=surface(0x121215,.08,.7);
  box(scene,insert,3.6,.16,.81,pickup-1.43,.26);
  box(scene,rubber,3.6,.07,.8,pickup-1.43,.375);
  for(let i=0;i<7;i++){
    const x=pickup+.16-i*.26;
    drum(scene,steel,.069,.04,x,.27,.415,true);
    if(i%3===0)box(scene,dark,.1,.2,.65,x,.1);
  }
  const sensor=box(scene,bright.clone(),.27,.04,.04,pickup,.37,.425);
  const drop=-.38;
  const platform=mount(scene,new T.Group(),drop,0,lane);
  for(const side of [-1,1]){
    const rail=drop+side*.57;
    box(scene,dark,.105,2.1,.64,rail,-.43,lane);
    box(scene,steel,.057,2.1,.045,rail,-.43,lane+.34);
    for(let i=0;i<5;i++){
      box(scene,bright,.065,.095,.026,rail,.38-i*.39,lane+.38);
    }
    box(platform,insert,.11,.27,.75,side*.5,.37);
  }
  box(platform,dark,1.03,.16,.88,0,.42);
  box(platform,bright,.94,.045,.035,0,.43,.45);
  for(let i=-3;i<=3;i++){
    const roller=drum(platform,steel,.062,.85,.134*i,.493,0,true);
    drum(platform,black,.026,.03,roller.position.x,.493,.43,true);
  }
  function component(parent){
    const g=mount(parent,new T.Group());
    // Seat runners, recliner pivots and the tubular backrest.
    for(const side of [-1,1]){
      const x=side*.232;
      box(g,insert,.075,.06,.65,x,-.125);
      box(g,steel,.052,.062,.58,x,-.068);
      box(g,steel,.058,.624,.064,x,.242,-.205).rotation.x=-.17;
      drum(g,dark,.084,.067,x,-.015,-.16).rotation.z=pi/2;
      drum(g,steel,.047,.08,x,-.015,-.16).rotation.z=pi/2;
      box(g,steel,.026,.145,.035,side*.106,.593,-.26);
    }
    for(const z of [-.17,.08,.26])box(g,steel,.46,.044,.045,0,-.06,z);
    for(const h of [.06,.21,.37,.516])box(g,steel,.46,.043,.046,0,h,-.166-h*.17);
    box(g,insert,.32,.04,.05,0,.66,-.26);
    return g;
  }
  const cargo=component(platform);
  cargo.position.y=.71;
  const part=component(scene);
  const queue=[component(scene),component(scene)];
  const ease=t=>t*t*t*(10+t*(-15+6*t));
  let elapsed=0, visible=false, paused=reduce.matches, frame=0, last=0;
  const clockTime=productionLine.time;
  let angle=.23, desired=.23;
  // Draw the same articulated model twice during the scan. The depth pass
  // hides edges on the far side of the arm in the technical drawing.
  const blueprint=face.querySelector('.blueprint');
  const scanLine=face.querySelector('.scan-line');
  const ink=new T.LineBasicMaterial({color:0xff9860,transparent:true,opacity:.86});
  const paper=new T.MeshBasicMaterial({color:0x231710,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});
  const solids=[];
  scene.traverse(node=>{if(node.isMesh)solids.push(node)});
  for(const solid of solids){
    const outline=new T.LineSegments(new T.EdgesGeometry(solid.geometry,22),ink);
    outline.layers.set(1);
    solid.add(outline);
  }
  let split=reduce.matches?1:0, target=1, origin=split, start=0, duration=1650;
  function draw(){
    const edge=Math.round(split*canvas.width);
    if(edge>0){
      if(split<1){
        renderer.setScissorTest(true);
        renderer.setScissor(0,0,edge,canvas.height);
      }
      renderer.render(scene,camera);
    }
    if(edge<canvas.width){
      renderer.setScissorTest(true);
      renderer.setScissor(edge,0,canvas.width-edge,canvas.height);
      scene.overrideMaterial=paper;
      renderer.render(scene,camera);
      scene.overrideMaterial=null;
      renderer.autoClear=false;
      camera.layers.set(1);
      renderer.render(scene,camera);
      camera.layers.set(0);
      renderer.autoClear=true;
    }
    renderer.setScissorTest(false);
    scanLine.hidden=split===0 || split===1;
    if(!scanLine.hidden)scanLine.style.left=split*100+'%';
  }
  function render(){
    const phase=manual?elapsed:elapsed%batch;
    const ramp=(a,b,t=phase)=>ease(T.MathUtils.clamp((t-a)/(b-a),0,1));
    const travel=ramp(2.2,3.35)-ramp(5.18,6);
    const grip=ramp(1,1.46)-ramp(4.15,4.55);
    const x=T.MathUtils.lerp(pickup,drop,travel);
    const z=lane*travel;
    const y=3.04-1.055*(ramp(.12,1)-ramp(1.5,2.25))-.91*(ramp(3.35,4.15)-ramp(4.55,5.22));
    const released=phase>=4.15;
    const carried=phase>=1.5 && !released;

    // The next part waits at the pickup point until the arm has returned.
    const feed=ramp(2.25,4.25);
    queue.forEach((g,i)=>g.position.set(pickup-.94*(1+i-feed),.565,0));
    sensor.material.color.setRGB(.25+.75*grip,.08+.21*grip,.02);
    part.visible=!released;
    part.position.set(x,carried?y-1.42:.565,z);
    platform.position.y=-2.25*(1-ramp(0,1.35)+ramp(4.8,6));
    cargo.visible=released;
    const total=String((manual?0:Math.floor(elapsed/batch))+Number(released)).padStart(4,'0');
    if(partCount.textContent!==total)partCount.textContent=total;
    // Rotate the shoulder toward the target, then solve in its vertical plane.
    const yaw=Math.atan2(z,sx-x);
    turret.rotation.y=yaw;
    hand.rotation.y=-yaw;
    const dx=-Math.hypot(sx-x,z),dy=y-sy;
    const elbow=Math.acos(T.MathUtils.clamp((dx*dx+dy*dy-L*L-F*F)/(2*L*F),-1,1));
    const shoulder=Math.atan2(dy,dx)-Math.atan2(F*Math.sin(elbow),L+F*Math.cos(elbow));
    upper.rotation.z=shoulder; fore.rotation.z=elbow;
    hand.rotation.z=-shoulder-elbow;
    jaws.forEach((g,i)=>g.position.x=(i?1:-1)*(.455-.125*grip));

    angle+=(desired-angle)*.07;
    camera.position.set(11*Math.sin(angle),4.15,11*Math.cos(angle));
    camera.lookAt(0,1.68,0);
    const text=paused?'Paused':phase<1?'Pick':phase<1.5?'Grip':phase<2.25?'Lift':phase<3.35?'Move':phase<4.15?'Place':phase<4.8?'Release':'Transfer ↓';
    if(status.textContent!==text)status.textContent=text;
    draw();
  }
  function tick(now){
    if(split!==target){
      if(!start)start=now;
      const t=Math.min(1,(now-start)/duration);
      split=t===1?target:T.MathUtils.lerp(origin,target,ease(t));
    }
    if(!manual)elapsed=clockTime();
    else if(last && goal!==null)elapsed+=Math.min(.06,(now-last)/1000);
    if(manual && goal!==null){
      elapsed=Math.min(elapsed,goal);
      if(elapsed===goal)goal=null;
      showPosition();
    }
    last=now; render();
    if(split!==target || (manual?goal!==null:!paused))frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(!manual)elapsed=clockTime();
    play.textContent=paused?'▶':'Ⅱ';
    play.setAttribute('aria-label',(paused?'Play':'Pause')+' robot animation');
    if(!visible || document.hidden)return;
    render();
    if(split!==target || (manual?goal!==null:!paused))frame=requestAnimationFrame(tick);
  }
  function resize(){
    const size=Math.min(1152,Math.round(face.clientWidth*Math.min(2,devicePixelRatio)));
    renderer.setSize(size,size,false);
    render();
  }
  resize();
  canvas.hidden=false;ui.hidden=false;face.classList.add('live');
  blueprint.hidden=counter.hidden=false;
  blueprint.onclick=()=>{
    origin=split;target=1-target;start=0;duration=950;
    if(reduce.matches)split=target;
    blueprint.setAttribute('aria-pressed',String(target===0));
    sync();
  };
  function setPaused(value){
    productionLine.pause(value);
    paused=value;
    sync();
  }
  play.onclick=()=>setPaused(!paused);
  function seek(value){
    goal=null;
    elapsed=T.MathUtils.clamp(value,0,batch);
    showPosition();sync();
  }
  ui.querySelector('.operate').onclick=()=>{
    productionLine.pause(true);
    manual=true;ui.hidden=true;panel.hidden=false;
    face.classList.add('manual');
    desired=.23;
    seek(0);
    stepButton.focus({preventScroll:true});
  };
  panel.querySelector('.automatic').onclick=()=>{
    productionLine.pause(false);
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
    if(manual && drag)seek(drag.time+batch*1.3*(e.clientX-drag.x)/canvas.clientWidth);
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
  reduce.addEventListener('change',()=>{split=target;setPaused(reduce.matches)});
  canvas.addEventListener('webglcontextlost',()=>{
    visibilityObserver.disconnect();
    blueprint.hidden=scanLine.hidden=counter.hidden=true;
    visible=false;cancelAnimationFrame(frame);
    face.classList.remove('live','manual');canvas.hidden=true;ui.hidden=true;panel.hidden=true;
  });
})(window.THREE);
