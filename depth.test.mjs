import test from 'node:test';
import assert from 'node:assert/strict';
import {createPalmZoom,palmSpan,palmCenter,zoomFromRatio,MIN_ZOOM,MAX_ZOOM} from './src/js/hand-depth.js';
import {minimumCameraDistance,baseCameraDistance} from './src/js/framing.js';

function hand(scale=1,open=0,mirror=1){
  const points=Array.from({length:21},()=>({x:.5,y:.5,z:0}));
  function put(i,x,y){points[i]={x:.5+mirror*x*scale,y:.5+y*scale,z:0}}
  put(0,0,.08);put(5,-.05,0);put(9,-.015,-.015);put(13,.025,-.012);put(17,.06,.004);
  for(const tip of [4,8,12,16,20])put(tip,(tip-12)*.006,open?-.19:0.05);
  return points;
}
test('finger extension or mirroring alone does not alter palm size or centre',()=>{
  assert.equal(palmSpan(hand(1,0),4/3),palmSpan(hand(1,5),4/3));
  assert.equal(palmSpan(hand(1,0),4/3),palmSpan(hand(1,0,-1),4/3));
  assert.deepEqual(palmCenter(hand(1,0)),palmCenter(hand(1,5)));
  const z=createPalmZoom();
  for(let i=0;i<5;i++)assert.equal(z.update(hand(1,0),4/3),1);
  for(let i=0;i<8;i++)assert.equal(z.update(hand(1,5),4/3),1);
});
test('near and far hand movement zoom smoothly within limits',()=>{
  const z=createPalmZoom();for(let i=0;i<3;i++)assert.equal(z.update(hand(),4/3),1);
  const nearFirst=z.update(hand(1.8,5),4/3);
  assert.ok(nearFirst>1&&nearFirst<MAX_ZOOM);
  let near;for(let i=0;i<40;i++)near=z.update(hand(1.8,5),4/3);
  assert.equal(near,MAX_ZOOM);
  let far;for(let i=0;i<40;i++)far=z.update(hand(.5,5),4/3);
  assert.equal(far,MIN_ZOOM);
  assert.equal(z.update(null),1);
  assert.ok(z.update(hand(.6,2),4/3)<1);
  z.reset();assert.equal(z.update(hand(1.8,5),4/3),1);
  assert.equal(zoomFromRatio(1.05),1);
  assert.equal(zoomFromRatio(.95),1);
});
test('perspective zoom brings a short word nearer but caps long word framing',()=>{
  const short=[{x:-8,y:-4,z:.75},{x:8,y:4,z:.75}];
  assert.ok(minimumCameraDistance(short,1.6,60,.88,MAX_ZOOM)<baseCameraDistance(1.6));
  const long=[{x:-20,y:-6,z:.75},{x:20,y:6,z:.75}];
  for(const aspect of [1.6,390/844,320/740]){
    const distance=minimumCameraDistance(long,aspect,60,.88,MAX_ZOOM);
    for(const p of long)assert.ok(Math.abs(p.x)/(distance-p.z)/(Math.tan(Math.PI/6)*aspect)<=.88+1e-8);
  }
  assert.ok(minimumCameraDistance(short,1.6,60,.88,MIN_ZOOM)>baseCameraDistance(1.6));
});
