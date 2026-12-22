(() => {
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const euro=n=>'€'+Math.round(n).toLocaleString('en-US');
  const select=(q,key,id)=>all(q).forEach(b=>b.setAttribute('aria-pressed',b.dataset[key]===String(id)));
  const animate=(ms,update)=>{
    if(reduced.matches){update(1);return ()=>{}}
    const start=performance.now();
    let frame;
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-start)/ms));
      update(1-(1-t)**3);
      if(t<1)frame=requestAnimationFrame(tick);
    }
    tick(start);return ()=>cancelAnimationFrame(frame);
  };
  function reveal(section,start){
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){observer.disconnect();$(section).classList.add('arrived');start()}
    },{rootMargin:'0px 0px -12% 0px'});
    observer.observe($(section));
  }
  reveal('#flight',()=>animate(1300,t=>$('#assets-surveyed').textContent=Math.round(601*t)));

  // Interpolate only for the chart. The CAGR is the publisher's reported figure.
  const amounts=[11.50,12.99,...Array.from({length:9},(_,i)=>12.99*Math.pow(46.29/12.99,(i+1)/9))];
  const points=amounts.map((n,i)=>[22+i*49.4,133-n*2.22]);
  const path='M'+points.map(pair=>pair.join(',')).join(' L');
  $('.sea-line').setAttribute('d','M'+points.slice(1).map(pair=>pair.join(',')).join(' L'));
  $('.sea-area').setAttribute('d',path+' V133 H22Z');
  const pointText=i=>(2025+i)+'  ·  $'+amounts[i].toFixed(2)+'B  ·  '+(i===0?'estimate':i===1||i===10?'forecast':'interpolated');
  const info=$('#point-info');
  function showPoint(i){
    info.hidden=false;info.textContent=pointText(i);
    info.style.left=Math.max(0,Math.min(100,10*i))+'%';
    info.style.transform='translateX(-'+i*10+'%)';
    info.style.top=i>7?'59%':'12%';
    all('.dots circle').forEach((c,j)=>c.classList.toggle('selected',j===i));
  }
  $('.dots').innerHTML='<path stroke="#0778c4" stroke-width="3" d="M'+points[0]+' L'+points[1]+'"/>'+points.map(([x,y],i)=>
    '<circle cx="'+x+'" cy="'+y+'" r="'+(i===0||i===10?5.8:3.3)+'" tabindex="0" role="img" aria-label="'+pointText(i)+'"/>').join('');
  all('.dots circle').forEach((c,i)=>{
    c.onfocus=()=>showPoint(i);
    c.onblur=()=>info.hidden=true;
  });
  $('.plot').onpointermove=e=>{
    const box=$('.plot svg').getBoundingClientRect();
    showPoint(Math.max(0,Math.min(10,Math.round(((e.clientX-box.left)/box.width*540-22)/49.4))));
  };
  $('.plot').onpointerleave=()=>info.hidden=true;
  all('[data-market]').forEach(btn=>btn.onclick=()=>{
    const mode=btn.dataset.market;
    select('[data-market]','market',mode);
    $('#growth').hidden=mode!=='growth';$('#scope').hidden=mode!=='scope';info.hidden=true;
  });

  // Each row is a share of one proposed sale, not a historical return.
  const models=[
    {price:2000,unit:'trial',parts:[['Gross profit',800],['Transport & tests',500],['Technical crew',400],['Equipment',200],['Insurance',100]]},
    {price:500,unit:'aircraft',parts:[['Gross profit',400],['Support & admin',100]]}
  ];
  const colors=['#0867b2','#28b4c5','#e4a544','#899bbb','#b7cce4'];
  const ring=$('.ring svg'),buttons=$('#legend');
  const sectors=colors.map((color,i)=>{
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    for(const [k,v] of Object.entries({cx:110,cy:110,r:94,fill:'none',stroke:color,'stroke-width':25,pathLength:100,transform:'rotate(-90 110 110)'}))c.setAttribute(k,v);
    c.onpointerenter=()=>highlight(i);c.onclick=()=>toggleSlice(i);
    ring.append(c);return c;
  });
  let model=0,base=[0,0,0,0,0],shownMargin=0,shownProfit=0,stop=()=>{},pin=-1,hover=-1;
  function center(value,name,money){
    $('#share').textContent=Math.round(value)+'%';$('#slice-name').textContent=name;$('#profit').textContent=euro(money);
  }
  function highlight(i){
    hover=i;
    const row=models[model].parts[i];
    if(row)center(100*row[1]/models[model].price,i?row[0]:'Gross margin',row[1]);
    else center(shownMargin,'Gross margin',shownProfit);
    sectors.forEach((c,j)=>c.style.opacity=i<0||i===j?1:.32);
    all('#legend button').forEach((b,j)=>{b.classList.toggle('hot',j===i);b.setAttribute('aria-pressed',j===pin)});
  }
  function toggleSlice(i){pin=i===pin?-1:i;highlight(pin)}
  $('#legend').onpointerleave=ring.onpointerleave=()=>highlight(pin);
  function setUnit(id,animated=true){
    stop();model=id;pin=-1;
    const {price,unit,parts}=models[id];
    select('[data-unit]','unit',id);
    $('#price').innerHTML=euro(price)+' <small>/ '+unit+'</small>';
    buttons.replaceChildren();
    parts.forEach(([name,cost],i)=>{
      const b=document.createElement('button');
      b.innerHTML='<i style="background:'+colors[i]+'"></i><span>'+name+'</span><b>'+euro(cost)+'</b>';
      b.onpointerenter=b.onfocus=()=>highlight(i);b.onblur=()=>highlight(pin);
      b.onclick=()=>toggleSlice(i);buttons.append(b);
    });
    const from=base.slice(),start=shownProfit;
    const to=colors.map((_,i)=>(parts[i]?.[1]||0)*100/price);
    const draw=t=>{
      let offset=0;
      base=from.map((n,i)=>n+(to[i]-n)*t);
      sectors.forEach((c,i)=>{
        const len=base[i];
        c.style.display=len<.6?'none':'';
        c.setAttribute('stroke-dasharray',Math.max(0,len-.55)+' 100');
        c.setAttribute('stroke-dashoffset',-offset);offset+=len;
      });
      shownMargin=base[0];shownProfit=start+(parts[0][1]-start)*t;
      if(hover<0)center(shownMargin,'Gross margin',shownProfit);
    };
    highlight(-1);
    if(animated)stop=animate(760,draw);else draw(1);
  }
  const copy=[
    'Agree on image quality with an inspection firm, then compare both aircraft on the same seawall route.',
    'After repeatable field tests, offer manufacturers the rotor design and technical support for a fee per aircraft.',
    'Supply individual Magnus blades and service kits so operators can replace a damaged blade and reuse the rest of the rotor.'
  ];
  function stage(i,change=true){
    select('[data-stage]','stage',i);$('#stage-copy').textContent=copy[i];
    if(change&&i<2)setUnit(i);
  }
  all('[data-stage]').forEach((b,i)=>b.onclick=()=>stage(i));
  all('[data-unit]').forEach((b,i)=>b.onclick=()=>stage(i));
  setUnit(0,false);
  reveal('#economics',()=>{
    base.fill(0);shownProfit=0;setUnit(model);
  });
})();
