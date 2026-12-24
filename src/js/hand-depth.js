// MediaPipe's wrist and palm knuckles have a relatively fixed span. Unlike
// fingertips, these points do not change dramatically when fingers unfold.
// Their apparent image size is a relative camera-distance proxy, not meters.
export const MIN_ZOOM=.72;
export const MAX_ZOOM=1.27;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const palmIds=[0,5,9,13,17];

export function palmSpan(hand,aspect=1){
  if(!Array.isArray(hand)||!Number.isFinite(aspect)||aspect<=0||palmIds.some(i=>!hand[i]||
    !Number.isFinite(hand[i].x)||!Number.isFinite(hand[i].y)))return null;
  const distance=(a,b)=>Math.hypot((hand[a].x-hand[b].x)*aspect,hand[a].y-hand[b].y);
  const length=distance(0,9),width=distance(5,17);
  // Combining palm length and width is less sensitive to hand roll and tilt.
  const size=.65*length+.35*width;
  return size>.012?size:null;
}
export function palmCenter(hand){
  if(!hand||palmIds.some(i=>!hand[i]))return null;
  return palmIds.reduce((p,i)=>({x:p.x+hand[i].x/5,y:p.y+hand[i].y/5}),{x:0,y:0});
}

export function zoomFromRatio(ratio){
  if(!Number.isFinite(ratio)||ratio<=0)return 1;
  // A small dead band absorbs the small knuckle changes of opening a fist.
  if(ratio>=.94&&ratio<=1.06)return 1;
  const corrected=ratio>1.06?ratio/1.06:ratio/.94;
  return clamp(1+.52*Math.log2(corrected),MIN_ZOOM,MAX_ZOOM);
}

export function createPalmZoom(){
  let calibration=[],baseline=null,smoothed=null;
  return {
    update(hand,aspect=1){
      const span=palmSpan(hand,aspect);
      if(span===null){smoothed=null;if(baseline===null)calibration=[];return 1}
      if(baseline===null){
        calibration.push(span);
        if(calibration.length>=3){const ordered=[...calibration].sort((a,b)=>a-b);baseline=ordered[1];smoothed=baseline}
        return 1;
      }
      smoothed=smoothed===null?span:smoothed+(span-smoothed)*.30;
      return zoomFromRatio(smoothed/baseline);
    },
    reset(){baseline=null;smoothed=null;calibration=[]}
  };
}
