(() => {
  const select = q => document.querySelector(q);
  const wake = select('.wake g');
  for (let i=0;i<17;i++) {
    const path = document.createElementNS(wake.namespaceURI,'path');
    path.setAttribute('d', 'M-5 '+(221+i*14)+' C192 '+(206+i*19)+' 207 '+(574-i*12)+' 540 350 S1110 '+(60+i*35)+' 1445 '+(300+i*9));
    wake.append(path);
  }

  const play = select('#pitch-play'), player = select('#pitch-player'), close = select('#pitch-close');
  const direct = select('#pitch-direct');
  const source = new URL('https://player.bilibili.com/player.html');
  // Replace the test clip's identifiers together when the competition film is ready.
  source.search = new URLSearchParams({isOutside:'true', aid:'497651138', bvid:'BV1BK411L7DJ', cid:'177974677', p:1, autoplay:1}).toString();
  direct.href='https://www.bilibili.com/video/'+source.searchParams.get('bvid')+'/';
  function release(returnFocus=false) {
    if (player.hidden) return;
    player.replaceChildren();
    player.hidden=close.hidden=true;
    play.hidden=false;
    if (returnFocus) play.focus({preventScroll:true});
  }
  play.addEventListener('click',()=>{
    const frame = document.createElement('iframe');
    frame.title='Bilibili test video';
    frame.allow='autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen=true;
    frame.src=source.href;
    player.replaceChildren(frame);
    play.hidden=true;
    player.hidden=close.hidden=false;
    close.focus({preventScroll:true});
  });
  close.addEventListener('click',()=>release(true));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !player.hidden && !document.fullscreenElement)release(true);
  });
  new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting && !document.fullscreenElement) release();
  }).observe(select('#about'));
  window.addEventListener('pagehide',()=>release());

  const observer = new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.classList.toggle('seen',entry.isIntersecting);
    }
  });
  for(const block of document.querySelectorAll('#about, .principles')) observer.observe(block);
})();
