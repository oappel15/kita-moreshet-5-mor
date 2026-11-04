(function(){var s=[].slice.call(document.querySelectorAll('.slide')),i=0,d=document.getElementById('deck'),pg=document.getElementById('pg');
var m=location.hash.match(/^#(\d+)$/);if(m)i=Math.min(s.length-1,Math.max(0,m[1]-1));
function fit(){var w=innerWidth,h=innerHeight-44;d.style.transform='scale('+Math.min(w/1280,h/720)*0.97+')'}
function go(n){stop();i=Math.max(0,Math.min(s.length-1,n));s.forEach(function(x,k){x.classList.toggle('on',k===i)});pg.textContent=(i+1)+' / '+s.length;history.replaceState(null,'','#'+(i+1))}
function stop(){if(window.speechSynthesis)speechSynthesis.cancel()}
document.getElementById('next').onclick=function(){go(i+1)};document.getElementById('prev').onclick=function(){go(i-1)};
addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key===' '||e.key==='PageDown'){e.preventDefault();go(i+1)}if(e.key==='ArrowRight'||e.key==='PageUp')go(i-1);if(e.key==='Home')go(0);if(e.key==='End')go(s.length-1)});
document.getElementById('read').onclick=function(){if(!window.speechSynthesis){alert('הדפדפן לא תומך בהקראה');return}if(speechSynthesis.speaking){stop();return}
var c=s[i].cloneNode(true);var x=c.querySelector('.src');if(x)x.remove();var u=new SpeechSynthesisUtterance(c.textContent.replace(/\s+/g,' '));u.lang='he-IL';var v=speechSynthesis.getVoices().filter(function(v){return /^he/i.test(v.lang)})[0];if(v)u.voice=v;u.rate=.95;speechSynthesis.speak(u)};
document.getElementById('fs').onclick=function(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()};
addEventListener('resize',fit);fit();go(i)})();
