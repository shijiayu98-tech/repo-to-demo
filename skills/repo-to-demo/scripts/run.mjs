import { run, perform } from './session.mjs';
import { crop, full, paint, tween } from './camera.mjs';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const ff = (...args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel','error','-nostdin','-y',...args]);
const fps = 24;
function stamp(frame) {
  return new Date(Math.round(frame*1000/fps)).toISOString().slice(11,23).replace('.',',');
}

const fileName=i=>String(i).padStart(6,'0')+'.jpg';
await run(async ({open,steps,output})=>{
  ff('-version');
  const page=await open(1280,720);
  const dir=await mkdtemp(join(tmpdir(),'repo-to-demo-'));
  const out=resolve(output);
  const shots=[],frames=[],subtitles=[];
  const time=()=>Math.round(performance.now()*fps/1000);
  const startTime=time();
  const now=()=>time()-startTime;
  let stop=false, error;
  async function capture(){
    while(!stop){
      const index=frames.length,at=now();
      await page.screenshot({type:'jpeg',quality:95,path:join(dir,'src-'+fileName(index)),timeout:6000});
      frames.push(at);
      await page.waitForTimeout(Math.max(0,80-(now()-at)*1000/fps));
    }
  }
  try {
    const recording=capture().catch(e=>{error=e});
    try {
      await page.waitForTimeout(750);
      for(const step of steps){
        if(error) throw error;
        let box=null;
        if(step.action!=='reload'){
          const target=page.locator(step.selector);
          await target.scrollIntoViewIfNeeded();
          box=await target.boundingBox();
          if(!box) throw Error('Target has no visible box');
        }
        const cursor=box && step.action!=='expect'
          ? {x:box.x+Math.min(box.width/2,step.action==='fill'?60:1000),y:box.y+box.height/2}:null;
        const shot={start:now(),caption:step.caption||'',view:crop(box,step.zoom),cursor};
        shots.push(shot);
        await page.waitForTimeout(600);
        if(step.action==='click') shot.click=now();
        await perform(page,step,true);
        await page.waitForTimeout(step.holdMs??950);
        if(shot.caption) subtitles.push([subtitles.length+1,stamp(shot.start)+' --> '+stamp(now()),shot.caption].join('\n'));
      }
      shots.push({start:now(),view:full});
      await page.waitForTimeout(900);
    } finally { stop=true;await recording; }
    if(error) throw error;
    const length=now();
    await mkdir(out,{recursive:true});
    await page.screenshot({path:join(out,'thumbnail.png')});
    const browser=page.context().browser();
    await page.context().close();
    const renderer=await browser.newPage();
    let source=-1,scene=-1,image;
    for(let i=0;i<length;i++){
      while(scene+1<shots.length && shots[scene+1].start<=i) scene++;
      let next=Math.max(0,source);
      while(next+1<frames.length && frames[next+1]<=i) next++;
      if(next!==source){
        source=next;
        image=await readFile(join(dir,'src-'+fileName(source)),'base64');
      }
      const shot=shots[scene]||{},prior=shots[scene-1]||{};
      const factor=scene<0?1:(i-shot.start)/13;
      const view=tween(prior.view||full,shot.view||full,factor);
      const cursor=shot.cursor?tween(prior.cursor||shot.cursor,shot.cursor,factor):null;
      const data=await renderer.evaluate(paint,{image,view,cursor,caption:shot.caption,
        progress:(i+1)/length,step:scene+1,total:steps.length,pulse:shot.click==null?-1:(i-shot.click)/11});
      await writeFile(join(dir,fileName(i)),Buffer.from(data,'base64'));
    }
    await renderer.close();
    await writeFile(join(out,'storyboard.json'),JSON.stringify(steps,null,2));
    await writeFile(join(out,'subtitles.srt'),subtitles.join('\n\n')+'\n');
    const video=join(out,'demo.mp4');
    ff('-framerate',String(fps),'-i',join(dir,'%06d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p',
       '-crf','18','-movflags','+faststart',video);
    ff('-i',video,'-vf','fps=12,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer',
      '-loop','0',join(out,'demo.gif'));
    console.log('Wrote '+(length/fps).toFixed(1)+' seconds to '+out);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
