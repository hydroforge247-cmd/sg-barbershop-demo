/* SG Barbershop demo: everything except the 3D fade (fade3d.js). Plain script, no build step. */
(function(){
'use strict';
var D=document,H=D.documentElement,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))};
var WA='27763127737';
var phoneMQ=matchMedia('(max-width:820px)');
var fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
var isNight=function(){return H.classList.contains('is-night')};
function A(p){return (window.__A&&window.__A[p])||p}   /* the one-file demo swaps paths for inlined data */
function wa(text){return 'https://wa.me/'+WA+'?text='+encodeURIComponent(text)}

/* ---------- the whole Booksy list (1 Dec 2026), one source of truth ---------- */
var PRICES=[
 {g:'Cuts',n:'for men',s:[['Haircut and Style',180,30],['Skin Fade Haircut and Style',190,30],['Buzz Cut (one size all over)',60,30],['Styling of hair',40,15]]},
 {g:'Beard and razor',n:'',s:[['Beard Trim and Shape',130,30],['Haircut and Beardtrim',280,60],['Beard trim & Half Face Shave',160,45],['Straight Razor Shave (full face)',100,30],['Straight Razor Shave (half face)',70,30],['Straight Razor Headshave',110,30]]},
 {g:'Young gents',n:'',s:[["Kid's Cut (12 years & under)",110,30],['Kiddies Skin Fade',150,30],['Highschool Boys Cut',150,30]]},
 {g:'Scalp and face',n:'',s:[['Scalp Treatment with Massage',90,25,'Deluxe Scalp Therapy: detoxifies and rehydrates the scalp, relieves itchiness and helps healthier hair growth, with a warm steam towel on the scalp and a scalp massage.'],['Deep Cleanse Facial',200,45]]},
 {g:'Colour and straightening',n:'price depends on hair',s:[['Brazilian Straightening & Haircut',450,60,null,1],['Brazilian Straightening',250,45,null,1],['Highlights',250,60,null,1]]},
 {g:'Waxing',n:'',s:[['Unibrow Wax',30,5],['Nose Wax',30,5],['Ear Wax',40,10]]}
];
function mins(m){if(m<60)return m+' min';var h=Math.floor(m/60),r=m%60;return h+'h'+(r?(' '+r+' min'):'')}
/* ---------- book your visit: the menu + an appointment strip that fills minute by minute ---------- */
(function book(){
  var list=$('#menuList');if(!list)return;var html='';
  PRICES.forEach(function(g){
    html+='<div class="grp"><h3 class="cut">'+g.g+(g.n?' <small>'+g.n+'</small>':'')+'</h3>';
    g.s.forEach(function(s){
      html+='<label class="row"><input type="checkbox" data-n="'+s[0].replace(/"/g,'&quot;')+'" data-p="'+s[1]+'" data-m="'+s[2]+'"'+(s[4]?' data-from="1"':'')+'>'+
        '<span class="svc"><b>'+s[0].replace(/&/g,'&amp;')+'</b><span class="t">'+mins(s[2])+'</span>'+(s[3]?'<span class="d">'+s[3]+'</span>':'')+'</span>'+
        '<span class="pr">'+(s[4]?'<small>from</small>':'')+'R'+s[1]+'</span><span class="add" aria-hidden="true"></span></label>';
    });
    html+='</div>';
  });
  list.innerHTML=html;
  var boxes=$$('input',list),send=$('#sendFit'),blocks=$('#apptBlocks'),order=[];
  function tally(e){
    if(e&&e.target){var i=order.indexOf(e.target);if(e.target.checked&&i<0)order.push(e.target);if(!e.target.checked&&i>=0)order.splice(i,1)}
    var p=0,m=0,from=false;
    order.forEach(function(b){p+=+b.dataset.p;m+=+b.dataset.m;if(b.dataset.from)from=true});
    var scale=Math.max(120,Math.ceil(m/30)*30);
    $('#apptMax').textContent=scale+' min';$$('.appt-scale span').forEach(function(s,k){if(k&&k<4)s.textContent=Math.round(scale*k/4)});
    // one block per service, in the order they were added; widths animate so the strip fills up
    var have=$$('.blk',blocks);
    have.forEach(function(el){if(order.indexOf(el._b)<0){el.style.width='0px';setTimeout(function(){el.remove()},560)}});
    order.forEach(function(b){
      var el=have.filter(function(x){return x._b===b})[0];
      if(!el){el=D.createElement('span');el.className='blk';el._b=b;el.textContent=b.dataset.n;el.style.width='0px';blocks.appendChild(el);el.offsetWidth}
      el.style.width=(b.dataset.m/scale*100)+'%';
    });
    $('#sumPrice').textContent=(from?'from ':'')+'R'+p;
    $('#sumTime').textContent=order.length?'about '+mins(m)+' in the chair':'Nothing added yet';
    $('#sumList').textContent=order.map(function(b){return b.dataset.n}).join(' + ');
    var msg=order.length?('Hi Shanon, I\'d like to book at SG Barbershop:\n'+order.map(function(b){return '- '+b.dataset.n+' (R'+b.dataset.p+(b.dataset.from?'+':'')+')'}).join('\n')+'\nTotal '+(from?'from ':'')+'R'+p+', about '+mins(m)+'.\nWhich day and time suits you?')
      :'Hi Shanon, I\'d like to book at SG Barbershop.';
    send.href=wa(msg);
    send.querySelector('span').textContent=order.length?'Send my booking':'Book on WhatsApp';
    $('#pillPrice').textContent=(from?'from ':'')+'R'+p;$('#pillTime').textContent=order.length+(order.length>1?' items, ':' item, ')+mins(m);$('#pillSend').href=send.href;
    window.SGbooked=order.length;
  }
  list.addEventListener('change',tally);tally();
})();

/* ---------- hours + live open status (SA time) ---------- */
var HOURS={2:[8,17],3:[8,17],4:[8,17],5:[8,17],6:[8,13]};
function saNow(){var p=new Intl.DateTimeFormat('en-ZA',{weekday:'short',hour:'numeric',minute:'numeric',hour12:false,timeZone:'Africa/Johannesburg'}).formatToParts(new Date()),o={};
  p.forEach(function(x){o[x.type]=x.value});var wd={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6}[o.weekday.slice(0,3)];return {d:wd,h:(+o.hour%24)+(+o.minute)/60}}
function status(){
  var n=saNow(),hr=HOURS[n.d],open=hr&&n.h>=hr[0]&&n.h<hr[1],txt;
  if(open)txt='Open now, until '+(hr[1]<10?'0':'')+hr[1]+':00 today';
  else{var d=n.d,k=0;do{d=(d+1)%7;k++}while(!HOURS[d]&&k<8);
    var name=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d];
    if(hr&&n.h<hr[0])txt='Closed now, opens 08:00 today';else txt='Closed now, opens '+(k===1?'tomorrow':name)+' at 08:00'}
  var s=$('#status');if(s)s.textContent=txt;
  var on=$('#openNow');if(on)on.textContent=(open?'Open now':'Closed now')+' · SW5, Vanderbijlpark';
  var dot=$('#openDot');if(dot)dot.classList.toggle('on',!!open);
  $$('.week li').forEach(function(li){li.classList.toggle('today',+li.dataset.d===n.d)});
}
status();setInterval(status,60000);

