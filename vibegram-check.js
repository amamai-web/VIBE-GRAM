
var KV=(function(){
var W=480,H0=440;
var COLORS={black:'#000000',white:'#ffffff',red:'#e53935',orange:'#ff9800',yellow:'#ffeb3b',gold:'#d4af37',green:'#43a047',blue:'#1e88e5',purple:'#8e24aa',pink:'#ff4fa3',brown:'#8d5524',gray:'#9e9e9e',navy:'#0d1b4c'};
var COLOR_LIST=Object.keys(COLORS).join(', ');
var SHAPES=['square','rectangle','door','triangle','circle','star','heart','butterfly'];
var GLOWS={none:0,soft:2,strong:3};
var PLACES={center:[0,0],top:[0,150],bottom:[0,-150],left:[-170,0],right:[170,0]};
var REL=['on top','below','inside bottom'];
var PLACE_TXT='center, top, bottom, left, right, on top, below, inside bottom, or two numbers like "0 109"';
var THINGS={design:['shape','color','glow','text','background','motion'],drawing:['name','background'],shape:['type','color','size','place'],platform:['name','theme'],screen:['name'],section:['name'],video:['name','length','background'],text:['content','motion']};
var COMMANDS=['show','play'];
var MOT_D=['falling letters','pulse','spin','flap','fly'],MOT_T=['fade in','rise','blink','typing'],FALL='01ABCDEFGHIJKLMNOPQRSTUVWXYZ$#@%*+',SAVE_MSG='Saving videos is not available yet.',PLAY_MSG='Nothing to play. Put a @video in your program.';

function E(n,m){throw {kv:1,line:n,msg:m}}
function dist(a,b){var d=[],i,j;for(i=0;i<=a.length;i++){d[i]=[i]}for(j=1;j<=b.length;j++)d[0][j]=j;
  for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
  return d[a.length][b.length]}
function sug(w,list){var b=null,bd=3;w=String(w).toLowerCase();list.forEach(function(x){var q=dist(w,x);if(q<bd&&q<=Math.max(1,Math.floor(x.length/3))){bd=q;b=x}});return b?' Did you mean \''+b+'\'?':''}
function r2(x){return Math.round(x*100)/100}
function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function hex(a){return '#'+a.map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return (v<16?'0':'')+v.toString(16)}).join('')}
function blend(a,b,t){var x=rgb(a),y=rgb(b);return hex([0,1,2].map(function(i){return x[i]+(y[i]-x[i])*t}))}
function lum(h){var c=rgb(h);return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255}
function isNum(v){return String(v).trim()!==''&&isFinite(Number(v))}
function parsePlace(v){
  var s=String(v).trim().toLowerCase();
  if(PLACES[s]||REL.indexOf(s)>-1)return {name:s};
  var m=/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/.exec(s);
  if(m)return {xy:[Number(m[1]),Number(m[2])]};
  return null;
}

function norm(p,size){
  var a=1e9,b=-1e9,c=1e9,d=-1e9;
  p.forEach(function(q){if(q[0]<a)a=q[0];if(q[0]>b)b=q[0];if(q[1]<c)c=q[1];if(q[1]>d)d=q[1]});
  var cx=(a+b)/2,cy=(c+d)/2,w=b-a,h=d-c,k=size/Math.max(w,h);
  return {pts:p.map(function(q){return [(q[0]-cx)*k,(q[1]-cy)*k]}),w:w*k,h:h*k};
}
function geom(type,size){
  var h=size/2,p=[],i,t,a;
  if(type==='square')return {pts:[[-h,-h],[h,-h],[h,h],[-h,h]],w:size,h:size};
  if(type==='rectangle'){a=0.3*size;return {pts:[[-h,-a],[h,-a],[h,a],[-h,a]],w:size,h:0.6*size}}
  if(type==='door'){a=0.3*size;return {pts:[[-a,-h],[a,-h],[a,h],[-a,h]],w:0.6*size,h:size}}
  if(type==='triangle'){a=0.35*size;return {pts:[[-h,-a],[h,-a],[0,a]],w:size,h:0.7*size}}
  if(type==='circle'){for(i=0;i<40;i++){t=2*Math.PI*i/40;p.push([h*Math.cos(t),h*Math.sin(t)])}return {pts:p,w:size,h:size}}
  if(type==='star'){for(i=0;i<10;i++){a=Math.PI/2+i*Math.PI/5;t=i%2===0?h:0.42*h;p.push([t*Math.cos(a),t*Math.sin(a)])}return {pts:p,w:size,h:size}}
  if(type==='heart'){for(i=0;i<60;i++){t=2*Math.PI*i/60;p.push([16*Math.pow(Math.sin(t),3),13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)])}return norm(p,size)}
  for(i=0;i<300;i++){t=24*Math.PI*i/300;a=Math.exp(Math.sin(t))-2*Math.cos(4*t)+Math.pow(Math.sin((2*t-Math.PI)/24),5);p.push([a*Math.sin(t),a*Math.cos(t)])}
  return norm(p,size);
}
function toCanvas(pts,cx,cy,H){return pts.map(function(q){return [r2(W/2+cx+q[0]),r2(H/2-(cy+q[1]))]})}

function parseDetails(s,n,tag,out){
  var i=0,m,name,val,j;
  function skip(){while(i<s.length&&s.charAt(i)===' ')i++}
  while(true){
    skip();if(i>=s.length)break;
    m=/^([A-Za-z_][\w-]*)\s*:/.exec(s.slice(i));
    if(!m)E(n,'could not read this part: '+s.slice(i,i+24).trim()+'. Details look like name: "value".');
    name=m[1].toLowerCase();i+=m[0].length;skip();
    if(s.charAt(i)!=='"')E(n,'put the value of \''+name+'\' in quotes, like '+name+': "value".');
    val='';
    while(s.charAt(i)==='"'){
      j=s.indexOf('"',i+1);
      if(j<0)E(n,'a quote is missing its closing quote.');
      val+=s.slice(i+1,j);i=j+1;skip();
    }
    check(tag,name,val,n);
    out[name]=val;
  }
}
function check(tag,name,val,n){
  var v=val.trim(),l=v.toLowerCase();
  if(THINGS[tag].indexOf(name)<0)E(n,'@'+tag+' has no detail \''+name+'\'. It has: '+THINGS[tag].join(', ')+'.'+sug(name,THINGS[tag]));
  if(name==='color'||name==='background'){if(!COLORS[l])E(n,'Unknown color \''+v+'\'. Colors: '+COLOR_LIST+'.'+sug(l,Object.keys(COLORS)))}
  else if((tag==='shape'&&name==='type')||(tag==='design'&&name==='shape')){if(SHAPES.indexOf(l)<0)E(n,'Unknown shape \''+v+'\'. Shapes: '+SHAPES.join(', ')+'.'+sug(l,SHAPES))}
  else if(name==='glow'){if(GLOWS[l]===undefined)E(n,'Unknown glow \''+v+'\'. Glow: none, soft, strong.'+sug(l,['none','soft','strong']))}
  else if(name==='size'){if(!isNum(v))E(n,'"'+v+'" must be a number.')}
  else if(name==='motion'&&v!==''){
    if(tag==='design'){l.replace(/falling\s+letters/g,'falling_letters').split(/\s+/).forEach(function(w){if(w!=='falling_letters'&&MOT_D.indexOf(w)<0)E(n,'Unknown motion \''+w+'\'. Motions: '+MOT_D.join(', ')+'.'+sug(w,MOT_D))})}
    else if(MOT_T.indexOf(l.replace(/\s+/g,' '))<0)E(n,'Unknown motion \''+v+'\'. Motions: '+MOT_T.join(', ')+'.'+sug(l,MOT_T))}
  else if(name==='length'&&tag==='video'){var q=/\d+(?:\.\d+)?/.exec(v),x=q?Number(q[0]):0;if(!(x>0&&x<=60))E(n,'length must be 1 to 60 seconds.')}
  else if(name==='place'){if(!parsePlace(v))E(n,'Unknown place \''+v+'\'. Places: '+PLACE_TXT+'.')}
}

