// Match the camera to the monochrome portrait without recoloring the portrait,
// changing model inputs, or saving frame data.
const neutral={brightness:1,contrast:1};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const samples=[9,151,108,337,50,101,118,123,205,280,330,347,352,425,4,195];

export function toneStatistics(values){
  const valid=values.filter(Number.isFinite).sort((a,b)=>a-b);
  if(valid.length<12)return null;
  const quantile=p=>valid[Math.floor((valid.length-1)*p)];
  return {median:quantile(.5),spread:Math.max(12,quantile(.85)-quantile(.15))};
}

export function matchTone(reference,live,previous=null,deltaMs=33){
  if(!reference||!live||!Number.isFinite(reference.median)||!Number.isFinite(live.median)||
     !Number.isFinite(reference.spread)||!Number.isFinite(live.spread))return previous||{...neutral};
  // A moderate monochrome curve. Match facial midtones, then contrast.
  // Bounds avoid crushing shadows, clipping highlights or pumping exposure.
  const contrast=clamp(reference.spread/Math.max(12,live.spread),.82,1.35);
  const brightness=clamp((reference.median-127.5+127.5*contrast)/(contrast*Math.max(22,live.median)),.65,1.5);
  if(!previous)return {brightness,contrast};
  const alpha=1-Math.exp(-clamp(deltaMs,8,150)/400);
  const settle=(a,b)=>Math.abs(a-b)<.012?a:a+(b-a)*alpha;
  return {brightness:settle(previous.brightness,brightness),contrast:settle(previous.contrast,contrast)};
}

export function cameraFilter(grade=neutral){
  return `grayscale(1) brightness(${grade.brightness.toFixed(4)}) contrast(${grade.contrast.toFixed(4)})`;
}

export function createToneSampler(){
  const canvas=document.createElement('canvas');
  canvas.width=112;canvas.height=112;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  return (image,landmarks)=>{
    if(!image||!landmarks)return null;
    ctx.drawImage(image,0,0,112,112);
    const rgba=ctx.getImageData(0,0,112,112).data,values=[];
    for(const id of samples){
      const p=landmarks[id];
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
      const x=Math.round(p.x*111),y=Math.round(p.y*111);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(x+dx<0||x+dx>111||y+dy<0||y+dy>111)continue;
        const i=((y+dy)*112+x+dx)*4;
        values.push(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
      }
    }
    return toneStatistics(values);
  };
}
