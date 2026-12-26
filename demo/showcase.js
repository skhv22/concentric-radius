import {startAutoRadius} from './dist/index.js';

const $ = id => document.getElementById(id);
const template = $('example-template');
const comparison = $('comparison');
const controls = ['radius', 'padding', 'card-padding', 'offset', 'minimum'].map($).filter(Boolean);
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
let sourceCode = '';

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
    '--demo-card-padding': $('card-padding').value+'px',
    '--demo-offset': ($('offset')?.value ?? '0')+'px'
  };
  for (const [property,value] of Object.entries(values)) comparison.style.setProperty(property,value);
  const selected = new Set(choices.filter(choice => choice.checked).map(choice => choice.dataset.target));
  all.checked = selected.size === choices.length;
  all.indeterminate = selected.size > 0 && !all.checked;
  for (const target of $('derived').querySelectorAll('[data-demo-target]')) {
    if (selected.has(target.dataset.demoTarget)) {
      target.setAttribute('data-auto-radius', mode.value);
      target.setAttribute('data-radius-min', $('minimum').value);
    } else {
      target.removeAttribute('data-auto-radius');
      target.removeAttribute('data-radius-min');
    }
  }
  // Serialize authored markup, not Concentric's computed inline styles.
  const source = template.content.firstElementChild.cloneNode(true);
  for (const node of [source,...source.querySelectorAll('[style]')]) {
    const style = node.getAttribute('style');
    if (style) node.setAttribute('style',style.replace(/var\((--demo-[\w-]+)\)/g,(_,name)=>values[name] ?? '0px'));
  }
  for (const target of source.querySelectorAll('[data-demo-target]')) {
    if (selected.has(target.dataset.demoTarget)) {
      target.setAttribute('data-auto-radius', mode.value);
      target.setAttribute('data-radius-min', $('minimum').value);
    }
    target.removeAttribute('data-demo-target');
  }
  for (const node of [source,...source.querySelectorAll('[class]')]) {
    for (const name of [...node.classList]) {
      if (name.startsWith('example-') || name === 'bootstrap-surface' || name === 'bootstrap-group') node.classList.remove(name);
    }
  }
  const markup = source.outerHTML;
  const indent = markup.match(/\n([ \t]*)<\/article>$/)?.[1] ?? '';
  sourceCode = indent ? markup.split('\n').map(line=>line.startsWith(indent)?line.slice(indent.length):line).join('\n') : markup;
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
$('edit-code').addEventListener('click',()=>{
  try { sessionStorage.setItem('concentric-demo-html',sourceCode); } catch { /* Editor has a default example. */ }
});
update();
