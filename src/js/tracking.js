import {drawMonochromeFrame} from "./camera-grade.js";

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

const scripts=new Map();
function loadScript(url){
  if(!scripts.has(url)) scripts.set(url,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=url;script.onload=resolve;
    script.onerror=()=>{scripts.delete(url);script.remove();reject(new Error('Tracking model unavailable'))};
    document.head.append(script);
  }));
  return scripts.get(url);
}


export function setupCamera(button,status,notice,preview,select,move){
  const video=document.createElement('video');
  video.playsInline=true;video.muted=true;
  const canvas=preview.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const frame=document.createElement('canvas'),fc=frame.getContext('2d',{alpha:false});
  let session,detector,busy=false,initializing=false,previewFrame;
  function stop(message=''){
    session=null;cancelAnimationFrame(previewFrame);
    video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;
    preview.hidden=true;ctx.clearRect(0,0,canvas.width,canvas.height);
    button.setAttribute('aria-pressed','false');button.querySelector('span').textContent='Enable camera';
    status.textContent='Camera off';notice.textContent=message;move(null,undefined,true);
  }
  window.addEventListener('pagehide',()=>stop());
  button.onclick=async()=>{
    if(session)return stop();
    if(busy||initializing)return;
    if(!navigator.mediaDevices?.getUserMedia)return stop('Use HTTPS or localhost for camera access.');
    const id=session={};initializing=true;
    button.setAttribute('aria-pressed','true');button.querySelector('span').textContent='Stop camera';
    preview.hidden=false;notice.textContent='';status.textContent='Starting camera…';
    ctx.fillStyle='#ededed';ctx.fillRect(0,0,canvas.width,canvas.height);
    const filter=gestureFilter();
    let started=false;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
      if(session!==id)return stream.getTracks().forEach(t=>t.stop());
      stream.getVideoTracks()[0].onended=()=>{if(session===id)stop('Camera disconnected. Use number keys to continue.')};
      video.srcObject=stream;await video.play();
      if(session!==id)return;
      started=true;
      // The ordinary live camera is displayed independently of hand inference,
      // even if no hands or faces are present. Nothing is replaced by an image.
      function renderCamera(){
        if(session!==id)return;
        drawMonochromeFrame(ctx,video);
        previewFrame=requestAnimationFrame(renderCamera);
      }
      renderCamera();
      status.textContent='Live camera';
      await loadScript('src/hands/hands.js');
      if(session!==id)return;
      detector ??= new window.Hands({locateFile:f=>new URL('src/hands/'+f,document.baseURI).href});
      detector.setOptions({maxNumHands:1,modelComplexity:1,minDetectionConfidence:.65,minTrackingConfidence:.6});
      detector.onResults(result=>{
        if(session!==id)return;
        const hand=result.multiHandLandmarks?.[0]||null;
        const count=hand?countFingers(hand,frame.width/frame.height):null;
        const n=filter(count,performance.now());
        move(hand,frame.width/frame.height);
        if(n!==null&&n!==undefined)select(n);
        const nextStatus=hand?'Live camera · '+count+' fingers':'Live camera';
        if(status.textContent!==nextStatus)status.textContent=nextStatus;
      });
      async function tick(){
        if(session!==id)return;
        if(video.readyState>=2&&!busy){
          busy=true;
          try{
            if(frame.width!==video.videoWidth||frame.height!==video.videoHeight){
              frame.width=video.videoWidth;frame.height=video.videoHeight;
            }
            // The detector sees the original unfiltered camera image.
            fc.drawImage(video,0,0);
            await detector.send({image:frame});
          }catch(error){
            console.warn('Hand tracking unavailable:',error?.message);
            detector=null;
            if(session===id){move(null);status.textContent='Live camera · hand tracking unavailable';notice.textContent='Use number keys 0–5.'}
            return;
          }finally{busy=false}
        }
        if(session===id)setTimeout(tick,20);
      }
      tick();
    }catch(error){
      if(session===id){
        console.warn('Camera initialization failed:',error?.message);
        if(started){move(null);status.textContent='Live camera · hand tracking unavailable';notice.textContent='Use number keys 0–5.'}
        else stop(error.name==='NotAllowedError'?'Camera access denied. Allow access or use number keys.':'Camera unavailable. Retry or use number keys.');
      }
    }finally{initializing=false}
  };
  return stop;
}
