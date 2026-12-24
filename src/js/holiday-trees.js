// An original, seeded illustration of firs. The foliage is built needle by
// needle, rather than from flat triangle silhouettes. Only the little lights
// are animated; the detailed branches and ornaments are cached as a bitmap.
export function holidayTrees(canvas) {
  const width=420,height=330,scale=2;
  canvas.width=width*scale;canvas.height=height*scale;
  const base=document.createElement('canvas');
  base.width=canvas.width;base.height=canvas.height;
  const b=base.getContext('2d'),ctx=canvas.getContext('2d');
  b.scale(scale,scale);ctx.scale(scale,scale);
  let seed=150122;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const between=(min,max)=>min+(max-min)*random();
  const colors=['#163e30','#23543b','#316448','#477957','#73966a'];
  const lamps=[];
  function line(x,y,tx,ty,color,thick){
    b.strokeStyle=color;b.lineWidth=thick;b.beginPath();b.moveTo(x,y);b.lineTo(tx,ty);b.stroke();
  }
  function needles(x,y,tx,ty,detail,size,shade){
    const dx=tx-x,dy=ty-y,angle=Math.atan2(dy,dx);
    // Many short tapered needles, tilted toward the branch tip.
    line(x,y,tx,ty,colors[shade],Math.max(.35,size*.14));
    for(let k=0;k<detail;k++){
      const t=(k+random())/detail,px=x+dx*t,py=y+dy*t;
      const len=size*between(.48,1.18)*(1-.62*t);
      for(const side of [-1,1]){
        const a=angle+side*between(.28,1.23);
        const color=colors[Math.min(4,shade+(random()>.43?1:0)+(random()>.9?1:0))];
        line(px,py,px+Math.cos(a)*len,py+Math.sin(a)*len,color,between(.33,.85));
      }
    }
  }
  function bough(x,y,tx,ty,h,depth){
    const shade=depth===0?0:depth===1?1:2;
    const vx=tx-x,vy=ty-y,curve=Math.abs(vx)*.1;
    // Dense dark needle core creates volume underneath the individual sprigs.
    b.strokeStyle=colors[shade];b.lineWidth=h; b.lineCap='round';
    b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+vx*.62,y+vy*.4+curve,tx,ty);b.stroke();
    const angle=Math.atan2(vy,vx);
    for(let j=0;j<21;j++){
      const t=(j+.7)/22,px=x+vx*t,py=y+vy*t+curve*Math.sin(Math.PI*t);
      const len=h*(1.55-.91*t)*between(.65,1.25);
      for(const side of [-1,1]){
        const a=angle+side*between(.32,1.06);
        needles(px,py,px+Math.cos(a)*len,py+Math.sin(a)*len,6,h*.52,shade+Number(random()>.68));
      }
    }
    needles(x+vx*.77,y+vy*.77,tx,ty,10,h*.45,shade);
  }
  function ornament(x,y,r,gold){
    line(x,y-r-3,x,y-r+1,'#845f34',.7);
    b.fillStyle='#b19252';b.fillRect(x-r*.31,y-r-1,r*.62,1.6);
    const g=b.createRadialGradient(x-r*.36,y-r*.39,r*.04,x,y,r);
    if(gold){g.addColorStop(0,'#fff1b5');g.addColorStop(.26,'#edca6a');g.addColorStop(.65,'#bd8638');g.addColorStop(1,'#7e5123')}
    else{g.addColorStop(0,'#f8bb95');g.addColorStop(.22,'#d45b45');g.addColorStop(.7,'#a4332e');g.addColorStop(1,'#642526')}
    b.fillStyle=g;b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fill();
    b.fillStyle='rgba(255,255,255,.55)';b.beginPath();b.ellipse(x-r*.27,y-r*.37,r*.15,r*.22,.6,0,Math.PI*2);b.fill();
  }
  function tree(cx,bottom,h,decorated,span){
    b.fillStyle='rgba(48,63,43,.08)';b.beginPath();b.ellipse(cx,bottom-2,h*.26,h*.021,0,0,Math.PI*2);b.fill();
    b.fillStyle='#604d38';b.fillRect(cx-h*.013,bottom-h*.85,h*.028,h*.84);
    const top=bottom-h,levels=21;
    // Back first, then the nearer branches. Staggered growth rings and varied
    // branch lengths produce a ragged, botanical edge with visible depth.
    for(let depth=0;depth<3;depth++){
      for(let i=levels;i>=1;i--){
        const t=i/(levels+1),y=top+t*h;
        const spread=h*span*Math.pow(t,.94)*between(.81,1.12);
        const branchHeight=h*(.011+.012*t)*between(.8,1.2);
        for(const side of [-1,1]){
          const length=spread*(depth===0?1:depth===1?.88:.64)*between(.84,1.13);
          const ty=y+h*(.02+.021*t)*between(.45,1.5);
          const sx=cx+side*between(-h*.02,h*.045);
          bough(sx,y+(depth-1)*2,cx+side*length,ty,branchHeight,depth);
        }
        if(depth===2&&i%2===0)
          bough(cx,y-h*.025,cx+between(-spread*.33,spread*.33),y+h*.055,branchHeight*.84,2);
      }
    }
    // A naturally pointed sprig, not a logo or flat silhouette.
    needles(cx,top+h*.095,cx+h*.003,top-h*.012,16,h*.022,2);
    if(!decorated){
      for(let i=0;i<10;i++){
        const t=between(.28,.86);lamps.push([cx+between(-1,1)*h*span*t*.75,top+t*h,h*.006,between(0,Math.PI*2)]);
      }
      return;
    }
    // Gold garland draped in gentle arcs around the tree.
    for(let row=0;row<6;row++){
      const t=.25+row*.108,wide=h*span*t*.96,left=cx-wide,y=top+t*h;
      b.beginPath();b.moveTo(left,y);
      b.quadraticCurveTo(cx,y+10+row*1.5,cx+wide,y-2);
      b.strokeStyle='#b38942';b.lineWidth=1;b.stroke();
      for(let s=0;s<=12;s++){
        const u=s/12,px=left+2*wide*u,py=y+(10+row*1.5)*2*u*(1-u)-2*u*u;
        lamps.push([px,py,between(1.0,1.75),between(0,Math.PI*2)]);
      }
    }
    for(let i=0;i<32;i++){
      const t=between(.2,.89),x=cx+between(-.8,.8)*span*h*Math.pow(t,.95),y=top+t*h+between(-2,5);
      ornament(x,y,h*between(.010,.019),i%3!==0);
    }
  }
  tree(78,325,202,false,.30);tree(347,325,176,false,.30);
  tree(206,326,307,true,.32);
  let previous=-Infinity;
  return (now,still=false)=>{
    if(!still&&now-previous<70)return;
    previous=now;
    ctx.clearRect(0,0,width,height);ctx.drawImage(base,0,0,width,height);
    for(const [x,y,r,phase] of lamps){
      const f=still?.82:.66+.34*Math.sin(now*.0025+phase);
      ctx.globalAlpha=f;
      ctx.fillStyle='#ffd66b';ctx.beginPath();ctx.arc(x,y,r*2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.98;ctx.fillStyle='#fff7cf';ctx.beginPath();ctx.arc(x,y,r*.7,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  };
}
