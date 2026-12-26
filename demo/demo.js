import {startAutoRadius} from './dist/index.js';
const $=id=>document.getElementById(id);
const controller=startAutoRadius(document);
const update=()=>{
  const radius=$('radius').value,unit=$('unit').value,padding=$('padding').value,border=$('border').value,offset=$('offset').value,mode=$('mode').value;
  for(const name of ['radius','padding','border','offset'])$(name+'-value').value=$(name).value;
  const r=$('asym').checked?radius+unit+' 12px '+radius+unit+' 6px':radius+unit;
  $('parent').style.cssText='border-radius:'+r+';padding:'+padding+'px;border-width:'+border+'px';
  $('child').style.marginLeft=offset+'px';
  $('child').style.transform=$('transform').checked?'rotate(5deg)':'none';
  $('child').setAttribute('data-auto-radius',mode);
  $('inner').hidden=!$('nested').checked;
  controller.refresh();
  $('snippet').textContent='<div style="border-radius:'+r+';padding:'+padding+'px;border:'+border+'px solid">\n  <div data-auto-radius="'+mode+'" style="min-height:80px;margin-left:'+offset+'px'+($('transform').checked?';transform:rotate(5deg)':'')+'">'+($('nested').checked?'\n    <div data-auto-radius>Nested surface</div>\n  ':'Surface')+'</div>\n</div>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $('result').textContent=mode==='geometry'&&$('transform').checked?'Unsupported transformed geometry; previous radii preserved.':'Child top-left: '+getComputedStyle($('child')).borderTopLeftRadius;
  }));
};
document.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',update));
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('snippet').textContent);$('copy-status').textContent=' Copied';}catch{$('copy-status').textContent=' Select and copy the markup manually.';}});
update();
