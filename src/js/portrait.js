import {cameraFilter} from "./camera-grade.js";

/**
 * Texture a real facial surface, rather than move a picture within a bounding box.
 * Landmark geometry and tessellation are provided by Google's MediaPipe Face Mesh.
 * Both calibration and live tracking stay on the current device.
 */
export const LANDMARK_COUNT = 468;
export function validFace(points) {
  return Array.isArray(points) && points.length >= LANDMARK_COUNT &&
    points.slice(0, LANDMARK_COUNT).every(p => p && [p.x,p.y,p.z].every(Number.isFinite));
}

export function contourLoop(edges) {
  const adjacent = new Map();
  for (const [a,b] of edges) {
    if (!adjacent.has(a)) adjacent.set(a,[]);
    if (!adjacent.has(b)) adjacent.set(b,[]);
    adjacent.get(a).push(b); adjacent.get(b).push(a);
  }
  if (!edges.length || [...adjacent.values()].some(n => n.length !== 2)) throw Error('Invalid face contour');
  const start=edges[0][0], loop=[start];
  let previous=start, current=edges[0][1];
  while(current!==start && loop.length<adjacent.size){
    loop.push(current);
    const next=adjacent.get(current).find(n=>n!==previous);
    previous=current;current=next;
  }
  if(current!==start||loop.length!==adjacent.size) throw Error('Incomplete face contour');
  return loop;
}

export function meshTopology(tessellation, ovalEdges, leftEye, rightEye, lips) {
  const triangles=[];
  for(let i=0;i<tessellation.length;i+=3){
    const [a,b]=tessellation[i], [b2,c]=tessellation[i+1], [c2,a2]=tessellation[i+2];
    if(b!==b2||c!==c2||a!==a2)throw Error('Invalid MediaPipe triangle');
    triangles.push(a,b,c);
  }
  // The canonical skin surface has eye/mouth openings. Fill those contours
  // too, so the uploaded portrait's eyes and lips cover the live face.
  for (const edges of [leftEye,rightEye,lips.slice(20)]) {
    const loop=contourLoop(edges);
    for(let i=1;i<loop.length-1;i++) triangles.push(loop[0],loop[i],loop[i+1]);
  }
  const oval=contourLoop(ovalEdges);
  // A short feather extends just beyond the facial outline for a softer seam.
  for(let i=0;i<oval.length;i++){
    const j=(i+1)%oval.length;
    triangles.push(oval[i],oval[j],LANDMARK_COUNT+i,oval[j],LANDMARK_COUNT+j,LANDMARK_COUNT+i);
  }
  return {triangles:new Uint16Array(triangles),oval};
}

// Adaptive landmark smoothing: small changes receive more damping; a large
// or fast head movement is followed immediately rather than dragging the mask.
export function stabilizeFace(previous, next, deltaMs=33) {
  if(!validFace(next))return null;
  const fresh=next.slice(0,LANDMARK_COUNT);
  if(!validFace(previous))return fresh.map(({x,y,z})=>({x,y,z}));
  const size=Math.max(.06,Math.hypot(next[234].x-next[454].x,next[234].y-next[454].y));
  const baseline=1-Math.exp(-Math.max(8,Math.min(150,deltaMs))/60);
  return fresh.map((p,i)=>{
    const old=previous[i];
    const speed=Math.hypot(p.x-old.x,p.y-old.y)/size;
    const a=Math.max(baseline,Math.min(.98,.30+speed*8));
    return {x:old.x+(p.x-old.x)*a,y:old.y+(p.y-old.y)*a,z:old.z+(p.z-old.z)*a};
  });
}

