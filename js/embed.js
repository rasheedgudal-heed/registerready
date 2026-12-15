/* Helper for /embed/* tables (see /privacy.html). Tells the page that embeds the table how tall it
   is, so js/embed-resize.js on that page can fit the frame. Keeps the partner's campaign tag on the
   credit link. Counts the view like js/funnel.js does: no cookies, referring host name only.
   Our own checks are left out (automated browsers, or a browser flagged with ?qa=1). */
(function(){
var API='https://heedifi-api.heedifi.workers.dev/e';
var q;try{q=new URLSearchParams(location.search);}catch(e){q={get:function(){return null;}};}
function tag(v){return v?String(v).toLowerCase().replace(/[^a-z0-9._-]+/g,'-').slice(0,32):'';}
var partner=tag(q.get('utm_campaign'))||tag(q.get('utm_source'));
var a=document.querySelector('.embed-credit a');
if(a&&partner){try{var u=new URL(a.href);u.searchParams.set('utm_source',partner);u.searchParams.set('utm_medium','embed');a.href=u.toString();}catch(e){}}
var last=0;
function post(){
  var h=Math.ceil(document.body.getBoundingClientRect().height);
  if(h===last||window.parent===window)return;last=h;
  try{window.parent.postMessage({type:'heedifi-embed-height',path:location.pathname,height:h},'*');}catch(e){}
}
post();window.addEventListener('load',post);window.addEventListener('resize',post);
if('ResizeObserver' in window)new ResizeObserver(post).observe(document.body);
var qa=false;try{qa=localStorage.getItem('heedifi_qa')==='1'||q.get('qa')==='1';}catch(e){}
if(qa||navigator.webdriver)return;
var ref='';try{ref=document.referrer?new URL(document.referrer).hostname:'';}catch(e){}
var body=JSON.stringify({site:'rr',event:'page_view',path:location.pathname.slice(0,100),ref:ref.slice(0,100),utm_source:partner||'embed',utm_medium:'embed'});
try{if(!(navigator.sendBeacon&&navigator.sendBeacon(API,new Blob([body],{type:'text/plain'}))))fetch(API,{method:'POST',body:body,credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain'}}).catch(function(){});}catch(e){}
})();
