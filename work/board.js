/* Copenhagen clock, same as the resume footer */
(function(){
  var el=document.getElementById('clock'),h=document.getElementById('clock-h'),m=document.getElementById('clock-m'),u=document.getElementById('clock-utc');
  if(!el||!window.Intl)return;
  try{
    var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Copenhagen',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
    function tick(){
      var p=f.formatToParts(new Date()),o={};
      p.forEach(function(x){o[x.type]=x.value});
      h.textContent=o.hour;m.textContent=o.minute;
      u.textContent=(o.timeZoneName||'').replace('GMT','UTC ').replace(/^UTC\s*$/,'UTC +0');
      el.hidden=false;
    }
    tick();setInterval(tick,1000);
  }catch(e){}
})();
/* Scroll reveal: each text block below the fold resolves from ASCII into type, once per page load.
   Drawn on a canvas laid over the block; the real text stays in the DOM, invisible until the end. */
(function(){
  if(!('IntersectionObserver' in window)||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches))return;
  var DURATION=800,STAGGER=60,CW=8,CH=13,PAD=8,RAMP='.:-=+*#%@';
  var els=[].slice.call(document.querySelectorAll('section > h2, section > p, section > .row, footer > p')),vh=window.innerHeight;
  els=els.filter(function(e){return e.getBoundingClientRect().top>vh});
  if(!els.length)return;
  var layer=document.createElement('div'),live=[];
  layer.className='rv-layer';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer);
  function clamp(v){return v<0?0:v>1?1:v}
  function hash(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
  function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}

  // Copy the block's text onto a canvas, word by word, where the browser put it
  function capture(el){
    var r=el.getBoundingClientRect(),k=Math.min(2,window.devicePixelRatio||1);
    var ox=Math.floor(r.left)-PAD,oy=Math.floor(r.top)-PAD,W=Math.ceil(r.width+PAD*2+1),H=Math.ceil(r.height+PAD*2+1);
    var src=canvas(Math.ceil(W*k),Math.ceil(H*k)),c=src.getContext('2d');
    // Attached while drawing so it inherits the page's font smoothing
    src.style.visibility='hidden';layer.appendChild(src);c.scale(k,k);
    var walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange(),node,m;
    while(node=walk.nextNode()){
      var par=node.parentElement;
      if(!node.data.trim()||par.closest('svg,.arrow,[hidden]'))continue;
      var cs=getComputedStyle(par),re=/\S+/g;
      c.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
      if('letterSpacing' in c)c.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing;
      c.fillStyle=cs.color;
      var fm=c.measureText('Hg'),A=fm.fontBoundingBoxAscent,D=fm.fontBoundingBoxDescent;
      while(m=re.exec(node.data)){
        var runs=[],run=null; // a word can break at a hyphen: one run per line
        for(var i=0;i<m[0].length;i++){
          range.setStart(node,m.index+i);range.setEnd(node,m.index+i+1);
          var q=range.getBoundingClientRect();
          if(!q.width)continue;
          if(run&&Math.abs(run.top-q.top)<2)run.s+=m[0][i];
          else runs.push(run={s:m[0][i],top:q.top,x:q.left-ox,y:q.top-oy+(q.height-A-D)/2+A});
        }
        runs.forEach(function(w){c.fillText(w.s,w.x,w.y)});
      }
    }
    // Link underlines, the button outline and list bullets
    [].forEach.call(el.querySelectorAll('a,li'),function(e){
      var s=getComputedStyle(e),t=e.getBoundingClientRect(),x=t.left-ox,y=t.top-oy;
      if(e.tagName==='LI'){c.fillStyle=s.color;c.beginPath();c.arc(x+4,y+parseFloat(s.lineHeight)/2,2,0,7);c.fill();return}
      if(!parseFloat(s.borderBottomWidth)||s.borderBottomStyle==='dashed')return;
      c.strokeStyle=c.fillStyle=s.borderBottomColor;
      if(!parseFloat(s.borderTopWidth))c.fillRect(x,y+t.height-1,t.width,1);
      else if(c.roundRect){c.beginPath();c.roundRect(x+.5,y+.5,t.width-1,t.height-1,parseFloat(s.borderRadius)||0);c.stroke()}
    });
    src.remove();
    // How much ink sits under each character cell, and its colour
    var im=c.getImageData(0,0,src.width,src.height),d=im.data,gw=Math.ceil(W/CW),gh=Math.ceil(H/CH),cells=[],top=0;
    for(var gy=0;gy<gh;gy++)for(var gx=0;gx<gw;gx++){
      var sum=0,best=0,at=0,x1=Math.min(im.width,(gx+1)*CW*k),y1=Math.min(im.height,(gy+1)*CH*k);
      for(var py=gy*CH*k|0;py<y1;py++)for(var px=gx*CW*k|0;px<x1;px++){
        var o=(py*im.width+px)*4,a=d[o+3];sum+=a;if(a>best){best=a;at=o}
      }
      if(sum>255*k)cells.push({x:gx,y:gy,v:sum,c:'rgb('+d[at]+','+d[at+1]+','+d[at+2]+')',o:gx/gw*.5+gy/gh*.2+hash(gx,gy)*.3});
      if(sum>top)top=sum;
    }
    cells.forEach(function(e){e.v=Math.sqrt(e.v/top)});
    return {src:src,cells:cells,k:k,W:W,H:H,x:ox+window.scrollX,y:oy+window.scrollY};
  }
  function draw(s,ctx,p){
    var k=s.k,beat=Math.floor(p*22);
    ctx.clearRect(0,0,s.W,s.H);
    if(p>=1){ctx.drawImage(s.src,0,0,s.src.width/k,s.src.height/k);return}
    s.cells.forEach(function(c){
      var q=clamp((p-c.o*.5)/.5),x=c.x*CW,y=c.y*CH;
      if(q<=0)return;
      if(q>=.8){ctx.drawImage(s.src,x*k,y*k,CW*k,CH*k,x,y,CW,CH);return}
      ctx.fillStyle=c.c;
      ctx.fillText(RAMP[Math.round(clamp(c.v*clamp(q/.45)+(hash(c.x+beat,c.y)-.5)*.35)*(RAMP.length-1))],x+CW/2,y+CH/2);
    });
  }
  function reveal(el,delay){
    var raf=0,timer=0,t0=0,s,cv,ctx;
    function done(){
      cancelAnimationFrame(raf);clearTimeout(timer);if(cv)cv.remove();
      el.classList.remove('rv','rv-in','rv-line');
      live=live.filter(function(f){return f!==done});
    }
    live.push(done);
    function step(t){
      t0=t0||t+delay;
      if(t<t0){raf=requestAnimationFrame(step);return}
      try{
        if(!s){
          s=capture(el);cv=canvas(s.src.width,s.src.height);ctx=cv.getContext('2d');ctx.scale(s.k,s.k);
          ctx.font='500 '+CH+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
          ctx.textAlign='center';ctx.textBaseline='middle';ctx.imageSmoothingEnabled=false;
          cv.style.cssText='left:'+s.x+'px;top:'+s.y+'px;width:'+s.src.width/s.k+'px;height:'+s.src.height/s.k+'px';
          layer.appendChild(cv);el.classList.add('rv-line');
        }
        var p=Math.min(1,(t-t0)/DURATION);
        draw(s,ctx,p);
      }catch(e){done();return} // never leave text hidden
      if(p<1){raf=requestAnimationFrame(step);return}
      el.classList.add('rv-in');timer=setTimeout(done,180); // real text comes up over its copy
    }
    raf=requestAnimationFrame(step);
  }
  // Layout moved under a running reveal: finish it
  window.addEventListener('resize',function(){live.slice().forEach(function(f){f()})});
  els.forEach(function(e){e.classList.add('rv')});
  var io=new IntersectionObserver(function(list){
    var n=0;
    list.forEach(function(x){
      if(!x.isIntersecting)return;
      io.unobserve(x.target); // once per load
      reveal(x.target,n++*STAGGER);
    });
  },{rootMargin:'0px 0px -32px 0px'});
  function start(){els.forEach(function(e){io.observe(e)})}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(start);else start();
})();
(function(){
  /* Splits: taller is faster. Bars turn to characters while they move, then go solid */
  var box=document.querySelector('.splits');if(!box)return;
  var bars=box.querySelector('.bars'),out=box.querySelectorAll('.pace span'),btn=[].slice.call(box.querySelectorAll('.pick button')),id=0,
      SET={neg:[[6,6,9,9,12,12,15,15,15],'4:10','3:52'],even:[[11,11,11,11,11,11,11,11,11],'4:00','4:00'],pos:[[15,15,12,12,9,9,6,6,6],'3:51','4:09']};
  function hash(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(var b=0;b<9;b++){var el=document.createElement('i'),t='';for(var n=0;n<500;n++)t+='=+*#%@'[Math.floor(hash(n,b)*6)];el.textContent=t;bars.appendChild(el)}
  function set(v){SET[v][0].forEach(function(h,i){bars.children[i].style.height=h/15*100+'%'});out[0].textContent=SET[v][1];out[1].textContent=SET[v][2]}
  btn.forEach(function(b){b.addEventListener('click',function(){btn.forEach(function(o){o.setAttribute('aria-pressed',o===b)});if(!still){bars.classList.add('moving');clearTimeout(id);id=setTimeout(function(){bars.classList.remove('moving')},750)}set(b.value)})});
  set('neg');
})();