/* ---------- fresh out the chair: a stack of prints you flick through, plus the contact sheet ---------- */
var SW=[
 ['w-fade-beard','Perfect fade with a full beard shape','Fade',1000/1262],['w-2','Grey cut and beard, before and after','Before & after',1],['w-groomsmen','The groomsmen, ready for the day','Weddings',1200/572],
 ['w-24','Grown-out to a tight fade','Before & after',678/692],['w-16','A young gent\'s cut, side and front','Young gents',698/692],['w-beard-scissors','Beard shaped with scissors','Beard',1],
 ['w-8','Beard and cut, before and after','Before & after',1],['w-father-son','Father and son in the shop','Family',1],['w-15','Ginger beard tidied and shaped','Beard',1],
 ['w-shanon-client','Shanon with a happy client','The shop',1000/898],['w-17','Big beard, shaped four ways','Beard',1],['w-5','Undercut and long beard','Beard',980/976]
];
var stack=$('#stack'),sheet=$('#sheet'),wfill=$('#workFill'),cap=$('#stackCap'),cur=0,N=SW.length,prints=[],flying=false;
var ROT=[-2.2,1.6,-0.8,2.4,-1.7,0.9,-2.6,1.3,-0.5,2,-1.2,0.6];
function no(k){return 'No. '+(k+1<10?'0':'')+(k+1)}
SW.forEach(function(s,k){
  var b=D.createElement('button');b.type='button';b.className='print';b.style.setProperty('--ar',s[3].toFixed(3));
  b.innerHTML='<span class="pf"><img src="'+A('img/'+s[0]+'.webp')+'" alt="'+s[1]+'" decoding="async" draggable="false"><i>'+s[2]+' &middot; '+no(k)+'</i></span>';
  b.setAttribute('aria-label','Open photo '+(k+1)+': '+s[1]);
  b.addEventListener('click',function(e){if(stack.moved||k!==cur){e.preventDefault();return}openViewer(k)});
  stack.appendChild(b);prints.push(b);
  var li=D.createElement('li');li.innerHTML='<button type="button" aria-label="Show photo '+(k+1)+': '+s[1]+'"><img src="'+A('img/'+s[0]+'.webp')+'" alt="" loading="lazy" decoding="async"></button>';
  li.firstChild.addEventListener('click',function(){go(k)});sheet.appendChild(li);
});
function lay(){
  prints.forEach(function(p,k){var d=(k-cur+N)%N;
    p.style.zIndex=N-d;p.style.setProperty('--d',Math.min(d,4));p.style.setProperty('--r',(d?ROT[k]:ROT[k]*.35)+'deg');
    p.classList.toggle('top',d===0);p.classList.toggle('gone',d>3);p.tabIndex=d?-1:0});
  $$('li',sheet).forEach(function(li,k){li.classList.toggle('on',k===cur)});
  wfill.style.transform='scaleX('+((cur+1)/N).toFixed(4)+')';
  cap.innerHTML='<b>'+SW[cur][2]+'</b> '+SW[cur][1]+' <i>'+(cur+1)+' of '+N+'</i>';
}
// the top print flies off to one side, then slides in at the back of the stack
function fly(dir,to){
  if(flying)return;var p=prints[cur];flying=true;
  var a=p.animate([{transform:'translate(0,0) rotate(0deg)'},{transform:'translate('+(dir*115)+'%,-6%) rotate('+(dir*16)+'deg)',opacity:.0}],{duration:440,easing:'cubic-bezier(.4,0,.7,1)'});
  a.onfinish=function(){p.style.translate='';p.classList.add('snap');cur=to;lay();p.offsetWidth;p.classList.remove('snap');flying=false};
}
function go(k){k=(k+N)%N;if(k===cur||flying)return;if(k===(cur+1)%N)fly(-1,k);else{cur=k;lay()}}
function back(){if(!flying){cur=(cur-1+N)%N;lay()}}
$('#workNext').addEventListener('click',function(){go(cur+1)});
$('#workPrev').addEventListener('click',back);
stack.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(cur+1)}if(e.key==='ArrowLeft'){e.preventDefault();back()}});
// drag/swipe the top print (vertical page scroll still works: touch-action pan-y)
(function(){var d=null;
  stack.addEventListener('pointerdown',function(e){if(flying||e.button)return;d={x:e.clientX,y:e.clientY,t:performance.now(),dx:0};stack.moved=false});
  addEventListener('pointermove',function(e){if(!d)return;d.dx=e.clientX-d.x;
    if(!stack.moved&&Math.abs(d.dx)>8&&Math.abs(d.dx)>Math.abs(e.clientY-d.y)){stack.moved=true;prints[cur].classList.add('held')}
    if(stack.moved)prints[cur].style.translate=d.dx+'px '+(Math.abs(d.dx)*-.04).toFixed(1)+'px'},{passive:true});
  function up(){if(!d)return;var dx=d.dx,v=dx/Math.max(1,performance.now()-d.t),p=prints[cur];d=null;p.classList.remove('held');
    if(stack.moved&&(Math.abs(dx)>stack.clientWidth*.22||Math.abs(v)>.6)){if(dx<0)fly(-1,(cur+1)%N);else{p.style.translate='';back()}}
    else p.style.translate='';
    setTimeout(function(){stack.moved=false},60)}
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
})();
lay();

