// Keep the full list as a fallback when canvas is unavailable.
(() => {
  const list = document.querySelector('.skills');
  const rows = [...list.children];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.ResizeObserver) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const tau = 2 * Math.PI;
  const wave = (t, r, y) => [r*Math.cos(t), y, r*Math.sin(t)];

  // All paths live in one coordinate system. Resample by length so a bolt,
  // a long cable and a circular edge have the same density of light points.
  function model(index) {
    const lines = [];
    const path = (...points) => lines.push(points);
    const ring = (fn,n=96) => path(...Array.from({length:n+1},(_,i)=>fn(tau*i/n)));
    function box(x,y,z,w,h,d) {
      const face = a => [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
        .map(([u,v])=>[x+w*u/2,y+h*v/2,z+a*d/2]);
      const front=face(1), back=face(-1);
      path(...front);
      if(!d)return;
      path(...back);
      for(let i=0;i<4;i++)path(front[i],back[i]);
    }
    function gear(teeth) {
      for(const z of [-.24,.24]){
        for(const r of [.29,.42,.62])ring(t=>[r*Math.cos(t),r*Math.sin(t),z]);
        const contour=[];
        for(let i=0;i<teeth;i++){
          for(const [offset,r] of [[0,.8],[.16,1],[.5,1],[.66,.8]]){
            const a=(i+offset)*tau/teeth;
            const p=[r*Math.cos(a),r*Math.sin(a),z];
            contour.push(p);
            if(z>0)path(p,[p[0],p[1],-z]);
          }
        }
        path(...contour,contour[0]);
      }
    }
    switch(index){
      case 0: // Application layers
        for(const y of [-.63,-.21,.21,.63])box(0,y,0,1.48,.10,1.22);
        break;
      case 1: gear(12); break;
      case 2: // Controller and I/O modules
        for(let i=-2;i<=2;i++){
          const x=i*.35;
          box(x,0,0,.31,1.3,.75);
          box(x,.1,.38,.21,.57,0);
          for(const y of [-.48,-.35,.51])path([x-.09,y,.4],[x+.09,y,.4]);
        }
        break;
      case 3: // Communication network
        for(let i=0;i<8;i++)ring(t=>[Math.cos(i*tau/16)*Math.sin(t),Math.cos(t),Math.sin(i*tau/16)*Math.sin(t)]);
        for(let i=1;i<8;i++)ring(t=>wave(t,Math.sin(i*tau/16),Math.cos(i*tau/16)));
        break;
      case 4: // Chip
        box(0,0,0,1.35,1.35,.32);box(0,0,.18,.86,.86,.12);
        for(let i=-3;i<=3;i++)for(const side of [-1,1]){
          box(i*.175,side*.85,0,.06,.33,.06);
          box(side*.85,i*.175,0,.33,.06,.06);
        }
        break;
      case 5: // Browser window
        box(0,0,0,1.95,1.35,.1);
        path([-.96,-.42,.06],[.96,-.42,.06]);
        for(const x of [-.81,-.66,-.51])ring(t=>[x+.034*Math.cos(t),-.55+.034*Math.sin(t),.06],20);
        box(-.51,.12,.12,.57,.74,.06);
        for(let i=0;i<5;i++)path([-.07,-.2+i*.16,.1],[i%2?.54:.8,-.2+i*.16,.1]);
        break;
      case 6:
        for(const z of [-.16,0,.16]){
          for(const side of [-1,1])path([side*.5,-.4,z],[side*.98,0,z],[side*.5,.4,z]);
          path([.21,-.7,z],[-.21,.7,z]);
        }
        break;
      case 7: // Desktop
        box(0,-.18,0,1.93,1.22,.18);box(0,-.21,.1,1.75,1,0);
        box(0,.6,0,.29,.36,.2);box(0,.78,0,1,.06,.6);
        path([-.55,-.42,.12],[-.34,-.24,.12],[-.55,-.06,.12]);
        path([-.22,-.06,.12],[.18,-.06,.12]);
        break;
      case 8:
        for(const y of [-.81,-.25,.31]){
          for(const dy of [0,.07,.44])ring(t=>wave(t,.76,y+dy));
          for(let i=0;i<12;i++)path(wave(i*tau/12,.76,y),wave(i*tau/12,.76,y+.44));
        }
        break;
      case 9:
        for(const y of [-.56,0,.56]){
          box(0,y,0,1.58,.44,1.14);
          for(let i=0;i<6;i++)path([i*.11-.62,y-.1,.58],[i*.11-.62,y+.1,.58]);
          box(.48,y,.58,.25,.1,0);
        }
        break;
      default: // Interlocking tool paths
        for(let i=0;i<10;i++)ring(t=>{
          const a=t*2+i*tau/10,r=.72+.27*Math.cos(a);
          return [Math.cos(t)*r,Math.sin(t)*r,.27*Math.sin(a)];
        });
    }
    let length=0;
    const segments=[];
    for(const line of lines)for(let i=1;i<line.length;i++){
      const a=line[i-1],delta=line[i].map((v,k)=>v-a[k]);
      const size=Math.hypot(...delta);
      if(size)segments.push({a,delta,size,end:length+=size});
    }
    let j=0;
    return Array.from({length:1600},(_,i)=>{
      const distance=length*i/1600;
      while(segments[j].end<distance)j++;
      const {a,delta,size,end}=segments[j];
      return a.map((v,k)=>v+delta[k]*(1-(end-distance)/size));
    });
  }

  const wrap=document.createElement('div');
  wrap.className='skill-stage';
  const plot=document.createElement('div');
  plot.className='skill-plot';
  plot.setAttribute('aria-hidden','true');
  const caption=document.createElement('div');
  caption.className='plot-caption';
  plot.append(canvas,caption);
  list.before(wrap);
  const tabs=document.createElement('div');
  tabs.className='skill-tabs';
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Skill categories');
  wrap.append(tabs,plot,list);
  const groups=[
    ['Automation',[1,2,3,4],'M3 19h18M6 19v-5l5-5 4 3 4-5M6 6h4M8 4v4'],
    ['Web',[0,5,6],'M8 6l-6 6 6 6m8-12 6 6-6 6M14 4l-4 16'],
    ['Software',[7,8],'M3 4h18v13H3zM9 21h6m-3-4v4M7 8l3 3-3 3m6 0h4'],
    ['Tools',[9,10],'M4 4h16v6H4zM4 14h16v6H4zM7 7h2m-2 10h2']
  ];
  const buttons=groups.map(([name,items,icon])=>{
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+icon+'"/></svg>'+name;
    button.addEventListener('click',()=>{
      buttons.forEach(other=>other.setAttribute('aria-pressed',String(button===other)));
      rows.forEach((row,i)=>row.hidden=!items.includes(i));
      select(items[0]);
    });
    tabs.append(button);
    return button;
  });
  const shapes=rows.map((_,i)=>model(i));
  let index=-1, active=false, frame=0, start=0, last=0;
  let size=0, yaw=.46, pitch=.32, pointerX=0, pointerY=0;
  const points=shapes[0].map(p=>p.slice());
  let from=points;
  const clamp=n=>Math.min(1,Math.max(0,n));
  function select(i){
    if(index===i)return;
    if(index>=0)rows[index].classList.remove('tracking');
    from=points.map(p=>p.slice());
    index=i;
    start=performance.now();
    rows[i].classList.add('tracking');
    caption.textContent=String(i+1).padStart(2,'0')+' / '+rows[i].querySelector('b').textContent;
    if(reduced.matches)draw(start);
  }
  buttons[0].click();
  function draw(now){
    if(index<0 || !size)return;
    const still=reduced.matches;
    const t=still?0:now/1000;
    const progress=still?1:clamp((now-start)/830);
    const turn=progress*progress*(3-2*progress);
    yaw=still ? .43 : yaw+((.43+Math.sin(t*.72)*.26+pointerX)-yaw)*.11;
    pitch=still ? .33 : pitch+((.33+Math.cos(t*.6)*.12+pointerY)-pitch)*.11;
    const a=yaw+Math.sin(turn*Math.PI)*.6;
    const c=Math.cos(a),s=Math.sin(a),u=Math.cos(pitch),v=Math.sin(pitch);
    ctx.clearRect(0,0,size,size);
    const radius=size*.35, dot=Math.max(1.05,size/195);
    const scan=.5+.52*Math.sin(t*1.4);
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(progress<1){
        const q=clamp((progress-(i%37)/185)*1.25);
        const blend=q*q*(3-2*q);
        for(let k=0;k<3;k++)p[k]=from[i][k]+(shapes[index][i][k]-from[i][k])*blend;
      }else{
        const dest=shapes[index][i];
        p[0]=dest[0];p[1]=dest[1];p[2]=dest[2];
      }
      const x=p[0]*c-p[2]*s,z=p[0]*s+p[2]*c;
      const y=p[1]*u-z*v,depth=z*u+p[1]*v;
      const scale=radius/(1-depth*.12);
      const px=size*.5+x*scale,py=size*.5+y*scale;
      const lit=Math.abs(px/size-scan)<.045;
      ctx.fillStyle=lit?'#fff2d4':depth>0?'#ff8048':'#e65b27';
      ctx.globalAlpha=clamp(.76+depth*.32+(lit ? .25 : 0));
      ctx.fillRect(px,py,dot,dot);
    }
  }
  function animate(now){
    if(now-last>=32){draw(now);last=now}
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(!active || document.hidden || document.querySelector('#mobile-menu').open)return;

    draw(performance.now());
    if(!reduced.matches)frame=requestAnimationFrame(animate);
  }
  new ResizeObserver(()=>{
    size=canvas.clientWidth;
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=canvas.height=Math.round(size*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync()}).observe(wrap);
  plot.addEventListener('pointermove',e=>{
    const b=plot.getBoundingClientRect();
    pointerX=((e.clientX-b.left)/b.width-.5)*1.7;
    pointerY=((e.clientY-b.top)/b.height-.5);
  });
  plot.addEventListener('pointerleave',()=>{pointerX=pointerY=0});
  rows.forEach((row,i)=>row.addEventListener('pointerenter',e=>{
    select(i);
  }));
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.querySelector('#mobile-menu'),{attributes:true,attributeFilter:['open']});
})();
