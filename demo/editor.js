// The docs build embeds Bootstrap CSS and the bundled preview runtime here.
const $ = id => document.getElementById(id);
const code = $('code');
const preview = $('preview');
const enabled = $('enabled');
const status = $('preview-status');
const starter = `<div class="card bg-body-secondary"
     style="border-radius:48px; padding:12px"
     data-radius-root>
  <div class="card" style="border-radius:16px; padding:12px"
       data-auto-radius data-radius-root>
    <h5 class="mb-3">Account settings</h5>
    <form>
      <label class="form-label w-100">
        Email address
        <input class="form-control"
               type="email" placeholder="you@example.com"
               data-auto-radius="padding">
      </label>
      <button class="btn btn-primary w-100"
              type="reset" data-auto-radius>
        Reset
      </button>
    </form>
  </div>
</div>`;
let initial = starter;
let draft = starter;
try {
  const transferred = sessionStorage.getItem('concentric-demo-html');
  initial = transferred || sessionStorage.getItem('concentric-editor-initial') || starter;
  draft = transferred || sessionStorage.getItem('concentric-editor-draft') || initial;
  sessionStorage.removeItem('concentric-demo-html');
  sessionStorage.setItem('concentric-editor-initial',initial);
} catch { /* Storage is optional. */ }
code.value = draft;
function saveDraft() {
  try { sessionStorage.setItem('concentric-editor-draft',code.value); } catch { /* Storage is optional. */ }
}
saveDraft();
let timer;
let token = '';
const media = window.matchMedia('(prefers-color-scheme: dark)');

function render() {
  clearTimeout(timer);
  token = Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  status.textContent = 'Rendering…';
  // Escape every HTML tag opener in the JSON so user markup cannot terminate
  // the trusted script element, even if it contains literal </script>.
  const config = JSON.stringify({html:code.value,enabled:enabled.checked,token}).replaceAll('<','\\u003c');
  const theme = media.matches ? 'dark' : 'light';
  const policy = "default-src 'none'; script-src 'nonce-"+token+"'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'";
  preview.srcdoc = '<!doctype html><html lang="en" data-bs-theme="'+theme+'"><head><meta charset="utf-8">'+
    '<meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<style>'+bootstrapCss+'\nbody{padding:20px; margin:0; overflow-wrap:anywhere;}</style></head><body>'+
    '<script nonce="'+token+'">window.__concentricPreview='+config+';'+previewRuntime+'<\/script></body></html>';
}
window.addEventListener('message',event=>{
  const data = event.data;
  if (event.source !== preview.contentWindow || event.origin !== 'null' || data?.type !== 'concentric-preview-ready' || data.token !== token || !Number.isSafeInteger(data.count)) return;
  status.textContent = enabled.checked ? data.count+' opted-in element'+(data.count === 1 ? '' : 's') : 'Concentric disabled';
});
code.addEventListener('input',()=>{
  saveDraft();
  clearTimeout(timer);
  status.textContent = 'Updating…';
  timer = setTimeout(render,300);
});
$('run').addEventListener('click',render);
$('reset').addEventListener('click',()=>{code.value=initial;saveDraft();render();});
enabled.addEventListener('change',render);
media.addEventListener('change',render);

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    $('copy-status').textContent = 'Copied to clipboard.';
  } catch {
    $('copy-status').textContent = 'Clipboard unavailable. Select and copy the text manually.';
  }
}
$('copy').addEventListener('click',()=>copy(code.value));
for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click',()=>copy(button.dataset.copy));
render();