/* ---------- viewer ---------- */
var viewer=$('#viewer'),vi=0,opener=null;
function showV(i){vi=(i+SW.length)%SW.length;var im=$('#viewerImg');im.src=A('img/'+SW[vi][0]+'.webp');im.alt=SW[vi][1];$('#viewerCap').textContent=SW[vi][1]+' ('+(vi+1)+' of '+SW.length+')'}
function openViewer(i){opener=D.activeElement;showV(i);if(viewer.showModal)viewer.showModal();else viewer.setAttribute('open','');history.pushState({v:1},'');}
function closeViewer(back){if(!viewer.open)return;viewer.close();if(!back&&history.state&&history.state.v)history.back();if(opener)opener.focus()}
$('#vPrev').addEventListener('click',function(){showV(vi-1)});$('#vNext').addEventListener('click',function(){showV(vi+1)});$('#vClose').addEventListener('click',function(){closeViewer()});
viewer.addEventListener('click',function(e){if(e.target===viewer)closeViewer()});
viewer.addEventListener('cancel',function(e){e.preventDefault();closeViewer()});
viewer.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')showV(vi-1);if(e.key==='ArrowRight')showV(vi+1)});
addEventListener('popstate',function(){if(viewer.open)closeViewer(true)});
(function(){var sx=null;viewer.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  viewer.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)showV(vi+(dx<0?1:-1));sx=null})})();

/* ---------- phone menu: lays over the page, animates both ways ---------- */
var menuBtn=$('#menuBtn'),drop=$('#drop');
function menu(open){H.classList.toggle('is-menu-open',open);menuBtn.setAttribute('aria-expanded',open);if(open)drop.removeAttribute('inert');else drop.setAttribute('inert','')}
menuBtn.addEventListener('click',function(){menu(!H.classList.contains('is-menu-open'))});
addEventListener('keydown',function(e){if(e.key==='Escape'&&H.classList.contains('is-menu-open')){menu(false);menuBtn.focus()}});

