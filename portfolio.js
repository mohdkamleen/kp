const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nav = one('nav');
const toggle = one('.menu');
function menu(open) {
  nav.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
}
toggle.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
const sections = all('nav a,.talk').map(a=>[a,one(a.hash)]);
let queued = false;
function update(){
  queued = false;
  const distance = document.documentElement.scrollHeight - innerHeight;
  const progress = Math.max(0,Math.min(1,scrollY/Math.max(distance,1)));
  document.documentElement.style.setProperty('--scroll',progress);
  const current = progress >= .999 ? sections.at(-1) : sections.filter(([,s])=>s.getBoundingClientRect().top < 145).pop();
  sections.forEach(pair=>{
    if (pair === current) pair[0].setAttribute('aria-current','location');
    else pair[0].removeAttribute('aria-current');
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
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  activeGroup=btn.dataset.filter;
  renderProjects();
  if(!reduced.matches) one('.list').animate([{opacity:.4,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300});
}
filters.forEach(btn=>btn.onclick=()=>{
  tabIndex=-1;
  selectFilter(btn);
});

// Reveal each section as it enters the frame, with staggered labels and copy.
const ease = 'cubic-bezier(.17,.8,.22,1)';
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
const landmarks=all('#skills,#experience,#education,#contact');
let holdUntil=0;
const visited=new Set();
function advancePage(now,delta){
  if(now<holdUntil)return;
  for(const section of landmarks){
    if(visited.has(section))continue;
    const gap=section.querySelector('.heading,small').getBoundingClientRect().top-one('header').offsetHeight-26;
    if(gap< -2){visited.add(section);continue}
    if(gap<=delta){
      visited.add(section);
      holdUntil=now+({skills:5500,experience:6500,education:5500,contact:4000})[section.id];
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

// One conveyor cycle moves the containers by exactly one station pitch.
const factory=one('.factory');
const scanTotal=one('#scan-total');
const cycleMs=Number(getComputedStyle(factory).getPropertyValue('--cycle-ms')) || 4500;
let scanTimer;
function updateCounter(){
  clearTimeout(scanTimer);
  // Measure from navigation, so throttled background tabs never lose scans.
  const elapsed=performance.now();
  const total=String(Math.floor(elapsed/cycleMs)).padStart(4,'0');
  if(scanTotal.textContent!==total){
    scanTotal.textContent=total;
    if(!reduced.matches && !document.hidden)
      scanTotal.animate([{boxShadow:'0 0 18px #ff632e99',color:'#fff'},{boxShadow:'none',color:'#ff632e'}],{duration:550});
  }
  scanTimer=setTimeout(updateCounter,Math.ceil(cycleMs-elapsed%cycleMs));
}
function syncConveyor(){
  for(const animation of factory.getAnimations({subtree:true})){
    if(['conveyor','tread','scan'].includes(animation.animationName))animation.startTime=0;
  }
  updateCounter();
}
syncConveyor();
document.addEventListener('visibilitychange',updateCounter);
window.addEventListener('pageshow',syncConveyor);
reduced.addEventListener('change',syncConveyor);
