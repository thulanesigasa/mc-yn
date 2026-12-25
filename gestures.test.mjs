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
import {WORDS,HOLIDAY_GREETING} from './src/js/config.js';
test('Holiday words are unique and follow the requested finger counts',()=>{
  assert.deepEqual(WORDS,[null,'Merry','Christmas','&','Prosperous','2027']);
  assert.equal(HOLIDAY_GREETING,'Merry Christmas & Prosperous 2027');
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


import {MONOCHROME_FILTER,MONOCHROME_CONTRAST,CAMERA_BLUR_STRENGTH,cameraPreviewFilter,drawMonochromeFrame} from './src/js/camera-grade.js';
test('Camera uses a fixed neutral, high-contrast black-and-white grade',()=>{
  assert.equal(MONOCHROME_CONTRAST,1.6);
  assert.equal(MONOCHROME_FILTER,'grayscale(100%) contrast(1.6)');
  assert.doesNotMatch(MONOCHROME_FILTER,/sepia|hue|saturate/);
});
test('Camera soft focus is 38.97 percent, scaled consistently with source height',()=>{
  assert.equal(CAMERA_BLUR_STRENGTH,0.3897);
  assert.equal(cameraPreviewFilter(480),'grayscale(100%) contrast(1.6) blur(7.79px)');
  assert.equal(cameraPreviewFilter(960),'grayscale(100%) contrast(1.6) blur(15.59px)');
  assert.equal(cameraPreviewFilter(240),'grayscale(100%) contrast(1.6) blur(3.9px)');
  assert.doesNotMatch(cameraPreviewFilter(),/sepia|hue|saturate/);
});
test('A live frame is displayed without any image/face dependency, even without hands',()=>{
  const calls=[];
  const ctx={canvas:{width:0,height:0},save(){},restore(){},setTransform(...args){calls.push(args)},drawImage(...args){calls.push(args)}};
  assert.equal(drawMonochromeFrame(ctx,{videoWidth:0,videoHeight:0,readyState:1}),false);
  const video={videoWidth:640,videoHeight:480,readyState:2};
  assert.equal(drawMonochromeFrame(ctx,video),true);
  assert.equal(ctx.filter,cameraPreviewFilter(480));
  assert.deepEqual(ctx.canvas,{width:640,height:480});
  assert.deepEqual(calls[0],[-1,0,0,1,640,0]);
  assert.deepEqual(calls[1],[video,0,0,640,480]);
});