/* ---------- glide to in-page links (interruptible) ---------- */
var glide=null;
function glideTo(y){
  y=Math.max(0,Math.min(y,D.documentElement.scrollHeight-innerHeight));var y0=scrollY,t0=performance.now(),dur=Math.min(1100,Math.max(650,Math.abs(y-y0)*.25));
  if(glide)cancelAnimationFrame(glide.r);glide={};
  (function step(t){var k=Math.min(1,(t-t0)/dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;window.scrollTo({top:y0+(y-y0)*e,behavior:'instant'});
    if(k<1&&glide)glide.r=requestAnimationFrame(step);else glide=null})(t0);
}
['wheel','touchstart','keydown','mousedown'].forEach(function(ev){addEventListener(ev,function(){if(glide){cancelAnimationFrame(glide.r);glide=null}},{passive:true})});
D.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href');if(id.length<2)return;var t=$(id);if(!t)return;
  e.preventDefault();var wasOpen=H.classList.contains('is-menu-open');if(wasOpen)menu(false);
  var off=(parseFloat(getComputedStyle(H).getPropertyValue('--nav'))||64);
  glideTo(id==='#hero'?0:scrollY+t.getBoundingClientRect().top-off);
  setTimeout(function(){t.setAttribute('tabindex','-1');t.focus({preventScroll:true})},900);
});

/* ---------- map on tap only ---------- */
$('#mapBtn').addEventListener('click',function(){
  var f=D.createElement('iframe');f.title='Map: SG Barbershop, 43 Schumann St, SW5, Vanderbijlpark';f.loading='lazy';f.referrerPolicy='no-referrer-when-downgrade';
  f.src='https://www.google.com/maps?q=-26.7237688,27.8293531&z=16&output=embed';$('#map').appendChild(f);$('.map-cover').remove();
});

/* ---------- theme: a clipper pass. The head crosses the screen; behind its body the page is the new cloth ---------- */
var themeBtn=$('#themeBtn'),clipper=$('#clipper'),clipHead=$('#clipHead'),clipCv=$('#clipHairs'),busyTheme=false;
function themeLabel(){var n=isNight();$('#themeWord').textContent=n?'Day':'Evening';themeBtn.setAttribute('aria-label',n?'Switch to day':'Switch to evening');
  var m=D.querySelector('meta[name="theme-color"]');if(m)m.content=n?'#232428':'#f3f2ef'}
