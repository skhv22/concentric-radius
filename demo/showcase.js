import {startAutoRadius} from './dist/index.js';

const $ = id => document.getElementById(id);
const template = $('example-template');
const comparison = $('comparison');
const controls = ['radius', 'padding', 'offset'].map($).filter(Boolean);
const mode = $('mode');

function mount(id, derived) {
  const example = template.content.cloneNode(true);
  if (derived) {
    for (const target of example.querySelectorAll('[data-demo-target]')) {
      target.setAttribute('data-auto-radius', mode.value);
    }
  }
  $(id).append(example);
}
mount('baseline', false);
mount('derived', true);

const controller = startAutoRadius(comparison);
let frame = 0;

function describeRadius(element) {
  const style = getComputedStyle(element);
  const corners = [
    style.borderTopLeftRadius, style.borderTopRightRadius,
    style.borderBottomRightRadius, style.borderBottomLeftRadius
  ];
  return corners.every(value => value === corners[0]) ? corners[0] : corners.join(' / ');
}

function renderValues() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      for (const id of ['baseline','derived']) {
        const panel = $(id).querySelector('[data-demo-target="panel"]');
        const group = $(id).querySelector('[data-demo-target="group"]');
        $(id+'-values').textContent = 'Panel: '+describeRadius(panel)+' · Inner group: '+describeRadius(group);
      }
    });
  });
}

function update() {
  for (const control of controls) $(control.id+'-value').value = control.value+'px';
  const values = {
    '--demo-radius': $('radius').value+'px',
    '--demo-padding': $('padding').value+'px',
    '--demo-offset': ($('offset')?.value ?? '0')+'px'
  };
  for (const [property,value] of Object.entries(values)) comparison.style.setProperty(property,value);
  for (const target of $('derived').querySelectorAll('[data-demo-target]')) {
    target.setAttribute('data-auto-radius', mode.value);
  }
  // Serialize authored markup, not Concentric's computed inline styles.
  const source = template.content.firstElementChild.cloneNode(true);
  for (const [property,value] of Object.entries(values)) source.style.setProperty(property,value);
  for (const target of source.querySelectorAll('[data-demo-target]')) {
    target.setAttribute('data-auto-radius', mode.value);
    target.removeAttribute('data-demo-target');
  }
  $('snippet').textContent = source.outerHTML;
  controller.refresh();
  renderValues();
}
for (const control of [...controls,mode]) control.addEventListener('input',update);
window.addEventListener('resize',renderValues);
$('copy').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText($('snippet').textContent);
    $('copy-status').textContent='Copied';
  } catch {
    $('copy-status').textContent='Select and copy the markup manually.';
  }
});
update();
