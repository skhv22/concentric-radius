const {app,BrowserWindow} = require('electron');
const {spawn} = require('node:child_process');
const path = require('node:path');
const server = spawn('node',[path.join(__dirname,'../../scripts/serve.mjs')],{cwd:path.join(__dirname,'../..'),stdio:'inherit'});
async function run(){
  try{
    for(let i=0;i<100;i++){
      try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    const window=new BrowserWindow({show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
    await window.loadURL('http://127.0.0.1:4173/tests/browser/react.html');
    const result=await window.webContents.executeJavaScript(`(async()=>{
      for(let i=0;i<100;i++){const button=document.querySelector('#app button');if(button&&getComputedStyle(button).borderTopLeftRadius==='16px'){
        document.querySelector('#unmount').click();
        await new Promise(resolve=>requestAnimationFrame(resolve));
        return !document.querySelector('#app button')&&!document.body.dataset.hydrationError;
      }await new Promise(resolve=>setTimeout(resolve,50));}
      return false;
    })()`);
    if(!result)throw new Error('Electron renderer radius/hydration check failed');
    console.log('Electron renderer smoke passed:',process.versions.electron,process.versions.chrome);
    app.exit(0);
  }catch(error){console.error(error);app.exit(1);}
  finally{server.kill();}
}
app.whenReady().then(run);
app.on('will-quit',()=>server.kill());
