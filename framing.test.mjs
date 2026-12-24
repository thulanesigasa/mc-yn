import test from 'node:test';
import assert from 'node:assert/strict';
import {centerGlyphPixels,centerPointCloud,baseCameraDistance,minimumCameraDistance} from './src/js/framing.js';

test('asymmetric glyph ink is centered by its true bounds, not the canvas baseline',()=>{
    assert.deepEqual(centerGlyphPixels([{x:8,y:-7},{x:18,y:-3},{x:11,y:-5}]),[
        {x:-5,y:-2},{x:5,y:2},{x:-2,y:0}
    ]);
    assert.deepEqual(centerGlyphPixels([]),[{x:0,y:0}]);
});
test('every axis is centered even after irregular jitter and depth',()=>{
    const samples=new Float32Array([5,2,-.6,15,-8,1.2,10,8,-.1]);
    const extents=centerPointCloud(samples);
    assert.equal(samples[0]+samples[3],0);
    assert.equal(samples[4]+samples[7],0);
    assert.ok(Math.abs(samples[2]+samples[5])<1e-6);
    assert.equal(extents[0],5);
    assert.equal(extents[1],8);
});
test('portrait frame preserves original camera base size and desktop camera distance',()=>{
    assert.equal(baseCameraDistance(16/9),30);
    assert.equal(baseCameraDistance(.5),88);
});
test('rotated bounding corners fit the perspective frame with a margin',()=>{
    const corners=[{x:3,y:20,z:6},{x:-4,y:-20,z:-6}];
    const fov=60,aspect=1.6,distance=minimumCameraDistance(corners,aspect,fov);
    const f=Math.tan(fov*Math.PI/360);
    for(const {x,y,z} of corners){
        assert.ok(Math.abs(x)/(distance-z)/f/aspect<=.88+1e-8);
        assert.ok(Math.abs(y)/(distance-z)/f<=.88+1e-8);
    }
    assert.ok(distance>30);
});
