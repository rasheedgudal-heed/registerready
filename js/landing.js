// Moved out of inline <script> blocks so the pages can use a strict Content-Security-Policy.
// updated 2026-12-12 product: waitlist posts to our API (double opt-in) with the Google Form as fallback;
// checkout buttons can name a plan (data-plan).
var HEEDIFI_API_BASE='https://heedifi-api.heedifi.workers.dev'; // production API

(function(){try{
var q=new URLSearchParams(location.search);
var s=(q.get('utm_source')||q.get('ref')||'direct'),c=(q.get('utm_campaign')||'');
var f=document.getElementById('wl-source');if(f&&!f.hasAttribute('data-fixed')){f.value=s+(c?':'+c:'');}
}catch(e){}})();

/* Waitlist: POST {API}/waitlist (JSON). We then email a link to confirm (double opt-in). If the API
   can't be reached (network error, timeout, 5xx), the same answers go to the Google Form instead, as
   before. Fields and the utm source are the same either way. */
(function(){var forms=document.querySelectorAll('form.wl');if(!forms.length)return;
var E={email:'entry.1881469925',product:'entry.1201429447',source:'entry.1493135998',consent:'entry.478240074'},D='entry.1135233700',TIMEOUT_MS=6000;
function say(f,html){var p=document.createElement('p');p.setAttribute('role','status');p.innerHTML=html;f.innerHTML='';f.appendChild(p);}
function viaGoogleForm(f,fd){var o=new FormData(),det=[];
fd.forEach(function(v,k){if(E[k])o.append(E[k],v);else if(v)det.push(k+': '+v);});
o.append(D,det.join('; '));
return fetch(f.action,{method:'POST',mode:'no-cors',body:o}).then(function(){say(f,'<strong>You\'re on the list.</strong> We\'ll email you before launch. You can unsubscribe at any time.');});}
Array.prototype.forEach.call(forms,function(f){
f.addEventListener('submit',function(ev){ev.preventDefault();if(!f.reportValidity())return;
var fd=new FormData(f),b=f.querySelector('button[type=submit],button:not([type])'),err=f.querySelector('.wl-error');
if(b){b.disabled=true;b.dataset.label=b.dataset.label||b.textContent;b.textContent='Sending…';}
if(err){err.textContent='';}
function again(msg){if(b){b.disabled=false;b.textContent=b.dataset.label||'Try again';}if(err&&msg){err.textContent=msg;}}
var body={consent:fd.get('consent')==='yes'};
fd.forEach(function(v,k){if(k!=='consent'&&v)body[k]=String(v);});
if(!window.fetch||!window.AbortController){viaGoogleForm(f,fd).catch(function(){again('Something went wrong. Please try again.');});return;}
var ctl=new AbortController(),t=setTimeout(function(){ctl.abort();},TIMEOUT_MS);
fetch(HEEDIFI_API_BASE+'/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal:ctl.signal,body:JSON.stringify(body)})
.then(function(r){clearTimeout(t);
if(r.ok){say(f,'<strong>Nearly done: check your inbox.</strong> We\'ve sent you an email with a link to confirm. You\'re only on the list once you confirm, and you can unsubscribe at any time.');return;}
if(r.status===400||r.status===429){return r.json().catch(function(){return null;}).then(function(d){
var m=d&&(d.message||(d.error&&d.error.message));again(r.status===429?'Too many sign-ups from here. Please wait a few minutes and try again.':(m||'Please check the form and try again.'));});}
throw new Error('HTTP '+r.status);})
.catch(function(){clearTimeout(t);viaGoogleForm(f,fd).catch(function(){again('Something went wrong. Please try again.');});});
});});})();

/* Pre-order checkout: ask our API for a checkout link; on any error or after 4 seconds, use the
   button's href (a static Revolut payment link, or an email link for plans without one), which also
   works with JavaScript off. data-plan on the button picks the plan from the API's price table. */
(function(){
var API_BASE=HEEDIFI_API_BASE;
var PRODUCT='rr',TIMEOUT_MS=10000;
if(!window.fetch||!window.AbortController||!window.URLSearchParams)return;
function utm(q,k){var v=q.get(k);return v?v.slice(0,100):null;}
function fail(a,fallback,msg){
if(/^https:\/\/checkout\.revolut\.com\//.test(fallback)){location.href=fallback;return;}
a.textContent='Try again';a.removeAttribute('aria-busy');a.removeAttribute('aria-disabled');
var n=a.nextElementSibling;if(!n||!n.classList||!n.classList.contains('pay-err')){n=document.createElement('p');n.className='pay-err fine';n.setAttribute('role','status');a.parentNode.insertBefore(n,a.nextSibling);}
n.textContent='';n.appendChild(document.createTextNode(msg+' Or email '));var m=document.createElement('a');m.href=fallback;m.textContent='info@heedifi.com';n.appendChild(m);n.appendChild(document.createTextNode(' and we’ll send you a payment link.'));
}
function start(a,email){
var fallback=a.href,label=a.textContent,done=false,ctl=new AbortController(),q=new URLSearchParams(location.search);
function go(u){if(done)return;done=true;clearTimeout(t);location.href=u;}
function bad(msg){if(done)return;done=true;clearTimeout(t);fail(a,fallback,msg);}
var t=setTimeout(function(){ctl.abort();bad('Checkout is taking longer than usual.');},TIMEOUT_MS);
a.setAttribute('aria-busy','true');a.setAttribute('aria-disabled','true');a.dataset.label=label;a.textContent='Opening secure checkout…';
var body={product:PRODUCT,utm_source:utm(q,'utm_source'),utm_medium:utm(q,'utm_medium'),utm_campaign:utm(q,'utm_campaign')};
if(a.dataset.plan){body.plan=a.dataset.plan;}
if(email){body.email=email;}
fetch(API_BASE+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal:ctl.signal,
body:JSON.stringify(body)})
.then(function(r){if(r.status===429)throw new Error('busy');if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
.then(function(d){var u=new URL(d&&d.checkout_url);if(u.protocol!=='https:')throw new Error('bad url');go(u.href);})
.catch(function(e){bad(e&&e.message==='busy'?'Too many attempts from here. Please wait a few minutes.':'Checkout didn\u2019t open.');});
}
// One listener on the document, so buttons added later (the portfolio planner's) work too.
document.addEventListener('click',function(ev){
var a=ev.target&&ev.target.closest?ev.target.closest('a.paylink'):null;if(!a)return;
if(ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
ev.preventDefault();if(a.getAttribute('aria-busy')==='true')return;
if(a.dataset.plan&&!a.dataset.noEmailStep){askEmail(a);return;}
start(a);});
/* Step before Revolut (18 Dec 2026): an optional email, so the order email can reach the buyer and,
   if the payment isn't finished, one reminder with a way back. It pre-fills Revolut's page. */
function askEmail(a){
var box=a.parentNode.querySelector('.pay-step');if(box){var i0=box.querySelector('input');if(i0)i0.focus();return;}
box=document.createElement('form');box.className='pay-step';box.noValidate=true;
var id='pe-'+a.dataset.plan;
var lab=document.createElement('label');lab.htmlFor=id;lab.textContent='Your email, for your order and intake link';
var inp=document.createElement('input');inp.type='email';inp.id=id;inp.autocomplete='email';inp.inputMode='email';inp.placeholder='you@example.com';
var go=document.createElement('button');go.type='submit';go.className='btn btn-primary btn-block';go.textContent='Continue to secure payment';
var note=document.createElement('p');note.className='fine';note.textContent='Pay by card or Revolut Pay on Revolut\u2019s secure page. We only email you about this order.';
var err=document.createElement('p');err.className='fine pay-err';err.setAttribute('role','status');
box.appendChild(lab);box.appendChild(inp);box.appendChild(go);box.appendChild(note);box.appendChild(err);
a.parentNode.insertBefore(box,a.nextSibling);a.hidden=true;inp.focus();
box.addEventListener('submit',function(e){e.preventDefault();var v=inp.value.trim();
if(v&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){err.textContent='Check your email address, or leave it blank.';inp.focus();return;}
err.textContent='';a.hidden=false;box.remove();
try{if(window.heedifiTrack)window.heedifiTrack('checkout_email',v?'given':'blank',true);}catch(x){}
start(a,v||null);});
}
// Reset buttons if the visitor comes back with the browser's Back button.
window.addEventListener('pageshow',function(){Array.prototype.forEach.call(document.querySelectorAll('a.paylink'),function(a){
if(a.dataset.label){a.textContent=a.dataset.label;a.removeAttribute('aria-busy');a.removeAttribute('aria-disabled');}});});
})();
