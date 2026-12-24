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