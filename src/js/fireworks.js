/** A nine-second celebration with staggered circular bursts, ribbons and falling foil. */
export function fireworks(w,h,start,still){
  const palette=['#bb3933','#b48229','#287754','#d5ac4a','#174d3b'];
  const d=Math.min(w,h);
  const bursts=[
    [.50,.40,0],[.18,.32,.13],[.82,.26,.26],[.26,.53,.53],[.74,.46,.8],
    [.32,.24,1.7],[.70,.30,2.15],[.49,.56,2.6],
    [.18,.46,3.55],[.82,.39,3.9],[.50,.22,4.35],
    [.30,.37,5.2],[.68,.44,5.65],[.50,.30,6.4]
  ];
  const sparks=bursts.flatMap(([x,y,delay],group)=>Array.from({length:74},(_,i)=>{
    const angle=Math.random()*Math.PI*2,speed=d*(.10+Math.random()*.34)*(group===0?1.35:1);
    return {x:w*x,y:h*y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
      delay,life:1.72+Math.random()*.58,color:palette[(i+group)%palette.length],
      foil:i%4===0,phase:Math.random()*Math.PI*2};
  }));
  const confetti=Array.from({length:180},(_,i)=>({
    x:Math.random()*w,y:-Math.random()*h*.25,vx:(Math.random()-.5)*d*.08,
    speed:d*(.075+Math.random()*.065),phase:Math.random()*Math.PI*2,
    delay:Math.random()*4.4,size:3+Math.random()*4,color:palette[i%palette.length],ribbon:i%5===0
  }));
  return (ctx,time)=>{
    const elapsed=still?1.1:(time-start)/1000;
    if(elapsed>9||elapsed<0)return;
    const ending=Math.min(1,(9-elapsed)*1.15);
    for(const {x,y,vx,vy,delay,life,color,foil,phase} of sparks){
      const t=elapsed-delay;if(t<0||t>life)continue;
      const travel=1-Math.exp(-2.1*t),fade=Math.min(1,t*12,(life-t)*1.15);
      ctx.globalAlpha=Math.max(0,fade*ending);
      ctx.fillStyle=ctx.strokeStyle=color;
      const px=x+vx*travel,py=y+vy*travel+48*t*t;
      if(foil){
        ctx.save();ctx.translate(px,py);ctx.rotate(phase+t*3);
        ctx.fillRect(-2.6,-4,5.2*Math.cos(t*8+phase),8);ctx.restore();
      }else{
        ctx.lineWidth=1.65;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);
        ctx.lineTo(px-vx*.115*Math.exp(-1.6*t),py-vy*.115*Math.exp(-1.6*t)-t*4);ctx.stroke();
      }
    }
    for(const p of confetti){
      const t=elapsed-p.delay;if(t<0||still&&t>.65)continue;
      const x=p.x+p.vx*t+Math.sin(t*1.6+p.phase)*18,y=p.y+p.speed*t+4.8*t*t;
      if(y>h+30)continue;
      ctx.globalAlpha=ending*Math.min(1,t*4);
      ctx.save();ctx.translate(x,y);ctx.rotate(p.phase+t*1.8);
      ctx.fillStyle=ctx.strokeStyle=p.color;
      if(p.ribbon){
        ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(0,-p.size*1.6);
        ctx.quadraticCurveTo(p.size,0,-p.size*.2,p.size*1.6);ctx.stroke();
      }else{
        ctx.fillRect(-p.size*.5,-p.size*.7,p.size*Math.cos(t*6+p.phase),p.size*1.4);
      }
      ctx.restore();
    }
    ctx.globalAlpha=1;
  };
}
