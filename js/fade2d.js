/* Choose your fade: the side of a head in one 2D canvas. Nothing is cut until the visitor acts: drag the clippers up
   the side and the chosen fade appears where they pass, or pick Low / Mid / High / Skin and the clippers do it.
   Everything is drawn in head units (1 = canvas width). Skin, ear and cape are painted once; the hair is repainted
   only when it changes; idle frames only move the clippers. Canvas 2D only (Huawei-safe), soft edges via shadow blur. */
(function(){
'use strict';
var D=document,H=D.documentElement,cv=D.getElementById('fadeCanvas');if(!cv)return;
var stage=D.getElementById('fadeStage'),grip=D.getElementById('clipGrip');
var cx=cv.getContext('2d'),AR=1.1,W=0,k=1,dpr=1,base=null,scene=null,hairDirty=true;
function ready(){if(!window.__fadeReady){window.__fadeReady=true;dispatchEvent(new Event('fade-ready'))}}
var night=function(){return H.classList.contains('is-night')};
var rs=7;function rnd(){rs=(rs*16807)%2147483647;return rs/2147483647}
function hash(x,y){var n=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}

/* ---------- head geometry (face to the left, cropped at the cheek) ---------- */
var SK={x:.38,y:.58,rx:.54,ry:.45},RIDGE=.28;
var HL=[[-.06,.47],[.10,.50],[.165,.655],[.215,.665],[.25,.56],[.33,.525],[.41,.55],[.45,.625],[.49,.78],[.56,.875],[.64,.925],[.76,.95],[.9,.95]];
function hb(u){ // hairline (lowest point of hair) at u, Catmull-Rom through HL
  if(u<=HL[0][0])return HL[0][1];if(u>=HL[HL.length-1][0])return HL[HL.length-1][1];
  for(var i=0;i<HL.length-1;i++)if(u<=HL[i+1][0]){var p0=HL[Math.max(0,i-1)],p1=HL[i],p2=HL[i+1],p3=HL[Math.min(HL.length-1,i+2)],t=(u-p1[0])/(p2[0]-p1[0]),t2=t*t,t3=t2*t;
    return .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)}
}
function inSkull(u,v){var a=(u-SK.x)/SK.rx,b=(v-SK.y)/SK.ry;return a*a+b*b<1}
function jaw(u){return .775+(.30-u)*.35}   // lower edge of the jaw, cheek side

/* ---------- fades: s = how high up the side it blends out (0 hairline .. 1 ridge), b = length at the neck ---------- */
var GROW=.05,TOPL=.085;
var FADES={low:{s:.45,b:.0065,sk:0},mid:{s:.72,b:.0055,sk:0},high:{s:.95,b:.0045,sk:0},skin:{s:.72,b:0,sk:.16}};
var SAY={low:'Low fade: short at the neck, blended out just above the ear.',mid:'Mid fade: short at the neck, blended up to the middle of the side.',
  high:'High fade: short almost to the top of the side, the length kept on top.',skin:'Skin fade: shaved to the skin at the neck, then blended up.'};
var fade='mid';
var MIDL=.014,BLEND=.2;   // length where the fade line sits, and how far above it the clippers blend out (clipper over comb)
function target(h){var f=FADES[fade];if(h>=1||h>=f.s+BLEND)return 9;if(h<f.sk)return 0;
  if(h<f.s){var t=(h-f.sk)/(f.s-f.sk);return f.b+(MIDL-f.b)*Math.pow(t,1.5)}
  return MIDL+(GROW-MIDL)*Math.pow((h-f.s)/BLEND,1.4)}

/* ---------- follicles ---------- */
var F=[],GRID={},GS=.03;
function build(){
  F=[];GRID={};rs=7;var sp=W<600?.0052:.0044;
  for(var v=SK.y-SK.ry;v<1;v+=sp)for(var u=-.02;u<SK.x+SK.rx;u+=sp){
    var x=u+(rnd()-.5)*sp*.9,y=v+(rnd()-.5)*sp*.9;if(!inSkull(x,y))continue;var b=hb(x);if(y>b)continue;
    var h=(b-y)/Math.max(.05,b-RIDGE),top=h>=1;
    // the hairline thins out: the last few millimetres grow sparser, as on a real head
    if(b-y<.012&&rnd()>(b-y)/.012*.8+.2)continue;
    // side hair lies down and back; it turns to lie forward over the top
    var ea=(x-SK.x)/SK.rx,eb=(y-SK.y)/SK.ry,er=Math.sqrt(ea*ea+eb*eb),nx=ea/SK.rx,ny=eb/SK.ry,nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
    var td={x:-ny,y:nx};if(td.y<0){td.x=-td.x;td.y=-td.y}var tf={x:ny,y:-nx};if(tf.x>0){tf.x=-tf.x;tf.y=-tf.y}   // down-tangent, forward-tangent
    var edge=Math.min(1,Math.max(0,(er-.72)/.22)),sx=(x<.25?.12:.5)*(1-edge)+td.x*edge,sy=.85*(1-edge)+td.y*edge,tx=-1*(1-edge)+tf.x*edge,ty=-.15*(1-edge)+tf.y*edge;
    var m=Math.min(1,Math.max(0,(h-.78)/.32));m=m*m*(3-2*m);
    var dx=sx+(tx-sx)*m,dy=sy+(ty-sy)*m,l=Math.hypot(dx,dy),a=Math.atan2(dy/l,dx/l)+(rnd()-.5)*(top?.28:.5);
    // light from the front, high: the crown catches a sheen band, the back of the head and the nape fall into shade
    var light=top?.5:.34;light+=(.5-x)*.3+(.55-y)*.25+(rnd()-.5)*.5;if(top)light+=.22*Math.max(0,1-Math.abs(y-(.25+x*.12)+(rnd()-.5)*.04)/.07);
    var f={x:x,y:y,h:h,c:Math.cos(a),s:Math.sin(a),curl:(rnd()-.5)*.3,b:Math.max(0,Math.min(6,Math.round(light*6))),
      max:(top?TOPL*(.82+rnd()*.3):GROW*(.7+rnd()*.45)),L:0};
    f.L=f.max;F.push(f);var key=Math.floor(x/GS)+','+Math.floor(y/GS);(GRID[key]||(GRID[key]=[])).push(f);
  }
}

/* ---------- soft shapes: draw far off-canvas, let the shadow (blurred) land in place. Works without ctx.filter ---------- */
function soft(c,blur,col,fn){var m=c.getTransform(),off=c.canvas.width*3;c.save();c.setTransform(1,0,0,1,-off,0);c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  c.shadowColor=col;c.shadowBlur=Math.max(.5,blur*Math.hypot(m.a,m.b));c.shadowOffsetX=off;c.fillStyle=c.strokeStyle='#000';fn(c);c.restore()}

/* ---------- skin, ear, neck, cape: painted once per size/theme ---------- */
var SKIN=new Path2D();
SKIN.ellipse(SK.x,SK.y,SK.rx,SK.ry,0,0,Math.PI*2);
SKIN.moveTo(-.1,.42);SKIN.lineTo(.3,.45);SKIN.lineTo(.76,.86);SKIN.quadraticCurveTo(.70,.96,.685,1.03);SKIN.lineTo(.70,1.12);SKIN.lineTo(-.1,1.12);SKIN.closePath();
function drawSkin(c){
  // base tone sampled from SG's own client photos: warm light skin, rosy in the thin places
  var g=c.createRadialGradient(.14,.5,.02,.24,.6,.92);g.addColorStop(0,'#eec0a0');g.addColorStop(.35,'#dca283');g.addColorStop(.7,'#bd7c60');g.addColorStop(1,'#80493a');
  c.fillStyle=g;c.fill(SKIN,'nonzero');
  c.save();c.clip(SKIN,'nonzero');
  // the cheek plane turns away towards the front edge
  var fe=c.createLinearGradient(-.1,0,.16,0);fe.addColorStop(0,'rgba(92,44,32,.4)');fe.addColorStop(1,'rgba(92,44,32,0)');c.fillStyle=fe;c.fillRect(-.1,.4,.3,.75);
  // the back of the skull and the nape turn away from the light
  var bk=c.createLinearGradient(.45,0,.95,0);bk.addColorStop(0,'rgba(84,40,28,0)');bk.addColorStop(1,'rgba(84,40,28,.42)');c.fillStyle=bk;c.fillRect(.4,.1,.6,1.05);
  // under the jaw: the neck sits in the jaw's shadow, with a warm subsurface edge where light turns to shade
  soft(c,.03,'rgba(84,36,24,.42)',function(c){c.beginPath();c.moveTo(.33,.80);c.quadraticCurveTo(.16,.88,-.12,.95);c.lineTo(-.12,1.2);c.lineTo(.5,1.2);c.lineTo(.46,.9);c.closePath();c.fill()});
  soft(c,.02,'rgba(200,92,70,.1)',function(c){c.lineWidth=.025;c.beginPath();c.moveTo(.32,.795);c.quadraticCurveTo(.16,.875,-.1,.945);c.stroke()});
  soft(c,.012,'rgba(255,228,206,.3)',function(c){c.lineWidth=.014;c.beginPath();c.moveTo(.30,.772);c.quadraticCurveTo(.15,.848,-.1,.912);c.stroke()});   // lit jaw edge
  // the neck muscle running from behind the ear down to the collarbone catches a soft light; a groove in front of it
  soft(c,.04,'rgba(255,226,204,.12)',function(c){c.lineWidth=.06;c.beginPath();c.moveTo(.38,.81);c.quadraticCurveTo(.33,.92,.25,1.06);c.stroke()});
  soft(c,.04,'rgba(96,44,30,.13)',function(c){c.lineWidth=.035;c.beginPath();c.moveTo(.32,.84);c.quadraticCurveTo(.26,.94,.17,1.05);c.stroke()});
  // shadow under the bulge of the back of the head
  soft(c,.04,'rgba(80,36,24,.32)',function(c){c.beginPath();c.ellipse(.6,.95,.17,.05,-.25,0,Math.PI*2);c.fill()});
  // the shaved scalp is a touch cooler and greyer than the face: hair roots under the skin
  soft(c,.03,'rgba(88,82,86,.12)',function(c){c.beginPath();for(var u=-.06;u<=.92;u+=.01){var v=hb(u);u===-.06?c.moveTo(u,v):c.lineTo(u,v)}c.lineTo(.95,.1);c.lineTo(-.1,.1);c.closePath();c.fill()});
  // a day of beard on the cheek and jaw, under the sideburn
  soft(c,.025,'rgba(70,62,64,.2)',function(c){c.beginPath();c.moveTo(-.12,.62);c.lineTo(.22,.66);c.quadraticCurveTo(.26,.74,.29,.79);c.quadraticCurveTo(.15,.87,-.12,.95);c.closePath();c.fill()});
  c.restore();
}
function drawEar(c){
  // ear seen from the side, face to the left: rolled rim (helix) at the top and back, the Y ridge (antihelix) inside it,
  // the deep bowl (concha) with the canal, the small flap in front (tragus), the soft lobe. Light from the front, high.
  c.save();c.translate(.345,.668);c.rotate(.12);c.scale(.27,.27);
  var P=function(d){return new Path2D(d)};
  var O=P('M-.19 -.28C-.17 -.45 -.04 -.53 .09 -.51C.23 -.49 .3 -.36 .29 -.17C.285 -.02 .23 .12 .17 .24C.13 .32 .13 .42 .08 .48C.03 .54 -.07 .53 -.11 .46C-.14 .41 -.13 .34 -.155 .28C-.2 .2 -.215 .07 -.205 -.04C-.2 -.14 -.21 -.22 -.19 -.28Z');
  var IN=P('M-.14 -.24C-.11 -.38 -.01 -.44 .09 -.43C.19 -.41 .23 -.31 .225 -.17C.22 -.04 .18 .07 .13 .17C.1 .22 .05 .26 0 .26C-.06 .26 -.12 .22 -.15 .15C-.17 .06 -.17 -.12 -.14 -.24Z');
  var CO=P('M-.12 -.16C-.04 -.14 .07 -.12 .115 -.1C.13 -.02 .1 .1 .03 .19C-.02 .22 -.07 .22 -.1 .19C-.14 .12 -.15 .02 -.14 -.06C-.14 -.1 -.13 -.14 -.12 -.16Z');
  var TR=P('M-.205 0C-.16 -.015 -.135 .045 -.138 .105C-.14 .155 -.168 .18 -.2 .17C-.218 .12 -.218 .05 -.205 0Z');
  var AT=P('M-.03 .205C-.005 .155 .055 .14 .085 .165C.075 .21 .03 .23 -.03 .205Z');
  // cast shadow on the head behind and below, and the crease where the ear meets the head
  soft(c,.08,'rgba(70,28,18,.42)',function(c){c.translate(.06,.04);c.fill(O)});
  soft(c,.03,'rgba(80,32,22,.35)',function(c){c.lineWidth=.035;c.beginPath();c.moveTo(-.2,-.27);c.bezierCurveTo(-.225,-.1,-.22,.15,-.15,.29);c.stroke()});
  // skin of the ear: front like the cheek, warmer and pinker towards the thin back edge (light passing through)
  var g=c.createLinearGradient(-.21,-.1,.3,.1);g.addColorStop(0,'#e0a587');g.addColorStop(.6,'#d8977a');g.addColorStop(1,'#cc7a62');c.fillStyle=g;c.fill(O);
  c.save();c.clip(O);
  soft(c,.05,'rgba(214,104,84,.28)',function(c){c.beginPath();c.ellipse(-.02,.41,.1,.08,0,0,Math.PI*2);c.fill()});      // flushed lobe
  soft(c,.04,'rgba(150,58,44,.28)',function(c){c.lineWidth=.04;c.beginPath();c.moveTo(.27,-.32);c.bezierCurveTo(.31,-.15,.26,.08,.17,.25);c.stroke()});  // back edge turns away
  // the rim stands proud: everything inside it sits a little deeper
  soft(c,.03,'rgba(128,52,38,.38)',function(c){c.fill(IN)});
  soft(c,.022,'rgba(108,40,28,.4)',function(c){c.lineWidth=.03;c.beginPath();c.moveTo(-.12,-.24);c.bezierCurveTo(-.09,-.36,0,-.41,.09,-.405);c.bezierCurveTo(.18,-.39,.21,-.3,.205,-.17);c.bezierCurveTo(.2,-.05,.17,.05,.12,.15);c.stroke()});  // scapha groove under the rim
  soft(c,.016,'rgba(255,232,214,.5)',function(c){c.lineWidth=.026;c.lineCap='round';c.beginPath();c.moveTo(-.165,-.3);c.bezierCurveTo(-.13,-.43,-.02,-.48,.09,-.47);c.bezierCurveTo(.19,-.45,.25,-.35,.25,-.2);c.stroke()});  // lit crest of the rim
  // the Y ridge: shadow behind it, its body, a highlight on its front face
  var Y=function(c){c.lineCap='round';c.lineWidth=.07;c.beginPath();c.moveTo(.04,.2);c.bezierCurveTo(.12,.12,.165,0,.15,-.12);c.stroke();
    c.lineWidth=.05;c.beginPath();c.moveTo(.15,-.12);c.bezierCurveTo(.13,-.24,.08,-.31,.0,-.35);c.stroke();
    c.lineWidth=.042;c.beginPath();c.moveTo(.14,-.13);c.bezierCurveTo(.06,-.15,-.03,-.17,-.12,-.2);c.stroke()};
  soft(c,.04,'rgba(100,36,26,.42)',function(c){c.translate(.026,.018);Y(c)});
  soft(c,.04,'rgba(220,150,122,.75)',Y);
  soft(c,.025,'rgba(255,226,206,.22)',function(c){c.translate(-.012,-.01);c.scale(1,1);c.globalAlpha=1;c.lineWidth=.02;Y(c)});
  // triangular dip between the two branches
  soft(c,.03,'rgba(116,44,32,.38)',function(c){c.beginPath();c.ellipse(.05,-.24,.055,.03,-.55,0,Math.PI*2);c.fill()});
  // the bowl: dark and deep, darkest low at the front where the canal opens; its back wall catches some light
  var cg=c.createRadialGradient(-.11,.09,.005,-.06,.05,.24);cg.addColorStop(0,'rgba(58,16,10,.96)');cg.addColorStop(.35,'rgba(112,40,28,.7)');cg.addColorStop(1,'rgba(150,66,48,.1)');
  soft(c,.012,'rgba(0,0,0,0)',function(){});c.save();c.clip(CO);c.fillStyle=cg;c.fillRect(-.3,-.3,.6,.6);
  soft(c,.03,'rgba(236,180,152,.4)',function(c){c.lineWidth=.03;c.beginPath();c.moveTo(.1,-.07);c.bezierCurveTo(.1,.03,.07,.11,.03,.17);c.stroke()});
  c.restore();
  soft(c,.02,'rgba(120,44,30,.35)',function(c){c.lineWidth=.02;c.stroke(CO)});            // soft rim of the bowl
  // crus of the rim crossing the top of the bowl: lit on top, a shadow under it
  soft(c,.025,'rgba(90,30,20,.38)',function(c){c.lineWidth=.03;c.lineCap='round';c.beginPath();c.moveTo(-.19,-.17);c.bezierCurveTo(-.13,-.1,-.06,-.075,.03,-.06);c.stroke()});
  soft(c,.022,'rgba(236,182,156,.45)',function(c){c.lineWidth=.03;c.lineCap='round';c.beginPath();c.moveTo(-.2,-.2);c.bezierCurveTo(-.14,-.125,-.07,-.1,.02,-.085);c.stroke()});
  soft(c,.018,'rgba(30,8,5,.85)',function(c){c.beginPath();c.ellipse(-.125,.075,.032,.048,.1,0,Math.PI*2);c.fill()});   // canal
  // the tragus flap in front of the canal: lit, with its shadow falling into the bowl
  soft(c,.025,'rgba(70,22,14,.55)',function(c){c.translate(.03,.01);c.fill(TR)});
  var tg=c.createLinearGradient(-.21,0,-.14,0);tg.addColorStop(0,'#e7ad8f');tg.addColorStop(1,'#c8846a');
  c.save();c.shadowColor='rgba(0,0,0,0)';c.fillStyle=tg;soft(c,.018,'rgba(214,150,122,.9)',function(c){c.fill(TR)});c.restore();
  soft(c,.016,'rgba(255,230,212,.25)',function(c){c.lineWidth=.012;c.beginPath();c.moveTo(-.2,.02);c.bezierCurveTo(-.205,.07,-.205,.12,-.195,.15);c.stroke()});
  // antitragus bump under the bowl, and the notch between it and the tragus
  soft(c,.025,'rgba(214,146,120,.6)',function(c){c.fill(AT)});
  soft(c,.016,'rgba(255,226,206,.18)',function(c){c.lineWidth=.012;c.beginPath();c.moveTo(-.02,.19);c.bezierCurveTo(0,.16,.05,.15,.075,.165);c.stroke()});
  soft(c,.02,'rgba(60,18,12,.6)',function(c){c.beginPath();c.ellipse(-.085,.205,.028,.02,0,0,Math.PI*2);c.fill()});
  // the lobe: soft and full, shaded on its underside
  var lg=c.createLinearGradient(0,.32,0,.53);lg.addColorStop(0,'rgba(120,45,32,0)');lg.addColorStop(1,'rgba(120,45,32,.32)');c.fillStyle=lg;c.fillRect(-.3,.3,.6,.25);
  c.restore();
  soft(c,.01,'rgba(110,46,32,.25)',function(c){c.lineWidth=.012;c.stroke(O)});   // a faint edge where the ear turns away
  c.restore();
}
function tile(n,fn){ // a small seamless tile, painted pixel by pixel once (n x n), white = no change under multiply
  var t=D.createElement('canvas');t.width=t.height=n;var c=t.getContext('2d'),img=c.createImageData(n,n),d=img.data;
  for(var y=0;y<n;y++)for(var x=0;x<n;x++){var v=fn(x,y),i=(y*n+x)*4;d[i]=255*v[0];d[i+1]=255*v[1];d[i+2]=255*v[2];d[i+3]=255}
  c.putImageData(img,0,0);return t;
}
function dots(n,C,R,p,str,seed){ // one soft dot per cell (sometimes none), wrapping at the tile edge
  var m=n/C;return function(x,y){var px=Math.floor(x/C),py=Math.floor(y/C),best=0;
    for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){var gx=px+ox,gy=py+oy,wx=((gx%m)+m)%m,wy=((gy%m)+m)%m;if(hash(wx+seed,wy)>p)continue;
      var hx=gx*C+hash(wx,wy+911+seed)*C,hy=gy*C+hash(wx+577,wy+seed)*C,q=Math.hypot(x-hx,y-hy);if(q<R)best=Math.max(best,1-q/R)}
    var o=best*best*str;return [1-o*.85,1-o,1-o*1.08]}
}
var grainT=null;
function skinGrain(c){
  // pores, a day of beard and a faint mottle: still, low contrast, never a moving speckle
  if(!grainT){var r=Math.max(1,dpr);grainT={pore:tile(96,dots(96,Math.round(3*r),.9*r,.62,.16,0)),beard:tile(96,dots(96,Math.round(2.4*r),.8*r,.9,.42,40)),
    mot:tile(32,function(x,y){var X=x>>3,Y=y>>3,fx=(x&7)/8,fy=(y&7)/8,h=function(a,b){return hash(a&3,b&3)};fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
      var v=h(X,Y)+(h(X+1,Y)-h(X,Y))*fx+(h(X,Y+1)-h(X,Y))*fy+(h(X,Y)-h(X+1,Y)-h(X,Y+1)+h(X+1,Y+1))*fx*fy,o=v*.06;return [1-o*.6,1-o,1-o*.9]})}}
  c.save();c.clip(SKIN,'nonzero');c.globalCompositeOperation='multiply';c.setTransform(1,0,0,1,0,0);
  var mp=c.createPattern(grainT.mot,'repeat');if(mp.setTransform)mp.setTransform(new DOMMatrix().scale(5*dpr));
  c.fillStyle=mp;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.fillStyle=c.createPattern(grainT.pore,'repeat');c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.setTransform(k,0,0,k,0,0);c.beginPath();c.moveTo(-.12,.635);c.lineTo(.22,.665);c.quadraticCurveTo(.26,.74,.29,.79);c.quadraticCurveTo(.15,.87,-.12,.95);c.closePath();c.clip();
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=.8;c.fillStyle=c.createPattern(grainT.beard,'repeat');c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.restore();
}
function drawCape(c){
  var col=new Path2D();col.moveTo(-.1,.985);col.quadraticCurveTo(.35,1.0,.74,1.035);
  var cape=new Path2D();cape.moveTo(-.1,.985);cape.quadraticCurveTo(.35,1.0,.74,1.035);cape.quadraticCurveTo(.86,1.06,.95,1.12);cape.lineTo(-.1,1.12);cape.closePath();
  c.save();c.clip(SKIN,'nonzero');soft(c,.025,'rgba(60,26,16,.55)',function(c){c.lineWidth=.04;c.translate(0,-.012);c.stroke(col)});c.restore();   // the collar's shadow on the neck
  var kg=c.createLinearGradient(0,.98,0,1.12);kg.addColorStop(0,night()?'#1c1c20':'#26262b');kg.addColorStop(1,night()?'#0b0b0d':'#111114');c.fillStyle=kg;c.fill(cape);
  c.save();c.clip(cape);
  // nylon folds falling from the collar: a soft sheen with a crease beside each
  [[.06,.08],[.36,.42],[.6,.68]].forEach(function(p,i){
    soft(c,.025,'rgba(255,255,255,'+(night()?.06:.1)+')',function(c){c.lineWidth=.03;c.beginPath();c.moveTo(p[0],.99);c.quadraticCurveTo(p[0]+.03,1.06,p[1],1.13);c.stroke()});
    soft(c,.02,'rgba(0,0,0,.4)',function(c){c.lineWidth=.02;c.beginPath();c.moveTo(p[0]+.04,1.0);c.quadraticCurveTo(p[0]+.07,1.06,p[1]+.05,1.13);c.stroke()})});
  c.restore();
  // paper neck strip: crepe paper, lit on top, its crinkles, its shadow on the cape
  soft(c,.012,'rgba(0,0,0,.45)',function(c){c.lineWidth=.024;c.translate(0,.008);c.stroke(col)});
  var sg=c.createLinearGradient(0,.975,0,1.0);sg.addColorStop(0,night()?'#e9e2d6':'#fbf8f2');sg.addColorStop(1,night()?'#bdb5a8':'#d8d2c7');c.strokeStyle=sg;c.lineWidth=.024;c.stroke(col);
  c.strokeStyle='rgba(120,108,96,.28)';c.lineWidth=.0016;c.beginPath();
  for(var u=-.08;u<.73;u+=.0065){var t=(u+.1)/.84,y=(1-t)*(1-t)*.985+2*(1-t)*t*1.0+t*t*1.035,j=hash(Math.round(u*1e4),5)*.008;c.moveTo(u,y-.01+j);c.lineTo(u+.0012,y+.009-j)}c.stroke();
}
var skinC=null;   // skin + ear + grain do not change with the theme: painted once per size
function drawBase(){
  if(!skinC||skinC.width!==cv.width){skinC=D.createElement('canvas');skinC.width=cv.width;skinC.height=cv.height;var s=skinC.getContext('2d');s.setTransform(k,0,0,k,0,0);
    var t0=performance.now();drawSkin(s);drawEar(s);skinGrain(s);window.__grainMs=Math.round(performance.now()-t0)}
  base=D.createElement('canvas');base.width=cv.width;base.height=cv.height;var c=base.getContext('2d');c.drawImage(skinC,0,0);c.setTransform(k,0,0,k,0,0);drawCape(c);
  hairDirty=true;
}

