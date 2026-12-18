// Done-for-you register prep: the private intake page and the result sheet.
// The token comes from the link in the order email (#t=...), is kept for this tab only, and is
// sent to our API in the request body or Authorization header (never in a URL our server logs).
(function(){
'use strict';
var API='https://heedifi-api.heedifi.workers.dev';
var app=document.getElementById('dfy-app'),lede=document.getElementById('dfy-lede');
if(!app)return;
var token=null;
try{var m=/[#&]t=([A-Za-z0-9_-]{43})/.exec(location.hash);if(m){token=m[1];sessionStorage.setItem('dfy_t',token);history.replaceState(null,'',location.pathname);}else{token=sessionStorage.getItem('dfy_t');}}catch(e){}
function el(tag,attrs,kids){var n=document.createElement(tag);attrs=attrs||{};
for(var k in attrs){if(k==='text')n.textContent=attrs[k];else if(k==='class')n.className=attrs[k];else n.setAttribute(k,attrs[k]);}
(kids||[]).forEach(function(c){if(c)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;}
function clear(){while(app.firstChild)app.removeChild(app.firstChild);}
function post(path,body){return fetch(API+path,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({t:token},body||{}))})
.then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok){var e=new Error((d&&d.error&&d.error.message)||d.message||('Error '+r.status));e.status=r.status;throw e;}return d;});});}
function msg(text,kind){return el('p',{class:'msg '+(kind||'ok'),role:kind==='err'?'alert':'status',text:text});}
if(!token){lede.textContent='This page needs the private link from your order email. Open that email and use its button, or get it emailed again at /done-for-you/link/.';return;}

var LANDLORD=[['kind','Who is filling this in','select',[['individual','A landlord (individual)'],['company','A landlord (company)'],['agent','A letting or managing agent']]],
['name','Your name or company name','text'],['company_no','Companies House number (companies only)','text'],['phone','Phone (optional)','tel'],
['correspondence_address','Correspondence address in England or Wales','text',null,true]];
var PROP=[['address','Address (first line and town)','text',null,true],['postcode','Postcode','text'],['landlord_name','Landlord name (agents: one per property)','text'],['landlord_email','Landlord email (Register Chase sends their sheet here)','email'],
['dwelling_type','Type','select',[['','Choose'],['house','House'],['flat','Flat'],['hmo','HMO (shared house)'],['room','Room'],['other','Other']]],
['let_status','Rental status','select',[['','Choose'],['let','Let now'],['to_let','Available to let'],['vacant','Vacant']]],
['bedrooms','Bedrooms','number'],['occupants','People living there','number'],['households','Households','number'],['rent_pcm','Rent per month (£)','text'],
['furnished','Furnished','select',[['','Choose'],['yes','Furnished'],['part','Part furnished'],['no','Unfurnished']]],
['gas_supply','Gas supply','select',[['','Choose'],['yes','Yes'],['no','No gas']]],
['managing_agent','Managing agent (name and contact)','text'],['freeholder','Freeholder or superior landlord (flats)','text'],
['licence_type','Licence','select',[['','Choose'],['none','None needed'],['hmo','HMO licence'],['additional','Additional licence'],['selective','Selective licence']]],
['licence_number','Licence number','text'],['notes','Anything we should know','text',null,true]];

function field(def,val,onch){var name=def[0],input;
if(def[2]==='select'){input=el('select',{name:name});def[3].forEach(function(o){var op=el('option',{value:o[0],text:o[1]});if(String(val||'')===o[0])op.selected=true;input.appendChild(op);});}
else{input=el('input',{type:def[2],name:name});if(def[2]==='number'){input.min='0';input.max='100';}if(val!==null&&val!==undefined)input.value=val;}
input.addEventListener('change',onch);
return el('label',{class:def[4]?'wide-f':''},[el('span',{text:def[1]}),input]);}

var state={intake:null,files:[],max:1,chase:false};
function readForm(){var land={},props=[];
Array.prototype.forEach.call(app.querySelectorAll('[data-landlord] [name]'),function(i){land[i.name]=i.value;});
Array.prototype.forEach.call(app.querySelectorAll('[data-prop]'),function(fs){var p={};Array.prototype.forEach.call(fs.querySelectorAll('[name]'),function(i){p[i.name]=i.value;});props.push(p);});
var ag=app.querySelector('[name=agency_name]'),ok=app.querySelector('#dfy-chase-ok');
var out={landlord:land,properties:props};if(state.chase){out.agency_name=ag?ag.value:'';out.chase_ok=!!(ok&&ok.checked);}return out;}
var dirty=false;function touch(){dirty=true;}