themeLabel();
function setTheme(n){H.classList.toggle('is-night',n);try{localStorage.setItem('sg-theme',n?'night':'day')}catch(e){}themeLabel();window.dispatchEvent(new Event('sg-theme'))}
var CUT=2100;                                            // ms for the whole pass (Arne: slow enough to watch)
function ease(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2}
/* the clipper head, drawn for the real screen height: body (behind) | steel blade + teeth | guard comb (ahead) */
function drawClipper(Hh,s){
  var bodyW=150*s,bladeX=bodyW,bladeW=40*s,toothL=20*s,guardX=bladeX+bladeW+toothL-6*s,guardW=14*s,gTooth=58*s,p=Math.max(13,19*s),n=Math.ceil(Hh/p)+1,i,y,d1='',d2='',d3='';
  for(i=0;i<n;i++){y=i*p;
    d1+='M'+(bladeX+bladeW)+' '+(y+p*.08).toFixed(1)+'l'+toothL+' '+(p*.32).toFixed(1)+'v'+(p*.2).toFixed(1)+'l'+(-toothL)+' '+(p*.32).toFixed(1)+'z';
    d2+='M'+(bladeX+bladeW-5*s)+' '+(y+p*.55).toFixed(1)+'l'+(toothL*.7).toFixed(1)+' '+(p*.2).toFixed(1)+'v'+(p*.12).toFixed(1)+'l'+(-toothL*.7).toFixed(1)+' '+(p*.2).toFixed(1)+'z';
    d3+='M'+(guardX+guardW)+' '+(y+p*.22).toFixed(1)+'L'+(guardX+guardW+gTooth-p*.16).toFixed(1)+' '+(y+p*.34).toFixed(1)+'a'+(p*.16).toFixed(1)+' '+(p*.16).toFixed(1)+' 0 0 1 0 '+(p*.32).toFixed(1)+'L'+(guardX+guardW)+' '+(y+p*.78).toFixed(1)+'z'}
  var W=guardX+guardW+gTooth+40*s;
  clipHead.setAttribute('viewBox','0 0 '+W+' '+Hh);clipHead.setAttribute('width',W);clipHead.setAttribute('height',Hh);
  clipHead.innerHTML='<defs>'+
    '<linearGradient id="cBody" x1="0" x2="1"><stop offset="0" stop-color="#0d0d0f"/><stop offset=".22" stop-color="#2a2a2f"/><stop offset=".34" stop-color="#55565d"/><stop offset=".44" stop-color="#2b2b30"/><stop offset=".86" stop-color="#18181b"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>'+
    '<linearGradient id="cSteel" x1="0" x2="1"><stop offset="0" stop-color="#4b4e55"/><stop offset=".18" stop-color="#a9adb5"/><stop offset=".36" stop-color="#eef0f3"/><stop offset=".55" stop-color="#9ca0a8"/><stop offset=".8" stop-color="#d4d7dc"/><stop offset="1" stop-color="#6d7179"/></linearGradient>'+
    '<linearGradient id="cTooth" x1="0" x2="1"><stop offset="0" stop-color="#c9ccd2"/><stop offset="1" stop-color="#7c8088"/></linearGradient>'+
    '<linearGradient id="cGuard" x1="0" x2="1"><stop offset="0" stop-color="#141417" stop-opacity=".92"/><stop offset=".45" stop-color="#3a3a41" stop-opacity=".78"/><stop offset="1" stop-color="#121215" stop-opacity=".55"/></linearGradient>'+
    '<linearGradient id="cShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'+
    '</defs>'+
    '<rect x="'+(guardX+guardW+gTooth)+'" y="0" width="'+40*s+'" height="'+Hh+'" fill="url(#cShade)"/>'+      // soft cast shadow ahead of the guard
    '<rect x="0" y="0" width="'+bodyW+'" height="'+Hh+'" fill="url(#cBody)"/>'+
    '<rect x="'+20*s+'" y="0" width="'+2.5*s+'" height="'+Hh+'" fill="#b0242e"/>'+                              // SG crimson line on the body
    '<rect x="'+(bodyW-10*s)+'" y="0" width="'+10*s+'" height="'+Hh+'" fill="#08080a" opacity=".7"/>'+
    '<path d="'+d2+'" fill="#5d6068"/>'+                                                                         // moving blade, finer, behind
    '<rect x="'+bladeX+'" y="0" width="'+bladeW+'" height="'+Hh+'" fill="url(#cSteel)"/>'+
    '<path d="'+d1+'" fill="url(#cTooth)"/>'+
    '<rect x="'+guardX+'" y="0" width="'+guardW+'" height="'+Hh+'" fill="url(#cGuard)"/>'+
    '<path d="'+d3+'" fill="url(#cGuard)"/>';
  return {w:W,cutX:bodyW*.55,edge:bladeX+bladeW+toothL};
}
function clipperPass(n){
  var Ww=innerWidth,Hh=innerHeight,s=Ww<=820?.72:1,g=drawClipper(Hh,s),x0=-g.w-10,x1=Ww+10,dpr=Math.min(devicePixelRatio||1,2);
  clipCv.width=Ww*dpr;clipCv.height=Hh*dpr;var cx=clipCv.getContext('2d');cx.setTransform(dpr,0,0,dpr,0,0);
  clipHead.style.transform='translateX('+x0+'px)';clipper.classList.add('go');
  var hairs=[],seed=3;function r(){seed=(seed*16807)%2147483647;return seed/2147483647}
  var col=isNight()?'rgba(28,20,14,':'rgba(24,17,12,';   // the cut ends are the same dark hair as the headline
  var vt=D.startViewTransition(function(){setTheme(n)});
  vt.ready.then(function(){
    // root clip and head share one easing: the new cloth is uncovered exactly under the clipper body
    var kf=[],i,K=40;for(i=0;i<=K;i++){var x=x0+(x1-x0)*ease(i/K)+g.cutX;kf.push({clipPath:'inset(0 '+Math.max(0,Ww-x).toFixed(1)+'px 0 0)',offset:i/K})}
    D.documentElement.animate(kf,{duration:CUT,easing:'linear',fill:'both',pseudoElement:'::view-transition-new(root)'});
    // keeps the overlay up a beat longer so the last cut hairs finish falling
    D.documentElement.animate([{opacity:1},{opacity:1}],{duration:CUT+650,pseudoElement:'::view-transition-group(sgclip)'});
    var t0=performance.now(),last=t0,spawn=0;
    (function step(t){
      var k=Math.min(1,(t-t0)/CUT),x=x0+(x1-x0)*ease(k),dt=Math.min(.05,(t-last)/1000);last=t;
      clipHead.style.transform='translateX('+x.toFixed(1)+'px)';
      var ex=x+g.edge;spawn+=dt*(k<.9?40:0);
      while(spawn>=1&&hairs.length<90){spawn--;hairs.push({x:ex+r()*8,y:r()*Hh,vx:40+r()*140,vy:-30+r()*60,a:r()*6.28,va:(r()-.5)*9,l:(9+r()*14)*(s>.9?1:.85),w:1.5+r()*.9,t:0})}
      cx.clearRect(0,0,Ww,Hh);cx.lineCap='round';
      hairs.forEach(function(h){h.t+=dt;h.vy+=900*dt;h.vx*=1-1.8*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.a+=h.va*dt;
        var al=Math.max(0,1-h.t/.9);if(!al)return;cx.strokeStyle=col+(al*.9).toFixed(3)+')';cx.lineWidth=h.w;
        var dx=Math.cos(h.a)*h.l/2,dy=Math.sin(h.a)*h.l/2;cx.beginPath();cx.moveTo(h.x-dx,h.y-dy);cx.quadraticCurveTo(h.x+dy*.25,h.y-dx*.25,h.x+dx,h.y+dy);cx.stroke()});
      if(k<1||hairs.some(function(h){return h.t<.9}))requestAnimationFrame(step);
    })(t0);
  }).catch(function(){});
  // the transition ends when the clip animation ends; then the head is gone
  vt.finished.finally(function(){clipper.classList.remove('go');cx.clearRect(0,0,Ww,Hh);busyTheme=false});
}
themeBtn.addEventListener('click',function(){
  themeBtn.classList.add('press');setTimeout(function(){themeBtn.classList.remove('press')},170);
  if(busyTheme)return;var n=!isNight();
  if(!D.startViewTransition){setTheme(n);return}
  busyTheme=true;if(H.classList.contains('is-menu-open'))menu(false);clipperPass(n);
});