/* ---------- strands ---------- */
var tintC=null;
var HAIR=['#0e0907','#150e0a','#1d140e','#271b13','#34251a','#463324','#5e4733'];
function drawHair(c){
  var lw=Math.max(.7,W*.0019)/W,i,f,L;
  // under every follicle the skin darkens with the hair left on it: the fade grades in tone, not only in speckle
  if(!tintC)tintC=D.createElement('canvas');tintC.width=Math.ceil(cv.width/4);tintC.height=Math.ceil(cv.height/4);var tc=tintC.getContext('2d');tc.setTransform(k/4,0,0,k/4,0,0);
  var E=[0,.0005,.0012,.002,.003,.004,.0052,.0066,.0082,.0098,.0115,.014,1];
  for(var q=0;q<E.length-1;q++){var t=Math.pow(Math.min(1,(E[q]+E[q+1])/2/.014),.75);if(q===E.length-2)t=1;
    c.fillStyle='rgba('+Math.round(76-46*t)+','+Math.round(70-50*t)+','+Math.round(74-60*t)+','+(.06+.62*t).toFixed(3)+')';tc.fillStyle=c.fillStyle;tc.beginPath();
    for(i=0;i<F.length;i++){f=F[i];if(f.L>=E[q]&&f.L<E[q+1])tc.rect(f.x-.004,f.y-.004,.008,.008)}tc.fill()}
  c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(tintC,0,0,cv.width,cv.height);c.restore();
  // stubble: each cut hair is a short dark point lying with the growth
  c.lineCap='round';
  [[0,.0012,.0014,.12],[.0012,.004,0,.5],[.004,.0075,0,.72]].forEach(function(r){c.strokeStyle='#1b120c';c.globalAlpha=r[3];c.lineWidth=lw*1.15;c.beginPath();
    for(i=0;i<F.length;i++){f=F[i];if(f.L<r[0]||f.L>=r[1])continue;L=Math.max(f.L,r[2]||.0026);c.moveTo(f.x,f.y);c.lineTo(f.x+f.c*L,f.y+f.s*L)}c.stroke()});
  // under-layer: the same strands, thicker and dark, so grown hair reads as a body of hair with stranded edges
  c.lineWidth=lw*3.2;c.strokeStyle='#120c08';
  [[.024,.037,.45],[.037,1,1]].forEach(function(r){c.globalAlpha=r[2];c.beginPath();
    for(i=0;i<F.length;i++){f=F[i];if(f.L<r[0]||f.L>=r[1])continue;L=f.L*.8;c.moveTo(f.x,f.y);c.quadraticCurveTo(f.x+f.c*L*.5-f.s*f.curl*L,f.y+f.s*L*.5+f.c*f.curl*L,f.x+f.c*L,f.y+f.s*L)}
    c.stroke()});
  c.lineWidth=lw;
  for(var b=0;b<7;b++){c.strokeStyle=HAIR[b];c.globalAlpha=b>4?.75:.9;c.beginPath();
    for(i=0;i<F.length;i++){f=F[i];if(f.b!==b||f.L<.0075)continue;L=f.L;
      var ex=f.x+f.c*L,ey=f.y+f.s*L+L*L*1.2,mx=f.x+f.c*L*.5-f.s*f.curl*L,my=f.y+f.s*L*.5+f.c*f.curl*L;
      c.moveTo(f.x,f.y);c.quadraticCurveTo(mx,my,ex,ey)}
    c.stroke()}
  c.globalAlpha=1;
}
function drawScene(){
  if(!scene){scene=D.createElement('canvas')}scene.width=cv.width;scene.height=cv.height;
  var t0=performance.now(),c=scene.getContext('2d');c.drawImage(base,0,0);c.setTransform(k,0,0,k,0,0);drawHair(c);hairDirty=false;window.__sceneMs=Math.round(performance.now()-t0);
}

