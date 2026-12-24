import {lettering, fireworks} from './particles.js';

export function createScene(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const backdrop=document.createElement('canvas'), bg=backdrop.getContext('2d');
  let w,h,dpr,lights,snow,letters,burst,word='Merry Christmas',paused=false;
  let tick=0,previous=0,frame,seed;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(c,x,y,r){
    c.fillStyle='#ffe49d';
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, v=i%2?r*.21:r;
      c.lineTo(x+Math.cos(a)*v*.74,y+Math.sin(a)*v);
    }
    c.fill();
  }
  function pine(x,y,size,layer){
    bg.save();bg.translate(x,y);bg.scale(size/300,size/300);
    const decorated=layer===2;
    const colors=[['#11423d','#144740'],['#062f2d','#0a3832'],['#06221d','#093e30','#196046','#327457']];
    for(let row=30;row>=1;row--){
      const span=row*3.35;
      for(const side of [-1,1]){
        const width=span*(.68+random()*.39)*side;
        const start=row*9-12;
        for(let j=0;j<=(decorated?22:7);j++){
          const t=j/(decorated?22:7);
          const px=width*t,py=start+span*(.56*t-.23*t*t);
          const d=8+random()*12+span*.075;
          bg.beginPath();
          bg.moveTo(px-side*5,py-4);
          bg.lineTo(px+side*d*.7,py+d*(1-.75*t));
          bg.lineTo(px-side*5,py+d*.85);
          bg.fillStyle=colors[layer][Math.floor(random()*colors[layer].length)];
          bg.fill();
          if(decorated && random()<.48){
            bg.strokeStyle=random()<.7?'#96bb9a99':'#e7f4d5bb';
            bg.lineWidth=.5+random()*1.6;
            bg.beginPath();bg.moveTo(px-side*3,py-4);bg.lineTo(px+side*d*.6,py+d*(.8-.72*t));bg.stroke();
          }
        }
      }
    }
    if(decorated){
      for(let k=1;k<=7;k++){
        for(let i=0;i<k*3;i++){
          const t=i/(k*3-1),px=(t-.5)*k*24,py=k*35+Math.sin(Math.PI*t)*k*3.6+(t-.5)*12;
          lights.push([x+px*size/300,y+py*size/300,size/300,random()*6]);
        }
        for(let i=0;i<k;i++){
          const px=(random()-.5)*k*21,py=k*35-6+random()*9;
          bg.fillStyle=i%3?'#cb2927':'#eca93c';
          bg.beginPath();bg.arc(px,py,3+random()*2,0,7);bg.fill();
          bg.fillStyle='#fff5c8';bg.fillRect(px-2,py-2,1.6,1.6);
        }
      }
      glow(bg,0,-4,55,'#ffbc46db');
      bg.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2,r=i%2?7:16;
        bg.lineTo(Math.cos(a)*r,Math.sin(a)*r-5);
      }
      bg.fillStyle='#ffe596';bg.fill();
      lights.push([x,y-5*size/300,size/130,0]);
    }
    bg.restore();
  }
  function resize(){
    seed=431;lights=[];
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=Math.min(devicePixelRatio,2,Math.sqrt(4200000/(w*h)));
    backdrop.width=canvas.width=Math.round(w*dpr);
    backdrop.height=canvas.height=Math.round(h*dpr);
    bg.scale(dpr,dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    bg.fillStyle='#021b19';bg.fillRect(0,0,w,h);
    glow(bg,w*.5,h*.43,Math.max(w*.62,h*.72),'#0c5342');
    for(let i=0;i<w*h/3700;i++){
      const x=random()*w,y=random()*h;
      const r=random()**4*9+1;
      if(r>5){star(bg,x,y,r);glow(bg,x,y,r*3,'#ffcc563d')}
      else{bg.fillStyle='#f9dfa792';bg.fillRect(x,y,r*.55,r*.55)}
    }

    for(let layer=0;layer<2;layer++){
      for(let x=-20;x<w+60;x+=15+random()*35){
        const size=(random()*.18+.13)*h*(.45+Math.abs(x/w-.5)*1.6);
        pine(x,h-size+layer*h*.06,size,layer);
      }
    }
    const size=Math.min(h*.54,w*.35);
    pine(w*.067,h-size*1.15,size,2);
    pine(w*.925,h-size*1.04,size*1.13,2);
    pine(w*.80,h-size*.53,size*.58,2);
    const shade=bg.createLinearGradient(0,h*.75,0,h);
    shade.addColorStop(0,'#00151200');shade.addColorStop(1,'#001512');
    bg.fillStyle=shade;bg.fillRect(0,h*.75,w,h*.25);
    snow=Array.from({length:Math.min(400,w*h/2800+60)},()=>[random()*w,random()*h,random(),random()*6]);
    setLetters(false);burst=null;draw();
  }
  function setLetters(animate){
    letters=lettering(word,w,h,dpr,animate?letters:null,tick);
  }
  function draw(){
    ctx.drawImage(backdrop,0,0,w,h);
    for(const [x,y,r,phase] of lights){
      ctx.globalAlpha=(.74+.26*Math.cos(tick*.003+phase))*(x<440 && y>h-120 ? .12 : 1);
      glow(ctx,x,y,r*13,'#ffac29');
      ctx.fillStyle='#fff3b3';ctx.beginPath();ctx.arc(x,y,r*2.1,0,7);ctx.fill();
    }
    ctx.globalAlpha=1;
    for(const [x,y,s,p] of snow){
      const px=x+Math.sin(tick*.0007+p)*14, py=(y+tick*(.012+s*.04))%h;
      if(px<440 && py>h-120)continue;
      ctx.fillStyle=s>.92?(p<3?'#e54537':'#f6ca63'):'#fff9e0ad';
      if(s>.92){
        ctx.save();ctx.translate(px,py);ctx.rotate(p+tick*.002);ctx.fillRect(-2,-4,4*Math.cos(p+tick*.004),8);ctx.restore();
      }else{ctx.beginPath();ctx.arc(px,py,.4+s*1.45,0,7);ctx.fill()}
    }
    letters.draw(ctx,tick);
    if(burst)burst(ctx,tick);
  }
  function loop(now){
    tick+=Math.min(50,now-previous);previous=now;draw();
    frame=requestAnimationFrame(loop);
  }
  resize();
  document.fonts.load('100px Wishes').then(resize);
  new ResizeObserver(resize).observe(canvas);
  return {
    get paused(){return paused},
    pause(value){
      paused=value;cancelAnimationFrame(frame);
      if(paused){setLetters(false);burst=null;draw()}
      else{previous=performance.now();frame=requestAnimationFrame(loop)}
    },
    show(next,blast){
      if(next!==word||blast){word=next;setLetters(!paused)}
      burst=blast?fireworks(w,h,tick,paused):null;
      draw();
    }
  };
}