function compile(src){
  var t0=Date.now();
  try{return run(src,t0)}catch(e){
    if(e&&e.kv)return {status:'error',line:e.line,message:(e.line?'Line '+e.line+': ':'')+e.msg,frames:[]};
    throw e;
  }
}
function run(src,t0){
  src=String(src).replace(/[“”„‟]/g,'"').replace(/ /g,' ').replace(/\r/g,'');
  var lines=[],stack=[],things=[],all=[],cmds=[],speaks=[];
  src.split('\n').forEach(function(s,i){s=s.replace(/\t/g,'  ');if(s.trim()!=='')lines.push({n:i+1,text:s})});
  if(!lines.length||lines[0].text.trim().toLowerCase()!=='*hey kyro-v*')E(null,'Start with *Hey kyro-V*.');
  var last=lines[lines.length-1];
  if(last.text.trim().toLowerCase()!=='*bye kyro-v*')E(last.n,'end with *bye kyro-V* (star on both sides).');
  var body=lines.slice(1,-1);
  body.forEach(function(l){
    var tx=l.text.trim(),indent=l.text.length-l.text.replace(/^ +/,'').length,m,tag,rest,parent,pt,th,i;
    if(tx.charAt(0)==='@'){
      m=/^@([^\s:"]*)/.exec(tx);tag=m[1].toLowerCase();rest=tx.slice(m[0].length);
      if(!THINGS[tag])E(l.n,'Unknown @'+m[1]+'.'+sug(tag,Object.keys(THINGS)));
      if(rest.charAt(0)===':')E(l.n,'no colon after @'+tag+'.');
      while(stack.length&&stack[stack.length-1].indent>=indent)stack.pop();
      parent=stack[stack.length-1]||null;pt=parent?parent.tag:null;
      if(pt==='drawing'&&tag!=='shape')E(l.n,'only @shape goes in @drawing.');
      if(pt==='platform'&&tag!=='screen')E(l.n,'only @screen goes in @platform.');
      if(pt==='screen'&&tag!=='section')E(l.n,'only @section goes in @screen.');
      if(pt==='video'&&tag!=='design'&&tag!=='text')E(l.n,'only @design and @text go in @video.');
      if(tag==='text'&&pt!=='video')E(l.n,'put @text inside a @video.');
      if(pt==='design'||pt==='shape'||pt==='section'||pt==='text')E(l.n,'nothing goes inside @'+pt+'.');
      if(tag==='shape'&&pt!=='drawing')E(l.n,'put @shape inside a @drawing.');
      if(tag==='screen'&&pt!=='platform')E(l.n,'put @screen inside a @platform.');
      if(tag==='section'&&pt!=='screen')E(l.n,'put @section inside a @screen.');
      th={tag:tag,n:l.n,indent:indent,d:{},kids:[]};
      parseDetails(rest,l.n,tag,th.d);
      if(parent)parent.kids.push(th);else things.push(th);
      all.push(th);stack.push(th);
    }else if(tx.charAt(0)==='$'){
      m=/^\$([^\s"]*)/.exec(tx);tag=m[1].toLowerCase();
      if(tag==='speak'){
        var q=tx.slice(m[0].length).trim(),sv='',j;
        if(q.charAt(0)!=='"')E(l.n,'$speak needs a quoted value, like $speak "Hello".');
        while(q.charAt(0)==='"'){j=q.indexOf('"',1);if(j<0)E(l.n,'a quote is missing its closing quote.');sv+=q.slice(1,j);q=q.slice(j+1).trim()}
        if(q!=='')E(l.n,'could not read this part: '+q.slice(0,24)+'. Put the whole value in quotes.');
        speaks.push(sv);cmds.push('speak');
      }else if(tag==='show'||tag==='play'||tag==='save')cmds.push(tag);else E(l.n,'Unknown command $'+m[1]+'.'+sug(tag,['show','play','save','speak']));
    }else{
      parent=null;
      for(i=stack.length-1;i>=0;i--)if(stack[i].indent<indent){parent=stack[i];break}
      if(!parent)E(l.n,'put details under an @ thing.');
      parseDetails(tx,l.n,parent.tag,parent.d);
    }
  });
  all.forEach(function(t){
    if(t.tag==='drawing'&&t.kids.length){
      var p=t.kids[0].d.place;
      if(p&&REL.indexOf(String(p).trim().toLowerCase())>-1)E(t.kids[0].n,'place \''+String(p).trim()+'\' needs a shape before it.');
    }
  });
  all.forEach(function(t){
    if(t.tag!=='video')return;
    var tx=t.kids.filter(function(k){return k.tag==='text'});
    if(!t.kids.length)E(t.n,'a @video needs a @design or @text.');
    tx.forEach(function(k){if(k.d.content===undefined||k.d.content.trim()==='')E(k.n,'this @text needs content.')});
  });
  var frames=[],note=null,vid=null;
  if(cmds.indexOf('show')>-1)things.forEach(function(t){
    if(t.tag==='drawing')frames.push(layDrawing(t));
    else if(t.tag==='design')frames.push(layDesign(t));
    else if(t.tag==='platform')frames.push(layPlatform(t));
  });
  if(cmds.indexOf('play')>-1){
    things.forEach(function(t){if(t.tag==='video'&&!vid)vid=t});
    if(vid)frames.push(layVideo(vid));else note=PLAY_MSG;
  }
  if(cmds.indexOf('save')>-1)note=SAVE_MSG;
  var anim=frames.some(function(f){return f.anim}),dur=null;
  if(anim&&frames.every(function(f){return !f.anim||f.dur})){dur=0;frames.forEach(function(f){if(f.anim&&f.dur>dur)dur=f.dur})}
  return {status:'ok',message:note||'OK',frames:frames,things:things,commands:cmds,speaks:speaks,animated:anim,duration:dur};
}

function layDrawing(t){
  var H=H0,ops=[{op:'bg',color:COLORS[(t.d.background||'white').trim().toLowerCase()]}],prev=null;
  t.kids.forEach(function(s){
    var type=(s.d.type||'square').trim().toLowerCase(),size=s.d.size===undefined?100:Number(s.d.size),g=geom(type,size),
        pl=parsePlace(s.d.place===undefined?'center':s.d.place),c;
    if(pl.xy)c=pl.xy;
    else if(PLACES[pl.name])c=PLACES[pl.name];
    else if(pl.name==='on top')c=[prev.x,prev.y+prev.h/2+g.h/2];
    else if(pl.name==='below')c=[prev.x,prev.y-prev.h/2-g.h/2];
    else c=[prev.x,prev.y-prev.h/2+g.h/2];
    ops.push({op:'poly',pts:toCanvas(g.pts,c[0],c[1],H),fill:COLORS[(s.d.color||'black').trim().toLowerCase()]});
    prev={x:c[0],y:c[1],w:g.w,h:g.h};
  });
  return {kind:'drawing',H:H,ops:ops};
}
function mots(d){
  var o={};String(d.motion||'').toLowerCase().replace(/falling\s+letters/g,'falling_letters').split(/\s+/).forEach(function(w){if(w)o[w]=1});
  if(o.fly)o.flap=1;return o;
}
function mkFall(){
  var cols=Math.max(4,Math.min(8,Math.floor(W/80))),a=[],c;
  for(c=0;c<cols;c++)a.push({x:W*(c+0.5)/cols,sp:70+Math.random()*80,off:Math.random()});
  return a;
}
function hash(a,b,c){return(((a*73856093)^(b*19349663)^(c*83492791))>>>0)}
function designOps(d,t,bg,H,m,fall){
  var col=COLORS[(d.color||'pink').trim().toLowerCase()],type=(d.shape||'heart').trim().toLowerCase(),
      rings=GLOWS[(d.glow||'none').trim().toLowerCase()],g=geom(type,170),ops=[],k,sx=1,sy=1,rot=0,dx=0,dy=0,cs,sn,pts;
  if(m.falling_letters&&fall){
    var P=H+170,k2=Math.floor(t*3);
    fall.forEach(function(c,ci){
      var head=(c.off*P+c.sp*t)%P,r,y,st;
      for(r=0;r<5;r++){
        y=head-34*r;if(y<-11||y>H+11)continue;
        st=r===0?0.8:Math.max(0.15,0.5-0.09*r);
        ops.push({op:'text',text:FALL.charAt(hash(ci,r,k2)%FALL.length),x:c.x,y:y,size:22,bold:false,color:blend(bg,col,st)});
      }
    });
  }
  if(m.pulse){k=1+0.1*Math.sin(2*Math.PI*1.1*t);sx*=k;sy*=k}
  if(m.flap)sx*=0.25+0.75*Math.abs(Math.cos(2*Math.PI*1.2*t));
  if(m.spin)rot=Math.PI/2*t;
  if(m.fly){dx=70*Math.sin(0.4*Math.PI*t);dy=22*Math.sin(Math.PI*t)}
  cs=Math.cos(rot);sn=Math.sin(rot);
  pts=toCanvas(g.pts.map(function(q){var x=q[0]*sx,y=q[1]*sy;return [x*cs-y*sn,x*sn+y*cs]}),dx,70+dy,H);
  for(k=rings;k>=1;k--)ops.push({op:'poly',pts:pts,stroke:blend(bg,col,0.5*(rings-k+1)/(rings+1)),lw:8*k});
  ops.push({op:'poly',pts:pts,fill:col});
  if(d.text)ops.push({op:'text',text:d.text,x:W/2,y:H/2+190,size:34,bold:true,color:'#ffffff'});
  return ops;
}
function layDesign(t){
  var H=H0,bg=COLORS[(t.d.background||'black').trim().toLowerCase()],m=mots(t.d),mv=Object.keys(m).length>0,
      fall=m.falling_letters?mkFall():null,f={kind:'design',H:H,anim:mv};
  f.make=function(tm){return [{op:'bg',color:bg}].concat(designOps(t.d,tm,bg,H,m,fall))};
  return f;
}
function textOp(d,t,y,H){
  var m=String(d.motion||'').trim().toLowerCase().replace(/\s+/g,' '),a=1,dy=0,p,o;
  if(m==='fade in')a=Math.min(1,t/2);
  else if(m==='rise'){p=Math.min(1,t/2);a=p;dy=80*(1-p)}
  else if(m==='blink'){if(Math.floor(2*t)%2!==0)return null}
  o={op:'text',text:d.content,x:W/2,y:H/2-y+dy,size:34,bold:true,color:'#ffffff',alpha:a};
  if(m==='typing')o.part=Math.floor(8*t);
  return o;
}
function layVideo(v){
  var lenS=v.d.length===undefined?null:/\d+(?:\.\d+)?/.exec(v.d.length),len=lenS?Number(lenS[0]):10,
      bg=COLORS[(v.d.background||'black').trim().toLowerCase()],
      ds=v.kids.filter(function(k){return k.tag==='design'}),xs=v.kids.filter(function(k){return k.tag==='text'}),
      dText=ds.some(function(k){return !!k.d.text}),first=!ds.length?-20:dText?-250:-190,
      low=Math.min(dText?-190:0,xs.length?first-60*(xs.length-1):0),H=Math.max(H0,2*(Math.abs(low)+30)),
      dd=ds.map(function(k){var m=mots(k.d);return {d:k.d,m:m,fall:m.falling_letters?mkFall():null}}),
      f={kind:'video',H:H,anim:true,dur:len};
  f.make=function(tm){
    var t=Math.min(tm,len),ops=[{op:'bg',color:bg}];
    dd.forEach(function(x){ops=ops.concat(designOps(x.d,t,bg,H,x.m,x.fall))});
    xs.forEach(function(k,i){var o=textOp(k.d,t,first-60*i,H);if(o)ops.push(o)});
    return ops;
  };
  return f;
}
function layPlatform(t){
  var words=String(t.d.theme||'').toLowerCase().split(/[^a-z]+/),cs=[],bg,ac,dark,tc,ops,cw,x0,y,rowH,col,H;
  words.forEach(function(w){if(COLORS[w])cs.push(COLORS[w])});
  bg=cs[0]||COLORS.black;dark=lum(bg)<0.5;ac=cs[1]||(dark?COLORS.gold:COLORS.navy);tc=dark?'#ffffff':'#111111';
  ops=[{op:'bg',color:bg}];
  if(t.d.name)ops.push({op:'text',text:t.d.name,x:W/2,y:46,size:32,bold:true,color:ac});
  cw=Math.min(300,(W-64)/2);x0=(W-(2*cw+24))/2;y=96;rowH=0;col=0;
  t.kids.forEach(function(sc){
    var h=84+56*sc.kids.length,x=x0+col*(cw+24);
    ops.push({op:'rect',x:x,y:y,w:cw,h:h,fill:blend(bg,ac,0.12),stroke:ac,lw:2});
    if(sc.d.name)ops.push({op:'text',text:sc.d.name,x:x+14,y:y+28,size:22,bold:true,color:ac,align:'left'});
    sc.kids.forEach(function(se,i){
      var by=y+56+56*i;
      ops.push({op:'rect',x:x+14,y:by,w:cw-28,h:44,stroke:ac,lw:1.5});
      if(se.d.name)ops.push({op:'text',text:se.d.name,x:x+26,y:by+22,size:16,bold:false,color:tc,align:'left'});
    });
    rowH=Math.max(rowH,h);col++;
    if(col===2){col=0;y+=rowH+24;rowH=0}
  });
  if(col>0)y+=rowH+24;
  H=Math.max(H0,y);
  return {kind:'platform',H:H,ops:ops};
}

function size(frames){var h=0;frames.forEach(function(f){h+=f.H});return {w:W,h:h||H0}}
function paint(ctx,frames,S,tm){
  var y=0;S=S||1;
  ctx.setTransform(S,0,0,S,0,0);
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,size(frames).h);
  frames.forEach(function(f){
    ctx.save();ctx.translate(0,y);ctx.beginPath();ctx.rect(0,0,W,f.H);ctx.clip();
    (f.make?f.make(tm||0):f.ops).forEach(function(o){
      var i;
      if(o.op==='bg'){ctx.fillStyle=o.color;ctx.fillRect(0,0,W,f.H)}
      else if(o.op==='poly'){
        ctx.beginPath();ctx.moveTo(o.pts[0][0],o.pts[0][1]);
        for(i=1;i<o.pts.length;i++)ctx.lineTo(o.pts[i][0],o.pts[i][1]);
        ctx.closePath();
        if(o.fill){ctx.fillStyle=o.fill;ctx.fill()}
        if(o.stroke){ctx.lineWidth=o.lw;ctx.lineJoin='round';ctx.strokeStyle=o.stroke;ctx.stroke()}
      }else if(o.op==='rect'){
        if(o.fill){ctx.fillStyle=o.fill;ctx.fillRect(o.x,o.y,o.w,o.h)}
        if(o.stroke){ctx.lineWidth=o.lw;ctx.strokeStyle=o.stroke;ctx.strokeRect(o.x,o.y,o.w,o.h)}
      }else if(o.op==='text'){
        ctx.font=(o.bold?'700 ':'400 ')+o.size+'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.textAlign=o.align||'center';ctx.textBaseline='middle';ctx.fillStyle=o.color;
        if(o.alpha!==undefined)ctx.globalAlpha=o.alpha;
        if(o.part!==undefined){var tw=ctx.measureText(o.text).width;ctx.textAlign='left';ctx.fillText(o.text.slice(0,o.part),o.x-tw/2,o.y)}
        else ctx.fillText(o.text,o.x,o.y);
        ctx.globalAlpha=1;
      }
    });
    ctx.restore();y+=f.H;
  });
}
return {compile:compile,paint:paint,size:size,COLORS:COLORS,SHAPES:SHAPES,GLOWS:GLOWS,THINGS:THINGS,PLACE_TXT:PLACE_TXT,MOT_D:MOT_D,MOT_T:MOT_T,W:W};
})();
if(typeof module!=='undefined')module.exports=KV;

var ADMIN='amamaidanazumi@gmail.com';
var NAVU='<div class="nv"><div><i class="ti ti-home"></i>Home</div><div><i class="ti ti-message"></i>Chat</div><button class="pl" data-a="plus" aria-label="Open">+</button><div><i class="ti ti-player-play"></i>Video</div><div><i class="ti ti-user"></i>Profile</div></div>';
var NAVA=NAVU;
var S,T=null;
var AC=null;
function snd(t){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
var q={tap:[[660,.05]],ok:[[660,.07],[880,.1]],err:[[180,.18]],on:[[440,.08],[660,.08],[880,.14]],off:[[880,.08],[660,.08],[440,.14]],dl:[[520,.07],[780,.07],[1040,.1]]}[t];
var tm=AC.currentTime;q.forEach(function(n){var o=AC.createOscillator(),g=AC.createGain();o.type=t==='err'?'sawtooth':'sine';o.frequency.value=n[0];
g.gain.setValueAtTime(.0001,tm);g.gain.exponentialRampToValueAtTime(.15,tm+.01);g.gain.exponentialRampToValueAtTime(.0001,tm+n[1]);
o.connect(g);g.connect(AC.destination);o.start(tm);o.stop(tm+n[1]+.02);tm+=n[1]*.9})}catch(e){}}
document.addEventListener('click',function(e){if(e.target.closest('[data-a],button,.rw,.nv div,.sg'))snd('tap')},true);
var CT=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){var c=-1,i;for(i=0;i<u.length;i++)c=CT[(c^u[i])&255]^(c>>>8);return(c^-1)>>>0}
function makeZip(en){var te=new TextEncoder(),parts=[],cd=[],off=0,cds=0;
en.forEach(function(e){var n=te.encode(e.name),crc=crc32(e.data),sz=e.data.length;
var l=new DataView(new ArrayBuffer(30));l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,sz,true);l.setUint32(22,sz,true);l.setUint16(26,n.length,true);
parts.push(new Uint8Array(l.buffer),n,e.data);
var h=new DataView(new ArrayBuffer(46));h.setUint32(0,0x02014b50,true);h.setUint16(4,20,true);h.setUint16(6,20,true);h.setUint16(8,0x0800,true);h.setUint16(14,33,true);h.setUint32(16,crc,true);h.setUint32(20,sz,true);h.setUint32(24,sz,true);h.setUint16(28,n.length,true);h.setUint32(42,off,true);
cd.push(new Uint8Array(h.buffer),n);cds+=46+n.length;off+=30+n.length+sz});
var x=new DataView(new ArrayBuffer(22));x.setUint32(0,0x06054b50,true);x.setUint16(8,en.length,true);x.setUint16(10,en.length,true);x.setUint32(12,cds,true);x.setUint32(16,off,true);
return new Blob(parts.concat(cd,[new Uint8Array(x.buffer)]),{type:'application/zip'})}
function save(b,name){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500)}
function bad(m){S.err=m;snd('err');render()}
function init(){S={scr:'sign',gs:0,gEmail:'',err:'',role:'user',uname:'',dob:'',avatar:'',tab:0,sheet:null,projects:[],cur:null,q:'',pname:'',ntext:'',vpn:{st:'off',t0:0}};if(T){clearInterval(T);T=null}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function E(m){return m?'<div class="er">'+m+'</div>':''}
function tabs(){var t=['CODE EDITORS','VIBE GRAM','DASHBOARD'];return '<div class="tb">'+t.map(function(x,i){return '<div data-a="tab" data-i="'+i+'"'+(i===S.tab?' class="a"':'')+'>'+x+'</div>'}).join('')+'</div>'}
function vSign(){
var o='<div class="ct"><div style="display:flex;justify-content:center"><span class="vglogo" style="width:44px;height:44px"></span></div><div style="font-size:16px;font-weight:500;margin-top:4px">Sign in to VIBE GRAM</div><div class="tg" style="margin-bottom:6px">Choose your sign in method</div></div>';
if(S.gs===0){o+='<div class="sg on" data-a="google"><i class="ti ti-brand-google"></i>Continue with Google</div>'}
else{o+='<div class="sg on" style="cursor:default"><i class="ti ti-brand-google"></i>Continue with Google</div><div style="margin-top:10px">Google account email</div><input id="ge" data-f="gEmail" type="email" placeholder="name@gmail.com" value="'+esc(S.gEmail)+'">'+E(S.err)+'<div class="sm" data-a="gcont">Continue</div>'}
[['x','X'],['instagram','Instagram'],['youtube','YouTube'],['tiktok','TikTok'],['apple','Apple'],['facebook','Facebook']].forEach(function(p){o+='<div class="sg"><i class="ti ti-brand-'+p[0]+'"></i>Continue with '+p[1]+'<i class="ti ti-lock"></i></div>'});
return o+'<div class="tg ct" style="margin-top:auto">Only Google sign-in is available now.</div>'}
function vName(){
var o='<div class="av" data-a="pic" style="cursor:pointer">'+(S.avatar?'<img src="'+S.avatar+'" alt="">':'<i class="ti ti-user"></i>')+'</div><div>Choose a username</div><input data-f="uname" placeholder="'+(S.role==='admin'?'e.g. @admin':'e.g. @user123')+'" value="'+esc(S.uname)+'">';
if(S.role==='user'){o+='<div>Date of birth</div><input data-f="dob" type="date" value="'+esc(S.dob)+'">'}
o+='<div class="row" style="align-items:center"><div class="sm" data-a="pic">Choose image</div><span class="tg">Profile picture</span></div>'+E(S.err);
return o+'<button class="bt" data-a="ncont">Continue</button>'}
var HOME='<div style="display:flex;justify-content:space-between;align-items:center"><span class="br" style="display:flex;align-items:center;gap:8px"><span class="vglogo" style="width:24px;height:24px"></span>VIBE GRAM</span><i class="ti ti-bell gd" style="font-size:20px"></i></div><div style="margin:10px 0 2px;font-size:15px;font-weight:500">Hello, User</div><div class="tg">Welcome to VIBE GRAM</div><div class="rw" style="justify-content:center"><span class="gd">Connect · Create · Grow</span></div><div class="rw"><i class="ti ti-cpu"></i><div><b>TECHNOLOGIES</b><span>Innovate · Build · Future</span></div></div><div class="rw"><i class="ti ti-briefcase"></i><div><b>RESTORATION OF JOBS AI TOOK</b><span>Rebuild · Create · Empower</span></div></div><div class="rw"><i class="ti ti-school"></i><div><b>LEARNING</b><span>Learn · Upgrade · Grow</span></div></div><div class="rw"><i class="ti ti-currency-bitcoin"></i><div><b>CRYPTO TRADING / EARNINGS</b><span>Trade · Earn · Build</span></div></div><div class="rw"><i class="ti ti-trending-up"></i><div><b>GROW</b><span>Network · Skills · Success</span></div></div>';

function vAdminTerminal(){
return '<div class="at-shell"><div class="at-head">AMAMAI TERMINAL\nVIBE GRAM ADMIN SYSTEM\n--------------------------------\nTERMINAL    : RUNNING\nDASHBOARD   : PENDING INTEGRATION\nVPN         : NOT CONNECTED\nROBOT       : PENDING INTEGRATION\nKYRO-V      : PENDING INTEGRATION\nNOTES       : PENDING INTEGRATION\nSECURITY    : AUTHENTICATION UPGRADE REQUIRED\n--------------------------------</div><div class="at-log" id="at-log"><div class="at-output">Welcome to VIBE GRAM ADMIN TERMINAL.\nType help to view available commands.</div></div><div class="at-inputbar"><label>AMAMAI@VIBEGRAM:~$</label><input id="at-cmd" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Enter command..."></div></div>';
}
function atCommand(){
var input=document.getElementById('at-cmd');
var log=document.getElementById('at-log');
if(!input||!log)return;
var cmd=input.value.trim();
if(!cmd)return;
var line=document.createElement('div');
line.className='at-entry at-prompt';
line.textContent='AMAMAI@VIBEGRAM:~$ '+cmd;
log.appendChild(line);
var out=document.createElement('div');
out.className='at-entry at-output';
var c=cmd.toLowerCase();
if(c==='clear'){
log.innerHTML='';
}else if(c==='help'){
out.textContent='AVAILABLE COMMANDS\nhelp          - Show available commands\nclear         - Clear terminal screen\nctrl dashboard - Dashboard (integration pending)\nctrl vpn       - VPN (integration pending)\nctrl notes     - Notes (integration pending)\nctrl robot     - Robot (integration pending)\nctrl kyro-v    - Kyro-V (integration pending)\nctrl editors   - Code Editors (integration pending)\nexit           - Session control (pending)';
log.appendChild(out);
}else if(c.indexOf('ctrl ')===0){
out.textContent='MODULE REQUEST: '+cmd+'\nThis module has not yet been connected to the terminal.';
log.appendChild(out);
}else if(c==='exit'){
out.textContent='Session locking will be enabled with secure authentication.';
log.appendChild(out);
}else{
out.textContent='Command not recognised: '+cmd+'\nType help to view available commands.';
log.appendChild(out);
}
input.value='';
log.scrollTop=log.scrollHeight;
}

function vApp(){
if(S.role==='admin')return vAdminTerminal();
if(S.role==='user')return HOME+NAVU+(S.sheet==='vpn'?vVpn():'');
var o=tabs();
if(S.tab===0)o+='<div class="em ct"><svg class="star" viewBox="0 0 24 24" width="110" height="110" aria-hidden="true"><polygon points="12,1.5 15,8.6 22.5,9.2 16.8,14.1 18.6,21.5 12,17.6 5.4,21.5 7.2,14.1 1.5,9.2 9,8.6" fill="#D4A62A"/></svg><div class="ky">KYRO-V</div></div><div class="nv" style="justify-content:center"><button class="pl" data-a="plus" aria-label="Open">+</button></div>';
if(S.tab===1)o+=HOME+NAVA+(S.sheet==='notes'?vNotes():'');
if(S.tab===2)o+=vVpnBody()+'<div class="nv" style="justify-content:center"><button class="pl" data-a="plus" aria-label="Open">+</button></div>';
return o}
function vpnRows(){var on=S.vpn.st==='on',d=function(a,b){return on?b:a};
return [['Protocol','WireGuard · UDP 51820'],['Cipher','ChaCha20-Poly1305'],['Endpoint',d('—','vpn-node-01:51820')],['Virtual IP',d('—','10.8.0.2/24')],['DNS',d('—','10.8.0.1')],['MTU','1420'],['Handshake',d('—','OK')],['Latency','<b id="lat">'+d('—','24 ms')+'</b>'],['Down / Up','<b id="thr">'+d('—','0.0 / 0.0 Mbps')+'</b>'],['Uptime','<b id="upt">'+d('00:00:00','00:00:00')+'</b>']].map(function(r){return '<div class="kv"><span>'+r[0]+'</span>'+(r[1].indexOf('<b')===0?r[1]:'<b>'+r[1]+'</b>')+'</div>'}).join('')}
function vVpn(){var st=S.vpn.st,lab=st==='on'?'CONNECTED':st==='busy'?'HANDSHAKING…':'DISCONNECTED';
return '<div class="sh"><div class="hd"><span>VPN</span><i class="ti ti-x" data-a="close" aria-label="Close"></i></div><div class="pw'+(st==='on'?' on':'')+'" data-a="power" aria-label="Power"><i class="ti ti-power"></i></div><div class="ct mono gd" style="margin-bottom:8px" id="vst">'+lab+'</div><div class="mono">'+vpnRows()+'</div></div>'}
function vVpnBody(){var st=S.vpn.st,lab=st==='on'?'CONNECTED':st==='busy'?'HANDSHAKING…':'DISCONNECTED';
return '<div class="hd" style="display:flex;justify-content:space-between;align-items:center;font-weight:500;font-size:15px"><span>VPN</span></div><div class="pw'+(st==='on'?' on':'')+'" data-a="power" aria-label="Power"><i class="ti ti-power"></i></div><div class="ct mono gd" style="margin-bottom:6px" id="vst">'+lab+'</div><div class="mono">'+vpnRows()+'</div>'}
function vNotes(){var o='<div class="sh"><div class="hd"><span>'+(S.cur===null?'Notes':'Project')+'</span><i class="ti ti-x" data-a="close" aria-label="Close"></i></div>';
if(S.cur===null){
o+='<input data-f="q" placeholder="Search projects" value="'+esc(S.q)+'"><div class="row"><input data-f="pname" placeholder="Project name" value="'+esc(S.pname)+'" style="margin-bottom:6px"><div class="sm" data-a="newp" style="margin-bottom:6px;align-self:center">New</div></div>'+E(S.err)+'<div id="plist">'+vList()+'</div>'}
else{var p=S.projects[S.cur];
o+='<div class="sm" data-a="backp" style="margin-bottom:8px">Back to projects</div><div style="font-weight:500;margin-bottom:6px">'+esc(p.name)+'</div><textarea data-f="ntext" rows="3" placeholder="Write a note">'+esc(S.ntext)+'</textarea>'+E(S.err)+'<div class="row"><div class="sm" data-a="addtext" style="flex:1">Add text</div><div class="sm" data-a="addimg" style="flex:1">Add image</div><div class="sm" data-a="addzip" style="flex:1">Add ZIP</div></div><div class="sm" data-a="dlzip" style="margin-top:6px">Download project as ZIP</div>'+p.items.map(function(it,i){return '<div class="it f"><div class="c">'+(it.k==='text'?esc(it.v):it.k==='img'?esc(it.n)+'<img src="'+it.v+'" alt="">':'<i class="ti ti-file-zip gd"></i> '+esc(it.n))+'</div><i class="ti ti-download dl" data-a="dl" data-i="'+i+'" aria-label="Download"></i></div>'}).join('')}
return o+'</div>'}
function vList(){var q=S.q.toLowerCase(),l=S.projects.map(function(p,i){return{p:p,i:i}}).filter(function(x){return x.p.name.toLowerCase().indexOf(q)>-1});
if(!S.projects.length)return '<div class="tg ct" style="margin-top:14px">No projects yet.</div>';
if(!l.length)return '<div class="tg ct" style="margin-top:14px">No projects match your search.</div>';
return l.map(function(x){return '<div class="it" data-a="openp" data-i="'+x.i+'" style="cursor:pointer"><b style="font-weight:500">'+esc(x.p.name)+'</b><div class="tg">'+x.p.items.length+' items</div></div>'}).join('')}
function render(){var ph=document.getElementById('ph');
ph.innerHTML=S.scr==='sign'?vSign():S.scr==='name'?vName():vApp();
document.getElementById('who').textContent=S.scr==='app'?(S.role==='admin'?'Admin account':'User account'):'Signed out'}
function pick(acc,cb){var i=document.createElement('input');i.type='file';i.accept=acc;i.onchange=function(){if(i.files&&i.files[0])cb(i.files[0])};i.click()}
function tick(){if(S.vpn.st!=='on')return;var s=Math.floor((Date.now()-S.vpn.t0)/1000),f=function(n){return(n<10?'0':'')+n};
var u=document.getElementById('upt');if(u)u.textContent=f(Math.floor(s/3600))+':'+f(Math.floor(s/60)%60)+':'+f(s%60);
var l=document.getElementById('lat');if(l)l.textContent=(18+Math.floor(Math.random()*16))+' ms';
var t=document.getElementById('thr');if(t)t.textContent=(20+Math.random()*60).toFixed(1)+' / '+(5+Math.random()*25).toFixed(1)+' Mbps'}
function act(a,el){
if(a==='google'){S.gs=1;S.err='';render()}
else if(a==='gcont'){var m=S.gEmail.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){bad('Enter a valid email address.');return}S.role=m===ADMIN?'admin':'user';S.err='';S.scr='name';snd('ok');ev('Sign-in ('+S.role+')');render()}
else if(a==='pic'){pick('image/*',function(f){S.avatar=URL.createObjectURL(f);snd('ok');render()})}
else if(a==='ncont'){if(!S.uname.trim()){bad('Enter a username.');return}S.err='';S.scr='app';snd('ok');S.tab=S.role==='admin'?0:1;var sg=kget('vg.signups',[]);sg.push(Date.now());kset('vg.signups',sg);ev('Sign-up completed ('+S.role+')');render()}
else if(a==='tab'){S.tab=+el.getAttribute('data-i');S.sheet=null;S.err='';render()}
else if(a==='plus'){if(S.role==='admin'&&S.tab===0){wbOpen();return}if(S.role==='admin'&&S.tab===2){rbOpen();return}S.err='';S.sheet=S.role==='user'?'vpn':S.tab===1?'notes':S.tab===2?'vpn':null;render()}
else if(a==='close'){S.sheet=null;S.cur=null;S.err='';render()}
else if(a==='power'){
if(S.vpn.st==='on'){snd('off');ev('VPN switched off');S.vpn.st='off';clearInterval(T);T=null;render()}
else if(S.vpn.st==='off'){S.vpn.st='busy';render();setTimeout(function(){snd('on');ev('VPN switched on');S.vpn.st='on';S.vpn.t0=Date.now();if(T)clearInterval(T);T=setInterval(tick,1000);render();tick()},1500)}}
else if(a==='newp'){if(!S.pname.trim()){bad('Enter a project name.');return}snd('ok');S.projects.push({name:S.pname.trim(),items:[]});S.cur=S.projects.length-1;S.pname='';S.err='';render()}
else if(a==='openp'){S.cur=+el.getAttribute('data-i');S.err='';render()}
else if(a==='backp'){S.cur=null;S.err='';render()}
else if(a==='addtext'){if(!S.ntext.trim()){bad('Write a note first.');return}snd('ok');S.projects[S.cur].items.push({k:'text',v:S.ntext.trim()});S.ntext='';S.err='';render()}
else if(a==='addimg'){pick('image/*',function(f){S.projects[S.cur].items.push({k:'img',n:f.name,v:URL.createObjectURL(f),f:f});snd('ok');render()})}
else if(a==='addzip'){pick('.zip,application/zip',function(f){S.projects[S.cur].items.push({k:'zip',n:f.name,f:f});snd('ok');render()})}
else if(a==='dl'){var it=S.projects[S.cur].items[+el.getAttribute('data-i')],ix=+el.getAttribute('data-i');snd('dl');
if(it.k==='text')save(new Blob([it.v],{type:'text/plain'}),'note-'+(ix+1)+'.txt');else save(it.f,it.n)}
else if(a==='dlzip'){var p=S.projects[S.cur];if(!p.items.length){bad('Add something to this project first.');return}
var te=new TextEncoder();Promise.all(p.items.map(function(it,i){
if(it.k==='text')return Promise.resolve({name:'note-'+(i+1)+'.txt',data:te.encode(it.v)});
return it.f.arrayBuffer().then(function(b){return{name:(i+1)+'-'+it.n,data:new Uint8Array(b)}})})).then(function(en){
snd('dl');save(makeZip(en),(p.name.replace(/[^\w\- ]+/g,'').trim()||'project')+'.zip')})}}
document.getElementById('ph').onkeydown=function(e){if(e.target.id==='at-cmd'&&e.key==='Enter'){e.preventDefault();atCommand()}};
document.getElementById('ph').onclick=function(e){var t=e.target.closest('[data-a]');if(t)act(t.getAttribute('data-a'),t)};
document.getElementById('ph').oninput=function(e){var f=e.target.getAttribute('data-f');if(!f)return;S[f]=e.target.value;if(f==='q'){var l=document.getElementById('plist');if(l)l.innerHTML=vList()}};
document.getElementById('rs').onclick=function(){init();wbReset();rbReset();render()};