/* ---------- clippers ---------- */
var CL={x:.88,y:.86,a:-.16,lift:0,run:false},buzz=false;
function drawClipper(t){
  var on=CL.run||buzz,j=on?(Math.sin(t*1.9)*.0012):0;   // the motor hums: a tiny shiver while it runs
  cx.save();cx.translate(CL.x+j,CL.y);cx.rotate(CL.a);
  cx.shadowColor='rgba(0,0,0,'+(.35-CL.lift*.1)+')';cx.shadowBlur=(.025+CL.lift*.02)*k;cx.shadowOffsetX=(.012+CL.lift*.02)*k;cx.shadowOffsetY=(.016+CL.lift*.02)*k;
  var bg=cx.createLinearGradient(-.075,0,.075,0);bg.addColorStop(0,'#101012');bg.addColorStop(.18,'#2c2d32');bg.addColorStop(.3,'#8d9098');bg.addColorStop(.38,'#3d3e44');bg.addColorStop(.8,'#1c1c1f');bg.addColorStop(1,'#0b0b0c');
  cx.fillStyle=bg;cx.beginPath();cx.roundRect(-.074,.09,.148,.44,[.02,.02,.05,.05]);cx.fill();
  cx.shadowColor='transparent';
  var hg=cx.createLinearGradient(-.105,0,.105,0);hg.addColorStop(0,'#0c0c0e');hg.addColorStop(.3,'#45464d');hg.addColorStop(.5,'#16161a');hg.addColorStop(.9,'#2b2b30');hg.addColorStop(1,'#0c0c0e');
  cx.fillStyle=hg;cx.beginPath();cx.moveTo(-.104,.026);cx.lineTo(.104,.026);cx.lineTo(.08,.1);cx.lineTo(-.08,.1);cx.closePath();cx.fill();
  cx.fillStyle='#b0242e';cx.fillRect(-.05,.1,.006,.43);                                  // SG crimson line
  cx.fillStyle='rgba(255,255,255,.08)';for(var r=0;r<9;r++)cx.fillRect(-.06,.36+r*.016,.12,.004);   // grip ridges
  var lv=cx.createLinearGradient(0,.115,0,.13);lv.addColorStop(0,'#e7e9ec');lv.addColorStop(1,'#6d7179');cx.fillStyle=lv;cx.beginPath();cx.roundRect(-.11,.112,.04,.014,.006);cx.fill();  // taper lever
  var n=24,tw=.2/n,off=on?Math.sin(t*2.3)*tw*.35:0;
  cx.fillStyle='#5d6068';for(var i=0;i<n;i++)cx.fillRect(-.1+i*tw+off+tw*.2,-.006,tw*.55,.03);
  var sg=cx.createLinearGradient(0,.004,0,.03);sg.addColorStop(0,'#eef0f3');sg.addColorStop(.35,'#9ca0a8');sg.addColorStop(.7,'#d4d7dc');sg.addColorStop(1,'#6d7179');
  cx.fillStyle=sg;cx.fillRect(-.1,.006,.2,.022);
  var tg=cx.createLinearGradient(0,-.012,0,.008);tg.addColorStop(0,'#f5f6f8');tg.addColorStop(1,'#8a8e96');cx.fillStyle=tg;
  for(i=0;i<n;i++){cx.beginPath();cx.roundRect(-.1+i*tw+tw*.12,-.013,tw*.62,.021,[tw*.3,tw*.3,0,0]);cx.fill()}
  cx.restore();
}

