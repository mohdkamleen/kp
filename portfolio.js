const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toggle=one('.menu');
const drawer=one('#mobile-menu');
const mobile=matchMedia('(max-width:760px)');
const sections=all('#nav a,.talk').map(a=>[a,one(a.hash)]);
one('.menu-brand').append(one('.logo svg').cloneNode(true));
const mobileLinks=sections.map(([link],i)=>{
  const item=document.createElement('a');
  item.href=link.hash;
  item.style.setProperty('--order',i);
  const name=link.classList.contains('talk')?'Contact':link.textContent;
  item.innerHTML='<span aria-hidden="true">0'+(i+1)+'</span><b>'+name+'</b><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>';
  one('.menu-links').append(item);
  return item;
});
function closeMenu(){
  if(!drawer.open)return;
  drawer.close();
  toggle.setAttribute('aria-expanded','false');
}
toggle.onclick=()=>{
  if(!mobile.matches)return;
  schedule();
  drawer.showModal();
  drawer.scrollTop=0;
  toggle.setAttribute('aria-expanded','true');
};
one('.dismiss').onclick=closeMenu;
drawer.addEventListener('cancel',e=>{e.preventDefault();closeMenu()});
drawer.addEventListener('click',e=>{
  if(e.target.closest('a'))closeMenu();
});
mobile.addEventListener('change',closeMenu);
const timelineRows=all('.history .row');
const hero=one('#about');
let queued = false;
function update(){
  queued = false;
  const distance = document.documentElement.scrollHeight - innerHeight;
  const progress = Math.max(0,Math.min(1,scrollY/Math.max(distance,1)));
  document.documentElement.style.setProperty('--scroll',progress);
  if(!reduced.matches){
    const end=Math.min(1,scrollY/hero.offsetHeight);
    hero.style.setProperty('--departure',end);
    for(const row of timelineRows){
      const box=row.getBoundingClientRect();
      const fill=Math.max(0,Math.min(1,(innerHeight*.62-box.top)/box.height));
      row.style.setProperty('--fill',fill);
      row.classList.toggle('reached',fill>0);
    }
  }
  const current = progress >= .999 ? sections.at(-1) : sections.filter(([,s])=>s.getBoundingClientRect().top < 145).pop();
  sections.forEach((pair,index)=>{
    for(const link of [pair[0],mobileLinks[index]]){
      if(pair===current)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  });
}
function schedule(){
  if (!queued) requestAnimationFrame(update);
  queued = true;
}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
new ResizeObserver(schedule).observe(document.body);
update();
reduced.addEventListener('change',schedule);
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
function showTime(){one('#clock').textContent = clock.format(new Date())+' IST'}
showTime();
setInterval(showTime,15000);
const filters = all('[data-filter]');
const cards = all('details');
const more=one('#more-projects');
let activeGroup='-1';
function renderProjects(expanded=false){
  const isAll=activeGroup==='-1';
  const matching=cards.filter(c=>isAll || c.dataset.group===activeGroup);
  const preview=isAll?matching.filter(c=>c.hasAttribute('data-featured')):matching.slice(0,5);
  const shown=expanded?matching:preview;
  cards.forEach(card=>{
    const index=shown.indexOf(card);
    card.hidden=index<0;
    if(card.hidden)card.open=false;
    else card.querySelector('small').textContent=String(index+1).padStart(2,'0');
  });
  more.hidden=matching.length<=preview.length;
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent=expanded?'Show fewer projects':'Show all '+matching.length+' projects';
}
renderProjects();
more.onclick=()=>{
  const expand=more.getAttribute('aria-expanded')!=='true';
  renderProjects(expand);
  if(!expand)one('#projects').scrollIntoView({behavior:'instant'});
};
function selectFilter(btn){
  const old=one('.filters [aria-pressed=true]').getBoundingClientRect();
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  activeGroup=btn.dataset.filter;
  renderProjects();
  if(mobile.matches){
    // Keep the selected category visible without shifting the page during the tour.
    const left=btn.offsetLeft-3, right=left+btn.offsetWidth+6;
    const current=filterBar.scrollLeft;
    const target=Math.max(right-filterBar.clientWidth,Math.min(current,left));
    if(target!==current)filterBar.scrollTo({left:target,behavior:reduced.matches?'instant':'smooth'});
  }
  if(reduced.matches)return;
  const next=btn.getBoundingClientRect();
  if(old.width && Math.abs(old.top-next.top)<3){
    const marker=document.createElement('span');
    marker.className='glider';
    marker.setAttribute('aria-hidden','true');
    btn.append(marker);
    marker.animate([{transform:'translateX('+(old.left-next.left)+'px) scaleX('+old.width/next.width+')'},
      {transform:'none'}],{duration:420,easing:ease}).onfinish=()=>marker.remove();
  }
  cards.filter(c=>!c.hidden).forEach((card,i)=>{
    card.animate([{opacity:.24,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
      {duration:420,delay:i*42,fill:'backwards',easing:ease});
  });
}
filters.forEach(btn=>btn.onclick=()=>{
  tabIndex=-1;
  selectFilter(btn);
});

// Reveal each section as it enters the frame, with staggered labels and copy.
const ease = 'cubic-bezier(.17,.8,.22,1)';
// Draw a different signal beside each section title.
const traces=[
  'M0 25H55L75 5H122L142 25H184L204 45H250L270 25H320',
  'M0 25H51V8H82V42H110V25H150V8H177V42H205V25H235V8H265V25H320',
  'M0 25H65L85 42L113 6L139 42L165 6L190 42L211 25H320',
  'M0 42H60V33H120V23H180V13H240V5H320'
];
all('.heading').forEach((heading,i)=>{
  const d=traces[i];
  if(!d)return;
  heading.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="signal" viewBox="0 0 320 50" fill="none">'+
    '<path d="'+d+'" stroke="#494642"/><path d="'+d+'" pathLength="100" stroke="#ff723d" stroke-width="2"/></svg>');
});
function entrance(el, start, delay=0, duration=720) {
  if (!el || reduced.matches || el.matches(':focus-within')) return;
  el.animate([start,{opacity:1,transform:'none',clipPath:'inset(0%)'}],
    {duration,delay,easing:ease,fill:'backwards'});
}
const up = {opacity:0,transform:'translateY(22px)'};
const slide = {opacity:0,transform:'translateX(-22px)'};
const unveil = {opacity:0,transform:'translateY(22px)',clipPath:'inset(0 0 95% 0)'};
const observer = new IntersectionObserver(entries=>{
  let n=0;
  for (const {isIntersecting,target} of entries) {
    if(!isIntersecting) continue;
    observer.unobserve(target);
    const delay=Math.min(4,n++)*65;
    if(target.matches('.heading')) {
      entrance(target.firstElementChild,slide);
      entrance(target.lastElementChild,unveil,55,850);
    } else if(target.matches('.row')){
      entrance(target.firstElementChild,slide,delay);
      entrance(target.lastElementChild,up,delay+85);
    } else if(target.matches('details')){
      entrance(target.querySelector('summary'),{opacity:0,transform:'translateX(-16px)',clipPath:'inset(0 40% 0 0)'},delay);
    } else if(target.matches('.filters,.meta,footer')){
      [...target.children].forEach((el,i)=>entrance(el,up,i*70));
    } else entrance(target,target.matches('h2,.mail')?unveil:up,delay);
  }
},{rootMargin:'0px 0px -16px 0px'});
all('.heading,.row,.meta,.filters,details,.lead,#contact>*,footer').forEach(el=>observer.observe(el));

// Keep native scrolling. Only the play control may restart an interrupted tour.
const tour=one('.tour');
let running=false,frame=0,previous=0,position=0,expected=0,waitUntil=0;
const filterBar=one('.filters');
let tabIndex=-1, nextTab=0, remaining=0, passedTabs=false;
const landmarks=all('#skills,#experience,#load-test,#education,#contact');
let holdUntil=0;
const visited=new Set();
function advancePage(now,delta){
  if(now<holdUntil)return;
  for(const section of landmarks){
    if(visited.has(section))continue;
    const anchor=section.querySelector('.heading,.test-rig,small');
    const gap=anchor.getBoundingClientRect().top-one('header').offsetHeight-26;
    if(gap< -2){visited.add(section);continue}
    if(gap<=delta){
      visited.add(section);
      holdUntil=now+({skills:5500,'load-test':6000,experience:6500,education:5500,contact:4000})[section.id];
      return;
    }
    break;
  }
  // Hold the page in place while the category tabs cycle once.
  const top=scrollY+filterBar.getBoundingClientRect().top;
  const stop=Math.max(0,top-one('header').offsetHeight-28);
  if(!passedTabs && position+delta>=stop){
    if(tabIndex<0){
      tabIndex=0;
      selectFilter(filters[0]);
      nextTab=now+2300;
    }else if(now>=nextTab){
      tabIndex++;
      if(tabIndex===filters.length){
        selectFilter(filters[0]);
        passedTabs=true;
        tabIndex=-1;
      }else{
        selectFilter(filters[tabIndex]);
        nextTab=now+3200;
      }
    }
    return;
  }
  position=Math.min(document.documentElement.scrollHeight-innerHeight,position+delta);
  window.scrollTo({top:position,behavior:'instant'});
  expected=scrollY;
}
function indicate(active){
  running=active;
  const label=active?'Pause auto-scroll':'Play auto-scroll';
  tour.title=label;
  tour.setAttribute('aria-label',label);
  tour.querySelector('path').setAttribute('d',active?'M3 2H7V14H3ZM9 2H13V14H9Z':'M4 2L14 8 4 14Z');
  tour.classList.toggle('playing',active);
}
function stopTour(){
  if (!running) return;
  cancelAnimationFrame(frame);
  remaining=Math.max(0,nextTab-performance.now());
  indicate(false);
}
function advance(now){
  if(!running)return;
  if(Math.abs(scrollY-expected)>1.5) return stopTour();
  const end=document.documentElement.scrollHeight-innerHeight;
  if(position>=end-.5) return stopTour();
  if(now>=waitUntil){
    const dt=Math.min(50,now-previous);
    const speed=Math.min(30,Math.max(21.6,innerHeight*.0336));
    advancePage(now,speed*dt/1000*Math.min(1,(now-waitUntil)/900));
  }
  previous=now;
  frame=requestAnimationFrame(advance);
}
function startTour(delay=0){
  if(running)return;
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-1){
    window.scrollTo({top:0,behavior:'instant'});
    delay=2200;
  }
  if(Math.abs(scrollY-expected)>1.5 || scrollY===0){
    visited.clear();
    holdUntil=0;
  }
  if(tabIndex>=0 && Math.abs(scrollY-expected)<2){
    nextTab=performance.now()+remaining;
  }else{
    tabIndex=-1;
    passedTabs=filterBar.getBoundingClientRect().top < one('header').offsetHeight+20;
  }
  position=expected=scrollY;
  previous=performance.now();
  waitUntil=previous+delay;
  indicate(true);
  frame=requestAnimationFrame(advance);
}
tour.hidden=false;
tour.onclick=()=>running?stopTour():startTour();
for(const type of ['wheel','touchstart','pointerdown','keydown','click']){
  window.addEventListener(type,event=>{
    if(type!=='wheel' && tour.contains(event.target) &&
       (type!=='keydown'||[' ','Enter'].includes(event.key)))return;
    stopTour();
  },{passive:true,capture:true});
}
addEventListener('hashchange',stopTour);
addEventListener('pagehide',stopTour);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTour()});
reduced.addEventListener('change',stopTour);
function firstVisitTour(){
  if(document.hidden)return;
  document.removeEventListener('visibilitychange',firstVisitTour);
  const key='kp.portfolio.visited';
  try{
    if(localStorage.getItem(key)!==null)return;
    localStorage.setItem(key,'1');
  }catch{
    // Keep manual playback available when the browser blocks storage.
    return;
  }
  if(!location.hash && !reduced.matches && scrollY===0)startTour(3500);
}
if(document.hidden)document.addEventListener('visibilitychange',firstVisitTour);
else firstVisitTour();

