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
import {faceRect} from './src/js/portrait.js';
test('Holiday words are unique and follow the requested finger counts',()=>{
  assert.deepEqual(WORDS,[null,'Merry','Christmas','And','Happy','New Year']);
});
test('Face overlay uses mirrored position and scales to the camera frame',()=>{
  const box=faceRect({boundingBox:{xCenter:.25,yCenter:.4,width:.2,height:.3}},640,480);
  assert.equal(box.x,480);assert.equal(box.y,192);
  assert.ok(Math.abs(box.rx-74.24)<.001);assert.ok(Math.abs(box.ry-83.52)<.001);
  assert.equal(faceRect(null,640,480),null);
  assert.equal(faceRect({boundingBox:{xCenter:.5,yCenter:.5,width:0,height:.1}},640,480),null);
});
