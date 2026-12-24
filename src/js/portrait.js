// Face geometry only: no identity matching, storage, or transmission.
export function faceRect(detection, w, h) {
  const b = detection?.boundingBox;
  if (!b || ![b.xCenter,b.yCenter,b.width,b.height].every(Number.isFinite) || b.width <= 0 || b.height <= 0) return null;
  return {x:(1-b.xCenter)*w,y:b.yCenter*h,rx:b.width*w*.58,ry:b.height*h*.58};
}
export function portraitCrop(detection, width, height) {
  const b=detection?.boundingBox;
  if(!b)return [width*.19,height*.245,width*.62,height*.51];
  const sw=b.width*width*1.16,sh=b.height*height*1.16;
  return [b.xCenter*width-sw/2,b.yCenter*height-sh/2,sw,sh];
}
export function drawPortraitFrame(ctx, frame, detections, hands, portrait, sourceCrop) {
  const {width:w,height:h}=ctx.canvas;
  const boxes=(detections||[]).map(d=>faceRect(d,w,h)).filter(Boolean);
  ctx.clearRect(0,0,w,h);
  if (!boxes.length || !portrait.complete || !portrait.naturalWidth) {
    ctx.fillStyle='#e9eee9';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#425549';ctx.font='18px sans-serif';ctx.textAlign='center';
    ctx.fillText('Position your face in view',w/2,h/2);return false;
  }
  const live=()=>{
    ctx.save();ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(frame,0,0,w,h);ctx.restore();
  };
  live();
  for(const {x,y,rx,ry} of boxes){
    ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();
    // The uploaded portrait is preserved; sample only its face area and not its background/body.
    const crop=sourceCrop||portraitCrop(null,portrait.naturalWidth,portrait.naturalHeight);
    ctx.drawImage(portrait,...crop,x-rx,y-ry,rx*2,ry*2);
    ctx.restore();
  }
  // Recover foreground hand regions over the mask using the detected palm and fingers.
  // A geometric approximation, not pixel-perfect segmentation.
  for(const hand of hands||[]){
    if(hand.length!==21) continue;
    const p=i=>[(1-hand[i].x)*w,hand[i].y*h];
    const dist=(a,b)=>Math.hypot(p(a)[0]-p(b)[0],p(a)[1]-p(b)[1]);
    const palm=Math.max(8,dist(5,17));
    ctx.save();ctx.beginPath();
    const outline=[0,1,5,9,13,17];ctx.moveTo(...p(outline[0]));
    for(const i of outline.slice(1))ctx.lineTo(...p(i));ctx.closePath();
    ctx.clip();live();ctx.restore();
    for(const chain of [[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]]){
      for(let j=0;j<chain.length-1;j++){
        const a=p(chain[j]),b=p(chain[j+1]);
        const r=palm*(chain[0]===1?.12:.105)*(1-j*.15);
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        ctx.save();ctx.beginPath();
        ctx.arc(...a,r,angle+Math.PI/2,angle+Math.PI*1.5);
        ctx.arc(...b,r,angle-Math.PI/2,angle+Math.PI/2);
        ctx.closePath();ctx.clip();live();ctx.restore();
      }
    }
  }
  return true;
}
