import {createToneSampler,matchTone} from "./camera-grade.js";
import {drawPortraitFrame,createPortraitRenderer,meshTopology,stabilizeFace,validFace} from "./portrait.js";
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
  const video=document.createElement('video');video.playsInline=true;video.muted=true;
  const canvas=preview.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const frame=document.createElement('canvas'),fc=frame.getContext('2d',{alpha:false});
  const portrait=new Image();portrait.src='src/portrait.png';
  let session, detector, faceDetector, renderer, busy=false, initializing=false;
  function stop(message=''){
    session=null;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;
    preview.hidden=true;ctx.clearRect(0,0,canvas.width,canvas.height);
    renderer?.destroy();renderer=null;
    button.setAttribute('aria-pressed','false');button.querySelector('span').textContent='Enable camera';
    notice.textContent=message;move(null);
  }
  window.addEventListener('pagehide',()=>stop());
  button.onclick=async()=>{
    if(session)return stop();
    if(busy||initializing)return;
    if(!navigator.mediaDevices?.getUserMedia)return stop('Use HTTPS or localhost for camera access.');
    const id=session={};initializing=true;
    button.setAttribute('aria-pressed','true');button.querySelector('span').textContent='Stop camera';
    preview.hidden=false;notice.textContent='';status.textContent='Starting private camera tracking…';
    ctx.fillStyle='#ededed';ctx.fillRect(0,0,canvas.width,canvas.height);
    const filter=gestureFilter();
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
      if(session!==id)return stream.getTracks().forEach(t=>t.stop());
      stream.getVideoTracks()[0].onended=()=>{if(session===id)stop('Camera disconnected. Use number keys to continue.')};
      video.srcObject=stream;await video.play();
      await Promise.all([loadScript('src/hands/hands.js'),loadScript('node_modules/@mediapipe/face_mesh/face_mesh.js'),portrait.decode()]);
      if(session!==id)return;
      detector ??= new window.Hands({locateFile:f=>new URL('src/hands/'+f,document.baseURI).href});
      detector.setOptions({maxNumHands:2,modelComplexity:1,minDetectionConfidence:.65,minTrackingConfidence:.6});
      faceDetector ??= new window.FaceMesh({locateFile:f=>new URL('node_modules/@mediapipe/face_mesh/'+f,document.baseURI).href});
      faceDetector.setOptions({maxNumFaces:1,refineLandmarks:false,minDetectionConfidence:.65,minTrackingConfidence:.65,selfieMode:false});
      status.textContent='Calibrating the portrait…';
      // Detect the source landmarks once. No face geometry is written to storage.
      // Calibrate the mirrored source so the eventual mirrored camera displays the original photo orientation.
      let sourcePoints;
      const source=document.createElement('canvas'), scale=Math.min(1,640/Math.max(portrait.naturalWidth,portrait.naturalHeight));
      source.width=Math.round(portrait.naturalWidth*scale);source.height=Math.round(portrait.naturalHeight*scale);
      const sc=source.getContext('2d');sc.translate(source.width,0);sc.scale(-1,1);sc.drawImage(portrait,0,0,source.width,source.height);
      faceDetector.onResults(r=>{sourcePoints=r.multiFaceLandmarks?.[0]});
      await faceDetector.send({image:source});
      if(session!==id)return;
      if(!validFace(sourcePoints))throw Error('No face landmarks found in portrait');
      const topology=meshTopology(window.FACEMESH_TESSELATION,window.FACEMESH_FACE_OVAL,window.FACEMESH_LEFT_EYE,window.FACEMESH_RIGHT_EYE,window.FACEMESH_LIPS);
      renderer=createPortraitRenderer(portrait,sourcePoints,topology);
      const sampleTone=createToneSampler(),referenceTone=sampleTone(source,sourcePoints);
      let grade=null;
      faceDetector.reset();
      let hands=[],faces=[],stable=null,previousTime=0;
      detector.onResults(r=>{hands=r.multiHandLandmarks||[]});
      faceDetector.onResults(r=>{faces=r.multiFaceLandmarks||[]});
      async function tick(){
        if(session!==id)return;
        if(video.readyState>=2 && !busy){
          busy=true;
          try{
            if(frame.width!==video.videoWidth||frame.height!==video.videoHeight){frame.width=video.videoWidth;frame.height=video.videoHeight}
            if(canvas.width!==frame.width||canvas.height!==frame.height){canvas.width=frame.width;canvas.height=frame.height}
            fc.drawImage(video,0,0);hands=[];faces=[];
            // Both detectors see the same captured frame. The raw video is never inserted in the page.
            await detector.send({image:frame});
            if(session!==id)return;
            await faceDetector.send({image:frame});
            if(session!==id)return;
            const now=performance.now();
            const delta=now-previousTime;
            stable=stabilizeFace(stable,faces[0],delta);previousTime=now;
            if(stable)grade=matchTone(referenceTone,sampleTone(frame,faces[0]),grade,delta);
            else grade=null;
            const visible=drawPortraitFrame(ctx,frame,stable,hands,renderer,grade||undefined);
            const hand=hands[0],n=filter(hand?countFingers(hand,frame.width/frame.height):null,performance.now());
            move(hand||null);
            if(n!==null&&n!==undefined)select(n);
            const nextStatus=visible?(hand?'Live portrait · '+countFingers(hand,frame.width/frame.height)+' fingers':'Live portrait'):'Face not detected · reposition';
            if(status.textContent!==nextStatus)status.textContent=nextStatus;
          }catch(error){
            console.warn('Camera tracking failed:',error?.message);
            detector=null;faceDetector=null;
            if(session===id)stop('Tracking unavailable. Retry or use number keys.');
          }finally{busy=false}
        }
        if(session===id)setTimeout(tick,20);
      }
      tick();
    }catch(error){
      console.warn('Camera initialization failed:', error?.message);
      if(session===id)stop(error.name==='NotAllowedError'?'Camera access denied. Allow access or use number keys.':'Camera unavailable. Retry or use number keys.');
    }finally{initializing=false}
  };
  return stop;
}
