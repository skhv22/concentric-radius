import {startAutoRadius} from './dist/index.js';

const $ = id => document.getElementById(id);
const template = $('example-template');
const comparison = $('comparison');
const controls = ['radius', 'padding', 'offset'].map($).filter(Boolean);
const mode = $('mode');
const choices = [...document.querySelectorAll('[data-target]')];
const all = $('target-all');

// Bootstrap's own dark-mode rules also cover native switch appearance.
const media = window.matchMedia('(prefers-color-scheme: dark)');
function syncTheme() {
  document.documentElement.dataset.bsTheme = media.matches ? 'dark' : 'light';
}
syncTheme();
media.addEventListener('change',syncTheme);

for (const id of ['baseline','derived']) $(id).append(template.content.cloneNode(true));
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
        for (const target of $(id).querySelectorAll('[data-demo-target]')) {
          const cell = $(id+'-'+target.dataset.demoTarget);
          const value = describeRadius(target);
          if (cell.textContent !== value) cell.textContent = value;
        }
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
  const selected = new Set(choices.filter(choice => choice.checked).map(choice => choice.dataset.target));
  all.checked = selected.size === choices.length;
  all.indeterminate = selected.size > 0 && !all.checked;
  for (const target of $('derived').querySelectorAll('[data-demo-target]')) {
    if (selected.has(target.dataset.demoTarget)) target.setAttribute('data-auto-radius', mode.value);
    else target.removeAttribute('data-auto-radius');
  }
  // Serialize authored markup, not Concentric's computed inline styles.
  const source = template.content.firstElementChild.cloneNode(true);
  for (const [property,value] of Object.entries(values)) source.style.setProperty(property,value);
  for (const target of source.querySelectorAll('[data-demo-target]')) {
    if (selected.has(target.dataset.demoTarget)) target.setAttribute('data-auto-radius', mode.value);
    target.removeAttribute('data-demo-target');
  }
  $('snippet').textContent = source.outerHTML;
  controller.refresh();
  renderValues();
}
for (const control of [...controls,mode,...choices]) control.addEventListener('input',update);
all.addEventListener('input',()=>{
  for (const choice of choices) choice.checked = all.checked;
  update();
});
for (const example of comparison.querySelectorAll('form')) {
  example.addEventListener('submit', event => event.preventDefault());
}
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
