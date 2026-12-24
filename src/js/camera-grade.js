// Strong neutral monochrome: no sepia, tint, portrait or lighting overlay.
// Grayscale first ensures every output channel has identical luminance;
// contrast expands the tonal range to true blacks and true whites.
export const MONOCHROME_CONTRAST=1.6;
export const MONOCHROME_FILTER=`grayscale(100%) contrast(${MONOCHROME_CONTRAST})`;

export function drawMonochromeFrame(ctx,video){
  const w=video.videoWidth,h=video.videoHeight;
  if(!w||!h||video.readyState<2)return false;
  if(ctx.canvas.width!==w||ctx.canvas.height!==h){
    ctx.canvas.width=w;ctx.canvas.height=h;
  }
  ctx.save();
  ctx.setTransform(-1,0,0,1,w,0);
  ctx.filter=MONOCHROME_FILTER;
  ctx.drawImage(video,0,0,w,h);
  ctx.restore();
  return true;
}
