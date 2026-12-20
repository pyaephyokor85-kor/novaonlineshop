'use strict';
const form = document.querySelector('#application');
const result = document.querySelector('#result');
const scent = new URLSearchParams(location.search).get('scent');
if (scent) form.elements.scent.value = scent;
async function available() {
  try {
    const response = await fetch('/api/testers/status',{cache:'no-store'});
    return response.ok && (await response.json()).accepting === true;
  } catch { return false; }
}
const ready = available();
ready.then(live => {
  document.querySelector('#mode').textContent = live ? '' : 'Design preview · Applications are accepted in the NOVA Online Shop.';
});
form.onsubmit = async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    if (!await ready) {
      result.textContent = 'Preview only. Your details have not been sent. Use NOVA Online Shop below to apply.';
      return;
    }
    const response = await fetch('/api/testers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    const data = await response.json();
    result.textContent = data.message;
    if(response.ok) form.reset();
  } catch { result.textContent = 'Could not confirm submission. Please try again.'; }
  finally { button.disabled = false; }
};