var T0=Date.now(),ERRS=0;
window.addEventListener('error',function(){ERRS++});
window.addEventListener('unhandledrejection',function(){ERRS++});
var KVS={};
function kget(k,d){try{var s=localStorage.getItem(k);if(s!==null)return JSON.parse(s)}catch(e){}return k in KVS?KVS[k]:d}
function kset(k,v){KVS[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function kdel(k){delete KVS[k];try{localStorage.removeItem(k)}catch(e){}}
var LOG=kget('vg.log',[]);
function ev(m){LOG.push({t:Date.now(),m:m});if(LOG.length>100)LOG.shift();kset('vg.log',LOG)}
function hms(ts){var d=new Date(ts),f=function(n){return(n<10?'0':'')+n};return f(d.getHours())+':'+f(d.getMinutes())+':'+f(d.getSeconds())}
function fmt(x){return x<1?x.toFixed(2):x.toFixed(1)}
function ic(n,sz,w){var P={
lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
shieldok:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
hash:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
key:'<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5L20 3M16 7l3 3"/>',
wall:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
laptop:'<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 20h20"/>',
home:'<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
term:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
cloud:'<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5 4 4 0 0 1 17 18z"/><path d="M9 13h.01M12 13h.01M15 13h.01"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
log:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
users:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6"/>',
alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
back:'<path d="M19 12H5M11 6l-6 6 6 6"/>'}[n];
return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="'+(w||1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P+'</svg>'}
var PY=(function(){
var LIM=200000,KW={'if':1,'elif':1,'else':1,'while':1,'for':1,'in':1,'def':1,'return':1,'break':1,'continue':1,'pass':1,'and':1,'or':1,'not':1,'import':1,'from':1,'is':1,'True':1,'False':1,'None':1};
function PE(n,m,h){return {py:1,line:n,msg:m,hint:h||''}}
function F(v){this.v=v}
function U(x){return x instanceof F?x.v:x}
function lev(a,b){var d=[],i,j;for(i=0;i<=a.length;i++)d[i]=[i];for(j=1;j<=b.length;j++)d[0][j]=j;for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));return d[a.length][b.length]}
function near(w,list){var b=null,bd=3;list.forEach(function(x){var q=lev(w,x);if(q<bd&&q<=Math.max(1,Math.floor(x.length/3))){bd=q;b=x}});return b}
function typ(x){if(x===null)return 'None';if(typeof x==='boolean')return 'bool';if(typeof x==='number')return 'int';if(x instanceof F)return 'float';if(typeof x==='string')return 'text';if(Array.isArray(x))return x.t?'tuple':'list';if(x instanceof Map)return 'dict';if(x&&x.fn)return 'function';return 'value'}
function fnum(x){var v=x.v;return Math.floor(v)===v&&Math.abs(v)<1e16?v+'.0':String(v)}
function str(x){if(typeof x==='string')return x;return rep(x)}
function rep(x){var a;
if(x===null)return 'None';if(x===true)return 'True';if(x===false)return 'False';
if(x instanceof F)return fnum(x);if(typeof x==='number')return String(x);
if(typeof x==='string')return "'"+x.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,'\\n')+"'";
if(Array.isArray(x)){a=x.map(rep).join(', ');return x.t?'('+a+(x.length===1?',':'')+')':'['+a+']'}
if(x instanceof Map){a=[];x.forEach(function(v,k){a.push(rep(k)+': '+rep(v))});return '{'+a.join(', ')+'}'}
if(x&&x.fn)return '<function '+x.name+'>';return String(x)}
function lex(src){
var out=[],L=String(src).replace(/\r/g,'').split('\n'),i,s,ind,t,j,c,m,q,v,n,two,ops2=['**=','//=','**','//','==','!=','<=','>=','+=','-=','*=','/=','%='];
for(i=0;i<L.length;i++){
s=L[i].replace(/\t/g,'    ');if(!s.trim()||/^\s*#/.test(s))continue;
n=i+1;ind=s.length-s.replace(/^ +/,'').length;t=[];j=ind;
while(j<s.length){c=s.charAt(j);
if(c===' '){j++;continue}
if(c==='#')break;
if(c==='"'||c==="'"){q=c;v='';j++;
while(j<s.length&&s.charAt(j)!==q){if(s.charAt(j)==='\\'&&j+1<s.length){j++;c=s.charAt(j);v+=c==='n'?'\n':c==='t'?'\t':c}else v+=s.charAt(j);j++}
if(j>=s.length)throw PE(n,'A quote is not closed.','Add the closing '+q+' at the end of the text.');
j++;t.push({k:'s',v:v});continue}
if((m=/^\d+(\.\d+)?/.exec(s.slice(j)))){t.push({k:'n',v:Number(m[0]),f:!!m[1]});j+=m[0].length;continue}
if((m=/^[A-Za-z_]\w*/.exec(s.slice(j)))){t.push({k:KW[m[0]]?'k':'i',v:m[0]});j+=m[0].length;continue}
two=null;for(q=0;q<ops2.length;q++)if(s.substr(j,ops2[q].length)===ops2[q]){two=ops2[q];break}
if(two){t.push({k:'o',v:two});j+=two.length;continue}
if('+-*/%<>=()[]{},:.'.indexOf(c)>-1){t.push({k:'o',v:c});j++;continue}
throw PE(n,'I do not know this symbol: '+c,'Remove it, or put it inside quotes if it is text.')}
if(t.length)out.push({n:n,ind:ind,t:t})}
return out}
function parse(lines){
var p=0;
function block(ind){var o=[];while(p<lines.length&&lines[p].ind===ind)o.push(stmt());
if(p<lines.length&&lines[p].ind>ind)throw PE(lines[p].n,'This line is indented too far.','Remove the extra spaces at the start of the line.');return o}
function body(n,ind){if(p>=lines.length||lines[p].ind<=ind)throw PE(n,'Nothing is inside this block.','Add an indented line under it, or write pass.');return block(lines[p].ind)}
function P(t,n){var i=0;
function pk(){return t[i]}
function isO(v){var x=t[i];return x&&x.k==='o'&&x.v===v}
function isK(v){var x=t[i];return x&&x.k==='k'&&x.v===v}
function ex(v){if(!isO(v))throw PE(n,"I expected '"+v+"' here.",v===')'||v===']'||v==='}'?'Check that every bracket is closed.':'');i++}
function tuple(first){var a=[first];while(isO(',')){i++;if(!pk()||pk().k==='o'&&(pk().v===')'||pk().v==='='||pk().v===':'))break;a.push(test())}return a}
function exprlist(){var f=test(),a;if(isO(',')){a=tuple(f);return {t:'tuple',items:a,n:n}}return f}
function test(){var a=orx(),b,c;if(isK('if')){i++;b=orx();if(!isK('else'))throw PE(n,"I expected 'else' here.");i++;c=test();return {t:'ife',c:b,a:a,b:c}}return a}
function orx(){var a=andx();while(isK('or')){i++;a={t:'or',a:a,b:andx()}}return a}
function andx(){var a=notx();while(isK('and')){i++;a={t:'and',a:a,b:notx()}}return a}
function notx(){if(isK('not')){i++;return {t:'not',a:notx()}}return cmp()}
function cmp(){var a=add(),o;
for(;;){var x=pk();o=null;
if(x&&x.k==='o'&&'== != < > <= >='.split(' ').indexOf(x.v)>-1){o=x.v;i++}
else if(isK('in')){o='in';i++}
else if(isK('not')&&t[i+1]&&t[i+1].k==='k'&&t[i+1].v==='in'){o='not in';i+=2}
else if(isK('is')){i++;if(isK('not')){i++;o='is not'}else o='is'}
if(!o)return a;a={t:'cmp',o:o,a:a,b:add(),n:n}}}
function add(){var a=mul(),x;while((x=pk())&&x.k==='o'&&(x.v==='+'||x.v==='-')){i++;a={t:'bin',o:x.v,a:a,b:mul(),n:n}}return a}
function mul(){var a=un(),x;while((x=pk())&&x.k==='o'&&(x.v==='*'||x.v==='/'||x.v==='//'||x.v==='%')){i++;a={t:'bin',o:x.v,a:a,b:un(),n:n}}return a}
function un(){if(isO('-')){i++;return {t:'neg',a:un(),n:n}}if(isO('+')){i++;return un()}return pw()}
function pw(){var a=post();if(isO('**')){i++;return {t:'bin',o:'**',a:a,b:un(),n:n}}return a}
function post(){var a=atom(),args,k,nm;
for(;;){
if(isO('(')){i++;args=[];k={};
while(!isO(')')){if(!pk())throw PE(n,"A '(' is not closed.",'Add a ) at the end.');
if(pk().k==='i'&&t[i+1]&&t[i+1].k==='o'&&t[i+1].v==='='){nm=pk().v;i+=2;k[nm]=test()}else args.push(test());
if(isO(','))i++;else break}
ex(')');a={t:'call',f:a,args:args,kw:k,n:n}}
else if(isO('[')){i++;var lo=null,hi=null,sl=false;
if(!isO(':'))lo=test();
if(isO(':')){sl=true;i++;if(!isO(']'))hi=test()}
ex(']');a=sl?{t:'slice',o:a,lo:lo,hi:hi,n:n}:{t:'idx',o:a,i:lo,n:n}}
else if(isO('.')){i++;if(!pk()||pk().k!=='i')throw PE(n,'A name must follow the dot.');a={t:'attr',o:a,name:pk().v,n:n};i++}
else return a}}
function atom(){var x=pk(),a,items;
if(!x)throw PE(n,'This line ends too early.','Something is missing after the last symbol.');
i++;
if(x.k==='n')return {t:'num',v:x.v,f:x.f};
if(x.k==='s'){var v=x.v;while(pk()&&pk().k==='s'){v+=pk().v;i++}return {t:'str',v:v}}
if(x.k==='i')return {t:'name',v:x.v,n:n};
if(x.k==='k'){if(x.v==='True')return {t:'lit',v:true};if(x.v==='False')return {t:'lit',v:false};if(x.v==='None')return {t:'lit',v:null};throw PE(n,"'"+x.v+"' cannot be used here.")}
if(x.v==='('){if(isO(')')){i++;a=[];a.t=1;return {t:'lit',v:a,tup:1}}
a=test();if(isO(',')){items=tuple(a);ex(')');return {t:'tuple',items:items,n:n}}ex(')');return a}
if(x.v==='['){items=[];while(!isO(']')){if(!pk())throw PE(n,"A '[' is not closed.",'Add a ] at the end.');items.push(test());if(isO(','))i++;else break}ex(']');return {t:'list',items:items}}
if(x.v==='{'){items=[];while(!isO('}')){if(!pk())throw PE(n,"A '{' is not closed.",'Add a } at the end.');var kk=test();ex(':');items.push([kk,test()]);if(isO(','))i++;else break}ex('}');return {t:'dict',items:items}}
throw PE(n,"I did not expect '"+x.v+"' here.")}
return {test:test,exprlist:exprlist,isO:isO,isK:isK,ex:ex,pk:pk,pos:function(){return i},done:function(){return i>=t.length},next:function(){return t[i++]}}}
function simple(t,n,ind){var q=P(t,n),f=q.pk(),a,o,rhs;
if(!f)return null;
if(f.k==='k'){
if(f.v==='pass'){q.next();return {s:'pass',n:n}}
if(f.v==='break'){q.next();return {s:'break',n:n}}
if(f.v==='continue'){q.next();return {s:'continue',n:n}}
if(f.v==='return'){q.next();return {s:'return',n:n,e:q.done()?null:q.exprlist()}}
if(f.v==='import'||f.v==='from')return {s:'pass',n:n}}
a=q.exprlist();
if(!q.done()){var x=q.pk();
if(x.k==='o'&&x.v==='='){q.next();rhs=q.exprlist();if(!q.done())throw PE(n,'I could not read the end of this line.');
if(['name','idx','tuple'].indexOf(a.t)<0)throw PE(n,'You can only put a value into a name, like  x = 5','Check the left side of the = sign.');
return {s:'set',n:n,a:a,e:rhs}}
if(x.k==='o'&&/^(\+|-|\*|\/|\/\/|%)=$/.test(x.v)){q.next();o=x.v.slice(0,-1);rhs=q.exprlist();return {s:'aug',n:n,a:a,o:o,e:rhs}}
throw PE(n,'I could not read this part: '+(x.v!==undefined?x.v:'')+'.','Check for a missing symbol, like , or ) or :')}
return {s:'expr',n:n,e:a}}
function header(ln,kw){var q=P(ln.t,ln.n),r;q.next();return q}
function stmt(){
var ln=lines[p],t=ln.t,n=ln.n,f=t[0],q,c,b,ind=ln.ind,e,k;p++;
function tail(q){if(!q.isO(':'))throw PE(n,"Add a ':' at the end of this line.",'Lines like if, while, for and def end with a colon.');q.next();
if(!q.done()){var rest=t.slice(q.pos()),s=simple(rest,n,ind);return [s]}return body(n,ind)}
if(f.k==='k'&&f.v==='if'){q=P(t,n);q.next();c=q.test();b=tail(q);var chain=[[c,b]],els=null;
while(p<lines.length&&lines[p].ind===ind&&lines[p].t[0].k==='k'&&(lines[p].t[0].v==='elif'||lines[p].t[0].v==='else')){
var l2=lines[p];p++;var q2=P(l2.t,l2.n);q2.next();
if(l2.t[0].v==='elif'){var c2=q2.test();var b2;if(!q2.isO(':'))throw PE(l2.n,"Add a ':' at the end of this line.");q2.next();b2=q2.done()?body(l2.n,ind):[simple(l2.t.slice(q2.pos()),l2.n,ind)];chain.push([c2,b2])}
else{if(!q2.isO(':'))throw PE(l2.n,"Add a ':' after else.");q2.next();els=q2.done()?body(l2.n,ind):[simple(l2.t.slice(q2.pos()),l2.n,ind)];break}}
return {s:'if',n:n,chain:chain,els:els}}
if(f.k==='k'&&(f.v==='elif'||f.v==='else'))throw PE(n,"'"+f.v+"' has no 'if' above it.",'Put it right under an if block, at the same indentation.');
if(f.k==='k'&&f.v==='while'){q=P(t,n);q.next();c=q.test();return {s:'while',n:n,c:c,b:tail(q)}}
if(f.k==='k'&&f.v==='for'){q=P(t,n);q.next();var tg=q.pk();if(!tg||tg.k!=='i')throw PE(n,'A name must follow for.','Example:  for i in range(3):');
var names=[tg.v];q.next();while(q.isO(',')){q.next();names.push(q.pk().v);q.next()}
if(!q.isK('in'))throw PE(n,"I expected 'in' here.",'Example:  for i in range(3):');q.next();e=q.exprlist();return {s:'for',n:n,names:names,e:e,b:tail(q)}}
if(f.k==='k'&&f.v==='def'){q=P(t,n);q.next();var nm=q.pk();if(!nm||nm.k!=='i')throw PE(n,'A name must follow def.','Example:  def hello():');q.next();q.ex('(');var ps=[];
while(!q.isO(')')){var a=q.pk();if(!a||a.k!=='i')throw PE(n,'I expected a name inside the brackets.');ps.push(a.v);q.next();if(q.isO(','))q.next();else break}
q.ex(')');return {s:'def',n:n,name:nm.v,ps:ps,b:tail(q)}}
return simple(t,n,ind)}
if(lines.length&&lines[0].ind>0)throw PE(lines[0].n,'This line is indented too far.','Remove the spaces at the start of the line.');
var out=block(0);if(p<lines.length)throw PE(lines[p].n,'This line is indented too far.','Remove the extra spaces at the start of the line.');return out}
function BR(){}function CN(){}function RT(v){this.v=v}
function run(src,o){
o=o||{};var t0=(typeof performance!=='undefined'?performance.now():Date.now()),buf='',steps=0,depth=0,trace=o.trace?[]:null,G={v:new Map(),p:null},res,ast;
var BI={};
function arg(a,n,f){if(a.length<n)throw PE(cur,f+' needs '+n+' value'+(n===1?'':'s')+'.')}
BI.print=function(a,k){var sep=k&&k.sep!==undefined?str(k.sep):' ',end=k&&k.end!==undefined?str(k.end):'\n';buf+=a.map(str).join(sep)+end;if(buf.length>200000)throw PE(cur,'Too much output.','Print less text.');return null};
BI.len=function(a){arg(a,1,'len');var x=a[0];if(typeof x==='string'||Array.isArray(x))return x.length;if(x instanceof Map)return x.size;throw PE(cur,'len() cannot count a '+typ(x)+'.')};
BI.range=function(a){var s=0,e,st=1,r=[],i;a=a.map(U);if(a.length===1)e=a[0];else{s=a[0];e=a[1];if(a.length>2)st=a[2]}if(!st)throw PE(cur,'range() step cannot be 0.');if(Math.abs((e-s)/st)>1e6)throw PE(cur,'That range is too big.');for(i=s;st>0?i<e:i>e;i+=st)r.push(i);return r};
BI.int=function(a){var x=a[0];if(typeof x==='string'){if(!/^\s*-?\d+\s*$/.test(x))throw PE(cur,"int() cannot turn '"+x+"' into a whole number.",'Use text like "12".');return parseInt(x,10)}return Math.trunc(U(x))};
BI.float=function(a){var x=a[0];if(typeof x==='string'){if(isNaN(Number(x))||!x.trim())throw PE(cur,"float() cannot turn '"+x+"' into a number.");return new F(Number(x))}return new F(Number(U(x)))};
BI.str=function(a){return a.length?str(a[0]):''};
BI.bool=function(a){return truthy(a[0])};
BI.abs=function(a){var x=a[0];return x instanceof F?new F(Math.abs(x.v)):Math.abs(x)};
BI.round=function(a){var x=U(a[0]),d=a.length>1?U(a[1]):0,m=Math.pow(10,d),r=Math.round(x*m)/m;return d?new F(r):r};
BI.min=function(a){var l=a.length===1?a[0]:a;return l.reduce(function(x,y){return U(y)<U(x)?y:x})};
BI.max=function(a){var l=a.length===1?a[0]:a;return l.reduce(function(x,y){return U(y)>U(x)?y:x})};
BI.sum=function(a){var r=0,f=false;a[0].forEach(function(x){if(x instanceof F)f=true;r+=U(x)});return f?new F(r):r};
BI.sorted=function(a){return a[0].slice().sort(function(x,y){x=U(x);y=U(y);return x<y?-1:x>y?1:0})};
BI.list=function(a){return a.length?(typeof a[0]==='string'?a[0].split(''):a[0].slice()):[]};
BI.ord=function(a){return a[0].charCodeAt(0)};BI.chr=function(a){return String.fromCharCode(a[0])};
BI.enumerate=function(a){return a[0].map(function(x,i){var r=[i,x];r.t=1;return r})};
BI.input=function(){throw PE(cur,'input() is not available here.','Put the value in the code instead.')};
var cur=0;
function truthy(x){x=U(x);return !(x===null||x===false||x===0||x===''||(Array.isArray(x)&&!x.length)||(x instanceof Map&&!x.size))}
function look(name,env){var e=env;while(e){if(e.v.has(name))return e.v.get(name);e=e.p}if(BI[name])return {bi:name};
var all=[],q=env;while(q){q.v.forEach(function(v,k){all.push(k)});q=q.p}all=all.concat(Object.keys(BI));var m=near(name,all);
throw PE(cur,"'"+name+"' is not defined.",m?"Did you mean '"+m+"'?":'Create it first, like  '+name+' = 0')}
function eq(a,b){a=U(a);b=U(b);if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(!eq(a[i],b[i]))return false;return true}return a===b}
function num(x){x=U(x);return typeof x==='number'||typeof x==='boolean'}
function bad(o,a,b){var m={'+':'add','-':'subtract','*':'multiply','/':'divide','//':'divide','%':'divide','**':'raise'}[o];
return PE(cur,"I cannot "+m+" "+typ(a)+" and "+typ(b)+".",(o==='+'&&(typeof a==='string'||typeof b==='string'))?'Use str(...) to turn a number into text first.':'Check that both sides are the same kind of value.')}
function bin(o,a,b){var fl=(a instanceof F)||(b instanceof F),x,y,r;
if(o==='+'){if(typeof a==='string'&&typeof b==='string')return a+b;if(Array.isArray(a)&&Array.isArray(b)){r=a.concat(b);return r}}
if(o==='*'){if(typeof a==='string'&&typeof b==='number')return a.repeat(Math.max(0,b));if(typeof b==='string'&&typeof a==='number')return b.repeat(Math.max(0,a));if(Array.isArray(a)&&typeof b==='number'){r=[];for(var i=0;i<b;i++)r=r.concat(a);return r}}
if(!num(a)||!num(b))throw bad(o,a,b);x=U(a);y=U(b);
if((o==='/'||o==='//'||o==='%')&&y===0)throw PE(cur,'You cannot divide by zero.','Check the number you divide by.');
if(o==='+')r=x+y;else if(o==='-')r=x-y;else if(o==='*')r=x*y;else if(o==='/'){return new F(x/y)}
else if(o==='//')r=Math.floor(x/y);else if(o==='%')r=((x%y)+y)%y;else r=Math.pow(x,y);
return fl||(o==='**'&&y<0)?new F(r):r}
function cmpv(o,a,b){
if(o==='==')return eq(a,b);if(o==='!=')return !eq(a,b);if(o==='is')return U(a)===U(b);if(o==='is not')return U(a)!==U(b);
if(o==='in'||o==='not in'){var r;if(typeof b==='string')r=typeof a==='string'&&b.indexOf(a)>-1;else if(Array.isArray(b))r=b.some(function(x){return eq(x,a)});else if(b instanceof Map)r=b.has(a);else throw PE(cur,"'in' needs text, a list or a dict on the right.");return o==='in'?r:!r}
var x=U(a),y=U(b);if(!((num(a)&&num(b))||(typeof x==='string'&&typeof y==='string')))throw PE(cur,'I cannot compare '+typ(a)+' with '+typ(b)+'.','Compare two numbers or two texts.');
return o==='<'?x<y:o==='>'?x>y:o==='<='?x<=y:x>=y}
function ev(e,env){var a,b,i;
switch(e.t){
case 'num':return e.f?new F(e.v):e.v;
case 'str':case 'lit':return e.v;
case 'name':cur=e.n;return look(e.v,env);
case 'list':return e.items.map(function(x){return ev(x,env)});
case 'tuple':a=e.items.map(function(x){return ev(x,env)});a.t=1;return a;
case 'dict':a=new Map();e.items.forEach(function(p){a.set(ev(p[0],env),ev(p[1],env))});return a;
case 'neg':a=ev(e.a,env);cur=e.n;if(!num(a))throw PE(cur,'I cannot put a minus before a '+typ(a)+'.');return a instanceof F?new F(-a.v):-U(a);
case 'bin':a=ev(e.a,env);b=ev(e.b,env);cur=e.n;return bin(e.o,a,b);
case 'cmp':a=ev(e.a,env);b=ev(e.b,env);cur=e.n;return cmpv(e.o,a,b);
case 'and':a=ev(e.a,env);return truthy(a)?ev(e.b,env):a;
case 'or':a=ev(e.a,env);return truthy(a)?a:ev(e.b,env);
case 'not':return !truthy(ev(e.a,env));
case 'ife':return truthy(ev(e.c,env))?ev(e.a,env):ev(e.b,env);
case 'idx':a=ev(e.o,env);b=ev(e.i,env);cur=e.n;
if(a instanceof Map){if(!a.has(b))throw PE(cur,'The key '+rep(b)+' is not in the dict.','Use  dict.get(key)  if it may be missing.');return a.get(b)}
if(typeof a==='string'||Array.isArray(a)){b=U(b);if(typeof b!=='number')throw PE(cur,'An index must be a whole number.');if(b<0)b+=a.length;if(b<0||b>=a.length)throw PE(cur,'The index '+U(ev(e.i,env))+' is outside the '+(typeof a==='string'?'text':'list')+' (it has '+a.length+' item'+(a.length===1?'':'s')+').','Indexes start at 0. The last one is '+(a.length-1)+'.');return a[b]}
throw PE(cur,'I cannot use [ ] on a '+typ(a)+'.');
case 'slice':a=ev(e.o,env);cur=e.n;if(typeof a!=='string'&&!Array.isArray(a))throw PE(cur,'I cannot slice a '+typ(a)+'.');
return a.slice(e.lo?U(ev(e.lo,env)):0,e.hi?U(ev(e.hi,env)):undefined);
case 'attr':throw PE(e.n,'Use () after '+e.name+' to call it.','Example:  items.'+e.name+'()');
case 'call':return call(e,env)}
throw PE(cur,'I cannot use this.')}
function method(o,name,args,n){
var s=typeof o==='string',l=Array.isArray(o),d=o instanceof Map,a=args.map(function(x){return x});
cur=n;
if(l){if(name==='append'){o.push(a[0]);return null}
if(name==='pop'){if(!o.length)throw PE(n,'pop from an empty list.');return a.length?o.splice(U(a[0]),1)[0]:o.pop()}
if(name==='extend'){a[0].forEach(function(x){o.push(x)});return null}
if(name==='sort'){o.sort(function(x,y){x=U(x);y=U(y);return x<y?-1:x>y?1:0});return null}
if(name==='reverse'){o.reverse();return null}
if(name==='insert'){o.splice(U(a[0]),0,a[1]);return null}
if(name==='index'){for(var i=0;i<o.length;i++)if(eq(o[i],a[0]))return i;throw PE(n,rep(a[0])+' is not in the list.')}
if(name==='count'){return o.filter(function(x){return eq(x,a[0])}).length}}
if(s){if(name==='upper')return o.toUpperCase();if(name==='lower')return o.toLowerCase();if(name==='strip')return o.trim();
if(name==='split')return a.length?o.split(a[0]):o.split(/\s+/).filter(function(x){return x});
if(name==='join')return a[0].map(function(x){if(typeof x!=='string')throw PE(n,'join() needs a list of text.','Use str(...) on numbers first.');return x}).join(o);
if(name==='startswith')return o.indexOf(a[0])===0;if(name==='endswith')return a[0]===''||o.slice(-a[0].length)===a[0];
if(name==='replace')return o.split(a[0]).join(a[1]);if(name==='find')return o.indexOf(a[0]);if(name==='count')return o.split(a[0]).length-1;
if(name==='isdigit')return /^\d+$/.test(o);if(name==='isalpha')return /^[A-Za-z]+$/.test(o)}
if(d){if(name==='get')return o.has(a[0])?o.get(a[0]):(a.length>1?a[1]:null);
if(name==='keys')return Array.from(o.keys());if(name==='values')return Array.from(o.values());
if(name==='items')return Array.from(o.entries()).map(function(x){x.t=1;return x})}
var all=l?['append','pop','extend','sort','reverse','insert','index','count']:s?['upper','lower','strip','split','join','startswith','endswith','replace','find','count','isdigit','isalpha']:d?['get','keys','values','items']:[];
var m=near(name,all);
throw PE(n,'A '+typ(o)+' has no '+name+'.',m?"Did you mean '"+m+"'?":'')}
function call(e,env){var f,args,kw={},k,r;
args=e.args.map(function(x){return ev(x,env)});for(k in e.kw)kw[k]=ev(e.kw[k],env);
if(e.f.t==='attr'){var o=ev(e.f.o,env);return method(o,e.f.name,args,e.n)}
f=ev(e.f,env);cur=e.n;
if(f&&f.bi)return BI[f.bi](args,kw);
if(f&&f.fn){if(args.length!==f.ps.length)throw PE(e.n,f.name+' needs '+f.ps.length+' value'+(f.ps.length===1?'':'s')+' but got '+args.length+'.','Check the brackets where you call it.');
if(++depth>150){depth=0;throw PE(e.n,'Functions call each other too many times (recursion).','Add a case that stops it, like  if n == 0: return 1')}
var ne={v:new Map(),p:G};f.ps.forEach(function(p,i){ne.v.set(p,args[i])});
try{exb(f.b,ne)}catch(x){if(x instanceof RT){depth--;return x.v}depth--;throw x}depth--;return null}
throw PE(e.n,'I cannot call a '+typ(f)+'.','Only functions can be called with ( ).')}
function snap(env){var a=[];env.v.forEach(function(v,k){if(!(v&&v.fn))a.push(k+' = '+rep(v))});var s=a.join(', ');return s.length>90?s.slice(0,90)+'…':s}
function assign(t,v,env){var o,i,k;
if(t.t==='name')env.v.set(t.v,v);
else if(t.t==='tuple'){if(!Array.isArray(v)||v.length!==t.items.length)throw PE(cur,'I cannot split this value into '+t.items.length+' parts.');t.items.forEach(function(x,j){assign(x,v[j],env)})}
else{o=ev(t.o,env);k=ev(t.i,env);cur=t.n;if(o instanceof Map)o.set(k,v);else if(Array.isArray(o)&&!o.t){k=U(k);if(k<0)k+=o.length;if(k<0||k>=o.length)throw PE(cur,'The index '+U(ev(t.i,env))+' is outside the list.','Use append() to add an item.');o[k]=v}else throw PE(cur,'I cannot change a '+typ(o)+' this way.')}}
function exb(b,env){for(var i=0;i<b.length;i++)ex1(b[i],env)}
function ex1(s,env){var c,v,i,l;cur=s.n;
if(++steps>LIM)throw PE(s.n,'This program ran for too long (over '+LIM+' steps).','A loop may never end. Check the condition of your while loop.');
if(trace&&trace.length<400)trace.push({n:s.n,o:buf.length,v:snap(G)});
switch(s.s){
case 'pass':return;
case 'break':throw new BR();case 'continue':throw new CN();
case 'return':throw new RT(s.e?ev(s.e,env):null);
case 'expr':ev(s.e,env);return;
case 'set':assign(s.a,ev(s.e,env),env);return;
case 'aug':v=bin(s.o,ev(s.a,env),ev(s.e,env));cur=s.n;assign(s.a,v,env);return;
case 'def':env.v.set(s.name,{fn:1,name:s.name,ps:s.ps,b:s.b});return;
case 'if':for(i=0;i<s.chain.length;i++)if(truthy(ev(s.chain[i][0],env))){exb(s.chain[i][1],env);return}if(s.els)exb(s.els,env);return;
case 'while':while(truthy(ev(s.c,env))){if(++steps>LIM)throw PE(s.n,'This program ran for too long (over '+LIM+' steps).','A loop may never end. Check the condition of your while loop.');
try{exb(s.b,env)}catch(x){if(x instanceof BR)break;if(x instanceof CN)continue;throw x}}return;
case 'for':l=ev(s.e,env);cur=s.n;if(typeof l==='string')l=l.split('');else if(l instanceof Map)l=Array.from(l.keys());else if(!Array.isArray(l))throw PE(s.n,'I cannot loop over a '+typ(l)+'.','Use range(5) or a list.');
for(i=0;i<l.length;i++){if(s.names.length===1)env.v.set(s.names[0],l[i]);else s.names.forEach(function(n,j){env.v.set(n,l[i][j])});
if(++steps>LIM)throw PE(s.n,'This program ran for too long (over '+LIM+' steps).','A loop may never end.');
try{exb(s.b,env)}catch(x){if(x instanceof BR)break;if(x instanceof CN)continue;throw x}}return}}
try{ast=parse(lex(src));exb(ast,G);res={ok:true,err:null}}
catch(e){if(e&&e.py)res={ok:false,err:{line:e.line,msg:e.msg,hint:e.hint}};else if(e instanceof BR||e instanceof CN||e instanceof RT)res={ok:false,err:{line:cur,msg:'break, continue or return is in the wrong place.',hint:''}};else if(e instanceof RangeError)res={ok:false,err:{line:cur,msg:'Functions call each other too many times (recursion).',hint:'Add a case that stops it.'}};else throw e}
var out=buf.split('\n');if(out.length&&out[out.length-1]==='')out.pop();
if(out.length>2000)out=out.slice(0,2000).concat(['… (output cut)']);
res.out=out;res.steps=steps;res.ms=(typeof performance!=='undefined'?performance.now():Date.now())-t0;res.trace=trace;return res}
return {run:run}})();
if(typeof module!=='undefined')module.exports=PY;