// A predictable inspection fault demonstrates the rework route.
const rejectSeat=serial=>serial>0&&serial%5===0;
function seatDetails(started){
  const hour=new Date(started+330*60000).getUTCHours();
  const shift=hour>=6&&hour<14?0:hour>=14&&hour<22?1:2;
  return {frame:'SF-'+started.toString(36).toUpperCase(),shift:'ABC'[shift],
    operator:['Aarav Singh','Neha Verma','Kabir Ali'][shift]};
}
const seatPitch=6;
const seatStart=serial=>Math.round(performance.timeOrigin)+serial*seatPitch*1000;
function createProductionLog(){
  const key='kp.seats.v1', limit=50;
  const body=one('#log-rows'), mode=one('#log-mode');
  let records=[], persistent=true;
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(saved))records=saved.filter(r=>r&&Number.isSafeInteger(r.stamp)&&r.stamp>0&&r.stamp<=Date.now()&&Number.isSafeInteger(r.serial)).slice(0,limit);
  }catch{persistent=false}
  function render(){
    mode.textContent=persistent?'Simulation · Local storage':'Simulation · Session only';
    if(!records.length){
      body.rows[0].cells[0].textContent=reduced.matches?'Play the robot to start logging scans.':'Waiting for the first scan…';
      return;
    }
    const fragment=document.createDocumentFragment();
    for(const {stamp,serial,started} of records){
      const ist=new Date(stamp+330*60000);
      const {frame,shift,operator}=seatDetails(Number.isSafeInteger(started)?started:stamp);
      const date=ist.toISOString().slice(0,19).replace('T',' ');
      const row=document.createElement('tr');
      const qr='MK-'+stamp.toString(36).toUpperCase();
      const failed=rejectSeat(serial);
      row.classList.toggle('ng',failed);
      for(const value of [qr,date,shift,operator,frame,'Complete',failed?'NG':'OK']){
        row.insertCell().textContent=value;
      }
      fragment.append(row);
    }
    body.replaceChildren(fragment);
    all('[data-report]').forEach(button=>button.disabled=false);
  }
  render();
  return (count,latest,interval,serial)=>{
    const batch=Array.from({length:Math.min(count,limit)},(_,i)=>({
      stamp:latest-i*interval,serial:serial-i,started:seatStart(serial-i)
    }));
    records=batch.concat(records).slice(0,limit);
    if(persistent){
      try{localStorage.setItem(key,JSON.stringify(records))}
      catch{persistent=false}
    }
    render();
  };
}

