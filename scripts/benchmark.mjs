import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'ignore'});
let browser;
try{
  for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:4173/');
  console.log(await page.evaluate(async()=>{
    const {startAutoRadius}=await import('/dist/index.js');
    const data=[];
    for(const count of [10,100,500,1000]){
      document.body.innerHTML='<main style="width:200px;border-radius:20px;padding:4px">'+ '<div data-auto-radius style="height:40px"></div>'.repeat(count)+'</main>';
      const start=performance.now();
      const controller=startAutoRadius(document,{observe:false});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      data.push({count,elapsedMs:Math.round((performance.now()-start)*100)/100,correct:[...document.querySelectorAll('[data-auto-radius]')].every(e=>e.style.borderTopLeftRadius==='16px')});
      controller.disconnect();
    }
    return {userAgent:navigator.userAgent,data};
  }));
}finally{await browser?.close();server.kill();}