function shrink(file){// Large phone photos: re-encode at a sensible size before upload.
return new Promise(function(res){if(!/^image\/(jpeg|png)$/.test(file.type)||file.size<1500000||!window.createImageBitmap){res(file);return;}
createImageBitmap(file).then(function(bmp){var s=Math.min(1,2000/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);
c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);c.toBlob(function(b){res(b?new File([b],file.name.replace(/\.png$/i,'.jpg'),{type:'image/jpeg'}):file);},'image/jpeg',0.85);}).catch(function(){res(file);});});}

function upload(i,file,status){status.textContent='Uploading '+file.name+'…';
return shrink(file).then(function(f){if(f.size>8*1024*1024)throw new Error(file.name+' is over 8 MB. Take a photo of each page instead.');
return fetch(API+'/dfy/files?p='+i,{method:'POST',credentials:'omit',headers:{'Authorization':'Bearer '+token,'X-File-Name':encodeURIComponent(f.name)},body:f});})
.then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok)throw new Error((d&&d.error&&d.error.message)||'Upload failed.');state.files.push(Object.assign({extract_status:'pending'},d.file));});});}

function propBlock(i,p){var fs=el('fieldset',{'data-prop':String(i)});
var rm=el('button',{type:'button',class:'linkbtn',text:'Remove property'});rm.addEventListener('click',function(){var f=readForm();f.properties.splice(i,1);state.intake=f;dirty=true;renderForm();});
fs.appendChild(el('legend',{},['Property '+(i+1)]));
var g=el('div',{class:'grid'});PROP.forEach(function(d){if(d[0]==='landlord_email'&&!state.chase)return;g.appendChild(field(d,p[d[0]],touch));});fs.appendChild(g);
var mine=state.files.filter(function(f){return f.property_index===i;});
var list=el('ul');mine.forEach(function(f){var del=el('button',{type:'button',class:'linkbtn',text:'Remove'});
del.addEventListener('click',function(){post('/dfy/files/delete',{id:f.id}).then(function(){state.files=state.files.filter(function(x){return x.id!==f.id;});state.intake=readForm();renderForm();}).catch(function(e){alertBox(e.message);});});
list.appendChild(el('li',{},[f.name+' ',del]));});
var inp=el('input',{type:'file',accept:'application/pdf,image/jpeg,image/png',multiple:'multiple'}),st=el('span',{class:'hint'});
inp.addEventListener('change',function(){var files=Array.prototype.slice.call(inp.files||[]);state.intake=readForm();
files.reduce(function(pr,f){return pr.then(function(){return upload(i,f,st);});},Promise.resolve()).then(function(){renderForm();}).catch(function(e){st.textContent=e.message;});});
fs.appendChild(el('div',{class:'files'},[el('strong',{text:'Certificates for this property'}),
el('p',{class:'hint',text:'Gas safety record, electrical report (EICR), EPC and any licence. PDF, JPG or PNG. A clear phone photo of each page is fine.'}),inp,st,mine.length?list:null]));
fs.appendChild(rm);return fs;}

var alertHost=null;function alertBox(t,kind){if(alertHost){alertHost.textContent='';alertHost.appendChild(msg(t,kind||'err'));}}

function renderForm(){clear();var intake=state.intake||{landlord:{},properties:[{}]};if(!intake.properties.length)intake.properties=[{}];
lede.textContent='List each property (up to '+state.max+' on your plan) and add its certificates. Save as you go. When everything is in, press Submit.';
var land=el('fieldset',{'data-landlord':'1'},[el('legend',{text:'About you'})]);var g=el('div',{class:'grid'});LANDLORD.forEach(function(d){g.appendChild(field(d,(intake.landlord||{})[d[0]],touch));});land.appendChild(g);app.appendChild(land);
if(state.chase){var cf=el('fieldset',{},[el('legend',{text:'Register Chase'})]);
cf.appendChild(el('p',{class:'hint',text:'Add each landlord\'s email on their properties. Once your sheets are ready, we email each landlord their own sheet from RegisterReady, naming your agency, and remind them every 7 days (up to 6 times) until they confirm they\'ve registered. You see who has on your results page.'}));
var cg=el('div',{class:'grid'});cg.appendChild(field(['agency_name','Agency name, as landlords know it','text'],intake.agency_name,touch));cf.appendChild(cg);
var ck=el('input',{type:'checkbox',id:'dfy-chase-ok'});if(intake.chase_ok)ck.checked=true;ck.addEventListener('change',touch);
cf.appendChild(el('p',{},[el('label',{for:'dfy-chase-ok',class:'confirm'},[ck,' We manage these properties for these landlords, and they expect to hear from us about them. Email them their sheets and reminders on our behalf.'])]));
app.appendChild(cf);}
intake.properties.forEach(function(p,i){app.appendChild(propBlock(i,p));});
var add=el('button',{type:'button',class:'btn btn-secondary',text:'+ Add a property'});add.disabled=intake.properties.length>=state.max;
add.addEventListener('click',function(){var f=readForm();f.properties.push({});state.intake=f;renderForm();});
var save=el('button',{type:'button',class:'btn btn-secondary',text:'Save for later'}),sub=el('button',{type:'button',class:'btn btn-primary',text:'Submit for checking'});
var conf=el('input',{type:'checkbox',id:'dfy-conf'});
alertHost=el('div');
function send(submit){var f=readForm();state.intake=f;if(submit&&!conf.checked){alertBox('Tick the box to confirm the details are complete.');return;}
save.disabled=sub.disabled=true;post('/dfy/intake',{intake:f,submit:submit}).then(function(d){dirty=false;if(d.status==='submitted'){load();}else{save.disabled=sub.disabled=false;alertBox('Saved. You can come back to this page from the link in your email.','ok');}})
.catch(function(e){save.disabled=sub.disabled=false;alertBox(e.message);});}
save.addEventListener('click',function(){send(false);});sub.addEventListener('click',function(){send(true);});
app.appendChild(el('div',{class:'bar'},[add]));
app.appendChild(el('p',{},[el('label',{for:'dfy-conf',class:'confirm'},[conf,' I have added every property and certificate I want checked. After submitting, changes are by email only.'])]));
app.appendChild(el('div',{class:'bar'},[save,sub]));app.appendChild(alertHost);}
window.addEventListener('beforeunload',function(e){if(dirty){e.preventDefault();e.returnValue='';}});