/* ---------- cloth light: half-res shader of folds + sheen over the CSS pinstripe ---------- */
var cloth={draw:function(){},on:true};
(function(){
  var cv=$('#cloth'),gl=null;try{gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})}catch(e){}
  if(!gl)return;
  var hp=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT),prec=hp&&hp.precision>0?'highp':'mediump';
  var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fs='precision '+prec+' float;uniform vec2 R;uniform float T,S,N;'+
   // sin-free hash (Mali-safe)
   'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}'+
   'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
   'float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}'+
   'void main(){vec2 uv=gl_FragCoord.xy/R;vec2 q=vec2(uv.x*R.x/R.y,uv.y+S);float t=T;'+
   // two slow folds: long soft ridges running down the cloth
   'float f=fb(vec2(q.x*1.6+t*.018,q.y*.35-t*.01));float fold=smoothstep(.35,.75,f);'+
   'float ridge=fb(vec2(q.x*3.1-t*.012,q.y*.6+3.));'+
   'float sheen=pow(max(0.,1.-abs(uv.x-.5-.32*fb(vec2(t*.03,q.y*.5)))*1.8),3.)*.5;'+
   'float sh=(fold-.5)*.5+(ridge-.5)*.35;'+
   'vec3 col;float a;'+
   'if(N<.5){col=sh>0.?vec3(1.):vec3(.18,.16,.15);a=abs(sh)*.16+sheen*.07;col=mix(col,vec3(1.,.99,.96),sheen);}'+
   'else{vec2 lp=vec2(uv.x-.78,uv.y-.82);float lamp=exp(-dot(lp,lp)*5.);col=mix(vec3(0.),vec3(.95,.76,.45),step(0.,sh)*.4+lamp);a=abs(sh)*.22+lamp*.16;}'+
   'gl_FragColor=vec4(col*a,a);}';
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
  var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
  var uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T'),uS=gl.getUniformLocation(pr,'S'),uN=gl.getUniformLocation(pr,'N');
  function size(){var s=.5*Math.min(devicePixelRatio||1,2);cv.width=Math.max(2,Math.round(innerWidth*s));cv.height=Math.max(2,Math.round(cv.clientHeight*s));gl.viewport(0,0,cv.width,cv.height)}
  size();addEventListener('resize',size);
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();cloth.on=false});
  cloth.draw=function(t,scroll){if(!cloth.on||D.hidden)return;gl.uniform2f(uR,cv.width,cv.height);gl.uniform1f(uT,(t/1000)%1000);gl.uniform1f(uS,scroll/innerHeight*.18);gl.uniform1f(uN,isNight()?1:0);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)};
})();

/* ---------- one frame loop: read everything, then write ---------- */
var prices=$('#prices'),appt=$('#appt'),pill=$('#pill'),pillSend=$('#pillSend'),top=$('#top'),tape=$('#tapeFill'),bar=$('#bar'),secs=$$('main section[id]'),links=$$('.nav a');
var lastCloth=0;
function frame(t){
  var sy=scrollY,vh=innerHeight,max=D.documentElement.scrollHeight-vh,i;
  var spy=null;for(i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<vh*.45&&r.bottom>vh*.45)spy=secs[i].id}
  // writes
  tape.style.transform='scaleX('+(max>0?sy/max:0).toFixed(4)+')';
  top.classList.toggle('solid',sy>30);
  var heroOut=sy>vh*.7;H.classList.toggle('past-hero',heroOut);
  var pr=prices.getBoundingClientRect(),ar=appt.getBoundingClientRect(),pillOn=!!window.SGbooked&&pr.top<vh*.6&&pr.bottom>vh*.5&&!(ar.top<vh-40&&ar.bottom>60);
  if(pill.classList.contains('on')!==pillOn){pill.classList.toggle('on',pillOn);pill.setAttribute('aria-hidden',!pillOn);pillSend.tabIndex=pillOn?0:-1}
  bar.classList.toggle('on',heroOut&&!pillOn);
  links.forEach(function(a){a.setAttribute('aria-current',a.getAttribute('href')==='#'+spy?'true':'false')});
  if(t-lastCloth>33){lastCloth=t;cloth.draw(t,sy)}   // ~30 fps is plenty for cloth light
  requestAnimationFrame(frame);
}
/* clipper-pass reveals: each .cut rises in once, when it is well on screen (also inside the sideways photo line) */
var cutIO=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');cutIO.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px',threshold:.15});
function startLoop(){$$('.cut,.week').forEach(function(el){cutIO.observe(el)});requestAnimationFrame(frame)}