// A single clock carries each part from the arm to the scanner and truck.
// Each pitch advances one seat through assembly, load testing and final scan.
const productionLine=(()=>{
  const pitch=seatPitch;
  const factory=one('.factory');
  const shaft=one('.transfer-window'), trays=one('.transfer-trays');
  const arm=one('.weld-arm'), elbow=one('.elbow'), torch=one('.torch'), sparks=one('.sparks');
  const cushion=one('.upholstery'), fitting=one('.fitting-press'), result=one('.inspection');
  const trimLoad=one('.trim-load'), trimNext=one('.trim-next'), tread=one('.trim-tread');
  const reader=one('.frame-reader'), beam=one('.read-beam'), tap=one('.tap-hand');
  const progress=one('.panel-status span'), action=one('#cell-action'), steps=all('.panel-process span');
  const operator=one('#cell-operator'), shift=one('#cell-shift'), frameId=one('#cell-frame');
  let displayKey='';
  one('.trim-rollers').innerHTML=Array.from({length:10},(_,i)=>
    '<circle cx="'+(249+i*30)+'" cy="150" r="9" fill="#16191d" stroke="#777e88"/>'+
    '<circle cx="'+(249+i*30)+'" cy="150" r="3" fill="#949ba5"/>').join('');
  const [incoming,current,finished]=trays.children;
  const logScans=createProductionLog();
  const stations=new Set();
  const test=one('#load-test'), seat=one('.test-seat'), pad=one('.test-pad'), piston=one('.test-piston');
  const testFrame=one('#test-frame'), testState=one('#test-state'), lamp=one('.test-lamp');
  const forceLabel=one('#test-force'), depthLabel=one('#test-depth');
  const trace=one('#force-trace'), tip=one('#force-tip');
  const scanTotal=one('#scan-total'), truckTotal=one('#truck-total');
  const carrier=one('.carrier'), part=one('.boxes'), label=one('.applied');
  const paper=one('.paper'), press=one('.applicator'), led=one('.printer-led');
  const belt=one('.belt'), laser=one('.laser'), out=one('.outfeed');
  const truck=one('.truck'), cargo=all('.cargo');
  let offset=0, start=0, stopped=reduced.matches, frame;
  const time=()=>offset+(stopped?0:(performance.now()-start)/1000);
  const move=(node,x,y=0)=>node.setAttribute('transform','translate('+x+' '+y+')');
  const show=(node,on)=>node.style.visibility=on?'visible':'hidden';
  let logged=0, timer;
  function recordScans(){
    clearTimeout(timer);
    const elapsed=time(), stroke=Math.floor(elapsed/pitch);
    const scanned=Math.max(0,stroke-3);
    if(scanned>logged){
      logScans(scanned-logged,Date.now()-Math.round((elapsed%pitch)*1000),pitch*1000,scanned);
      logged=scanned;
    }
    if(!stopped)timer=setTimeout(recordScans,Math.ceil((pitch-elapsed%pitch)*1000));
  }
  function draw(){
    const elapsed=time();
    const stroke=Math.floor(elapsed/pitch), t=elapsed%pitch;
    if(stations.has(shaft)){
      // Hold the tray through both welds and cushion fitting.
      const still=reduced.matches&&stopped;
      const ramp=(a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
      const travel=1-Math.pow(1-ramp(0,1.9),2)+Math.pow(ramp(4.1,6),2);
      move(trays,140,still?120:12+108*travel);
      show(incoming,!still);
      show(current,still||stroke>=1);
      show(finished,!still&&stroke>=2);
      const active=stroke>=1&&!still;
      const reach=active?ramp(1.5,1.95)-ramp(2.95,3.3):0;
      const x=84+31*reach, y=77+15*reach+44*(ramp(2.25,2.65)-ramp(2.95,3.3))*reach;
      // Two rigid links from the fixed pivot to the torch handle.
      const dx=x-19-25, dy=y-13-162, distance=Math.hypot(dx,dy);
      const height=Math.sqrt(55*55-distance*distance/4);
      const ex=25+dx/2+dy*height/distance, ey=162+dy/2-dx*height/distance;
      arm.setAttribute('d','M25 162L'+ex+' '+ey+'L'+(x-19)+' '+(y-13));
      move(elbow,ex,ey);
      move(torch,x,y);
      show(sparks,active&&((t>1.95&&t<2.25)||(t>2.65&&t<2.95)));
      sparks.setAttribute('transform','rotate('+t*360+') scale('+(.8+.23*Math.sin(t*90))+')');
      // The next cover advances one conveyor pitch while the frame is welded.
      const smooth=u=>u*u*(3-2*u);
      const feed=active?smooth(ramp(.24,2.85)):0;
      const seatIn=active?smooth(ramp(3.13,3.86)):0;
      const retract=active?smooth(ramp(3.9,4.55)):0;
      move(trimLoad,435-150*feed);
      move(trimNext,585-150*feed);
      tread.setAttribute('stroke-dashoffset',150*feed);
      show(trimLoad,!active||t<3.13);
      show(cushion,still||(active&&t>=3.13));
      move(cushion,still?0:145*(1-seatIn),0);
      const clamp=active?smooth(ramp(2.86,3.13))-smooth(ramp(3.9,4.17)):0;
      move(fitting,325-145*(seatIn-retract),87);
      fitting.lastElementChild.setAttribute('transform','translate(0 '+(-56*(1-clamp))+') scale(1 '+(.2+.8*clamp)+')');
      fitting.firstElementChild.setAttribute('d','M0 -62V'+(-56*(1-clamp)));

      const reading=active&&t>=.64&&t<1.54;
      show(reader,reading);
      move(beam,0,55+78*ramp(.64,1.54));
      const confirm=active?ramp(1.22,1.55)-ramp(1.7,1.98):0;
      tap.style.opacity=confirm;
      tap.style.transform='translateY('+(1-confirm)*10+'px) scale('+(1-.15*confirm)+')';
      progress.style.transform='scaleX('+(still?1:active?t/pitch:0)+')';
      const stage=still?6:!active?0:t<.64?1:t<1.54?2:t<1.95?3:t<3.13?4:t<3.9?5:6;
      const key=stroke+'-'+stage;
      if(key!==displayKey){
        displayKey=key;
        const details=seatDetails(seatStart(stroke));
        operator.textContent=details.operator;
        shift.textContent=details.shift;
        frameId.textContent=still?'Demo':stage<2?'Awaiting scan':stage===2?'Reading…':details.frame;
        action.textContent=['Waiting for frame','Frame received','Scanning frame','Operator confirmed','Welding frame','Fitting trim','Assembly complete'][stage];
        steps.forEach((node,i)=>{
          const end=[3,5,6][i];
          node.classList.toggle('doing',stage>=[2,4,5][i]&&stage<end);
          node.classList.toggle('done',stage>=end);
        });
      }
    }
    if(stations.has(test))drawTest(stroke-1,t);
    if(stations.has(factory))drawDispatch(stroke-2,t);
    if(stations.size&&!document.hidden&&!stopped)frame=requestAnimationFrame(draw);
  }
  function drawTest(serial,t){
    const still=reduced.matches&&stopped;
    const active=serial>0;
    const ramp=(a,b,u=t)=>{
      const v=Math.min(1,Math.max(0,(u-a)/(b-a)));
      return v*v*(3-2*v);
    };
    const compression=u=>ramp(1.85,2.85,u)-ramp(3.45,4.15,u);
    const failed=rejectSeat(serial);
    const pressure=active?compression(t):0;
    const depth=(failed?23:14)*pressure;
    const approach=active?ramp(1,1.85)-ramp(4.15,4.95):0;
    const travel=active?190*(ramp(0,1)-1+ramp(5,6)):0;
    show(seat,active||still);
    seat.setAttribute('transform','translate(187.54 '+(107+travel)+') scale(1.22)');
    pad.setAttribute('transform','translate(0 49) scale(1 '+(1-depth/50)+') translate(0 -49)');
    move(piston,0,62*approach+31*1.22*depth/50);
    const status=!active?'Idle':t<1?'Positioning':t<1.85?'Lowering':t<3.45?'Testing':t<4.15?'Releasing':failed?'NG / Rework':'OK / Passed';
    const color=active&&t>=4.15?(failed?'#ff7263':'#93ebbe'):'#ff854c';
    const write=(node,value)=>{if(node.textContent!==value)node.textContent=value};
    write(testFrame,active?seatDetails(seatStart(serial)).frame:'Awaiting seat');
    write(testState,status);
    testState.style.color=color;
    lamp.setAttribute('fill',color);
    write(forceLabel,Math.round(600*pressure)+' N');
    write(depthLabel,depth.toFixed(1)+' mm');
    const x=active?t*53:0;
    let path='M0 58';
    for(let i=2;i<x;i+=2)path+='L'+i+' '+(58-46*compression(i/53)).toFixed(1);
    trace.setAttribute('d',path+'L'+x+' '+(58-46*pressure));
    tip.setAttribute('cx',x);
    tip.setAttribute('cy',58-46*pressure);
  }
  function drawDispatch(cycle,t){
    const ramp=(a,b)=>{
      const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    // The first tray arrives after pickup and descent.
    const active=cycle>=1;
    const lift=active?-202*(1-ramp(0,1.32)):0;
    const feed=ramp(1.38,2.55), scan=ramp(4.42,6);
    // Return the empty platform only once the part has cleared both rails.
    move(carrier,0,lift-202*ramp(2.6,4.7));
    show(part,active);
    move(part,-147+177*feed+190*scan,lift);
    belt.setAttribute('stroke-dashoffset',-176*feed-192*scan);
    const applied=t>=3.64;
    show(label,active&&applied);
    paper.style.opacity=active&&!applied?'1':'0';
    move(paper,0,-24*(1-ramp(2.55,3.05)));
    move(press,0,active?64*(ramp(3.08,3.58)-ramp(3.76,4.34)):0);
    led.setAttribute('fill',active&&t>3.58&&t<4.42?'#9ce9b4':'#ff632e');
    laser.style.opacity=(active&&t>5.55)||(cycle>=2&&t<.12)?'1':'.1';

    // Fill the far end of the roller bed first, leaving the entry clear.
    const scanned=Math.max(0,cycle-1);
    const failed=rejectSeat(scanned);
    const accepted=scanned-Math.floor(scanned/5);
    const slot=(accepted+2)%3;
    const full=scanned>0&&!failed&&slot===2;
    const swapped=full&&t>=4.15;
    const decision=failed?'NG':'OK';
    if(result.textContent!==decision)result.textContent=decision;
    show(result,scanned>0&&t<4.4);
    result.setAttribute('fill',failed?'#ff665e':'#8cf1ac');
    show(out,scanned>0&&t<(failed?3.7:2.2));
    if(failed){
      move(out,-212*ramp(1.54,3.45),112*ramp(.34,1.54));
      out.style.opacity=1-ramp(3.28,3.7);
    }else{
      move(out,(323-slot*88)*ramp(.34,2.2));
      out.style.opacity=1;
    }
    const loaded=failed?accepted%3:scanned&&!swapped?slot+Number(t>=2.2):0;
    cargo.forEach((node,i)=>show(node,i<loaded));
    move(truck,!full?0:swapped?450*(1-ramp(4.15,5.94)):450*ramp(2.42,4.15));
    const sent=Math.floor(accepted/3)-Number(full&&!swapped);
    const total=String(scanned).padStart(4,'0');
    if(scanTotal.textContent!==total){
      scanTotal.textContent=total;
      if(!reduced.matches)scanTotal.animate([{color:'#fff',boxShadow:'0 0 18px #ff632e99'},{color:'#ff632e',boxShadow:'none'}],{duration:550});
    }
    const dispatch=String(sent).padStart(3,'0');
    if(truckTotal.textContent!==dispatch)truckTotal.textContent=dispatch;
  }
  function sync(){
    cancelAnimationFrame(frame);
    recordScans();
    draw();
  }
  function pause(value){
    offset=time();
    start=performance.now();
    stopped=value;
    sync();
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting)stations.add(entry.target);
      else stations.delete(entry.target);
    }
    sync();
  });
  observer.observe(shaft);
  observer.observe(test);
  observer.observe(factory);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  reduced.addEventListener('change',()=>pause(reduced.matches));
  sync();
  return {pitch,time,pause};
})();
