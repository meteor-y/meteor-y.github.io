(() => {
  const pet = document.querySelector('.companion');
  const stage = pet.querySelector('.cat-stage');
  const svg = pet.querySelector('.kitten');
  const status = pet.querySelector('.pet-feedback');
  const tool = name => pet.querySelector('[data-do="'+name+'"]');
  const album = pet.querySelector('.pet-album');
  const article = document.querySelector('.reader article');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(-1, Math.min(1,n));
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
  const secrets = {
    cuddle:['顺着额头摸一摸','蹭蹭你的手'],
    nose:['连续点三次鼻尖','小小喷嚏'],
    ears:['挠耳朵，再摸尾巴','耳听八方'],
    toes:['试试两次击掌','梅花爪印'],
    feast:['连喂三条小鱼','饱饱的小肚子'],
    catch:['陪它玩球，点中三次','最佳守门员'],
    wish:['轻点星星吊坠','接住一颗流星'],
    lotus:['点一下主页的莲花','莲花来信'],
    nap:['趁它睡着时摸头','梦里有鱼'],
    night:['晚上十点后叫醒它','夜读搭子'],
    page:['翻动随笔目录','翻页小助手'],
    quote:['在随笔里选中一句话','圈出喜欢的句子'],
    finish:['陪它一起读完随笔','读到最后一行']
  };
  const found = new Set((read('meteor-stars')||'').split(',').filter(k=>Object.hasOwn(secrets,k)));
  function showStars(){
    album.replaceChildren();
    const title = document.createElement('p');
    title.textContent='星团的收藏 · '+found.size+' / '+Object.keys(secrets).length;
    const ul=document.createElement('ul');
    for(const [key,[hint,name]] of Object.entries(secrets)){
      const li=document.createElement('li');
      li.classList.toggle('found',found.has(key));
      li.textContent=found.has(key)? name : hint;
      ul.append(li);
    }
    album.append(title,ul);
  }
  function discover(key){
    if(!key || found.has(key)) return false;
    found.add(key);
    save('meteor-stars',[...found].join(','));
    if(!album.hidden)showStars();
    return true;
  }

  let progress=0, finished=false, active='', sleeping=false;
  let idleAt=Date.now(), timer, lastTip=0;
  let quiet=reduced.matches || read('meteorMotion')==='off';
  function resting(){
    if(sleeping) return '星团睡着了…';
    if(article) return finished ? '陪你读完啦' : '星团陪读 · '+progress+'%';
    return '星团';
  }
  function describe(){
    status.textContent=resting();
    tool('sleep').title=sleeping?'叫醒星团':'打个盹';
    tool('sleep').setAttribute('aria-label',tool('sleep').title);
  }
  function scatter(symbol='✦'){
    if(quiet) return;
    const tray=pet.querySelector('.motes');
    tray.replaceChildren();
    for(let i=0;i<9;i++){
      const el=document.createElement('span');
      el.textContent=symbol;
      el.style.setProperty('--dx',(-43+Math.random()*86)*stage.offsetWidth/100+'px');
      el.style.setProperty('--dy',(-40-Math.random()*56)*stage.offsetHeight/100+'px');
      el.style.setProperty('--color',pick(symbol==='♡'?['#ef7897','#e698b9']:['#699aea','#edb245','#b091e2']));
      el.style.setProperty('--spin',(Math.random()*70-35)+'deg');
      el.style.animationDelay=i*.038+'s';
      el.addEventListener('animationend',()=>el.remove(),{once:true});
      tray.append(el);
    }
  }
  function react(action,message,secret='',symbol='',ms=2100){
    clearTimeout(timer);
    if(active) pet.classList.remove(active);
    active=action;
    // Restart the same gesture when visitors tap twice.
    void stage.offsetWidth;
    pet.classList.add(action);
    const unlocked=discover(secret);
    if(symbol || unlocked)scatter(symbol||'✦');
    status.textContent=unlocked?'✦ '+secrets[secret][1]:message;
    timer=setTimeout(()=>{
      pet.classList.remove(active);
      active='';
      describe();
    },ms);
  }

  // A short synthesized chirp only after the visitor explicitly enables sound.
  let audio, audible=false;
  function chirp(low=false){
    if(!audible || !audio || document.hidden) return;
    const now=audio.currentTime, osc=audio.createOscillator(), amp=audio.createGain();
    const f=low?245:530;
    osc.frequency.setValueAtTime(f*.76,now);
    osc.frequency.exponentialRampToValueAtTime(f*1.34,now+.115);
    osc.frequency.exponentialRampToValueAtTime(f*.72,now+.46);
    osc.type='triangle';
    amp.gain.setValueAtTime(.0001,now);
    amp.gain.exponentialRampToValueAtTime(.042,now+.075);
    amp.gain.exponentialRampToValueAtTime(.0001,now+.48);
    osc.connect(amp).connect(audio.destination);
    osc.start(); osc.stop(now+.5);
  }
  function setSleep(on){
    sleeping=on;
    pet.classList.toggle('asleep',on);
    describe();
    if(on) stopBall();
    else {
      idleAt=Date.now();
      const hour=new Date().getHours();
      react('stretch','伸个懒腰～',hour>=22||hour<5?'night':'');
    }
  }

  // The ball travels in SVG coordinates, so catching it works at every size.
  const toy=pet.querySelector('.toy');
  let playing=false, ballTimer, ballFrame, lastFrame=0;
  let bx=26,by=185,vx=110,vy=-165,hits=0;
  let drag=null;
  function positionBall(){
    toy.setAttribute('transform','translate('+bx+' '+by+')');
    look();
  }
  function stopBall(){
    playing=false;drag=null;
    clearTimeout(ballTimer);
    cancelAnimationFrame(ballFrame);
    pet.classList.remove('playing');
  }
  function roll(now){
    if(!playing || quiet || document.hidden)return;
    const dt=Math.min(.04,(now-lastFrame)/1000);
    lastFrame=now;
    if(drag===null){
      vy+=460*dt;
      bx+=vx*dt;by+=vy*dt;
      if(bx<20||bx>243){bx=Math.max(20,Math.min(243,bx));vx*=-1}
      if(by>=188){by=188;vy=-Math.min(200,Math.max(80,vy*.68))}
      if(by<20){by=20;vy=Math.abs(vy)}
      positionBall();
    }
    ballFrame=requestAnimationFrame(roll);
  }
  function toss(){
    clearTimeout(ballTimer);
    ballTimer=setTimeout(stopBall,24000);
    vx=(bx<130?1:-1)*(85+Math.random()*45);
    vy=-170;
    if(quiet){bx=bx<130?224:32;by=180;positionBall()}
  }
  function play(){
    stopBall();hits=0;
    playing=true;
    bx=32;by=180;
    pet.classList.add('playing');
    positionBall();toss();
    react('wave','抓住小球，拖着玩');
    if(!quiet)ballFrame=requestAnimationFrame(roll);
  }
  function trackBall(event){
    const r=svg.getBoundingClientRect();
    bx=Math.max(20,Math.min(243,(event.clientX-r.left)*260/r.width));
    by=Math.max(20,Math.min(188,(event.clientY-r.top)*216/r.height));
    positionBall();
  }
  function catchBall(){
    drag=null;
    hits++;
    if(hits===3){
      stopBall();
      react('jump','抓到了！','catch','✦');
    } else {
      toss();
      react('pounce','接住了 · '+hits+' / 3');
    }
    chirp();
  }
  let lastHit=0,lastPart='',repeat=0,lastEar=0,fish=0;
  function interact(part){
    idleAt=Date.now();
    if(sleeping){
      if(part==='head' || part==='stroke')react('dreaming','梦里也在呼噜','nap','♡');
      else setSleep(false);
      return;
    }
    repeat=(part===lastPart && idleAt-lastHit<1600)?repeat+1:1;
    lastHit=idleAt;lastPart=part;
    switch(part){
      case 'ear':
        lastEar=idleAt;
        react('flick','耳朵好痒呀');
        break;
      case 'tail':
        react('swish','尾巴摇一摇',idleAt-lastEar<4500?'ears':'');
        break;
      case 'nose':
        if(repeat%3===0)react('jump','阿嚏！','nose','✧');
        else react('sing','喵呜～');
        chirp();
        break;
      case 'paw':
        react('wave','和你击掌！',repeat%2===0?'toes':'','✦');
        break;
      case 'charm':
        react('crown','一起许个愿吧','wish','✦');
        chirp();
        break;
      case 'belly':
        react('knead','踩踩奶～');
        break;
      case 'eyes':
        react('surprise','看见你了！');
        break;
      case 'chin':
      case 'stroke':
        react('happy','呼噜噜……',part==='stroke'?'cuddle':'','♡');
        chirp(true);
        break;
      default:
        react('happy',pick(['喜欢这样摸摸','再摸一下嘛','好舒服～']),'','♡');
        chirp(true);
    }
  }
  const hitPart=event=>event.target.closest('[data-part]')?.dataset.part||'head';
  let stroke=null;
  stage.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    const part=hitPart(event);
    if(part==='ball' && playing){
      drag=event.pointerId;
      clearTimeout(ballTimer);
      trackBall(event);
    }else{
      stroke={id:event.pointerId,x:event.clientX,y:event.clientY,part,distance:0};
    }
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(drag===event.pointerId){trackBall(event);return}
    if(stroke?.id!==event.pointerId)return;
    stroke.distance+=Math.hypot(event.clientX-stroke.x,event.clientY-stroke.y);
    stroke.x=event.clientX;stroke.y=event.clientY;
    if(stroke.distance>24 && !stroke.pet){
      stroke.pet=true;
      interact('stroke');
    }
  });
  stage.addEventListener('pointerup',event=>{
    if(drag===event.pointerId)catchBall();
    if(stroke?.id===event.pointerId){
      if(!stroke.pet)interact(stroke.part);
      stroke=null;
    }
  });
  stage.addEventListener('pointercancel',()=>{
    stroke=null;
    if(drag!==null){drag=null;toss()}
  });
  stage.addEventListener('click',event=>{
    if(event.detail===0)playing?catchBall():interact('head');
  });
  pet.querySelector('.pet-tools').addEventListener('click',event=>{
    const action=event.target.closest('[data-do]')?.dataset.do;
    if(!action)return;
    idleAt=Date.now();
    if(action==='stars'){
      album.hidden=!album.hidden;
      tool('stars').setAttribute('aria-expanded',String(!album.hidden));
      if(!album.hidden){
        showStars();
        if(!article)album.scrollIntoView({block:'nearest',behavior:quiet?'instant':'smooth'});
      }
      return;
    }
    if(action==='sound'){
      if(!window.AudioContext){react('flick','当前浏览器不支持音效');return}
      audio??=new AudioContext();
      audible=!audible;
      if(audible)audio.resume();
      tool('sound').setAttribute('aria-pressed',String(audible));
      tool('sound').title=audible?'关闭猫叫声':'开启猫叫声';
      tool('sound').setAttribute('aria-label',tool('sound').title);
      react('sing',audible?'喵呜～':'轻轻陪着你');
      chirp();return;
    }
    if(action==='sleep'){setSleep(!sleeping);return}
    if(sleeping)setSleep(false);
    if(action==='play')play();
    if(action==='feed'){
      stopBall();
      fish++;
      react('eat',fish%3===0?'吃饱啦':'好香的小鱼',fish%3===0?'feast':'','♡');
      chirp(true);
    }
  });
  pet.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(!album.hidden)tool('stars').click();
      stopBall();
    }
  });

  // Follow the visitor or the toy, and occasionally doze on the homepage.
  let gazeFrame=0, pointerX=0,pointerY=0;
  function look(){
    gazeFrame=0;
    if(sleeping||quiet||document.hidden)return;
    const rect=stage.getBoundingClientRect();
    const x=playing?(bx-123)/130:clamp((pointerX-rect.left-rect.width/2)/155);
    const y=playing?(by-88)/120:clamp((pointerY-rect.top-rect.height*.4)/140);
    pet.style.setProperty('--look-x',x*3+'px');
    pet.style.setProperty('--look-y',y*2+'px');
    pet.style.setProperty('--turn',x*5+'deg');
  }
  window.addEventListener('pointermove',e=>{
    pointerX=e.clientX;pointerY=e.clientY;
    if(!gazeFrame&&!quiet&&!playing)gazeFrame=requestAnimationFrame(look);
  },{passive:true});
  const setQuiet=value=>{
    quiet=value||reduced.matches;
    pet.classList.toggle('quiet',quiet);
    if(quiet)stopBall();
  };
  window.addEventListener('meteor-motion',event=>setQuiet(event.detail.paused));
  reduced.addEventListener('change',()=>setQuiet(read('meteorMotion')==='off'));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stopBall();
  });
  setQuiet(quiet);describe();
  if(!article){
    const flower=document.querySelector('.avatar-touch');
    flower.addEventListener('click',()=>{
      if(sleeping)setSleep(false);
      if(!quiet){
        flower.classList.remove('bloom');
        void flower.offsetWidth;
        flower.classList.add('bloom');
      }
      react('jump','收到你的花啦','lotus','✿');
      chirp();
    });
    const list=document.querySelector('.essay-list');
    new MutationObserver(()=>{
      if(!sleeping)react('wave','新的一页','page');
    }).observe(list,{subtree:true,attributes:true,attributeFilter:['hidden']});
    list.addEventListener('pointerenter',()=>{
      if(!quiet&&!sleeping&&!active&&Date.now()-lastTip>20000){
        lastTip=Date.now();react('flick','我陪你读吧');
      }
    });
    setInterval(()=>{
      if(quiet||document.hidden||sleeping||playing||active)return;
      const elapsed=Date.now()-idleAt;
      if(elapsed>90000)setSleep(true);
      else if(elapsed>20000)react(pick(['stretch','knead','flick']),'星团');
    },24000);
  } else {
    // The progress label changes on scroll. Avoid announcing each percentage.
    status.setAttribute('aria-live','off');
    // Notice a selection without copying or saving any text.
    let selecting=false;
    document.addEventListener('selectionchange',()=>{
      const selection=window.getSelection();
      const inside=selection && !selection.isCollapsed && article.contains(selection.anchorNode)
        && article.contains(selection.focusNode);
      if(inside&&!selecting&&!sleeping)react('crown','这一句，我也喜欢','quote','✧');
      selecting=inside;
    });
    const seen=new Set();
    let endTimer=0;
    function readProgress(){
      const box=article.getBoundingClientRect();
      const dock=matchMedia('(max-width:760px)').matches?pet.offsetHeight:0;
      const travel=box.height-innerHeight+dock;
      const ratio=travel>0?Math.max(0,Math.min(1,(dock-box.top)/travel)):(box.bottom<=innerHeight+2?1:0);
      progress=Math.round(100*ratio);
      pet.style.setProperty('--progress',progress+'%');
      if(!active && status.textContent!==resting())describe();
      if(finished)return;
      for(const threshold of [25,50,75]){
        if(progress>=threshold&&!seen.has(threshold)){
          seen.add(threshold);
          if(!quiet&&!sleeping&&!active&&progress<threshold+5)react(threshold===50?'stretch':'flick','读到 '+progress+'% 啦');
        }
      }
      if(box.bottom<=innerHeight+2&&!document.hidden){
        if(!endTimer)endTimer=setTimeout(()=>{
          finished=true;
          if(sleeping){discover('finish');return}
          react('finish','读完啦，击个掌！','finish','✦',3500);
        },travel>0?1250:6000);
      }else{clearTimeout(endTimer);endTimer=0}
    }
    window.addEventListener('scroll',readProgress,{passive:true});
    window.addEventListener('resize',readProgress);
    document.addEventListener('visibilitychange',readProgress);
    new ResizeObserver(readProgress).observe(article);
    readProgress();
  }
})();
