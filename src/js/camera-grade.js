// Strong neutral monochrome: no sepia, tint, portrait or lighting overlay.
// Grayscale first ensures every output channel has identical luminance;
// contrast expands the tonal range to true blacks and true whites.
// Soft focus is only applied to the preview, never the detector input.
export const MONOCHROME_CONTRAST=1.6;
export const MONOCHROME_FILTER=`grayscale(100%) contrast(${MONOCHROME_CONTRAST})`;

// CSS blur uses pixels, not percentages. Define 100% as a 20px radius at
// the requested 480px camera height; 38.97% maps to 7.79px soft focus.
// Scale its radius with the source resolution to keep the look consistent.
export const CAMERA_BLUR_STRENGTH=0.3897;
export const CAMERA_BLUR_MAX_RADIUS=20;
export function cameraPreviewFilter(height=480){
  const radius=Number((CAMERA_BLUR_STRENGTH*CAMERA_BLUR_MAX_RADIUS*height/480).toFixed(2));
  return `${MONOCHROME_FILTER} blur(${radius}px)`;
}

export function drawMonochromeFrame(ctx,video){
  const w=video.videoWidth,h=video.videoHeight;
  if(!w||!h||video.readyState<2)return false;
  if(ctx.canvas.width!==w||ctx.canvas.height!==h){
    ctx.canvas.width=w;ctx.canvas.height=h;
  }
  ctx.save();
  ctx.setTransform(-1,0,0,1,w,0);
  ctx.filter=cameraPreviewFilter(h);
  ctx.drawImage(video,0,0,w,h);
  ctx.restore();
  return true;
}