/* ---------- cutting: everything under the blade line comes down to the fade's length there ---------- */
var bits=[];
function cutAt(x,y){
  var ca=Math.cos(CL.a),sa=Math.sin(CL.a),hw=.1;
  for(var gx=Math.floor((x-.12)/GS);gx<=Math.floor((x+.12)/GS);gx++)for(var gy=Math.floor((y-.12)/GS);gy<=Math.floor((y+.12)/GS);gy++){
    var cell=GRID[gx+','+gy];if(!cell)continue;
    for(var i=0;i<cell.length;i++){var f=cell[i],dx=f.x-x,dy=f.y-y,al=dx*ca+dy*sa,ac=-dx*sa+dy*ca;
      if(Math.abs(al)>hw||ac<-.012||ac>.03)continue;
      var t=target(f.h);if(f.L>t+1e-4){var gone=f.L-t;f.L=t;hairDirty=true;
        if(gone>.008&&bits.length<260&&rnd()<.35)bits.push({x:f.x+f.c*t,y:f.y+f.s*t,c:f.c,s:f.s,l:Math.min(gone,.035),vx:(rnd()-.3)*.25,vy:-.05-rnd()*.15,a:0,va:(rnd()-.5)*6,t:0})}}
  }
}
function sweep(x0,y0,x1,y1){var d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/.006));for(var i=1;i<=n;i++)cutAt(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n)}
function drawBits(dt){
  cx.lineCap='round';cx.lineWidth=Math.max(.85,W*.0024)/W;cx.strokeStyle='#1d140e';
  for(var i=bits.length-1;i>=0;i--){var b=bits[i];b.t+=dt;b.vy+=1.1*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;
    if(b.t>1.1||b.y>1.15){bits.splice(i,1);continue}
    var ca=Math.cos(b.a),sa=Math.sin(b.a),ex=b.c*ca-b.s*sa,ey=b.c*sa+b.s*ca;cx.globalAlpha=Math.min(1,(1.1-b.t)*2);
    cx.beginPath();cx.moveTo(b.x,b.y);cx.lineTo(b.x+ex*b.l,b.y+ey*b.l);cx.stroke()}
  cx.globalAlpha=1;
}

