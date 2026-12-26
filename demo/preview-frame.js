import {startAutoRadius} from '../src/index.ts';

// This runs only inside an opaque-origin, sandboxed preview document.
const {html, enabled, token} = window.__concentricPreview;
delete window.__concentricPreview;
const template = document.createElement('template');
template.innerHTML = html;

// Only declarative HTML and CSS are supported. Keep navigation, script execution,
// embedded documents, and remote resource loading out of the preview.
for (const node of template.content.querySelectorAll('script, iframe, frame, frameset, object, embed, link, meta, base, template, portal, noscript, animate, animateMotion, animateTransform, set, foreignObject')) node.remove();
for (const node of template.content.querySelectorAll('*')) {
  for (const attribute of [...node.attributes]) {
    const name = attribute.name.toLowerCase();
    const url = attribute.value.trim();
    if (name.startsWith('on') || ['action','formaction','ping','srcdoc','srcset','poster','background','attributionsrc','manifest','target','download'].includes(name)
      || (['href','xlink:href'].includes(name) && !url.startsWith('#'))
      || (name === 'src' && !/^data:image\//i.test(url))) node.removeAttribute(attribute.name);
  }
}
document.body.append(template.content);
document.addEventListener('submit',event=>event.preventDefault());
document.addEventListener('click',event=>{
  if (event.target instanceof Element && event.target.closest('a,area')) event.preventDefault();
});
if (enabled) startAutoRadius(document.body);
const count = document.querySelectorAll('[data-auto-radius]:not([data-auto-radius="off"])').length;
parent.postMessage({type:'concentric-preview-ready', token, count},'*');
