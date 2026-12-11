// Free reminder calendar (/reminders/). Moved out of an inline <script> for the Content-Security-Policy.
// Everything is worked out in the browser; nothing is stored or sent, except what the visitor types into
// the optional opt-in box (email, region), and only if they tick the box and press the button.
// updated 2026-12-12 product
(function(){
var R=[["West Midlands","2027-03-14"],["East of England","2027-04-14"],["East Midlands","2027-05-14"],["South East","2027-06-14"],["Yorkshire and the Humber","2027-07-14"],["North West","2027-08-14"],["North East","2027-09-14"],["London","2027-10-14"],["South West","2027-11-14"]];
var reg=document.getElementById('region');R.forEach(function(r,i){var o=document.createElement('option');o.value=i;o.textContent=r[0]+' (deadline '+fmt(p(r[1]))+')';reg.appendChild(o);});
var props=document.getElementById('props'),n=0;
function p(s){if(!s)return null;var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2]);}
function fmt(d){return d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}
function addY(d,y){var x=new Date(d);x.setFullYear(x.getFullYear()+y);x.setDate(x.getDate()-1);return x;}
function add(){n++;var d=document.createElement('div');d.className='prop';d.innerHTML=
'<label for="nm'+n+'">Property name (e.g. "Flat 2, High St")</label><input id="nm'+n+'" class="nm" maxlength="60">'+
'<div class="row"><div><label for="gs'+n+'">Gas safety check date</label><input type="date" id="gs'+n+'" class="gs"><p class="hint">Leave blank if no gas</p></div>'+
'<div><label for="ei'+n+'">EICR date</label><input type="date" id="ei'+n+'" class="ei"><p class="hint">Or "next due" below</p></div>'+
'<div><label for="ep'+n+'">EPC issue date</label><input type="date" id="ep'+n+'" class="ep"></div></div>'+
'<label for="en'+n+'">EICR next due (optional, if your report gives one)</label><input type="date" id="en'+n+'" class="en">';
props.appendChild(d);}
add();document.getElementById('add').addEventListener('click',add);
var items=[];
document.getElementById('go').addEventListener('click',function(){
items=[];var t=new Date();t.setHours(0,0,0,0);
props.querySelectorAll('.prop').forEach(function(el,i){
var nm=el.querySelector('.nm').value.trim()||('Property '+(i+1));
var gs=p(el.querySelector('.gs').value),ei=p(el.querySelector('.ei').value),en=p(el.querySelector('.en').value),ep=p(el.querySelector('.ep').value);
if(gs)items.push([nm,'Gas safety check due',addY(gs,1)]);
if(en)items.push([nm,'EICR due',en]);else if(ei)items.push([nm,'EICR due',addY(ei,5)]);
if(ep)items.push([nm,'EPC expires',addY(ep,10)]);});
if(reg.value!=='')items.push(['All properties','Landlord register deadline ('+R[+reg.value][0]+')',p(R[+reg.value][1])]);
items.sort(function(a,b){return a[2]-b[2];});
var out=document.getElementById('out');
if(!items.length){out.innerHTML='<p>Add at least one date above.</p>';return;}
var h='<table class="res"><thead><tr><th>Property</th><th>What</th><th>Date</th><th>Status</th></tr></thead><tbody>';
items.forEach(function(x){var dl=Math.round((x[2]-t)/864e5),s=dl<0?'<span class="late">Overdue by '+(-dl)+' days</span>':dl<=60?'<span class="soon">'+dl+' days left</span>':dl+' days left';
h+='<tr><td>'+esc(x[0])+'</td><td>'+x[1]+'</td><td>'+fmt(x[2])+'</td><td>'+s+'</td></tr>';});
h+='</tbody></table><button type="button" class="btn btn-primary" id="ics">Download calendar reminders (.ics)</button><p class="hint">Each event has a reminder 30 days before. Open the file to add it to your calendar.</p>';
out.innerHTML=h;document.getElementById('ics').addEventListener('click',ics);showOptin();});
// Optional "Email me reminders too" box: shown with the results. It posts to our waitlist (product rr,
// source reminders-tool) with the region chosen above; the certificate dates are never sent.
function showOptin(){var box=document.getElementById('optin');if(!box)return;
var rg=document.getElementById('optin-region');if(rg)rg.value=reg.value!==''?R[+reg.value][0]:'';
box.hidden=false;}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ymd(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');}
function ics(){var now=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Heedifi//RegisterReady reminders//EN','CALSCALE:GREGORIAN'];
items.forEach(function(x,i){var e=new Date(x[2]);e.setDate(e.getDate()+1);
L.push('BEGIN:VEVENT','UID:'+now+'-'+i+'@registerready.heedifi.com','DTSTAMP:'+now,'DTSTART;VALUE=DATE:'+ymd(x[2]),'DTEND;VALUE=DATE:'+ymd(e),
'SUMMARY:'+(x[1]+' - '+x[0]).replace(/[,;\\]/g,' '),'DESCRIPTION:Reminder from registerready.heedifi.com/reminders. Check the date on your certificate.',
'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x[1].replace(/[,;\\]/g,' ')+' in 30 days','TRIGGER:-P30D','END:VALARM','END:VEVENT');});
L.push('END:VCALENDAR');
var b=new Blob([L.join('\r\n')],{type:'text/calendar'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='landlord-reminders.ics';document.body.appendChild(a);a.click();a.remove();}
})();