/* ---------- motion: scripted passes (only after a chip tap), idle hover, regrowth ---------- */
var REST={x:.88,y:.86},plan=null,grow=null,touched=false,idleT=0;
function fadeTop(u){var b=hb(u);return b-Math.min(1,FADES[fade].s+BLEND)*(b-RIDGE)}
function autoPlan(){ // one stroke per blade width, front to back; each rises from below the hairline and flicks out
  var cols=[.07,.25,.43,.6,.73],P=[];
  cols.forEach(function(u){var lo=0;for(var q=-.1;q<=.1;q+=.02)lo=Math.max(lo,hb(u+q));var y0=Math.min(1.0,lo+.04),y1=fadeTop(u)-.015;P.push({x:u,y:y0,cut:false,d:170},{x:u,y:y1,cut:true,d:520},{x:u+.035,y:y1-.035,cut:true,d:120})});
  P.push({x:REST.x,y:REST.y,cut:false,d:380});return P;
}
function runPlan(P){plan={P:P,i:0,t0:performance.now(),from:{x:CL.x,y:CL.y}};CL.run=true;buzz=false;kick()}
function regrow(){grow={t0:performance.now(),from:F.map(function(q){return q.L})}}
function choose(f){fade=f;regrow();runPlan(autoPlan());say()}
var last=0,raf=0,visible=false,dirty=true;
function kick(){if(!raf)raf=requestAnimationFrame(loop)}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function loop(now){
  raf=0;var dt=Math.min(.05,(now-(last||now))/1000);last=now;var busy=false;
  if(grow){var g=Math.min(1,(now-grow.t0)/420);F.forEach(function(q,i){q.L=grow.from[i]+(q.max-grow.from[i])*ease(g)});if(g>=1)grow=null;busy=true;dirty=hairDirty=true}
  if(plan&&!grow){var s=plan.P[plan.i],tt=Math.min(1,(now-plan.t0)/s.d),e=s.cut?tt:ease(tt),px=CL.x,py=CL.y;
    if(plan.i===0&&tt===0)plan.from={x:CL.x,y:CL.y};
    CL.x=plan.from.x+(s.x-plan.from.x)*e;CL.y=plan.from.y+(s.y-plan.from.y)*e;CL.lift=s.cut?0:.6;
    if(s.cut)sweep(px,py,CL.x,CL.y);
    if(tt>=1){plan.i++;plan.t0=now;plan.from={x:CL.x,y:CL.y};if(plan.i>=plan.P.length){plan=null;CL.run=false;CL.lift=0}}
    busy=true;dirty=true}
  else if(plan&&grow){busy=true}
  // idle: the clippers rest by the head, hover a little and buzz now and then. They never cut by themselves.
  if(!plan&&!drag&&!grow&&!touched&&visible){idleT+=dt;CL.x=REST.x;CL.y=REST.y-.012*(.5-.5*Math.cos(idleT*1.6));CL.lift=.3+.3*(.5-.5*Math.cos(idleT*1.6));
    buzz=idleT>1.2&&(idleT%3.4)<.6;busy=true;dirty=true}
  else buzz=false;
  if(drag)busy=true;
  if(bits.length){busy=true;dirty=true}
  if(dirty){render(now,dt);dirty=false}
  if(busy&&visible)kick();
}
function render(now,dt){
  if(!base)drawBase();if(hairDirty)drawScene();
  cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.drawImage(scene,0,0);cx.setTransform(k,0,0,k,0,0);
  drawBits(dt||0);drawClipper(now/16);
  if(night()){cx.save();cx.globalCompositeOperation='source-atop';var g=cx.createRadialGradient(.9,.05,.05,.7,.4,1.1);g.addColorStop(0,'rgba(70,40,14,.06)');g.addColorStop(1,'rgba(14,8,5,.34)');cx.fillStyle=g;cx.fillRect(0,0,1,AR);cx.restore()}
  // the grip follows the clipper body so a finger can take it (page still scrolls everywhere else)
  var gx=(CL.x+Math.sin(-CL.a)*.17)*W,gy=(CL.y+Math.cos(CL.a)*.17)*W;grip.style.transform='translate('+(gx-48).toFixed(1)+'px,'+(gy-80).toFixed(1)+'px)';
}

