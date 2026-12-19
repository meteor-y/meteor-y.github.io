(() => {
  const canvas = document.querySelector('#sky');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const avatar = document.querySelector('#avatar');
  const onion = document.querySelector('#onion');
  const intro = document.querySelector('.intro');
  const projects = document.querySelector('#projects');
  const toggle = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  const {sin,cos,exp,PI} = Math;
  const clamp = x => Math.min(1,Math.max(0,x));
  const mix = (a,b,f) => a+(b-a)*f;
  let w,h,base,origin,amplitude,source,scale,phone;
  let introTop, pointerType, offsetX, offsetY;
  const smooth = n => clamp(n)**2*(3-2*clamp(n));
  const textRects = [];

  // Only the onion yields to text. The fine filaments cross the entire backdrop.
  function measureText(box) {
    textRects.length=0;
    const range=document.createRange();
    const protectedContent = [
      '.intro h1', '.intro p', '.identity', '.interests', 'header a',
      'section h2', '.row span', '.pager-controls', '.pager-info', '.essay:not([hidden])', '.companion'
    ];
    for(const el of document.querySelectorAll(protectedContent.join(','))){
      range.selectNodeContents(el);
      const rects=el.matches('.identity,.interests,.pager-controls,.pager-info,.companion') ?
        [el.getBoundingClientRect()] : range.getClientRects();
      for(const rect of rects){
        const x=rect.left-box.left, y=rect.top-box.top;
        textRects.push({x,y,right:x+rect.width,bottom:y+rect.height});
      }
    }
  }
  let frame=0,last=0,time=0;
  let paused=reduced.matches;
  try { paused = reduced.matches || localStorage.getItem('meteorMotion')==='off'; } catch {}
  const target={x:0,y:0,active:0};
  const mouse={x:0,y:0,power:0};
  function measure(){
    const box=canvas.getBoundingClientRect();
    const a=avatar.getBoundingClientRect();
    const introBox=intro.getBoundingClientRect();
    phone=mobile.matches;
    w=box.width; h=box.height;
    const top=box.top;
    offsetX=box.left;
    offsetY=top;
    introTop=introBox.top-top;
    measureText(box);
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
    origin=a.left+a.width*.5-box.left;
    source=a.top+a.height*.5-top;
    const lo=phone ? a.bottom-top : introBox.bottom-top;
    const hi=phone ? introBox.top-top : projects.getBoundingClientRect().top-top;
    base=mix(lo,hi,.55);
    scale=hi-lo;
    amplitude=scale*(phone ? .23 : .255);
    target.active=0;
    mouse.power=0;
    draw();
  }
  function point(event){
    const rect=canvas.getBoundingClientRect();
    pointerType=event.pointerType;
    offsetX=rect.left;
    offsetY=rect.top;
    target.x=event.clientX-rect.left;
    target.y=event.clientY-rect.top;
    if(mouse.power<.01){mouse.x=target.x; mouse.y=target.y;}
    target.active=1;
  }
  function leave(){
    target.active=0;
    onion.hidden=true;
  }
  window.addEventListener('pointermove',point,{passive:true});
  window.addEventListener('pointerdown',point,{passive:true});
  window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
  window.addEventListener('pointercancel',leave);
  document.documentElement.addEventListener('pointerleave',leave);
  window.addEventListener('blur',leave);
  window.addEventListener('scroll',leave,{passive:true});

  // Each family has its own phase and speed. All react to the same moving focal point.
  const bands=Array.from({length:96},(_,i)=>({
    group:i%5, phase:sin(i*37.1), spread:cos(i*19.7),
    tint:i%13===0?'240,143,212':i%3===0?'89,183,254':'73,133,249',
    alpha:i%13===0?.22:.065+.078*(.5+.5*sin(i*68))
  }));

  // Five braids fan out from the lotus, crossing at different speeds and heights.
  function upperPath(x,b){
    const u=(x-origin)/(w-origin);
    const spread=1-exp(-u*6);
    const span=base-introTop*.46;
    const drift=time*(.26+b.group*.036);
    const phase=b.group*1.13+.48*b.phase;
    const height=.48+.27*sin(phase+u*5.3-drift)
      +.17*cos(10*u+phase*.6+drift*.7)+.08*b.spread*sin(15*u+drift);
    const y=mix(source+scale*.12*b.spread,introTop*.4+span*height,spread);
    return attract(x,y,b,.75);
  }
  function attract(x,y,b,strength){
    const dx=(x-mouse.x)/Math.min(190,w*.19);
    const dy=(mouse.y-y)/Math.max(76,scale*.6);
    const pull=mouse.power*exp(-(dx*dx+dy*dy));
    const influence=clamp((x-origin)/(.17*w));
    return mix(y,mouse.y+amplitude*.36*dx*(b.group-2),pull*strength*influence);
  }
  function elevation(x,b){
    const u=(x-origin)/(w-origin),g=b.group;
    const rise=clamp(u*(phone?4.7:4.2));
    const f=1-(1-rise)**3;
    const v=time*(.45+.07*g)+b.phase*.32;
    let wave=sin(11.5*u+g*1.33-v)*.68+cos(18*u+g*.7+v*.72)*.33;
    wave+=b.spread*.31*cos(6*u+v)+.26*sin(4*PI*u-time*.42);
    let y=mix(source,base,f)+amplitude*(wave*(.26+.74*f)+.28*b.spread);
    if(u<0) y+=u*scale*(phone?1.6:2.9)*(1+b.phase*.66);
    if(phone && u>0) y+=scale*.22*sin(u*PI*1.2)*(1-f);
    // A gentle natural convergence continues when there is no pointer.
    const focus=w*(.71+.045*sin(time*.3));
    y=mix(y,base+amplitude*.34*cos(time*.55),.52*exp(-(((x-focus)/(.078*w))**2)));
    return attract(x,y,b,.97);
  }
  function star(x,y,r){
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#3487ff';ctx.shadowColor='#70bfff';ctx.shadowBlur=r*1.5;
    ctx.beginPath(); ctx.moveTo(0,-r);
    for(let n=0;n<4;n++){ctx.quadraticCurveTo(r*.08,-r*.08,r,0);ctx.rotate(PI/2)}
    ctx.fill();ctx.restore();
  }
  function glow(x,y,r,amount){
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'rgba(244,254,255,'+amount+')');
    light.addColorStop(.22,'rgba(138,220,255,'+amount*.38+')');
    light.addColorStop(1,'rgba(146,180,255,0)');
    ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function drawUpper(){
    for(const b of bands){
      ctx.beginPath();
      for(let x=origin;x<w+7;x+=7)ctx.lineTo(x,upperPath(x,b));
      ctx.strokeStyle='rgba('+b.tint+','+b.alpha*.74+')';
      ctx.stroke();
    }
    // Rising, longer arcs keep the space between the braids in motion.
    for(let i=0;i<38;i++){
      const b=bands[i%bands.length];
      const phase=.4*time+i*.51;
      const y=source+scale*.24*sin(phase);
      const end=base*(.48+.42*cos(phase*.7));
      ctx.beginPath();
      ctx.moveTo(origin,y);
      ctx.bezierCurveTo(w*.39,base*(.51+.41*b.phase),
        w*.68,base*(.48+.59*sin(phase)),w+2,end);
      ctx.strokeStyle='rgba('+b.tint+','+b.alpha*.48+')';
      ctx.stroke();
    }
    for(let i=0;i<5;i++){
      const t=(time*(.032+i*.003)+.21*i+.06)%1;
      const x=mix(origin,w,t);
      const b=bands[(i*6)%bands.length];
      const start=Math.max(origin,x-w*.115);
      const brightness=clamp(8*t)*clamp(10*(1-t));
      if(!brightness) continue;
      ctx.save();
      ctx.globalAlpha=brightness;
      const trail=ctx.createLinearGradient(start,0,x,0);
      trail.addColorStop(0,'#9cc8ff00');
      trail.addColorStop(1,i===2?'#b393eb':'#509cff');
      ctx.strokeStyle=trail;
      ctx.beginPath();
      for(let q=start;q<=x;q+=4)ctx.lineTo(q,upperPath(q,b));
      const y=upperPath(x,b);
      ctx.lineTo(x,y);
      ctx.stroke();
      star(x,y,i===2?6:3.2);
      ctx.restore();
    }
  }
  function drawMobile(){
    // The smaller layout has the greeting below the lotus.
    for(let i=0;i<42;i++){
      const b=bands[i%bands.length];
      const phase=b.group*1.17+time*.33+b.phase*.46;
      ctx.beginPath();
      for(let x=origin;x<=w+6;x+=6){
        const u=(x-origin)/(w-origin);
        const y=mix(source,introTop+scale*(.05+.42*sin(phase+4*u)+.13*b.spread),
          smooth(u*1.45));
        ctx.lineTo(x,attract(x,y,b,.72));
      }
      ctx.strokeStyle='rgba('+b.tint+','+b.alpha*.67+')';
      ctx.stroke();
    }
  }
  function drawOnion(){
    if(paused || pointerType!=='mouse' || !target.active || mouse.power<.02){
      onion.hidden=true;
      return;
    }
    const x=mouse.x+24, y=mouse.y+24+2*sin(time*3.2);
    let opacity=mouse.power;
    for(const r of textRects){
      const dx=Math.max(r.x-x,x-r.right,0), dy=Math.max(r.y-y,y-r.bottom,0);
      opacity=Math.min(opacity,smooth((Math.hypot(dx,dy)-33)/25));
    }
    // Keep the native pointer and leave the reading area unobstructed.
    const tilt=22*Math.tanh((target.x-mouse.x)/48)+4*sin(time*2);
    onion.hidden=opacity<=.01;
    onion.style.opacity=opacity;
    onion.style.transform='translate3d('+(x+offsetX-19)+'px,'+(y+offsetY-28)+'px,0) rotate('+tilt+'deg)';
  }
  function draw(){
    ctx.clearRect(0,0,w,h);
    ctx.lineWidth=phone?.78:.89;
    if(phone)drawMobile();
    else drawUpper();
    for(const b of bands){
      ctx.beginPath();
      for(let x=0;x<=w+8;x+=8)ctx.lineTo(x,elevation(x,b));
      ctx.strokeStyle='rgba('+b.tint+','+b.alpha*.88+')';ctx.stroke();
    }
    // A high arc and a handful of drifting points pick out the moving filaments.
    for(let i=0;i<7;i++){
      const main=i===0;
      const t=main?.90+.018*sin(time*.48):.24+.76*((i*.381+time*(.022+i*.0025))%1);
      const x=origin+(w-origin)*t;
      const b=bands[(i*9)%bands.length];
      const start=x-(w-origin)*(main?.31:.135);
      const yAt=q=>elevation(q,b)-(main?scale*(phone?.28:.5)*clamp((q-start)/(x-start))**1.5:0);
      const y=yAt(x);
      const grad=ctx.createLinearGradient(start,0,x,0);
      grad.addColorStop(0,'rgba(85,147,255,0)');grad.addColorStop(1,'rgba(59,136,255,.78)');
      ctx.beginPath();for(let q=start;q<x;q+=5)ctx.lineTo(q,yAt(q));
      ctx.lineTo(x,y);ctx.strokeStyle=grad;ctx.stroke();
      star(x,y,main?(phone?6:10):2.6);
    }
    for(let i=0;i<80;i++){
      const x=((i*.618+time*.003)%1)*w, y=base+scale*(.47*sin(i*31)+.06*cos(time*.5+i));
      const height=!phone && i>=45 ? mix(12,base,.5+.47*sin(i*11+time*.09)) : y;
      ctx.fillStyle='rgba(95,156,251,'+(.22+.16*cos(time+i))+')';
      ctx.beginPath();ctx.arc(x,height,.5+.33*Math.abs(sin(i)),0,2*PI);ctx.fill();
    }
    if(mouse.power>.01)glow(mouse.x,mouse.y,phone?29:50,mouse.power*.85);
    if(!phone){
      for(let i=0;i<12;i++){
        const z=sin(i*5+time*.35)*16;
        ctx.strokeStyle=i%5?'rgba(105,164,255,.065)':'rgba(239,147,222,.10)';
        ctx.beginPath();ctx.moveTo(w*.65,h+15);
        ctx.bezierCurveTo(w*.78,h-130+z,w*.94,h+30+z,w+20,h-245+i*9);
        ctx.moveTo(-20,h-100+i*5);ctx.bezierCurveTo(w*.12,h-54+z,w*.12,h+20,w*.32,h+5);
        ctx.stroke();
      }
    }
    drawOnion();
  }
  function tick(now){
    if(now-last>=1000/45){
      const dt=Math.min((now-last)/1000,.06);
      time+=dt; last=now;
      mouse.x=mix(mouse.x,target.x,1-exp(-16*dt));
      mouse.y=mix(mouse.y,target.y,1-exp(-16*dt));
      mouse.power=mix(mouse.power,target.active,1-exp(-(target.active?9:3.6)*dt));
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    window.dispatchEvent(new CustomEvent('meteor-motion',{detail:{paused}}));
    if(paused || document.hidden)leave();
    toggle.hidden=false;
    toggle.classList.toggle('still',paused);
    toggle.title=paused?'播放流星动画':'暂停流星动画';
    toggle.setAttribute('aria-label',toggle.title);
    if(!paused && !document.hidden) frame=requestAnimationFrame(tick);
  }
  toggle.addEventListener('click',()=>{
    paused=!paused;
    try {localStorage.setItem('meteorMotion',paused?'off':'on')}catch{}
    update();
  });
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',e=>{if(e.matches){paused=true;update()}});
  measure();update();
  const observer=new ResizeObserver(measure);
  observer.observe(canvas); observer.observe(avatar); observer.observe(intro);
  new MutationObserver(measure).observe(document.querySelector('.essay-list'), {
    subtree:true,attributes:true,attributeFilter:['hidden']
  });
})();
