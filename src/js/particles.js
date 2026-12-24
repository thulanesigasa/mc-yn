export function lettering(word,w,h,dpr,old,start){
  const card=document.createElement('canvas');
  card.width=Math.round(w*dpr);card.height=Math.round(h*dpr);
  const c=card.getContext('2d',{willReadFrequently:true});
  c.scale(dpr,dpr);
  const pair=word==='Merry Christmas';
  const lines=pair?['Merry','Christmas']:[word];
  const center=h*(h<=700||w<=750?.355:.38);
  const maxWidth=w*(w<=750?.81:.62);
  c.font='100px Wishes, Georgia';
  const size=Math.min(pair?h*.214:h*.29,maxWidth*100/c.measureText(lines.at(-1)).width);
  c.font=size+'px Wishes, Georgia';
  c.fillStyle='#ffe19a';
  lines.forEach((line,i)=>{
    const m=c.measureText(line);
    const x=(w+m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
    const y=center+(pair?(i-.5)*size*.96:0)+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    c.fillText(line,x,y);
  });
  const pixels=c.getImageData(0,0,card.width,card.height).data;
  const dots=[],step=Math.max(1.2,size/68)*dpr;
  for(let y=0;y<card.height;y+=step){
    for(let x=0;x<card.width;x+=step){
      const px=x+Math.random()*step,py=y+Math.random()*step;
      if(pixels[(Math.floor(py)*card.width+Math.floor(px))*4+3]>100)
        dots.push([px/dpr,py/dpr,Math.random(),Math.random()]);
    }
  }
  c.globalCompositeOperation='source-in';
  c.fillStyle='#ffbc4688';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  const colors=['#ffbc49','#ffe595','#fff8d5','#fffdec'];
  for(const [x,y,s,p] of dots){
    c.fillStyle=colors[Math.floor(p*4)];
    const r=(.28+s*.53)*step/dpr;
    c.beginPath();c.arc(x,y,r,0,7);c.fill();
    if(p<.12)c.fillRect(x+(s-.5)*size*.27,y+(Math.random()-.5)*size*.23,r,r);
  }
  c.globalCompositeOperation='destination-over';
  c.filter='blur('+Math.max(4,size*dpr*.045)+'px)';
  c.globalAlpha=.52;c.drawImage(card,0,0,w,h);
  const from=old?.dots;
  return {dots,draw(ctx,now){
    const t=from?.length?Math.min(1,(now-start)/540):1;
    if(t<1){
      ctx.globalAlpha=Math.min(1,2-2*t);
      for(let i=0;i<dots.length;i++){
        const [x,y,s,p]=dots[i],[a,b]=from[i%from.length];
        const u=(1-t)**3;
        ctx.fillStyle=colors[Math.floor(p*4)];
        ctx.fillRect(x+(a-x)*u+(s-.5)*w*.28*Math.sin(Math.PI*t),y+(b-y)*u+(p-.6)*h*.4*Math.sin(Math.PI*t),2,2);
      }
    }
    ctx.globalAlpha=Math.max(0,(t-.35)/.65);
    ctx.drawImage(card,0,0,w,h);
    ctx.fillStyle='#fffef1';
    for(let i=0;i<dots.length;i+=29){
      const [x,y,s,p]=dots[i];
      const r=Math.max(0,Math.sin(now*.003+s*70)-.88)*size*.33;
      if(r>0){ctx.fillRect(x-r,y-.6,2*r,1.2);ctx.fillRect(x-.6,y-r,1.2,2*r)}
    }
    ctx.globalAlpha=1;
  }};
}

export function fireworks(w,h,start,still){
  const palette=['#ffe389','#ff5542','#6fffd0','#ffbf3f','#fff8d8'];
  const sparks=Array.from({length:680},(_,i)=>{
    const group=i%5,angle=Math.random()*Math.PI*2;
    const speed=Math.min(w,h)*(.16+Math.random()*.56)*(group?.63:1.3);
    return {x:w*[.5,.18,.82,.26,.74][group],y:h*[.4,.32,.26,.53,.46][group],
      vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,delay:group*.14,color:palette[i%5],foil:i%3===0};
  });
  return (ctx,time)=>{
    if(!still && time-start>2600)return;
    for(const {x,y,vx,vy,delay,color,foil} of sparks){
      const t=still?.47:(time-start)/1000-delay;
      if(t<0||t>2)continue;
      const d=1-Math.exp(-2*t);
      ctx.globalAlpha=Math.min(1,2-t);
      ctx.fillStyle=ctx.strokeStyle=color;
      const px=x+vx*d,py=y+vy*d+105*t*t;
      if(foil){
        ctx.save();ctx.translate(px,py);ctx.rotate(t*6+vx);ctx.fillRect(-3,-5,6*Math.sin(t*9+vy),10);ctx.restore();
      }else{
        ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py);
        ctx.lineTo(px-vx*.09*(1-d),py-vy*.09*(1-d)-t*5);ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  };
}