/* ---------- the visitor takes the clippers ---------- */
var drag=null;
function toUnits(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.width}}
function grab(e,fromCanvas){
  if(e.button)return;var p=toUnits(e);plan=null;grow=null;touched=true;buzz=false;stage.classList.add('touched');
  drag={id:e.pointerId,ox:fromCanvas?0:CL.x-p.x,oy:fromCanvas?0:CL.y-p.y};
  if(fromCanvas){CL.x=p.x;CL.y=p.y}
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}
  CL.run=true;CL.lift=0;kick();e.preventDefault();
}
grip.addEventListener('pointerdown',function(e){grab(e,false)});
cv.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')grab(e,true)});   // a mouse can take them anywhere on the head
function move(e){if(!drag||e.pointerId!==drag.id)return;var p=toUnits(e),nx=Math.max(-.05,Math.min(1.02,p.x+drag.ox)),ny=Math.max(.1,Math.min(1.06,p.y+drag.oy));
  sweep(CL.x,CL.y,nx,ny);CL.x=nx;CL.y=ny;dirty=true;kick()}
function drop(e){if(!drag||e.pointerId!==drag.id)return;drag=null;runPlan([{x:REST.x,y:REST.y,cut:false,d:520}])}
[grip,cv].forEach(function(el){el.addEventListener('pointermove',move);el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop)});

