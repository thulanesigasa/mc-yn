import {setupCamera} from './tracking.js';
import {createScene} from './scene.js';

const get=id=>document.getElementById(id);
const scene=createScene(get('scene'));
const words=['Merry Christmas','Merry','Christmas','Happy','Happy','New Year'];
const buttons=[];
function select(n){
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===n)));
  document.querySelector('h1').textContent=n?words[n]:'Merry Christmas and Happy New Year!';
  scene.show(words[n],n===0);
}
for(const n of [1,2,3,4,5,0]){
  const button=buttons[n]=document.createElement('button');
  button.innerHTML='<b>'+(n||'✷')+'</b>'+(n?words[n]:'Blast');
  button.setAttribute('aria-label',n?n+' finger'+(n===1?'':'s')+', '+words[n]:'Fist, celebration blast');
  button.setAttribute('aria-keyshortcuts',String(n));
  button.title=n?'Press '+n:'Make a fist or press 0';
  button.setAttribute('aria-pressed','false');
  button.onclick=()=>select(n);
  get('gestures').append(button);
}
document.addEventListener('keydown',e=>{
  if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[0-5]$/.test(e.key))select(Number(e.key));
});
setupCamera(get('camera'),get('status'),select);
const motion=get('motion'), full=get('full');
function label(button,value){button.title=value;button.setAttribute('aria-label',value)}
const media=matchMedia('(prefers-reduced-motion: reduce)');
function pause(value){
  scene.pause(value);
  label(motion,value?'Play animation':'Pause animation');
  motion.querySelector('path').setAttribute('d',value?'M7 5l11 7-11 7Z':'M8 5v14M16 5v14');
}
pause(media.matches);
media.onchange=e=>pause(e.matches);
motion.onclick=()=>pause(!scene.paused);
full.hidden=!document.fullscreenEnabled;
if(full.hidden)full.style.display='none';
full.onclick=async()=>{
  try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
  catch{get('status').textContent='Fullscreen unavailable in this browser.'}
};
document.onfullscreenchange=()=>label(full,document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');