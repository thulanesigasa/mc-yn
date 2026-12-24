import * as THREE from 'three';
import {WORDS} from './config.js';
import {initScene,fitCenteredWord,recenterCamera} from './scene.js';
import {createParticles,updateParticlesShaderUniforms,rotateParticles,changeShape,resetParticlesRotation} from './particles.js';
import {setupCamera} from './tracking.js';
import {createPalmZoom,palmCenter,palmSpan} from './hand-depth.js';
import {fireworks} from './fireworks.js';
import {holidayTrees} from './holiday-trees.js';

const get=id=>document.getElementById(id);
const {scene,camera,composer,controls,clock}=initScene();
await document.fonts.load('bold 160px Outfit');
const mesh=createParticles();scene.add(mesh);
const confetti=get('confetti'),ctx=confetti.getContext('2d');
const drawTrees=holidayTrees(get('holiday-trees'));
const velocity={x:0,y:0,z:0};
const depth=createPalmZoom();
let handDetected=false,zoomTarget=1,zoomCurrent=1,previous=null,paused=false,burstStart=-Infinity,drawBlast=null,active='HEY',raf,lastRenderTime=null;
const camRight=new THREE.Vector3(),camUp=new THREE.Vector3(),camForward=new THREE.Vector3();
function resize(){confetti.width=innerWidth;confetti.height=innerHeight}
resize();addEventListener('resize',resize);
function select(n){
  if(!Number.isInteger(n)||n<0||n>5)return;
  if(n===0){
    // The original word particles expand in 3D; colored confetti is layered above them.
    burstStart=performance.now();
    drawBlast=fireworks(confetti.width,confetti.height,burstStart,paused);
    document.querySelector('h1').textContent='Merry Christmas and Happy New Year!';
  }else{
    active=WORDS[n];changeShape(active,camera);
    // The next word settles immediately; the decorative confetti still finishes.
    burstStart=-Infinity;
    document.querySelector('h1').textContent=active;
    // Let a moving celebration finish even if another gesture changes the word.
    // A reduced-motion still is dismissed by the next gesture.
    if(paused){drawBlast=null;burstStart=-Infinity;}
  }
  if(paused)render(performance.now());
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^[0-5]$/.test(e.key))select(Number(e.key));
  else if(e.key.toLowerCase()==='c'){
    velocity.x=velocity.y=velocity.z=0;previous=null;
    depth.reset();zoomTarget=zoomCurrent=1;
    recenterCamera();resetParticlesRotation(camera);
    render(performance.now(),true);
  }
});
function move(hand,aspect=1,reset=false){
  if(reset)depth.reset();
  handDetected=!!hand;
  zoomTarget=depth.update(hand,aspect);
  if(!hand){previous=null;return}
  // Move/rotate using the palm centre, not extending fingertips.
  const center=palmCenter(hand);
  if(!center){previous=null;return}
  const span=palmSpan(hand,aspect);
  if(span===null){previous=null;return}
  const p={...center,span,angle:Math.atan2(hand[5].y-hand[17].y,(hand[5].x-hand[17].x)*aspect)};
  if(previous){
    const x=THREE.MathUtils.lerp(previous.x,p.x,.2),y=THREE.MathUtils.lerp(previous.y,p.y,.2);
    const smoothedSpan=THREE.MathUtils.lerp(previous.span,p.span,.2);
    const growth=smoothedSpan/previous.span;
    // A palm moving along the optical axis grows around the image centre;
    // subtract that expected motion so depth zoom doesn't also steer rotation.
    const dx=x-(.5+(previous.x-.5)*growth),dy=y-(.5+(previous.y-.5)*growth);
    if(Math.abs(dx)>.005||Math.abs(dy)>.005){
      if(Math.abs(dx)>Math.abs(dy))velocity.y-=dx*3.5;else velocity.x+=dy*3.5;
    }
    let angle=p.angle-previous.angle;
    if(angle>Math.PI)angle-=2*Math.PI;if(angle<-Math.PI)angle+=2*Math.PI;
    velocity.z=THREE.MathUtils.lerp(velocity.z,-angle*1.5,.3);
    previous={x,y,span:smoothedSpan,angle:p.angle};
  }else previous=p;
}
setupCamera(get('camera'),get('status'),get('notice'),get('camera-preview'),select,move);
function render(now,holdPose=false){
  const elapsed=now-burstStart;
  const burst=elapsed>=0&&elapsed<1600?Math.sin(Math.PI*Math.min(1,elapsed/1600))*.85:0;
  updateParticlesShaderUniforms(paused?0:clock.getElapsedTime(),!paused&&handDetected,paused?0:burst);
  const delta=lastRenderTime===null?16:Math.max(0,Math.min(250,now-lastRenderTime));
  lastRenderTime=now;
  zoomCurrent=paused?1:THREE.MathUtils.lerp(zoomCurrent,zoomTarget,1-Math.exp(-delta/130));
  if(!paused&&!holdPose){
    camRight.set(1,0,0).applyQuaternion(camera.quaternion).normalize();
    camUp.set(0,1,0).applyQuaternion(camera.quaternion).normalize();
    camForward.set(0,0,-1).applyQuaternion(camera.quaternion).normalize();
    rotateParticles(camUp,camRight,camForward,velocity);
    velocity.x=THREE.MathUtils.clamp(velocity.x,-.06,.06)*.92;
    velocity.y=THREE.MathUtils.clamp(velocity.y,-.06,.06)*.92;
    velocity.z=THREE.MathUtils.clamp(velocity.z,-.035,.035)*.96;
    controls.autoRotate=!handDetected;controls.autoRotateSpeed=handDetected?0:1;
    controls.update();
  }
  fitCenteredWord(mesh,zoomCurrent);
  composer.render();ctx.clearRect(0,0,confetti.width,confetti.height);
  if(drawBlast)drawBlast(ctx,now);
  drawTrees(now,paused);
}
function loop(now){render(now);raf=requestAnimationFrame(loop)}
const motion=get('motion'),full=get('full'),pref=matchMedia('(prefers-reduced-motion: reduce)');
function label(button,value){button.title=value;button.setAttribute('aria-label',value)}
function pause(value){
  paused=value;cancelAnimationFrame(raf);document.body.classList.toggle('paused',value);
  label(motion,value?'Play animation':'Pause animation');
  motion.querySelector('path').setAttribute('d',value?'M7 5l11 7-11 7Z':'M8 5v14M16 5v14');
  drawBlast=null;burstStart=-Infinity;
  if(value)render(performance.now());else raf=requestAnimationFrame(loop);
}
pause(pref.matches);pref.onchange=e=>pause(e.matches);motion.onclick=()=>pause(!paused);
full.hidden=!document.fullscreenEnabled;if(full.hidden)full.style.display='none';
full.onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{get('notice').textContent='Fullscreen unavailable.'}};
document.onfullscreenchange=()=>label(full,document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');
addEventListener('resize',()=>{if(paused)render(performance.now())});
