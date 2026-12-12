// Portfolio planner (/portfolio/). Runs only in the browser: nothing is stored or sent, apart from
// anonymous funnel counts via js/funnel.js (tool_used / ics_downloaded with detail "portfolio").
(function(){
var R=[["West Midlands","2026-12-15","2027-03-14"],["East of England","2027-01-15","2027-04-14"],["East Midlands","2027-02-15","2027-05-14"],["South East","2027-03-15","2027-06-14"],["Yorkshire and the Humber","2027-04-15","2027-07-14"],["North West","2027-05-15","2027-08-14"],["North East","2027-06-15","2027-09-14"],["London","2027-07-15","2027-10-14"],["South West","2027-08-15","2027-11-14"]];
// The planner's offer links straight to the matching plan (a.paylink: js/landing.js opens checkout).
var RF='https://checkout.revolut.com/pay/172bc18a-3d9f-4648-85ab-7aac96df218d';
function mail(subj){return 'mailto:info@heedifi.com?subject='+encodeURIComponent(subj);}
function buy(n){
if(n<=3)return '<a class="btn btn-primary paylink" data-plan="rr_founding" href="'+RF+'">Pre-order for £19</a>';
if(n<=6){var p=19+9*(n-3);return '<a class="btn btn-primary paylink" data-plan="rr_founding_'+n+'" href="'+mail('RegisterReady founding, '+n+' properties (£'+p+')')+'">Pre-order '+n+' for £'+p+'</a>';}
if(n<=10)return '<a class="btn btn-primary paylink" data-plan="rr_portfolio" href="'+mail('RegisterReady founding portfolio pre-order (£49)')+'">Pre-order for £49</a>';
return '<a class="btn btn-primary" href="'+mail('RegisterReady, more than 10 properties')+'">Email us</a>';}
var CTA='/?utm_source=site&utm_medium=direct&utm_campaign=rr-portfolio#pricing';
var rows=document.getElementById('rows'),out=document.getElementById('out'),n=0,groups=[];
if(!rows||!out)return;
function track(e){if(window.heedifiTrack)window.heedifiTrack(e,'portfolio',e==='tool_used');}
function p(s){var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2]);}
function fmt(d){return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function add(){n++;var d=document.createElement('div');d.className='prow';
var o='<option value="">Choose a region</option>';R.forEach(function(r,i){o+='<option value="'+i+'">'+r[0]+'</option>';});
d.innerHTML='<div><label for="pn'+n+'">Property</label><input id="pn'+n+'" class="pn" maxlength="60" placeholder="e.g. 14 Elm Road" autocomplete="off"></div><div><label for="pr'+n+'">Region</label><select id="pr'+n+'" class="pr">'+o+'</select></div><div><label for="pc'+n+'">Units</label><input id="pc'+n+'" class="pc" type="number" inputmode="numeric" min="1" max="99" value="1"></div>';
rows.appendChild(d);}
for(var k=0;k<3;k++)add();
document.getElementById('add').addEventListener('click',add);
document.getElementById('add5').addEventListener('click',function(){for(var k=0;k<5;k++)add();});
document.getElementById('plan-go').addEventListener('click',function(){
var t=new Date();t.setHours(0,0,0,0);var g={},total=0;
Array.prototype.forEach.call(rows.querySelectorAll('.prow'),function(el,i){var r=el.querySelector('.pr').value;if(r==='')return;
var c=Math.min(99,Math.max(1,parseInt(el.querySelector('.pc').value||'1',10)||1));var nm=el.querySelector('.pn').value.trim()||('Property '+(i+1));
(g[r]=g[r]||[]).push([nm,c]);total+=c;});
if(!total){out.innerHTML='<p class="result-empty">Choose a region for at least one property.</p>';return;}
track('tool_used');
groups=Object.keys(g).map(function(k){return [+k,g[k]];}).sort(function(a,b){return p(R[a[0]][2])-p(R[b[0]][2]);});
var h='<div class="tw" tabindex="0" role="region" aria-label="Your registration windows"><table class="res"><thead><tr><th scope="col">Region</th><th scope="col">Window</th><th scope="col">Properties</th><th scope="col">Status</th></tr></thead><tbody>';
groups.forEach(function(x){var r=R[x[0]],s=p(r[1]),e=p(r[2]),cnt=x[1].reduce(function(a,b){return a+b[1];},0),st;
if(t<s)st='<span class="st st-wait">Opens in '+Math.round((s-t)/864e5)+' days</span>';
else if(t<=e){var left=Math.round((e-t)/864e5)+1;st='<span class="st '+(left<=60?'st-soon':'st-open')+'">Open: '+left+' days left</span>';}
else st='<span class="st st-closed">Closed</span>';
h+='<tr><th scope="row">'+r[0]+'</th><td>'+fmt(s)+' to '+fmt(e)+'</td><td><b>'+cnt+'</b>: '+x[1].map(function(q){return esc(q[0])+(q[1]>1?' ('+q[1]+')':'');}).join(', ')+'</td><td>'+st+'</td></tr>';});
h+='</tbody></table></div>';
var tier=total<=3?'£19 for your first year (up to 3 properties)':total<=6?'£19 plus £9 for each property over 3 (£'+(19+9*(total-3))+' in year one)':total<=10?'£49 for your first year (7 to 10 properties)':null;
h+='<div class="plan-sum"><p class="plan-big">'+total+(total===1?' property':' properties')+' in '+groups.length+' region'+(groups.length>1?'s':'')+'</p>';
h+='<p>Official fee: about <strong>£'+(65*total).toLocaleString('en-GB')+' a year</strong> at £65 each, paid to the government service, not to us.</p>';
h+='<div class="ctas"><button type="button" class="btn btn-secondary" id="plan-ics">Download deadlines (.ics)</button></div><p class="hint">One calendar event per region deadline, with reminders 60 and 14 days before.</p></div>';
h+='<div class="plan-offer"><p><strong>Keep every certificate and deadline for these properties in one place.</strong> '+(tier?'RegisterReady founding price for your portfolio: '+tier+'.':'For more than 10 properties, email <a href="mailto:info@heedifi.com">info@heedifi.com</a> and we will help.')+' Full refund if we don\'t launch by 15 January 2027.</p><p>'+buy(total)+' <a class="btn btn-secondary" href="#prices">All prices</a></p></div>';
out.innerHTML=h;document.getElementById('plan-ics').addEventListener('click',ics);});
function ymd(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');}
function ics(){track('ics_downloaded');var now=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Heedifi//RegisterReady portfolio planner//EN','CALSCALE:GREGORIAN'];
groups.forEach(function(x,i){var r=R[x[0]],e=p(r[2]),e2=new Date(e);e2.setDate(e2.getDate()+1);var cnt=x[1].reduce(function(a,b){return a+b[1];},0);
L.push('BEGIN:VEVENT','UID:'+now+'-'+i+'@registerready.heedifi.com','DTSTAMP:'+now,'DTSTART;VALUE=DATE:'+ymd(e),'DTEND;VALUE=DATE:'+ymd(e2),
'SUMMARY:Landlord register deadline - '+r[0]+' ('+cnt+(cnt===1?' property':' properties')+')','DESCRIPTION:Register on the official GOV.UK service. Planner: registerready.heedifi.com/portfolio',
'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Register deadline in 60 days','TRIGGER:-P60D','END:VALARM','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Register deadline in 14 days','TRIGGER:-P14D','END:VALARM','END:VEVENT');});
L.push('END:VCALENDAR');var b=new Blob([L.join('\r\n')],{type:'text/calendar'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='landlord-register-deadlines.ics';document.body.appendChild(a);a.click();a.remove();}
})();