/* ---------- KYRO-V TRAINING (slots, Python) ---------- */
var SLOTS=[['Syntax','the rules for writing code','IN V1'],['Lexer','cuts text into tokens','IN V1'],['Parser','builds the structure','IN V1'],['AST','the syntax tree itself','IN V1'],['Semantic Checker','code makes sense?','IN V1'],['Interpreter','does it line by line','IN V1'],['Compiler','code to machine steps','TO BUILD'],['Virtual Machine','small engine for those steps','TO BUILD'],['Runtime','screen, memory, support','IN V1'],['Standard Library','built-in tools, crypto','TO BUILD'],['Variables','named boxes for values','TO BUILD'],['Data Types','numbers, text, true/false','PARTLY'],['Operators','+ - == and similar','TO BUILD'],['Conditions','choose what to do','TO BUILD'],['Loops','repeat something','TO BUILD'],['Functions','reusable pieces','TO BUILD'],['Errors','what happens when it goes wrong','IN V1'],['Modules','Core, Pictures, Crypto, Security','TO BUILD']];
var SECT={0:'READS YOUR CODE',4:'CHECKS AND RUNS IT',10:'INSIDE THE LANGUAGE'};
var SK='kyrov.py.slots.v1',PK='kyrov.py.programs.v1',TK='kyrov.py.tests.v1',AK='kyrov.py.auto.v1',LK='kyrov.py.last';
var WS={id:null,form:false,step:-1,stepSrc:null,stepR:null,res:null,del:null,ver:null,cmp:'',tres:null,base:'',lastOut:''};
var UH=[],UI=-1,wTm=0;
function wid(i){return document.getElementById(i)}
function allSlots(){var a=SLOTS.map(function(s,i){return {id:'s'+(i+1),name:s[0],sub:s[1],tag:s[2]}});kget(SK,[]).forEach(function(x){a.push({id:x.id,name:x.name,sub:'your own slot',tag:'TO BUILD'})});return a}
function slotOf(id){var a=allSlots(),i;for(i=0;i<a.length;i++)if(a[i].id===id)return {s:a[i],i:i};return null}
function defCode(name){return '# Python code for the '+name+'\n# goes here\n'}
function wGet(k,d){return kget(k,d)}
function wLines(){return wid('wcode').value.split('\n')}
function wUpd(cur){var n=wLines().length,h='',i;for(i=1;i<=n;i++)h+='<div'+(i===cur?' class="cur"':'')+'>'+i+'</div>';wid('gut').innerHTML=h;wid('gut').scrollTop=wid('wcode').scrollTop}
function wStat(k,m){var s=wid('wstat');s.className='stat '+k;s.textContent=m}
function uPush(v){if(UI>=0&&UH[UI]===v)return;UH=UH.slice(0,UI+1);UH.push(v);if(UH.length>100)UH.shift();UI=UH.length-1}
function wFlush(){clearTimeout(wTm);uPush(wid('wcode').value)}
function wAuto(){if(!WS.id)return;var a=kget(AK,{});a[WS.id]={code:wid('wcode').value,t:Date.now()};kset(AK,a)}
function wSet(v){wid('wcode').value=v;uPush(v);wUpd();wAuto()}
function wUndo(){wFlush();if(UI>0){UI--;wid('wcode').value=UH[UI];wUpd();wAuto();wStat('info','Undone.')}else wStat('info','Nothing to undo.')}
function wRedo(){wFlush();if(UI<UH.length-1){UI++;wid('wcode').value=UH[UI];wUpd();wAuto();wStat('info','Redone.')}else wStat('info','Nothing to redo.')}
function wListHtml(){
var a=allSlots(),h='',last=kget(LK,null),nb=0,nv=0,np=0;
a.forEach(function(s,i){
if(SECT[i])h+='<div class="sct">'+SECT[i]+'</div>';
if(i===18)h+='<div class="sct">YOUR SLOTS</div>';
h+='<div class="sli'+(s.id===last?' a':'')+'" data-slot="'+s.id+'"><span class="sno">'+(i+1)+'</span><div class="snm"><b>'+esc(s.name)+'</b><span>'+esc(s.sub)+'</span></div><span class="'+(s.tag==='IN V1'?'tg1':s.tag==='PARTLY'?'tg3':'tg2')+'">'+s.tag+'</span></div>';
if(s.tag==='IN V1')nv++;else if(s.tag==='PARTLY')np++;else nb++});
h+=WS.form?'<div class="sadd"><span class="sno">+</span><input id="wnew" placeholder="Name of the new slot" maxlength="30"><button class="ob" id="wnewok">Open</button></div>':'<div class="sadd" data-new="1"><span class="sno">+</span><div class="snm"><b>Open a new slot</b><span>as many as you want</span></div></div>';
h+='<div class="wleg"><i>IN V1</i> = exists in Python &nbsp; TO BUILD = not yet</div>';
wid('wlist').innerHTML=h;
wid('wcnt').innerHTML='<div>'+a.length+' SLOTS</div><div>'+nv+' IN V1</div><div>'+nb+' TO BUILD</div>';
}
function wCirc(){var a=allSlots(),h='';a.forEach(function(s,i){h+='<button'+(s.id===WS.id?' class="a"':'')+' data-c="'+s.id+'" aria-label="'+esc(s.name)+'">'+(i+1)+'</button>'});h+='<button data-c="+" aria-label="New slot">+</button>';wid('wcirc').innerHTML=h;var b=wid('wcirc').querySelector('.a');if(b&&b.scrollIntoView)try{wid('wcirc').scrollLeft=b.offsetLeft-120}catch(e){}}
function wShowList(){WS.id=null;wStop();wid('wlistw').style.display='flex';wid('wslot').style.display='none';wid('wplus').style.display='flex';wid('wtitle').textContent='KYRO-V TRAINING';wid('wsub').textContent='slots · the parts of the language';wListHtml()}
function wOpenSlot(id){
var o=slotOf(id);if(!o)return;wStop();WS.id=id;kset(LK,id);WS.step=-1;WS.res=null;WS.tres=null;WS.del=null;WS.ver=null;WS.cmp='';WS.base=defCode(o.s.name);WS.lastOut='';
wid('wlistw').style.display='none';wid('wslot').style.display='flex';wid('wplus').style.display='none';
wid('wtitle').textContent=o.s.name.toUpperCase();wid('wsub').textContent='slot '+(o.i+1)+' · train with Python';
wid('wcode').value=WS.base;UH=[WS.base];UI=0;wid('wname').value='';wid('wln').value='';wid('wlt').value='';
wStat('info','Press RUN.');wid('wspd').textContent='No data yet';wid('wlast').textContent='Last run: No data yet';
wid('wsb').scrollTop=0;wUpd();wCirc();wList();wTests();wRec();ev('Training slot opened: '+o.s.name)}
function wNewSlot(name){var a=kget(SK,[]),n=allSlots().length+1;name=(name||'').trim()||('Slot '+n);var id='x'+Date.now();a.push({id:id,name:name});kset(SK,a);WS.form=false;wOpenSlot(id)}
function wStop(){}
function wDescribe(t){return t.trim()===''?'(empty)':'runs  '+t.trim()}
function wFail(r,src){var e=r.err,L=src.split('\n');return 'Line '+e.line+': '+e.msg+(L[e.line-1]!==undefined?'\nThat line says: '+L[e.line-1].trim():'')+(e.hint?'\nTry this: '+e.hint:'')}
function wShow(r,src){
if(!r.ok){wStat('err',(r.out.length?r.out.join('\n')+'\n\n':'')+wFail(r,src));snd('err')}
else{wStat('ok',r.out.length?r.out.join('\n'):'(the program printed nothing)');snd('ok')}
wid('wspd').textContent=fmt(r.ms)+' ms · '+r.steps+' steps';
wid('wlast').textContent='Last run: '+hms(Date.now())+' · '+(r.ok?'finished':'stopped by an error')}
function wRun(){WS.step=-1;wUpd();var src=wid('wcode').value;wShow(PY.run(src),src)}
function wStep(){
var src=wid('wcode').value,r,tr,x,L=src.split('\n');
if(WS.step<0||WS.stepSrc!==src){WS.step=0;WS.stepSrc=src;WS.stepR=PY.run(src,{trace:true})}
r=WS.stepR;tr=r.trace||[];
if(WS.step>=tr.length){WS.step=-1;wUpd();wShow(r,src);return}
x=tr[WS.step];
wStat('info','Step '+(WS.step+1)+' of '+tr.length+' · Line '+x.n+': '+wDescribe(L[x.n-1]||'')+'\nValues now: '+(x.v||'(none yet)')+'\nOutput so far: '+(x.o?'yes':'none'));
wUpd(x.n);WS.step++}
function wStopBtn(){var was=WS.step>=0;WS.step=-1;wUpd();if(was)wStat('info','Stopped.')}
function wRec(){var a=kget(AK,{})[WS.id],b=wid('wrec');if(a&&a.code&&a.code!==wid('wcode').value){wid('wrect').textContent='Unsaved work from '+hms(a.t)+' was found.';b.style.display='flex'}else b.style.display='none'}
function wList(){
var o=kget(PK,{}),n=Object.keys(o).sort(),h='';
if(!n.length)h='<div class="tg" style="margin-top:6px">No saved programs yet.</div>';
n.forEach(function(k){
h+='<div class="it2 col"><span class="nm">'+esc(k)+'</span><div class="bt2">';
if(WS.del===k)h+='<span class="tg" style="align-self:center">Delete?</span><button class="ob" data-a2="delyes" data-n="'+esc(k)+'">Yes</button><button class="ob" data-a2="delno" data-n="'+esc(k)+'">No</button>';
else h+='<button class="ob" data-a2="load" data-n="'+esc(k)+'">Load</button><button class="ob" data-a2="copy" data-n="'+esc(k)+'">Copy</button><button class="ob" data-a2="ver" data-n="'+esc(k)+'">Versions</button><button class="ob" data-a2="del" data-n="'+esc(k)+'">Delete</button>';
h+='</div></div>'});
wid('wlst').innerHTML=h;
var v='';
if(WS.ver&&o[WS.ver]){var p=o[WS.ver],vs=(p.versions||[]).slice().reverse();
v='<div class="vb"><b>Versions of '+esc(WS.ver)+'</b><div class="vr"><span>Current · '+new Date(p.saved).toLocaleString()+'</span><button class="ob" data-a2="vload" data-i="-1">Load</button><button class="ob" data-a2="vcmp" data-i="-1">Compare</button></div>';
vs.forEach(function(x,i){var ix=vs.length-1-i;v+='<div class="vr"><span>Version '+(ix+1)+' · '+new Date(x.t).toLocaleString()+'</span><button class="ob" data-a2="vload" data-i="'+ix+'">Load</button><button class="ob" data-a2="vcmp" data-i="'+ix+'">Compare</button></div>'});
if(!vs.length)v+='<div class="tg">No older versions yet. Saving again under this name keeps the old one.</div>';
if(WS.cmp)v+='<div class="cmp">'+esc(WS.cmp)+'</div>';v+='</div>'}
wid('wver').innerHTML=v}
function wSave(){
var nm=wid('wname').value.trim();if(!nm){wStat('err','Type a name to save.');snd('err');return}
var o=kget(PK,{}),old=o[nm],code=wid('wcode').value,vs=old&&old.versions?old.versions.slice():[];
if(old&&old.code!==code){vs.push({code:old.code,t:old.saved});if(vs.length>20)vs.shift()}
o[nm]={code:code,saved:Date.now(),versions:vs,slot:WS.id};kset(PK,o);wList();wStat('info','Saved "'+nm+'".');snd('ok')}
function wCopy(nm){var o=kget(PK,{}),p=o[nm];if(!p)return;var c=nm+' copy',i=2;while(o[c])c=nm+' copy '+(i++);o[c]={code:p.code,saved:Date.now(),versions:[],slot:p.slot};kset(PK,o);wList();wStat('info','Copied "'+nm+'" as "'+c+'".');snd('ok')}
function wDiff(a,b){var A=a.split('\n'),B=b.split('\n'),n=Math.max(A.length,B.length),i,r=[];
for(i=0;i<n;i++)if(A[i]!==B[i])r.push('Line '+(i+1)+': version "'+(A[i]===undefined?'(none)':A[i].trim())+'" → editor "'+(B[i]===undefined?'(none)':B[i].trim())+'"');
if(!r.length)return 'Same as the editor.';var k=r.length;if(k>12){r=r.slice(0,12);r.push('…and '+(k-12)+' more lines differ.')}return r.join('\n')}
function wCopyCode(){var v=wid('wcode').value,ok=function(){wStat('info','Code copied.');snd('ok')},no=function(){var t=wid('wcode');t.focus();t.select();var d=false;try{d=document.execCommand('copy')}catch(e){}wStat('info',d?'Code copied.':'The code is selected. Use your phone\'s Copy.')};
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(ok,no);else no()}
function wLoad(nm){var o=kget(PK,{});if(!o[nm])return;wSet(o[nm].code);wid('wcode').scrollTop=0;wid('wname').value=nm;wStat('info','Loaded "'+nm+'".');snd('ok')}
function sig(r){return JSON.stringify({ok:r.ok,out:r.out,m:r.ok?'':r.err.msg})}
function slotTests(){return kget(TK,[]).map(function(t,i){t.ix=i;return t}).filter(function(t){return t.slot===WS.id})}
function wKeep(){var t=kget(TK,[]),code=wid('wcode').value,r=PY.run(code),n=t.filter(function(x){return x.slot===WS.id}).length+1,nm=wid('wname').value.trim()||('Test '+n);
t.push({name:nm,slot:WS.id,code:code,exp:sig(r)});kset(TK,t);WS.tres=null;wTests();wStat('info','Kept "'+nm+'" as a test. It expects: '+(r.ok?(r.out.length?r.out.length+' output line'+(r.out.length===1?'':'s'):'no output'):'the error "'+r.err.msg+'"')+'.');snd('ok')}
function wRunTests(){var L=slotTests(),pass=0;WS.tres=[];
L.forEach(function(t){var r=PY.run(t.code),ok=sig(r)===t.exp;if(ok)pass++;WS.tres.push({ok:ok,ms:r.ms})});WS.tpass=pass;wTests();snd(pass===L.length?'ok':'err')}
function wTests(){var L=slotTests(),h='',c=wid('wtcnt');
if(!L.length){h='<span class="nd">No data yet</span> · Run a program, then tap KEEP.';c.textContent='0 / 0 TESTS'}
else{if(WS.tres)h+='<div style="color:'+(WS.tpass===L.length?'#7fd48b':'#f08a7a')+'">Scoreboard: '+WS.tpass+' of '+L.length+' passed</div>';else h+='<span class="nd">No data yet</span> · tap the count to run '+L.length+' kept test'+(L.length===1?'':'s')+'.';
L.forEach(function(t,i){var r=WS.tres&&WS.tres[i];h+='<div class="tr2"><span>'+(r?(r.ok?'✔ ':'✘ '):'')+esc(t.name)+(r?' · '+fmt(r.ms)+' ms':'')+'</span><button class="ob" data-a3="rm" data-i="'+t.ix+'">Remove</button></div>'});
c.textContent=(WS.tres?WS.tpass:'–')+' / '+L.length+' TESTS'}
wid('wtl').innerHTML=h}
function wbOpen(){wid('wb').style.display='flex';if(WS.id)wCirc();else wShowList();ev('Kyro-V Training opened')}
function wbClose(){wid('wb').style.display='none'}
function wbReset(){wbClose();WS.form=false;WS.id=null;wShowList()}
function wbInit(){
wid('wback').onclick=function(){if(WS.id)wShowList();else wbClose()};
wid('wplus').onclick=function(){WS.form=true;wListHtml();var i=wid('wnew');if(i){i.focus();wid('wlist').scrollTop=1e6}};
wid('wlist').onclick=function(e){var c=e.target.closest('[data-slot]');if(c){wOpenSlot(c.getAttribute('data-slot'));return}
if(e.target.closest('[data-new]')){WS.form=true;wListHtml();wid('wnew').focus();wid('wlist').scrollTop=1e6;return}
if(e.target.id==='wnewok')wNewSlot(wid('wnew').value)};
wid('wlist').addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='wnew')wNewSlot(e.target.value)});
wid('wcirc').onclick=function(e){var b=e.target.closest('button');if(!b)return;var c=b.getAttribute('data-c');if(c==='+')wNewSlot('');else wOpenSlot(c)};
wid('wrun').onclick=wRun;wid('wstep').onclick=wStep;wid('wstop').onclick=wStopBtn;
wid('wcopyc').onclick=wCopyCode;wid('wundo').onclick=wUndo;wid('wredo').onclick=wRedo;
wid('wsave').onclick=wSave;wid('wkeep').onclick=wKeep;wid('wtcnt').onclick=function(){if(slotTests().length)wRunTests()};
wid('wrecy').onclick=function(){var a=kget(AK,{})[WS.id];if(a){wSet(a.code);wStat('info','Recovered your unsaved work.')}wRec()};
wid('wrecn').onclick=function(){var a=kget(AK,{});delete a[WS.id];kset(AK,a);wRec()};
wid('wapply').onclick=function(){var n=parseInt(wid('wln').value,10),L=wLines();
if(!(n>=1&&n<=L.length)){wStat('err','Type a line number from 1 to '+L.length+'.');snd('err');return}
L[n-1]=wid('wlt').value;wSet(L.join('\n'));wStat('info','Line '+n+' changed.');snd('ok')};
wid('wln').addEventListener('input',function(){var n=parseInt(this.value,10),L=wLines();wid('wlt').value=(n>=1&&n<=L.length)?L[n-1]:'';wUpd(n>=1&&n<=L.length?n:0)});
wid('wlst').onclick=function(e){var b=e.target.closest('button[data-a2]');if(!b)return;var a=b.getAttribute('data-a2'),n=b.getAttribute('data-n'),o;
if(a==='load')wLoad(n);else if(a==='copy')wCopy(n);
else if(a==='ver'){WS.ver=WS.ver===n?null:n;WS.cmp='';wList()}
else if(a==='del'){WS.del=n;wList()}else if(a==='delno'){WS.del=null;wList()}
else if(a==='delyes'){o=kget(PK,{});delete o[n];kset(PK,o);WS.del=null;if(WS.ver===n)WS.ver=null;wList();wStat('info','Deleted "'+n+'".')}};
wid('wver').onclick=function(e){var b=e.target.closest('button[data-a2]');if(!b||!WS.ver)return;var o=kget(PK,{}),p=o[WS.ver],i=+b.getAttribute('data-i'),code=i<0?p.code:p.versions[i].code;
if(b.getAttribute('data-a2')==='vload'){wSet(code);wStat('info','Loaded '+(i<0?'the current':'version '+(i+1))+' of "'+WS.ver+'" into the editor.');snd('ok')}
else{WS.cmp=wDiff(code,wid('wcode').value);wList()}};
wid('wtl').onclick=function(e){var b=e.target.closest('button[data-a3]');if(!b)return;var t=kget(TK,[]);t.splice(+b.getAttribute('data-i'),1);kset(TK,t);WS.tres=null;wTests()};
wid('wcode').addEventListener('input',function(){wUpd();clearTimeout(wTm);wTm=setTimeout(function(){uPush(wid('wcode').value);wAuto()},500)});
wid('wcode').addEventListener('scroll',function(){wid('gut').scrollTop=wid('wcode').scrollTop});
wbReset()}