var LABELS={individual:'Individual',company:'Company',agent:'Agent',house:'House',flat:'Flat',hmo:'HMO',room:'Room',other:'Other',let:'Let',to_let:'Available to let',vacant:'Vacant',yes:'Yes',no:'No',part:'Part furnished',none:'None',additional:'Additional',selective:'Selective'};
function v(x){return x===null||x===undefined||x===''?'Not given':(LABELS[x]||String(x));}
function rows(p){var gas=p.gas&&p.gas.none?'No gas supply':(p.gas&&p.gas.expiry?'Valid until '+p.gas.expiry+(p.gas.reference?' (ref '+p.gas.reference+')':''):'Missing');
return[['Address',p.address],['Postcode',p.postcode],['Landlord',p.landlord],['Dwelling type',v(p.dwelling_type)],['Rental status',v(p.let_status)],['Bedrooms',v(p.bedrooms)],
['People living there',v(p.occupants)],['Households',v(p.households)],['Rent per month',p.rent_pcm===null||p.rent_pcm===undefined?'Not given':'£'+Number(p.rent_pcm).toFixed(2)],['Furnished',v(p.furnished)],
['Managing agent',v(p.managing_agent)],['Freeholder or superior landlord',v(p.freeholder)],['Gas safety',gas],
['Electrical report (EICR)',p.eicr&&p.eicr.next_due?'Next due '+p.eicr.next_due+(p.eicr.result?', '+p.eicr.result:'')+(p.eicr.reference?' (ref '+p.eicr.reference+')':''):'Missing'],
['EPC',p.epc&&(p.epc.rating||p.epc.expiry)?(p.epc.rating?'Rating '+p.epc.rating:'')+(p.epc.expiry?', valid until '+p.epc.expiry:'')+(p.epc.reference?' (ref '+p.epc.reference+')':''):'Missing'],
['Licence',p.licence&&p.licence.type?v(p.licence.type)+(p.licence.number?' '+p.licence.number:'')+(p.licence.expiry?', until '+p.licence.expiry:''):'Not given']];}
function csvCell(s){s=String(s===null||s===undefined?'':s);return/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function niceDate(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');return m?(+m[3])+' '+['January','February','March','April','May','June','July','August','September','October','November','December'][+m[2]-1]+' '+m[1]:d;}
function renderResult(r){clear();lede.textContent='Prepared on '+niceDate(r.generated_on)+'. Copy each property across on GOV.UK. Fix the flagged items first, or within 28 days of registering.';
app.appendChild(el('div',{class:'sum'},[el('div',{},[el('strong',{text:String(r.summary.properties)}),r.summary.properties===1?'property':'properties']),el('div',{},[el('strong',{text:String(r.summary.ready)}),'ready to submit']),el('div',{},[el('strong',{text:String(r.summary.with_gaps)}),'need attention'])]));
var dl=el('button',{type:'button',class:'btn btn-primary',text:'Download as spreadsheet (CSV)'});
dl.addEventListener('click',function(){var head=['Property'].concat(rows(r.properties[0]||{}).map(function(x){return x[0];})).concat(['To fix']);
var lines=[head.map(csvCell).join(',')];r.properties.forEach(function(p){lines.push([p.n].concat(rows(p).map(function(x){return x[1];})).concat([p.gaps.join(' | ')]).map(csvCell).join(','));});
var b=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv'}),a=el('a',{href:URL.createObjectURL(b),download:'register-sheet-'+r.generated_on+'.csv'});document.body.appendChild(a);a.click();a.remove();});
app.appendChild(el('div',{class:'bar'},[dl,el('a',{class:'btn btn-secondary',href:'https://www.gov.uk/guidance/register-your-rental-property-service-guidance-for-landlords',rel:'noopener',text:'Register on GOV.UK'})]));
r.properties.forEach(function(p){var d=el('dl');rows(p).forEach(function(x){d.appendChild(el('dt',{text:x[0]}));d.appendChild(el('dd',{text:String(x[1]===null||x[1]===undefined?'Not given':x[1])}));});
var card=el('section',{class:'prop-card'+(p.ready?'':' has-gaps')},[el('h3',{text:p.n+'. '+(p.address||'Property')}),d]);
if(p.gaps.length){var ul=el('ul',{class:'gaps'});p.gaps.forEach(function(g){ul.appendChild(el('li',{text:g}));});card.appendChild(ul);}else card.appendChild(el('p',{class:'ready',text:'Ready to submit.'}));
app.appendChild(card);});}

var CST={registered:'Registered',not_yet:'Not registered yet',stopped:'Asked us to stop',no_reply:'No reply after 7 emails'};
function renderChase(list,r){var sec=el('section',{class:'prop-card chase'},[el('h2',{text:'Register Chase: who has registered'})]);
if(!list.length){sec.appendChild(el('p',{text:'No landlords are being chased: no landlord emails were given, or the Register Chase box wasn\'t ticked. Reply to your order email and we\'ll start it.'}));app.insertBefore(sec,app.children[1]||null);return;}
var done=list.filter(function(x){return x.status==='registered';}).length;
sec.appendChild(el('p',{text:done+' of '+list.length+' landlords say they\'ve registered. Reminders go every 7 days, up to 6, until each one confirms.'}));
var tb=el('tbody');list.forEach(function(x){var props=x.props.map(function(i){var p=r.properties[i];return p?(p.address||('Property '+(i+1))):'';}).join('; ');
var exp=x.props.some(function(i){var p=r.properties[i];return p&&p.gaps.some(function(g){return /expired on|below the legal minimum|unsatisfactory/i.test(g);});});
tb.appendChild(el('tr',{},[el('td',{text:x.name||x.email}),el('td',{text:props}),el('td',{text:(CST[x.status]||x.status)+(x.reference?' (ref '+x.reference+')':'')}),el('td',{text:exp?'Yes':'No'}),el('td',{text:String(x.emails_sent)})]));});
var tbl=el('table',{class:'chase-t'},[el('thead',{},[el('tr',{},['Landlord','Properties','Status','Certificate expired or failing','Emails sent'].map(function(h){return el('th',{scope:'col',text:h});}))]),tb]);
sec.appendChild(el('div',{class:'tw',tabindex:'0',role:'region','aria-label':'Register Chase status'},[tbl]));
var dl=el('button',{type:'button',class:'btn btn-secondary',text:'Download status (CSV)'});
dl.addEventListener('click',function(){var lines=[['Landlord','Email','Properties','Status','Reference','Emails sent'].map(csvCell).join(',')];
list.forEach(function(x){lines.push([x.name||'',x.email,x.props.map(function(i){var p=r.properties[i];return p?p.address:'';}).join('; '),CST[x.status]||x.status,x.reference||'',x.emails_sent].map(csvCell).join(','));});
var b=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv'}),a=el('a',{href:URL.createObjectURL(b),download:'register-chase-'+new Date().toISOString().slice(0,10)+'.csv'});document.body.appendChild(a);a.click();a.remove();});
sec.appendChild(el('div',{class:'bar'},[dl]));app.insertBefore(sec,app.children[1]||null);}
function load(){post('/dfy/job').then(function(j){state.max=j.max_properties;state.chase=!!j.chase;state.files=j.files||[];state.intake=j.intake;
document.getElementById('dfy-title').textContent=j.status==='delivered'?'Your register sheet':'Your properties and certificates';
if(j.status==='delivered'&&j.result){renderResult(j.result);if(j.chase)renderChase(j.chase_list||[],j.result);}
else if(j.status==='submitted'){clear();lede.textContent='Thank you. We are checking your details and certificates now.';app.appendChild(msg('Your register sheet will arrive by email within one working day, often sooner. Need to change something? Reply to your order email.'));}
else if(j.status==='failed'){clear();lede.textContent='Something went wrong preparing your sheet.';app.appendChild(msg('We have been alerted and will email you. You can also reply to your order email.','err'));}
else renderForm();})
.catch(function(e){lede.textContent=e.status===401?'This link is not valid. Use the button in your order email, or get your link emailed again at /done-for-you/link/.':e.message;});}
load();
})();
