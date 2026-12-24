// Compare joint directions in camera coordinates, independent of hand orientation.
export function countFingers(points, aspect) {
  function vector(a,b) {
    const p=points[a], q=points[b];
    return [(p.x-q.x)*aspect,p.y-q.y,(p.z-q.z)*aspect];
  }
  const distance=(a,b)=>Math.hypot(...vector(a,b));
  function straight(a,b,c) {
    const u=vector(b,a), v=vector(c,b);
    return u.reduce((s,x,i)=>s+x*v[i],0) > .58*Math.hypot(...u)*Math.hypot(...v);
  }
  let count=0;
  for(const tip of [8,12,16,20]){
    if(straight(tip-3,tip-2,tip) && distance(tip,0)>distance(tip-2,0)*1.12) count++;
  }
  if(straight(2,3,4) && distance(4,17)>distance(3,17)*1.12 &&
     distance(4,5)>.65*distance(5,17)) count++;
  return count;
}

export function gestureFilter(){
  let candidate, since, last, missing;
  return (count,now)=>{
    if(count===null){
      candidate=null;
      missing ??= now;
      if(now-missing>500 && last!==null){
        last=null;
        return null;
      }
      return;
    }
    missing=null;
    if(count!==candidate){candidate=count;since=now}
    else if(now-since>=160 && count!==last){
      last=count;
      return count;
    }
  };
}

let loading;
function loadHands(){
  return loading ??= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='src/hands/hands.js';
    script.onload=resolve;
    script.onerror=()=>{loading=null;reject(new Error('Model unavailable'))};
    document.head.append(script);
  });
}

export function setupCamera(button,status,select){
  const video=document.createElement('video');
  video.playsInline=true;
  video.muted=true;
  let session, detector, busy=false;
  function stop(message=''){
    session=null;
    video.srcObject?.getTracks().forEach(track=>track.stop());
    video.srcObject=null;
    button.setAttribute('aria-pressed','false');
    button.querySelector('span').textContent='Enable camera';
    status.textContent=message;
  }
  window.addEventListener('pagehide',()=>stop());
  button.onclick=async()=>{
    if(session) return stop();
    if(!navigator.mediaDevices?.getUserMedia) return stop('Use HTTPS or localhost for camera access. You can still tap a gesture.');
    const id=session={};
    button.setAttribute('aria-pressed','true');
    button.querySelector('span').textContent='Stop camera';
    status.textContent='Only your portrait is shown. Gestures stay on this device.';
    const filter=gestureFilter();
    let ready=false;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
      if(session!==id) return stream.getTracks().forEach(t=>t.stop());
      stream.getVideoTracks()[0].onended=()=>{if(session===id)stop('Camera disconnected. Tap a gesture to continue.')};
      video.srcObject=stream;
      await video.play();
      await loadHands();
      if(session!==id)return;
      detector ??= new window.Hands({locateFile:file=>new URL('src/hands/'+file,document.baseURI).href});
      detector.setOptions({maxNumHands:1,modelComplexity:1,minDetectionConfidence:.65,minTrackingConfidence:.6});
      status.textContent='Starting hand tracking…';
      async function frame(){
        if(session!==id)return;
        if(!busy && video.readyState>=2){
          busy=true;
          detector.onResults(result=>{
            if(session!==id)return;
            const hand=result.multiHandLandmarks?.[0], now=performance.now();
            if(!ready){ready=true;status.textContent='Show one hand to the camera'}
            const n=filter(hand?countFingers(hand,video.videoWidth/video.videoHeight):null,now);
            if(n===null)status.textContent='Show one hand to the camera';
            else if(n!==undefined){
              status.textContent=n===0?'Fist detected':n===1?'1 finger detected':n+' fingers detected';
              select(n);
            }
          });
          try{await detector.send({image:video})}
          catch{detector=null;if(session===id)stop('Tracking failed. Retry or tap a gesture.')}
          finally{busy=false}
        }
        if(session===id)setTimeout(frame,40);
      }
      frame();
    }catch(error){
      if(session===id)stop(error.name==='NotAllowedError'?'Camera access denied. Allow access in your browser or tap a gesture.':'Camera unavailable. Retry or tap a gesture.');
    }
  };
}