function shader(gl,type,source) {
  const out=gl.createShader(type);gl.shaderSource(out,source);gl.compileShader(out);
  if(!gl.getShaderParameter(out,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(out));
  return out;
}

export function createPortraitRenderer(portrait, sourcePoints, topology, sourceMirrored=true) {
  if(!validFace(sourcePoints))throw Error('Portrait facial landmarks unavailable');
  const output=document.createElement('canvas');
  const gl=output.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL 2 is needed for the face texture');
  const vertex=shader(gl,gl.VERTEX_SHADER,`#version 300 es
    in vec3 position;
    in vec2 uv;
    in float opacity;
    out vec2 vUv;
    out float vOpacity;
    void main(){gl_Position=vec4(position,1.0);vUv=uv;vOpacity=opacity;}
  `);
  const fragment=shader(gl,gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    uniform sampler2D portrait;
    in vec2 vUv;
    in float vOpacity;
    out vec4 color;
    void main(){vec4 texel=texture(portrait,vUv);float a=texel.a*vOpacity;
      color=vec4(texel.rgb*a,a);}
  `);
  const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);

  const {triangles,oval}=topology, data=new Float32Array((LANDMARK_COUNT+oval.length)*6);
  const vbo=gl.createBuffer(),ebo=gl.createBuffer(),texture=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,size,offset] of [['position',3,0],['uv',2,12],['opacity',1,20]]){
    const index=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,24,offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ebo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,portrait);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,'portrait'),0);
  gl.clearColor(0,0,0,0);gl.clearDepth(1);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);

  function write(index,p,source,opacity){
    const at=index*6;
    // The live preview is mirrored; a mirrored source calibration makes the
    // texture retain the exact orientation of the uploaded original picture.
    data[at]=1-2*p.x;data[at+1]=1-2*p.y;
    data[at+2]=Math.max(-.95,Math.min(.95,p.z*2));
    data[at+3]=sourceMirrored?1-source.x:source.x;
    data[at+4]=source.y;data[at+5]=opacity;
  }
  return {
    draw(points,w,h){
      if(!validFace(points)||gl.isContextLost())return null;
      if(output.width!==w||output.height!==h){output.width=w;output.height=h}
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for(let i=0;i<LANDMARK_COUNT;i++)write(i,points[i],sourcePoints[i],1);
      const center=oval.reduce((s,i)=>({x:s.x+points[i].x/oval.length,y:s.y+points[i].y/oval.length}),{x:0,y:0});
      for(let i=0;i<oval.length;i++){
        const p=points[oval[i]],expand=.037;
        write(LANDMARK_COUNT+i,{x:p.x+(p.x-center.x)*expand,y:p.y+(p.y-center.y)*expand,z:p.z+.001},sourcePoints[oval[i]],0);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
      gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
      return output;
    },
    destroy(){
      gl.deleteTexture(texture);gl.deleteBuffer(vbo);gl.deleteBuffer(ebo);gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

export function drawPortraitFrame(ctx, frame, landmarks, hands, renderer, grade) {
  const {width:w,height:h}=ctx.canvas;
  const mask=renderer?.draw(landmarks,w,h);
  ctx.clearRect(0,0,w,h);
  if(!mask){
    ctx.fillStyle='#ededed';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#454545';ctx.font='18px sans-serif';ctx.textAlign='center';
    ctx.fillText('Position your face in view',w/2,h/2);return false;
  }
  const live=()=>{
    ctx.save();ctx.filter=cameraFilter(grade);
    ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(frame,0,0,w,h);ctx.restore();
  };
  live();
  // Preserve the original portrait texture and luminance. The grade affects only the live video,
  // including hand cutouts. A neutral monochrome filter also prevents stray colour in future assets.
  ctx.save();ctx.filter='grayscale(1)';ctx.drawImage(mask,0,0,w,h);ctx.restore();
  // Foreground hand occlusion is estimated from the palm and finger joints.
  // Keep the actual camera pixels outside the face mesh and inside these regions.
  for(const hand of hands||[]){
    if(hand.length!==21)continue;
    const p=i=>[(1-hand[i].x)*w,hand[i].y*h];
    const dist=(a,b)=>Math.hypot(p(a)[0]-p(b)[0],p(a)[1]-p(b)[1]);
    const palm=Math.max(8,dist(5,17));
    ctx.save();ctx.beginPath();const outline=[0,1,5,9,13,17];
    ctx.moveTo(...p(outline[0]));for(const i of outline.slice(1))ctx.lineTo(...p(i));
    ctx.closePath();ctx.clip();live();ctx.restore();
    for(const chain of [[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]]){
      for(let j=0;j<chain.length-1;j++){
        const a=p(chain[j]),b=p(chain[j+1]),r=palm*(chain[0]===1?.12:.105)*(1-j*.15);
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        ctx.save();ctx.beginPath();ctx.arc(...a,r,angle+Math.PI/2,angle+Math.PI*1.5);
        ctx.arc(...b,r,angle-Math.PI/2,angle+Math.PI/2);
        ctx.closePath();ctx.clip();live();ctx.restore();
      }
    }
  }
  return true;
}
