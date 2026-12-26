import {createElement as h,StrictMode} from 'react';
import {hydrateRoot} from 'react-dom/client';
import {useAutoRadius} from '../../src/react.js';
function App(){
  const ref=useAutoRadius<HTMLButtonElement>();
  return h('div',{style:{borderRadius:24,padding:8}},h('button',{ref,style:{borderRadius:3,width:100,height:64}},'Save'));
}
const root=hydrateRoot(document.querySelector('#app')!,h(StrictMode,null,h(App)),{
  onRecoverableError(error){document.body.dataset.hydrationError=String(error);}
});
document.querySelector('#unmount')!.addEventListener('click',()=>root.unmount());
