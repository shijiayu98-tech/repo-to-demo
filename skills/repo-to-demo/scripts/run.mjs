import { run, perform, needsTarget, assertion } from './session.mjs';
import { crop, full, paint, tween, duration, pointer } from './camera.mjs';
import { statSync, copyFileSync } from 'node:fs';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const ff = (...args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel','error','-nostdin','-y',...args]);
const fps = 24;
function stamp(frame) {
  return new Date(Math.round(frame*1000/fps)).toISOString().slice(11,23).replace('.',',');
}

const fileName=i=>String(i).padStart(6,'0')+'.jpg';
const options={style:{type:'string',default:'product'},height:{type:'string',default:'1080'},
  'gif-kb':{type:'string',default:'2048'},preflight:{type:'boolean'}};

function encodeGif(video,dir,out,kb) {
  const path=join(dir,'preview.gif');
  for(const [width,rate,colors] of [[800,12,128],[640,10,96],[540,8,64],[420,6,48],[320,5,32]]) {
    const filter='fps='+rate+',scale='+width+':-1:flags=lanczos,split[a][b];[a]palettegen=max_colors='+colors+'[p];[b][p]paletteuse=dither=bayer';
    ff('-i',video,'-vf',filter,'-loop','0',path);
    const bytes=statSync(path).size;
    if (bytes<=kb*1024) {
      copyFileSync(path,join(out,'demo.gif'));
      return {width,rate,colors,bytes};
    }
  }
  throw Error('Cannot fit GIF within '+kb+' KiB. Increase --gif-kb or shorten the flow.');
}

async function rehearse(open,steps,out) {
  const page=await open(1280,720);
  const checks=[];
  try {
    for(const [i,step] of steps.entries()) {
      const check={step:i+1,action:step.action,ok:false};
      checks.push(check);
      try {
        if (needsTarget(step)) {
          const el=page.locator(step.selector);
          await el.waitFor({state:'visible'});
          await el.scrollIntoViewIfNeeded();
          check.box=await el.boundingBox();
          const name=await el.evaluate(e=>(e.ariaLabel||e.placeholder||e.innerText||'').trim().replace(/\s+/g,' ').slice(0,48));
          if (!step.caption && name) step.caption=step.action+' · '+name;
        }
        if (!step.caption && step.action==='reload') step.caption='Refresh';
        await perform(page,step);
        check.ok=true;
      } catch(e) {
        check.reason=e.message.split('\n')[0];
        await page.screenshot({path:join(out,'preflight-failure.png')}).catch(()=>{});
        throw Error('Preflight step '+(i+1)+' failed: '+check.reason);
      }
    }
  } finally {
    await writeFile(join(out,'preflight.json'),JSON.stringify(checks,null,2));
    await page.context().close();
  }
}

await run(options,async ({open,steps,output,values,demo})=>{
  const {style,height}=values,scale=Number(height)/720,kb=Number(values['gif-kb']);
  if(!['minimal','product','tutorial'].includes(style) || !['720','1080'].includes(height) ||
      !Number.isSafeInteger(kb) || kb<=0) throw Error('Check --style, --height and --gif-kb');
  ff('-version');
  const out=resolve(output);
  if (demo || values.preflight) await rehearse(open,steps,out);
  await writeFile(join(out,'storyboard.json'),JSON.stringify(steps,null,2));
  const page=await open(1280,720,{scale});
  const dir=await mkdtemp(join(tmpdir(),'repo-to-demo-'));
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
        if(needsTarget(step)){
          const target=page.locator(step.selector);
          await target.waitFor({state:'visible'});
          await target.scrollIntoViewIfNeeded();
          box=await target.boundingBox();
          if(!box) throw Error('Target has no visible box');
        }
        const cursor=box && !assertion(step) && !['scroll','waitFor'].includes(step.action)
          ? {x:box.x+Math.min(box.width/2,step.action==='fill'?60:1000),y:box.y+box.height/2}:null;
        const prior=shots.at(-1)?.view||full;
        const view=step.action==='drag'?full:crop(box,step.zoom,prior);
        const shot={start:now(),caption:step.caption||'',view,cursor,duration:duration(prior,view)};
        shots.push(shot);
        await page.waitForTimeout(shot.duration*1000/fps);
        if (cursor) {
          const live=await page.locator(step.selector).boundingBox();
          if(live){
            cursor.x=live.x+Math.min(live.width/2,step.action==='fill'?60:1000);
            cursor.y=live.y+live.height/2;
            if (step.action!=='drag') shot.view=crop(live,step.zoom,prior);
          }
        }
        if(step.action==='drag') {
          const to=await page.locator(step.value).boundingBox();
          if (to) {
            shot.drop={x:to.x+to.width/2,y:to.y+to.height/2};
            shot.drag=now();
            await page.waitForTimeout(350);
          }
        }
        if(step.action==='click') shot.click=now();
        await perform(page,step);
        await page.waitForTimeout(step.holdMs??950);
        if(shot.caption) subtitles.push([subtitles.length+1,stamp(shot.start)+' --> '+stamp(now()),shot.caption].join('\n'));
      }
      shots.push({start:now(),view:full});
      await page.waitForTimeout(900);
    } finally { stop=true;await recording; }
    if(error) throw error;
    const length=now();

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
      const factor=scene<0?1:(i-shot.start)/(shot.duration||16);
      const view=tween(prior.view||full,shot.view||full,factor);
      const cursor=shot.drop && i>=shot.drag ? pointer(shot.cursor,shot.drop,(i-shot.drag)/8)
        : shot.cursor?pointer(prior.drop||prior.cursor||shot.cursor,shot.cursor,factor):null;
      const data=await renderer.evaluate(paint,{image,style,scale,view,cursor,caption:shot.caption,
        progress:(i+1)/length,step:scene+1,total:steps.length,pulse:shot.click==null?-1:(i-shot.click)/11});
      await writeFile(join(dir,fileName(i)),Buffer.from(data,'base64'));
    }
    await renderer.close();
    await writeFile(join(out,'subtitles.srt'),subtitles.join('\n\n')+'\n');
    const video=join(out,'demo.mp4');
    ff('-framerate',String(fps),'-i',join(dir,'%06d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p',
       '-crf','18','-movflags','+faststart',video);
    const gif=encodeGif(video,dir,out,kb);
    const metadata={style,width:1280*scale,height:720*scale,fps,frames:length,gif,shots};
    await writeFile(join(out,'render.json'),JSON.stringify(metadata,null,2));
    console.log('Wrote '+(length/fps).toFixed(1)+' seconds to '+out);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
