import {startAutoRadius} from './dist/index.js';
const $=id=>document.getElementById(id);
let controller;
let frame;
const update=()=>{
  controller?.disconnect();
  cancelAnimationFrame(frame);
  const radius=$('radius').value,unit=$('unit').value,padding=$('padding').value,border=$('border').value,offset=$('offset').value,mode=$('mode').value;
  const strategy=$('strategy').value,minimum=$('minimum').value,authored=$('authored').value,childPadding=$('child-padding').value;
  for(const name of ['radius','padding','border','offset','minimum','authored','child-padding'])$(name+'-value').value=$(name).value+(name==='radius'?unit:'px');
  const r=$('asym').checked?radius+unit+' 12px '+radius+unit+' 6px':radius+unit;
  $('parent').style.cssText='border-radius:'+r+';padding:'+padding+'px;border-width:'+border+'px';
  const childStyle='border-radius:'+authored+'px;padding:'+childPadding+'px;margin-left:'+offset+'px'+($('transform').checked?';transform:rotate(5deg)':'');
  $('child').style.cssText=childStyle;
  $('inner').style.cssText='border-radius:'+authored+'px';
  for(const id of ['child','inner']){
    $(id).setAttribute('data-auto-radius',mode);
    $(id).setAttribute('data-radius-strategy',strategy);
    $(id).setAttribute('data-radius-min',minimum);
  }
  $('inner').hidden=!$('nested').checked;
  controller=startAutoRadius(document);
  const attrs='data-auto-radius="'+mode+'" data-radius-strategy="'+strategy+'" data-radius-min="'+minimum+'"';
  $('snippet').textContent='<div style="border-radius:'+r+';padding:'+padding+'px;border:'+border+'px solid">\n  <div '+attrs+' style="'+childStyle+'">'+($('nested').checked?'\n    <div '+attrs+' style="border-radius:'+authored+'px">Nested surface</div>\n  ':'Surface')+'</div>\n</div>';
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
    $('result').textContent=mode==='geometry'&&$('transform').checked&&strategy!=='preserve'?'Unsupported transformed geometry; authored radii retained.':'Strategy: '+strategy+' · Child CSS radius: '+authored+'px';
    const styles=['parent','child','inner'].map(id=>getComputedStyle($(id)));
    $('corner-values').replaceChildren(...['TopLeft','TopRight','BottomRight','BottomLeft'].map(c=>{
      const row=document.createElement('tr');
      for(const value of [c.replace(/([a-z])([A-Z])/g,'$1 $2'),...styles.map((style,i)=>i===2&&$('inner').hidden?'—':style['border'+c+'Radius'])]){
        const cell=document.createElement('td');cell.textContent=value;row.append(cell);
      }
      return row;
    }));
  });});
};
document.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',update));
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('snippet').textContent);$('copy-status').textContent=' Copied';}catch{$('copy-status').textContent=' Select and copy the markup manually.';}});
update();
