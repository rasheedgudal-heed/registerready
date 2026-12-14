// Moved out of inline <script> blocks so the pages can use a strict Content-Security-Policy.
(function(){
var R=[["West Midlands", "2026-12-15", "2027-03-14", "15 December 2026", "14 March 2027"], ["East of England", "2027-01-15", "2027-04-14", "15 January 2027", "14 April 2027"], ["East Midlands", "2027-02-15", "2027-05-14", "15 February 2027", "14 May 2027"], ["South East", "2027-03-15", "2027-06-14", "15 March 2027", "14 June 2027"], ["Yorkshire and the Humber", "2027-04-15", "2027-07-14", "15 April 2027", "14 July 2027"], ["North West", "2027-05-15", "2027-08-14", "15 May 2027", "14 August 2027"], ["North East", "2027-06-15", "2027-09-14", "15 June 2027", "14 September 2027"], ["London", "2027-07-15", "2027-10-14", "15 July 2027", "14 October 2027"], ["South West", "2027-08-15", "2027-11-14", "15 August 2027", "14 November 2027"]];
var sel=document.getElementById('region-pick'),out=document.getElementById('region-result'),fx=document.getElementById('region-fixed');
if(fx){out=fx;sel={value:fx.getAttribute('data-region'),addEventListener:function(){}};}
if(!sel||!out)return;
function d(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function days(a,b){return Math.round((b-a)/864e5);}
function plural(n){return n+(n===1?' day':' days');}
function show(){
var i=sel.value;if(i===''){out.innerHTML='';return;}
var r=R[+i],n=new Date(),t=new Date(n.getFullYear(),n.getMonth(),n.getDate()),s=d(r[1]),e=d(r[2]),h;
var w='<p><strong>'+r[0]+':</strong> '+r[3]+' to '+r[4]+'</p>';
if(t<s){h='<span class="big">Opens in '+plural(days(t,s))+'</span><p>Then '+plural(days(s,e)+1)+' to register, up to and including '+r[4]+'.</p>';}
else if(t<=e){var k=days(t,e)+1;h='<span class="big">Open now: '+plural(k)+' left</span><p>Register by '+r[4]+' (including today'+(k===1?'':' and the deadline day')+').</p>';}
else{h='<span class="big">This window closed on '+r[4]+'</span><p>If a property in this region still needs registering, check the GOV.UK guidance.</p>';}
out.innerHTML=w+h;
}
sel.addEventListener('change',show);show();
})();
