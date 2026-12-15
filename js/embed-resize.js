/* Optional, for sites that embed a RegisterReady table: fits each RegisterReady frame to its
   content height. Sends nothing anywhere; it only listens for the height our frame reports. */
(function(){
var ORIGIN='https://registerready.heedifi.com';
window.addEventListener('message',function(e){
  if(e.origin!==ORIGIN)return;var d=e.data;
  if(!d||d.type!=='heedifi-embed-height')return;
  var h=parseInt(d.height,10);if(!(h>=150&&h<=4000))return;
  var fs=document.getElementsByTagName('iframe');
  for(var i=0;i<fs.length;i++){if(fs[i].contentWindow===e.source){fs[i].style.height=h+'px';fs[i].setAttribute('scrolling','no');}}
});
})();