/* ---------- ROBOT ---------- */
var RESERVED=['help','clear','echo','date','whoami','pwd','uname','ls','features','history','platform','sessions','exit'];
var BCMDS=['help','clear','list','show','run','save','remove','versions','restore','new','history','sessions','exit'];
function mkTerm(){var o={slots:[],act:0,n:0,ctrl:false};rSlot(o);rSlot(o);rSlot(o);o.act=o.slots[0].id;return o}
function rSlot(o){o.n++;var s={id:o.n,name:'slot '+o.n,lines:[],hist:[],hi:0,draft:'',buf:null,last:null};o.slots.push(s);o.act=s.id;return s}
var R={on:false,view:'term',all:false,mute:kget('vg.mute',false),tm:0,rng:'1D',T:null};
function TT(){return R.T[R.view==='build'?'build':'term']}
function rCur(){var o=TT(),i;for(i=0;i<o.slots.length;i++)if(o.slots[i].id===o.act)return o.slots[i];return o.slots[0]}
function feats(){return kget('vg.features',[])}
function fset(a){kset('vg.features',a)}
function fget(slug){var a=feats(),i;for(i=0;i<a.length;i++)if(a[i].slug===slug)return a[i];return null}
function slug(n){return String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
function say(t){speak(t)}
function speak(t,q){try{if(R.mute||!window.speechSynthesis)return;if(!q)speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}catch(e){}}
function rp(s,k,t){s.lines.push({k:k,t:t});if(s.lines.length>300)s.lines.shift()}
function isCur(s){return R.on&&R.view!=='dash'&&TT().act===s.id}
function rOut(){var c=rCur(),h='',lab=R.view==='build'?'KYRO-V.BUILD':'KYRO-V.ROBOT';
c.lines.forEach(function(l){h+=l.k==='img'?'<img class="tim" src="'+l.t+'" alt="">':l.k==='p'?'<div class="tl"><span class="tp">'+lab+' </span>'+esc(l.t)+'</div>':'<div class="tl x'+l.k+'">'+esc(l.t)+'</div>'});
wid('rlines').innerHTML=h;wid('rout').scrollTop=1e9}
function rTerm(){
var o=TT(),b=R.view==='build',h='';
o.slots.forEach(function(s){h+='<button class="sl'+(s.id===o.act?' a':'')+'" data-s="'+s.id+'">'+esc(s.name)+'</button>'});
if(o.slots.length>1)h+='<button class="sl" data-x="'+o.act+'" aria-label="Close this slot">×</button>';
h+='<button class="sl add" id="radd" aria-label="New slot">+</button>';
wid('rslots').innerHTML=h;
wid('rhead').innerHTML='<div class="rh1">KYRO-V TERMINAL</div><div class="rh2">'+(b?'Build ready.':'Robot online. All systems ready.')+'</div><div class="rhr"></div>';
wid('rplab').textContent=b?'KYRO-V.BUILD':'KYRO-V.ROBOT';
rOut();wid('rin').value=rCur().draft||'';
wid('rmute').textContent=R.mute?'🔇':'🔊';wid('rctrl').className='kb'+(o.ctrl?' a':'')}
function runKv(s,code){
var r=KV.compile(code),L=code.split('\n'),out=function(k,t){rp(s,k,t)};
if(r.status==='error'){out('e',r.message);if(r.line&&L[r.line-1]!==undefined)out('e','  '+r.line+' | '+L[r.line-1].trim());return false}
if(r.status==='info'){out('d',r.message);return true}
r.frames.forEach(function(f){var z=KV.size([f]),cv=document.createElement('canvas');cv.width=z.w;cv.height=z.h;KV.paint(cv.getContext('2d'),[f],1,0);out('img',cv.toDataURL('image/png'))});
r.speaks.forEach(function(t){out('g','robot says: '+t);speak(t,true)});
if(r.message!=='OK')out('d',r.message);
if(!r.frames.length&&!r.speaks.length)out('d','(the program ran and did nothing visible)');
return true}
function rexec(s,line){
var b=R.view==='build',t=line.trim(),a=t.split(/\s+/),c=a[0].toLowerCase(),rest=t.slice(a[0].length).trim(),fs=feats(),f=null,i;
if(b&&s.buf){rp(s,'p',line);s.buf.push(line);if(t.toLowerCase()==='*bye kyro-v*'){var code=s.buf.join('\n');s.buf=null;s.last=code;runKv(s,code)&&rp(s,'d','Type  save <name>  to keep it as a feature.')}return}
rp(s,'p',line);if(!t)return;
s.hist.push(t);s.hi=s.hist.length;
if(c==='help'){if(b){['Write a program line by line:','  *Hey kyro-V*','  $speak "Hello"','  *bye kyro-V*','The program runs when you type the last line.','Commands: help, clear, list, show <name>, run <name>, save <name>, remove <name>, versions <name>, restore <name> <number>, new, history, sessions, exit'].forEach(function(x){rp(s,'o',x)})}
else{rp(s,'o','Commands: help, clear, echo, date, whoami, pwd, uname, ls, features, history, platform, sessions, exit');var n=fs.map(function(x){return x.slug});rp(s,'o','Your features: '+(n.length?n.join(', '):'none yet. Build them in BUILD.'))}}
else if(c==='clear')s.lines=[];
else if(b&&t.toLowerCase()==='*hey kyro-v*'){s.buf=[line]}
else if(b&&c==='new'){s.buf=null;s.last=null;rp(s,'o','Ready for a new program.')}
else if(b&&c==='list'){if(!fs.length)rp(s,'o','No features saved yet.');fs.forEach(function(x){rp(s,'o',x.slug+'   (version '+(x.versions.length+1)+')')})}
else if(b&&c==='show'){f=fget(slug(rest));if(!f)rp(s,'e','No feature named "'+rest+'".');else f.code.split('\n').forEach(function(x){rp(s,'o',x)})}
else if(b&&c==='run'){f=fget(slug(rest));if(!f)rp(s,'e','No feature named "'+rest+'".');else runKv(s,f.code)}
else if(b&&c==='save'){var sl=slug(rest);
if(!sl)rp(s,'e','Give it a name, like:  save hello');
else if(!s.last)rp(s,'e','Nothing to save. Write a program first (*Hey kyro-V* … *bye kyro-V*).');
else if(RESERVED.indexOf(sl)>-1||BCMDS.indexOf(sl)>-1)rp(s,'e','"'+sl+'" is already a command. Pick another name.');
else{var chk=KV.compile(s.last);if(chk.status==='error')rp(s,'e','Not saved. Fix this first: '+chk.message);
else{f=fget(sl);if(f){if(f.code!==s.last){f.versions.push({code:f.code,t:Date.now()});if(f.versions.length>30)f.versions.shift()}f.code=s.last}else{f={slug:sl,name:rest,code:s.last,versions:[]};fs.push(f)}fset(fs);ev('Feature saved: '+sl);rp(s,'o','Saved. In the robot terminal type:  '+sl)}}}
else if(b&&c==='remove'){f=fget(slug(rest));if(!f)rp(s,'e','No feature named "'+rest+'".');else{fset(fs.filter(function(x){return x!==f&&x.slug!==f.slug}));ev('Feature removed: '+f.slug);rp(s,'o','Removed '+f.slug+'.')}}
else if(b&&c==='versions'){f=fget(slug(rest));if(!f)rp(s,'e','No feature named "'+rest+'".');else{f.versions.forEach(function(v,j){rp(s,'o','version '+(j+1)+'  '+new Date(v.t).toLocaleString())});rp(s,'o','version '+(f.versions.length+1)+'  (current)')}}
else if(b&&c==='restore'){var p=rest.split(/\s+/),nm=slug(p[0]||''),num=parseInt(p[1],10);f=fget(nm);
if(!f)rp(s,'e','No feature named "'+(p[0]||'')+'".');else if(!(num>=1&&num<=f.versions.length))rp(s,'e','Version must be 1 to '+f.versions.length+'.');
else{f.versions.push({code:f.code,t:Date.now()});f.code=f.versions[num-1].code;fset(fs);rp(s,'o','Went back to version '+num+'. The old current is kept as version '+f.versions.length+'.')}}
else if(c==='history')s.hist.forEach(function(x,j){rp(s,'o',(j+1)+'  '+x)});
else if(c==='sessions')TT().slots.forEach(function(x){rp(s,'o',x.name+(x.id===TT().act?'  (this one)':''))});
else if(c==='exit'){rClose(s.id);return}
else if(!b&&c==='echo')rp(s,'o',rest);
else if(!b&&c==='date')rp(s,'o',new Date().toString());
else if(!b&&c==='whoami')rp(s,'o',S.uname||'admin');
else if(!b&&c==='pwd')rp(s,'o','/home/robot');
else if(!b&&c==='uname')rp(s,'o','VIBE-GRAM Robot (browser)');
else if(!b&&c==='ls')rp(s,'o',fs.map(function(x){return x.slug}).join('  '));
else if(!b&&c==='features'){if(!fs.length)rp(s,'o','No features built yet.');fs.forEach(function(x){rp(s,'o',x.slug)})}
else if(!b&&c==='platform'){rp(s,'o','users online : '+(S.scr==='app'?1:0)+' (this device)');rp(s,'o','vpn          : '+(S.vpn.st==='on'?'on':'off'));rp(s,'o','app errors   : '+ERRS);rp(s,'o','events logged: '+LOG.length)}
else if(!b&&(f=fget(c)))runKv(s,f.code);
else rp(s,'e','bash: '+a[0]+': command not found'+(b?'\nStart a program with *Hey kyro-V*, or type help.':''))}
function rAdd(){var s=rSlot(TT());rTerm();ev('Terminal slot opened');return s}
function rClose(id){var o=TT(),i,k=-1;for(i=0;i<o.slots.length;i++)if(o.slots[i].id===id)k=i;
if(k<0)return;o.slots.splice(k,1);if(!o.slots.length)rSlot(o);o.act=o.slots[Math.min(k,o.slots.length-1)].id;rTerm()}
function rTab(){var s=rCur(),v=wid('rin').value,c=v.trim().toLowerCase();if(!c||v.indexOf(' ')>-1)return;
var all=(R.view==='build'?BCMDS:RESERVED.concat(feats().map(function(x){return x.slug}))),m=all.filter(function(x){return x.indexOf(c)===0});
if(m.length===1)wid('rin').value=m[0]+' ';else if(m.length>1){rp(s,'p',v);rp(s,'o',m.join('  '));rOut()}}
function rKey(e){var o=TT(),s=rCur(),inp=wid('rin'),k=e.key,ctrl=o.ctrl||e.ctrlKey;
if(ctrl&&k&&k.length===1){e.preventDefault();o.ctrl=false;wid('rctrl').className='kb';
if(k.toLowerCase()==='c'){rp(s,'p',inp.value+'^C');inp.value='';s.draft='';s.buf=null;rOut()}
else if(k.toLowerCase()==='l'){s.lines=[];rOut()}
else if(k.toLowerCase()==='d')rClose(s.id);return}
if(k==='Enter'){e.preventDefault();var v=inp.value;inp.value='';s.draft='';rexec(s,v);if(isCur(s))rOut()}
else if(k==='Tab'){e.preventDefault();rTab()}
else if(k==='ArrowUp'){e.preventDefault();rHist(-1)}
else if(k==='ArrowDown'){e.preventDefault();rHist(1)}}
function rHist(d){var s=rCur(),inp=wid('rin');if(!s.hist.length)return;s.hi=Math.max(0,Math.min(s.hist.length,s.hi+d));inp.value=s.hi>=s.hist.length?'':s.hist[s.hi]}
function rMute(){R.mute=!R.mute;kset('vg.mute',R.mute);if(R.mute){try{speechSynthesis.cancel()}catch(e){}}
if(R.on&&R.view!=='dash'){rp(rCur(),'d',R.mute?'Voice muted. Replies still show as text.':'Voice on.');rOut()}wid('rmute').textContent=R.mute?'🔇':'🔊'}
function rbOpen(){wid('rb').style.display='flex';R.on=true;R.view='term';ev('Robot switched on');say('Robot online. All systems ready.');if(!R.tm)R.tm=setInterval(rTick,1000);rRender()}
function rbClose(){wid('rb').style.display='none';R.on=false;clearInterval(R.tm);R.tm=0;try{speechSynthesis.cancel()}catch(e){}ev('Robot switched off')}
function rbReset(){wid('rb').style.display='none';R.on=false;R.view='term';R.all=false;R.T={term:mkTerm(),build:mkTerm()};clearInterval(R.tm);R.tm=0;try{speechSynthesis.cancel()}catch(e){}}
function rRender(){var v=R.view,d=v==='dash';
wid('rh').style.display=d?'none':'flex';wid('rtabs').style.display=d?'none':'flex';wid('rterm').style.display=d?'none':'flex';wid('rdash').style.display=d?'block':'none';
wid('rst').textContent=v==='build'?'● build mode':'● online';
wid('rtd').className='rt';wid('rtb').className='rt'+(v==='build'?' a':'');
if(d)rDash();else rTerm()}
function rDash(){
var el=wid('rdash'),top=el.scrollTop,sc=kget('vg.signups',[]),d0=new Date();d0.setHours(0,0,0,0);
var today=sc.filter(function(x){return x>=d0.getTime()}).length,on=S.vpn.st==='on';
var up=Math.floor((Date.now()-T0)/1000),f=function(n){return(n<10?'0':'')+n},ups=f(Math.floor(up/3600))+':'+f(Math.floor(up/60)%60)+':'+f(up%60);
var nd='<span class="nd">No data yet</span>';
var tile=function(i,t){return '<div class="dt"><span class="di">'+ic(i,24)+'</span><div><b>'+t+'</b>'+nd+'</div></div>'};
var sm=function(i,t){return '<div class="dm"><span class="di">'+ic(i,22)+'</span><b>'+t+'</b>'+nd+'</div>'};
var h='';
h+='<div class="dh"><button class="ib" data-d="back" aria-label="Back to the robot">'+ic('back',16)+'</button><span class="vglogo" style="width:34px;height:34px"></span><div class="dhb"><b>VIBE GRAM</b><span>Innovation • Security • Global</span></div><span class="dok"><i></i><span>PLATFORM<br>RUNNING<br><small>up '+ups+'</small></span></span></div>';
h+='<div class="dbn"><svg viewBox="0 0 80 80" width="58" height="58" aria-hidden="true"><rect x="16" y="22" width="48" height="40" rx="14" fill="#0b0b0b" stroke="#D4A62A" stroke-width="2.5"/><rect x="24" y="34" width="32" height="12" rx="6" fill="#14110a" stroke="#D4A62A" stroke-width="1.5"/><circle cx="33" cy="40" r="3.2" fill="#3aa0ff"/><circle cx="47" cy="40" r="3.2" fill="#3aa0ff"/><path d="M40 22V12M36 12h8" stroke="#D4A62A" stroke-width="2.5" stroke-linecap="round"/><path d="M30 54h20" stroke="#D4A62A" stroke-width="2" stroke-linecap="round"/></svg><div><b>AMAMAI TERMINAL ⚡⚡🌟</b><div class="ds">AI-Powered • Encrypted • Real-Time</div></div></div>';
h+='<div class="dcon"><div class="dch">'+ic('term',16)+' TERMINAL CONSOLE – MONOSPACE</div><div class="dcb">';
h+='<div class="dl2"><span>&gt;</span> Platform running · up '+ups+'</div><div class="dl2"><span>&gt;</span> VPN: '+(on?'on':'off')+'</div><div class="dl2"><span>&gt;</span> App errors: '+ERRS+'</div><div class="dl2"><span>&gt;</span> Sign-ups today: '+today+' (this device)</div>';
LOG.slice(-2).forEach(function(x){h+='<div class="dl2"><span>&gt;</span> '+hms(x.t)+' '+esc(x.m)+'</div>'});
h+='<div class="dl2 g"><span>&gt;</span> Robot is ready for your command… <i class="cur2"></i></div></div></div>';
h+='<div class="dsec">'+ic('shield',18)+' CRYPTOGRAPHY WORKSPACE</div><div class="dg2">'+tile('lock','Encryption Module')+tile('shieldok','Decryption Module')+tile('hash','Hash Verification')+tile('key','Key Management')+'</div>';
h+='<div class="dsec">'+ic('shield',18)+' SECURITY OVERVIEW</div><div class="dg4">'+sm('shieldok','Threat Level')+sm('wall','Firewall')+sm('globe','Intrusion Prevention')+sm('laptop','Endpoint Protection')+'</div>';
h+='<div class="dmk"><div class="dmh"><span class="vglogo" style="width:22px;height:22px"></span>VIBE COIN MARKET<em>LIVE DISPLAY</em></div><div class="dmb"><div class="dpx"><div>Price: '+nd+'</div><div>24h change: '+nd+'</div><div>24h Volume: '+nd+'</div><div>Market Cap: '+nd+'</div></div><div class="dchart">'+nd+'</div></div><div class="drng">';
['1H','1D','1W','1M','ALL'].forEach(function(x){h+='<button data-d="rng" data-r="'+x+'"'+(R.rng===x?' class="a"':'')+'>'+x+'</button>'});
h+='</div></div>';
h+='<div class="dmk"><div class="dmh">'+ic('users',18)+'MY VIBE COIN HOLDINGS<em>ADMIN PORTFOLIO</em></div><div class="dhold"><span class="vglogo" style="width:48px;height:48px"></span><div class="dpx"><div>Holdings: '+nd+'</div><div>Current Price: '+nd+'</div><div>Total Value: '+nd+'</div><div>24h Change: '+nd+'</div></div></div></div>';
h+='<div class="dfoot">No figures yet. Each tile fills in when a real data source is connected.</div>';
el.innerHTML=h;el.scrollTop=top}
function rTick(){if(R.on&&R.view==='dash')rDash()}
function rbInit(){
wid('rback').onclick=function(){rbClose()};
wid('rtd').onclick=function(){R.view='dash';rRender()};
wid('rtb').onclick=function(){R.view=R.view==='build'?'term':'build';rRender()};
wid('rslots').onclick=function(e){var b=e.target.closest('button');if(!b)return;var o=TT();
if(b.id==='radd'){rCur().draft=wid('rin').value;rAdd();wid('rin').focus();return}
if(b.getAttribute('data-s')){rCur().draft=wid('rin').value;o.act=+b.getAttribute('data-s');rTerm();wid('rin').focus()}
else if(b.getAttribute('data-x'))rClose(+b.getAttribute('data-x'))};
wid('rin').addEventListener('keydown',rKey);
wid('rin').addEventListener('paste',function(e){var t=(e.clipboardData||window.clipboardData).getData('text');if(t.indexOf('\n')<0)return;e.preventDefault();var s=rCur();t.replace(/\r/g,'').split('\n').forEach(function(l,i,a){if(i===a.length-1&&l==='')return;rexec(s,l)});rOut()});
wid('rout').onclick=function(){wid('rin').focus()};
wid('rtab').onclick=rTab;
wid('rctrl').onclick=function(){var o=TT();o.ctrl=!o.ctrl;wid('rctrl').className='kb'+(o.ctrl?' a':'');wid('rin').focus()};
wid('rup').onclick=function(){rHist(-1)};wid('rdn').onclick=function(){rHist(1)};
wid('rmute').onclick=rMute;
wid('rdash').onclick=function(e){var b=e.target.closest('button[data-d]');if(!b)return;var d=b.getAttribute('data-d');
if(d==='back'){R.view='term';rRender()}else if(d==='rng'){R.rng=b.getAttribute('data-r');rDash()}};
rbReset()}

init();wbInit();rbInit();render();
(function(){var s=document.getElementById('splash');if(!s)return;setTimeout(function(){s.style.opacity='0';setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s)},520)},1300)})();

