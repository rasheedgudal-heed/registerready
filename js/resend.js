// "Lost your private link?": asks the API to email fresh links. Same answer whatever the address.
(function(){var f=document.getElementById('resend-form');if(!f||!window.fetch)return;
var msg=document.getElementById('resend-msg'),btn=f.querySelector('button'),busy=false;
f.addEventListener('submit',function(ev){ev.preventDefault();if(busy)return;
var email=(f.email.value||'').trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.textContent='Please enter a valid email address.';f.email.focus();return;}
busy=true;btn.setAttribute('aria-busy','true');msg.textContent='Sending…';
fetch('https://heedifi-api.heedifi.workers.dev/resend',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({email:email})})
.then(function(r){return r.json().catch(function(){return {};}).then(function(d){
if(r.status===429){msg.textContent='Too many requests. Please wait an hour and try again, or email info@heedifi.com.';return;}
if(!r.ok){msg.textContent=(d&&d.message)||'Something went wrong. Please try again.';return;}
msg.textContent=(d&&d.message)||"If we have an order for that address, we've emailed your private links.";});})
.catch(function(){msg.textContent='Something went wrong. Please try again, or email info@heedifi.com.';})
.then(function(){busy=false;btn.removeAttribute('aria-busy');});});})();