/* ---------- picker + booking text ---------- */
var NAME={low:'a low fade',mid:'a mid fade',high:'a high fade',skin:'a skin fade'};
function say(){
  [].forEach.call(D.querySelectorAll('#fadeChips button'),function(b){b.setAttribute('aria-pressed',b.dataset.fade===fade)});
  D.getElementById('fadeSay').textContent=SAY[fade];
  cv.setAttribute('aria-label','Drawing of the side of a man\'s head with clippers beside it; drag them or pick a fade to cut '+NAME[fade]);
  var wa=window.SG&&window.SG.wa;if(wa)D.getElementById('fadeBook').href=wa('Hi Shanon, I\'d like to book a Skin Fade Haircut and Style (R190) as '+NAME[fade]+'. Which day and time suits you?');
}
D.getElementById('fadeChips').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;touched=true;stage.classList.add('touched');choose(b.dataset.fade)});
D.getElementById('fadeGrow').addEventListener('click',function(){plan=null;regrow();CL.run=false;CL.x=REST.x;CL.y=REST.y;touched=false;idleT=0;stage.classList.remove('touched');kick()});
say();

/* ---------- size, theme, visibility ---------- */
function size(){var w=Math.round(stage.clientWidth);if(!w||w===W)return;W=w;dpr=Math.min(devicePixelRatio||1,2);cv.width=Math.round(W*dpr);cv.height=Math.round(W*AR*dpr);cv.style.height=Math.round(W*AR)+'px';k=cv.width;
  if(!F.length)build();base=null;dirty=true;kick();render(performance.now(),0)}
size();ready();
addEventListener('resize',size);
addEventListener('sg-theme',function(){base=null;dirty=true;render(performance.now(),0)});
// scrolling the toy into view only wakes the idle hover; nothing is cut until the visitor drags or taps a chip
new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible){idleT=0;kick()}},{threshold:[0,.2]}).observe(stage);
window.__fade={choose:choose,state:function(){return {fade:fade,plan:!!plan,cut:F.filter(function(f){return f.L<f.max-.001}).length,n:F.length,clip:{x:CL.x,y:CL.y}}}};
})();