/* ---------- loader: embroider the SG monogram while everything loads ---------- */
var L=$('#loader');
var Lc=$$('canvas',L),Lx=Lc.map(function(c){return c.getContext('2d')});
var mono=new Image();mono.crossOrigin='anonymous';mono.src=A('img/mono-sm.webp');   // same fetch mode as the CSS masks and the preload
var nPh=0,nA=1,stitch=null,progress=0,shown=0,t0=performance.now(),done=false,leaving=false;
function lsize(){if(shown>=.985&&Lc[0].width)return;   // a phone toolbar resize after 100% must not shift the crest
  var dpr=Math.min(devicePixelRatio||1,2);Lc.forEach(function(c){c.width=Math.round(innerWidth*dpr);c.height=Math.round(innerHeight*dpr)});stitch=null}
lsize();addEventListener('resize',lsize);
function makeStitch(W,Hh,mw,mh){
  // satin stitch: short slanted thread strokes filling the letter shapes, each with its own light and shadow
  var c=D.createElement('canvas');c.width=mw;c.height=mh;var x=c.getContext('2d');
  x.fillStyle='#5e0c13';x.fillRect(0,0,mw,mh);
  var step=Math.max(3,mw/120),Dg=mw+mh;
  x.save();x.translate(mw/2,mh/2);x.rotate(-.55);
  for(var i=-Dg;i<Dg;i+=step){
    // each thread: dark edge, lit crown, dark edge (rotated space, so the light runs across the thread)
    var g=x.createLinearGradient(i,0,i+step,0);g.addColorStop(0,'#5a0b12');g.addColorStop(.38,'#c3303a');g.addColorStop(.55,'#ec6b72');g.addColorStop(.8,'#9c1d26');g.addColorStop(1,'#4c0910');
    x.fillStyle=g;x.fillRect(i+step*.05,-Dg,step*.9,Dg*2);
  }
  x.restore();
  x.globalCompositeOperation='destination-in';x.drawImage(mono,0,0,mw,mh);
  return c;
}
function drawCloth(x,W,Hh,t,night){
  x.fillStyle=night?'#232428':'#f1f0ec';x.fillRect(0,0,W,Hh);
  var s=W/innerWidth,per=22*s;x.fillStyle=night?'rgba(214,206,194,.14)':'#d6d3ce';
  for(var px=(t*.004*s)%per-per;px<W;px+=per)x.fillRect(Math.round(px+per*.88),0,Math.max(1,1.2*s),Hh);
  // raking light drifting slowly
  var lx=W*(.3+.12*Math.sin(t/2600)),g=x.createRadialGradient(lx,Hh*.25,0,lx,Hh*.25,Math.max(W,Hh)*.8);
  g.addColorStop(0,night?'rgba(233,201,143,.16)':'rgba(255,255,255,.55)');g.addColorStop(1,night?'rgba(0,0,0,.35)':'rgba(60,50,40,.16)');x.fillStyle=g;x.fillRect(0,0,W,Hh);
}
function drawLoader(t){
  if(L.style.display==='none')return;
  var night=isNight(),prevShown=shown;shown+=(progress-shown)*.08;
  // needle only moves while the stitching advances, then rests and fades (Arne 6 Dec: it kept waving after the writing stopped)
  // r4: from 98.5% the needle is frozen in place and only fades; nothing moves up or down once the crest is done
  nA=shown<.9?1:0;   // the needle exists only while the crest is still being stitchedif(nA<.02)nA=0;if(progress>=1&&shown>.995)shown=1;
  $('#loaderNum').textContent=Math.round(shown*100);
  Lc.forEach(function(c,ci){
    var x=Lx[ci],W=c.width,Hh=c.height;x.setTransform(1,0,0,1,0,0);drawCloth(x,W,Hh,t,night);
    if(mono.complete&&mono.naturalWidth){
      var mh=Math.min(Hh*.42,W*.62*1.3),mw=mh*mono.naturalWidth/mono.naturalHeight,mx=(W-mw)/2,my=Hh*.42-mh/2;
      if(!stitch||stitch.width!==Math.round(mw))stitch=makeStitch(W,Hh,Math.round(mw),Math.round(mh));
      // ghost of the design chalked on the cloth
      x.globalAlpha=.16;x.drawImage(mono,mx,my,mw,mh);x.globalAlpha=1;
      // stitched part: a diagonal front sweeping from bottom-left to top-right
      var fx0=mx-mh*.55,fx=fx0+(mx+mw-fx0)*shown;   // nothing stitched at 0%, all of it at 100%
      x.save();x.beginPath();x.moveTo(mx-mw,my+mh*1.2);x.lineTo(fx,my+mh*1.2);x.lineTo(fx+mh*.55,my-mh*.2);x.lineTo(mx-mw,my-mh*.2);x.closePath();x.clip();
      x.shadowColor='rgba(40,10,10,.45)';x.shadowBlur=3*(W/innerWidth);x.shadowOffsetY=1.5*(W/innerWidth);
      x.drawImage(stitch,mx,my,mw,mh);x.restore();
      // needle glint at the front
      if(nA>.02){x.globalAlpha=nA;var gy=my+mh*(.5+.38*Math.sin(shown*Math.PI*5)),gx=fx+(my+mh*1.2-gy)*(mh*.55)/(mh*1.4);
        var q=W/innerWidth;x.lineCap='round';x.strokeStyle='rgba(70,70,74,.7)';x.lineWidth=2.4*q;x.beginPath();x.moveTo(gx-7*q,gy+13*q);x.lineTo(gx+7*q,gy-13*q);x.stroke();
        x.strokeStyle=night?'rgba(255,240,220,.9)':'rgba(255,255,255,.95)';x.lineWidth=1*q;x.beginPath();x.moveTo(gx-6*q,gy+11*q);x.lineTo(gx+6*q,gy-11*q);x.stroke();x.globalAlpha=1}
      // the seam: stitched line down the middle, unpicked top to bottom when leaving
      var lw=W/innerWidth,cx=W/2,unp=leaving?Math.min(1,(t-leaving)/420):0;
      x.strokeStyle='#b0242e';x.lineWidth=2*lw;x.setLineDash([7*lw,6*lw]);x.beginPath();x.moveTo(cx,Hh*unp);x.lineTo(cx,Hh);x.globalAlpha=Math.max(0,(shown-.94)/.06);x.stroke();x.setLineDash([]);x.globalAlpha=1;
    }
  });
  requestAnimationFrame(drawLoader);
}
requestAnimationFrame(drawLoader);

