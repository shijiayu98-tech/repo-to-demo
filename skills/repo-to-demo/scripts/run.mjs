import { run, perform } from './session.mjs';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const ff = (...args) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel','error','-nostdin','-y',...args]);
const fps = 12;
function stamp(frame) {
  return new Date(Math.round(frame*1000/fps)).toISOString().slice(11,23).replace('.',',');
}

async function overlay(page, caption, point) {
  await page.evaluate(({caption,point})=>{
    let host=document.getElementById('repo-to-demo-layer');
    if(!host) {
      host=document.createElement('div');
      host.id='repo-to-demo-layer';
      host.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
      document.documentElement.append(host);
      const root=host.attachShadow({mode:'open'});
      root.innerHTML=`<style>
      p{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);font:600 23px system-ui,sans-serif;
      background:#0b171ef5;color:white;padding:13px 25px;border-radius:14px;max-width:86%;width:max-content;
      margin:0;text-align:center;box-shadow:0 6px 16px #0002}p:empty{display:none}
      svg{position:absolute;top:0;left:0;transition:transform .48s ease-in-out;filter:drop-shadow(0 2px 3px #0006);transform:translate(900px,520px)}
      </style><p></p><svg width="36" height="42" viewBox="0 0 36 42"><path fill="#111a29" stroke="white" stroke-width="2.5" stroke-linejoin="round" d="M2 2L31 22L18 23L11 36Z"/></svg>`;
    }
    const root=host.shadowRoot, cursor=root.querySelector('svg');
    root.querySelector('p').textContent=caption;
    if(point){
      cursor.getBoundingClientRect();
      cursor.style.transform='translate('+point.x+'px,'+point.y+'px)';
    }
    cursor.style.visibility=point?'visible':'hidden';
  },{caption,point});
}

await run(async ({open,steps,output})=>{
  ff('-version');
  const page=await open(1280,720);
  const dir=await mkdtemp(join(tmpdir(),'repo-to-demo-'));
  const out=resolve(output);
  let frame=0, stopping=false, error;
  const subtitles=[];
  async function record(){
    const start=performance.now();
    while(!stopping) {
      const image=await page.screenshot({type:'jpeg',quality:91,timeout:6000});
      const until=Math.max(frame+1,Math.round((performance.now()-start)*fps/1000));
      do {
        await writeFile(join(dir,String(frame++).padStart(6,'0')+'.jpg'),image);
      } while(frame<until);
      await page.waitForTimeout(Math.max(0,frame*1000/fps-(performance.now()-start)));
    }
  }
  try {
    const recording=record().catch(e=>{error=e});
    try {
      await page.waitForTimeout(800);
      for (const step of steps) {
        if(error) throw error;
        let point;
        if(['click','fill'].includes(step.action)) {
          const target=page.locator(step.selector);
          await target.scrollIntoViewIfNeeded();
          const box=await target.boundingBox();
          if(!box) throw Error('Target has no visible box');
          point={x:box.x+box.width*0.55,y:box.y+box.height*0.6};
        }
        const caption=step.caption || '';
        const start=frame;
        await overlay(page,caption,point);
        await page.waitForTimeout(point?620:200);
        await perform(page,step,true);
        await overlay(page,caption,point);
        await page.waitForTimeout(950);
        if(caption) subtitles.push([subtitles.length+1,stamp(start)+' --> '+stamp(frame),caption].join('\n'));
      }
      await overlay(page,'',null);
      await page.waitForTimeout(800);
    } finally { stopping=true; await recording; }
    if(error) throw error;
    await mkdir(out,{recursive:true});
    await page.screenshot({path:join(out,'thumbnail.png')});
    await writeFile(join(out,'storyboard.json'),JSON.stringify(steps,null,2));
    await writeFile(join(out,'subtitles.srt'),subtitles.join('\n\n')+'\n');
    const video=join(out,'demo.mp4');
    ff('-framerate',String(fps),'-i',join(dir,'%06d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p',
       '-crf','18','-movflags','+faststart',video);
    ff('-i',video,'-vf','fps=9,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer',
      '-loop','0',join(out,'demo.gif'));
    console.log('Wrote '+(frame/fps).toFixed(1)+' seconds to '+out);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
