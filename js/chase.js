// Register Chase: a landlord's own page. The token comes from their email (#t=...), is kept for this
// tab only, and is sent in the request body (never in a URL our server logs).
(function(){
'use strict';
var API='https://heedifi-api.heedifi.workers.dev';
var app=document.getElementById('ch-app'),lede=document.getElementById('ch-lede');
if(!app)return;
var token=null;
try{var m=/[#&]t=([A-Za-z0-9_-]{43})/.exec(location.hash);if(m){token=m[1];sessionStorage.setItem('ch_t',token);history.replaceState(null,'',location.pathname);}else{token=sessionStorage.getItem('ch_t');}}catch(e){}
function el(tag,attrs,kids){var n=document.createElement(tag);attrs=attrs||{};
for(var k in attrs){if(k==='text')n.textContent=attrs[k];else if(k==='class')n.className=attrs[k];else n.setAttribute(k,attrs[k]);}
(kids||[]).forEach(function(c){if(c)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;}
function clear(){while(app.firstChild)app.removeChild(app.firstChild);}
function post(path,body){return fetch(API+path,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({t:token},body||{}))})
.then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok){var e=new Error((d&&d.error&&d.error.message)||('Error '+r.status));e.status=r.status;throw e;}return d;});});}
if(!token){lede.textContent='This page needs the private link from your email. Open that email and use its button.';return;}
var L={house:'House',flat:'Flat',hmo:'HMO',room:'Room',other:'Other',let:'Let',to_let:'Available to let',vacant:'Vacant',yes:'Yes',no:'No',part:'Part furnished',none:'None',additional:'Additional',selective:'Selective'};
function v(x){return x===null||x===undefined||x===''?'Not given':(L[x]||String(x));}
function rows(p){var gas=p.gas&&p.gas.none?'No gas supply':(p.gas&&p.gas.expiry?'Valid until '+p.gas.expiry+(p.gas.reference?' (ref '+p.gas.reference+')':''):'Missing');
return[['Address',p.address],['Postcode',p.postcode],['Dwelling type',v(p.dwelling_type)],['Rental status',v(p.let_status)],['Bedrooms',v(p.bedrooms)],['People living there',v(p.occupants)],['Households',v(p.households)],
['Rent per month',p.rent_pcm===null||p.rent_pcm===undefined?'Not given':'£'+Number(p.rent_pcm).toFixed(2)],['Furnished',v(p.furnished)],['Managing agent',v(p.managing_agent)],['Freeholder or superior landlord',v(p.freeholder)],['Gas safety',gas],
['Electrical report (EICR)',p.eicr&&p.eicr.next_due?'Next due '+p.eicr.next_due+(p.eicr.result?', '+p.eicr.result:''):'Missing'],
['EPC',p.epc&&(p.epc.rating||p.epc.expiry)?(p.epc.rating?'Rating '+p.epc.rating:'')+(p.epc.expiry?', valid until '+p.epc.expiry:''):'Missing'],
['Licence',p.licence&&p.licence.type?v(p.licence.type)+(p.licence.number?' '+p.licence.number:'')+(p.licence.expiry?', until '+p.licence.expiry:''):'Not given']];}
function actions(d){var box=el('section',{class:'prop-card chase-act'});
if(d.status==='registered'){box.appendChild(el('p',{class:'ready',text:'Thank you. You\'ve told us you\'ve registered, so we\'ve let '+d.agency+' know and stopped the reminders.'}));return box;}
if(d.status==='stopped'){box.appendChild(el('p',{text:'Reminders are stopped. Your sheet stays here if you need it.'}));}
box.appendChild(el('h2',{text:'Registered already?'}));
box.appendChild(el('p',{text:'Tell us, and we\'ll let '+d.agency+' know and stop the reminders. Your registration reference is optional.'}));
var ref=el('input',{type:'text',id:'ch-ref',maxlength:'80',autocomplete:'off'});
var go=el('button',{type:'button',class:'btn btn-primary',text:'I\'ve registered'}),st=el('p',{role:'status'});
go.addEventListener('click',function(){go.disabled=true;post('/chase/confirm',{reference:ref.value}).then(load).catch(function(e){go.disabled=false;st.textContent=e.message;});});
box.appendChild(el('label',{for:'ch-ref'},[el('span',{text:'Registration reference (optional)'}),ref]));
box.appendChild(el('div',{class:'bar'},[go,el('a',{class:'btn btn-secondary',href:d.guide,rel:'noopener',text:'Register on GOV.UK'})]));
if(d.status!=='stopped'){var stop=el('button',{type:'button',class:'linkbtn',text:'Not mine, or already handled? Stop reminders'});
stop.addEventListener('click',function(){post('/chase/stop').then(load).catch(function(e){st.textContent=e.message;});});box.appendChild(el('p',{},[stop]));}
box.appendChild(st);return box;}
function render(d){clear();
lede.textContent=(d.name?d.name+', y':'Y')+'our letting agent, '+d.agency+', asked us to prepare this. Only you, the landlord, can register and pay the fee on GOV.UK. Use the details below, and fix anything flagged first or within 28 days of registering.';
app.appendChild(actions(d));
d.properties.forEach(function(p,i){var dl=el('dl');rows(p).forEach(function(x){dl.appendChild(el('dt',{text:x[0]}));dl.appendChild(el('dd',{text:String(x[1]===null||x[1]===undefined?'Not given':x[1])}));});
var card=el('section',{class:'prop-card'+(p.ready?'':' has-gaps')},[el('h3',{text:(i+1)+'. '+(p.address||'Property')}),dl]);
if(p.gaps&&p.gaps.length){var ul=el('ul',{class:'gaps'});p.gaps.forEach(function(g){ul.appendChild(el('li',{text:g}));});card.appendChild(ul);}else card.appendChild(el('p',{class:'ready',text:'Ready to register.'}));
app.appendChild(card);});}
function load(){post('/chase/view').then(render).catch(function(e){lede.textContent=e.status===401?'This link is not valid. Use the button in your email, or reply to it.':e.message;});}
load();
})();