/* everything the page needs, decoded, before the cloth opens */
function track(){
  var imgs=$$('img').map(function(i){return i.getAttribute('src')}).filter(Boolean).concat(SW.map(function(s){return A('img/'+s[0]+'.webp')}),[A('img/word-sm.webp'),A('img/mono-sm.webp')]);
  imgs=imgs.filter(function(v,i,a){return a.indexOf(v)===i});
  var total=imgs.length+2,n=0;function tick(){n++;progress=Math.min(1,n/total);if(n>=total)finish()}
  imgs.forEach(function(src){var im=new Image();im.src=src;var p=im.decode?im.decode():new Promise(function(r){im.onload=im.onerror=r});
    Promise.race([p,new Promise(function(r){setTimeout(r,8000)})]).catch(function(){}).then(tick)});
  (D.fonts&&D.fonts.ready?D.fonts.ready:Promise.resolve()).then(tick);
  // the 3D fade tells us when its first frame is drawn (or that it gave up)
  var f3=false;function f3done(){if(f3)return;f3=true;tick()}
  if(window.__fadeReady)f3done();else{addEventListener('fade-ready',f3done);setTimeout(f3done,20000)}
  setTimeout(function(){progress=1;finish()},60000);   // safety net for broken connections only
}
function finish(){
  if(done)return;done=true;
  var wait=Math.max(0,1900-(performance.now()-t0));
  setTimeout(function(){
    progress=1;
    (function hold(){if(shown<.995){setTimeout(hold,60);return}
      leaving=performance.now();
      setTimeout(function(){L.classList.add('open');H.classList.remove('is-loading');H.classList.add('is-ready');startLoop();probe()},430);
      setTimeout(function(){L.style.display='none';leaving=false},1600);
    })();
  },wait);
}
track();

/* speed probe after the loader: low-end phones get a lighter 3D and no cloth light */
function probe(){var n=0,s=performance.now();(function f(t){n++;if(t-s<1200)requestAnimationFrame(f);else{var fps=n/((t-s)/1000),mem=navigator.deviceMemory||4;
  var tier=fps<40||mem<=2?'low':(fps<55||mem<=4?'mid':'high');H.dataset.tier=tier;if(tier==='low')cloth.on=false;window.dispatchEvent(new CustomEvent('sg-tier',{detail:tier}))}})(s)}

window.SG={wa:wa};
})();
