// Compute a viewport crop in source pixels. Limit zoom to keep the target in view.
const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
export const full={x:0,y:0,w:1280,h:720};
export function crop(box,zoom=1.48) {
  if(!box || zoom===1) return full;
  const scale=Math.min(zoom,Math.max(1,1280/(box.width+100)),Math.max(1,720/(box.height+96)));
  const w=1280/scale,h=720/scale;
  return {x:clamp(box.x+box.width/2-w/2,0,1280-w),
          y:clamp(box.y+box.height/2-h/2,0,720-h),w,h};
}

export function tween(a,b,t) {
  const x=clamp(t,0,1),u=x*x*(3-2*x);
  return Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*u]));
}

// Draw only on a blank renderer page. The app's DOM, focus and layout stay intact.
export async function paint({image,view,caption,cursor,progress,pulse,step,total}) {
  const canvas=window.movie??=document.createElement('canvas');
  canvas.width=1280;
  canvas.height=720;
  const c=canvas.getContext('2d');
  const frame=new Image();
  frame.src='data:image/jpeg;base64,'+image;
  await frame.decode();
  const {x,y,w,h}=view;
  c.drawImage(frame,x,y,w,h,0,0,1280,720);
  if(cursor){
    c.save();
    c.translate((cursor.x-x)*1280/w,(cursor.y-y)*720/h);
    if(pulse>=0 && pulse<1){
      c.beginPath();c.arc(0,0,9+32*pulse,0,2*Math.PI);
      c.strokeStyle='rgba(8,112,87,'+(1-pulse)+')';c.lineWidth=5;c.stroke();
    }
    c.shadowBlur=5;c.shadowColor='#14233288';c.shadowOffsetY=3;
    c.fillStyle='#16243c';c.strokeStyle='white';c.lineWidth=2.5;c.lineJoin='round';
    const arrow=new Path2D('M0 0L29 20L16 21L9 34Z');
    c.fill(arrow);c.stroke(arrow);c.restore();
  }
  if(caption){
    c.font='600 25px system-ui, sans-serif';
    const label=String(step).padStart(2,'0')+' / '+String(total).padStart(2,'0');
    const width=Math.min(1160,Math.ceil(c.measureText(caption).width)+156);
    const left=Math.round((1280-width)/2),top=cursor && (cursor.y-y)/h>0.79?30:624;
    c.beginPath();c.roundRect(left,top,width,62,17);c.fillStyle='#102131';c.fill();
    c.fillStyle='#f0fff8';c.textBaseline='middle';
    c.fillText(caption,left+125,top+30,width-145);
    c.fillStyle='#a2f3ce';c.font='bold 16px monospace';
    c.fillText(label,left+22,top+31);
    c.fillStyle='#43605f';c.fillRect(left+101,top+15,2,32);
  }
  c.fillStyle='#0e2435';c.fillRect(0,715,1280,5);
  c.fillStyle='#3ae6ad';c.fillRect(0,715,1280*progress,5);
  return canvas.toDataURL('image/jpeg',0.93).split(',')[1];
}
