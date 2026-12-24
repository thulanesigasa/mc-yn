import test from 'node:test';
import assert from 'node:assert/strict';
import {countFingers,gestureFilter} from './src/js/tracking.js';

function landmarks(count,mirror){
  const points=[];
  function put(i,x,y){points[i]={x:.5+mirror*x/10,y:.9-y/10,z:0}}
  put(0,0,0);
  put(2,-1.6,1);
  put(3,-2,1.5);
  if(count===5)put(4,-3.5,2);
  else put(4,-1,2);
  for(let i=0;i<4;i++){
    const base=5+i*4;
    put(base,i-1.5,3);
    put(base+1,i-1.5,4);
    put(base+3,i-1.5,i<count?6:2);
  }
  return points;
}
for(const mirror of [-1,1]){
  test('Counts 0 through 5 with horizontal direction '+mirror,()=>{
    for(let n=0;n<=5;n++)assert.equal(countFingers(landmarks(n,mirror),4/3),n);
  });
}
test('A held fist fires once, ignores jitter and rearms after a stable release',()=>{
  const filter=gestureFilter();
  const events=[[0,0],[0,160],[0,300],[1,350],[0,400],[0,600],[null,650],
    [0,700],[0,900],[5,950],[5,1150],[0,1200],[0,1400]];
  assert.deepEqual(events.map(pair=>filter(...pair)).filter(n=>n!==undefined),[0,5,0]);
});
test('Leaving the frame resets detection',()=>{
  const filter=gestureFilter();
  filter(0,0);
  assert.equal(filter(0,200),0);
  filter(null,300);
  assert.equal(filter(null,850),null);
  filter(0,900);
  assert.equal(filter(0,1100),0);
});
import {WORDS} from './src/js/config.js';
import { createRequire } from 'node:module';
import {meshTopology,stabilizeFace,validFace,LANDMARK_COUNT} from './src/js/portrait.js';
test('Holiday words are unique and follow the requested finger counts',()=>{
  assert.deepEqual(WORDS,[null,'Merry','Christmas','And','Happy','New Year']);
});

const mp=createRequire(import.meta.url)('@mediapipe/face_mesh');
test('Canonical surface closes eyes, mouth and softly extends the whole face outline',()=>{
  const {triangles,oval}=meshTopology(mp.FACEMESH_TESSELATION,mp.FACEMESH_FACE_OVAL,mp.FACEMESH_LEFT_EYE,mp.FACEMESH_RIGHT_EYE,mp.FACEMESH_LIPS);
  assert.equal(oval.length,36);
  assert.equal(triangles.length,(898+2*36)*3);
  assert.equal(new Set(triangles).size,LANDMARK_COUNT+36);
  assert.ok(triangles.every(i=>i<LANDMARK_COUNT+36));
});
test('Landmark stabilization damps jitter but follows fast motion and resets on loss',()=>{
  const points=Array.from({length:LANDMARK_COUNT},(_,i)=>({x:.4+i%12*.008,y:.3+Math.floor(i/12)*.004,z:0}));
  points[234].x=.35;points[454].x=.65;
  assert.equal(validFace(points),true);
  const previous=stabilizeFace(null,points,33);
  const jitter=points.map(p=>({...p,x:p.x+.002}));
  const small=stabilizeFace(previous,jitter,20);
  assert.ok(small[0].x>previous[0].x&&small[0].x<jitter[0].x);
  const move=points.map(p=>({...p,x:p.x+.1}));
  const large=stabilizeFace(previous,move,20);
  assert.ok(Math.abs(large[0].x-move[0].x)<.005);
  assert.equal(stabilizeFace(previous,null,20),null);
  assert.equal(validFace([{x:0,y:0,z:0}]),false);
});

import {fireworks} from './src/js/fireworks.js';
test('The celebration is still drawing at five and eight seconds, and ends at nine',()=>{
  const draw=fireworks(1440,900,1000,false);
  let marks=0;
  const ctx={
    save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},
    fillRect(){marks++},stroke(){marks++}
  };
  for(const t of [1200,6000,9000]){marks=0;draw(ctx,t);assert.ok(marks>0)}
  marks=0;draw(ctx,10100);assert.equal(marks,0);
});

import {toneStatistics,matchTone,cameraFilter} from './src/js/camera-grade.js';
test('Monochrome grade matches reference midtones and remains bounded',()=>{
  const reference={median:105,spread:65},live={median:150,spread:80};
  const grade=matchTone(reference,live);
  const matched=(live.median*grade.brightness-127.5)*grade.contrast+127.5;
  assert.ok(Math.abs(matched-reference.median)<1);
  assert.match(cameraFilter(grade),/^grayscale\(1\) brightness\([\d.]+\) contrast\([\d.]+\)$/);
  const extreme=matchTone({median:230,spread:250},{median:2,spread:1});
  assert.ok(extreme.brightness<=1.5&&extreme.contrast<=1.35);
  assert.equal(toneStatistics([1,2]),null);
  assert.equal(toneStatistics(Array.from({length:30},(_,i)=>i*8)).median,112);
});
test('Exposure correction settles instead of flickering with sudden light changes',()=>{
  const previous={brightness:1,contrast:1};
  const target=matchTone({median:90,spread:90},{median:165,spread:35});
  const blended=matchTone({median:90,spread:90},{median:165,spread:35},previous,33);
  assert.ok(blended.brightness>target.brightness&&blended.brightness<previous.brightness);
  assert.ok(blended.contrast>previous.contrast&&blended.contrast<target.contrast);
  assert.deepEqual(matchTone(null,null,previous),previous);
});
