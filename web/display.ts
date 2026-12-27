type Display = {quality:'high'|'lite', height:1080|720|540, rate:60|30};
const master:Display={quality:'high',height:1080,rate:60};
const $=(id:string)=>document.getElementById(id)!;
const key='catch-the-dot-display';
const modeKey='catch-the-dot-mode';
const formats:Display[]=[];
for(const height of [1080,720,540] as const)
  for(const rate of [60,30] as const)
    for(const quality of ['high','lite'] as const) formats.push({height,rate,quality});

function source(d:Display,cc:boolean){
  const name=cc?'film':'clean';
  if(d.quality==='high' && d.height===1080 && d.rate===60) return '/'+name+'.mp4';
  return '/media/'+name+'-'+d.height+'-'+d.rate+'-'+d.quality+'.mp4';
}
function read():Display {
  try{
    const d=JSON.parse(localStorage.getItem(key)??'null');
    return formats.find(f=>f.height===d?.height && f.rate===d.rate && f.quality===d.quality) ?? master;
  }catch{ /* Private windows may disable storage. */ }
  return master;
}

export function displayChoices(isFilm:boolean,files:string[],paired:boolean,change:()=>void){
  const available=new Set(['/film.mp4','/clean.mp4',...files]);
  let optimized=true, captions=true, liveWidth=0;
  try{optimized=localStorage.getItem(modeKey)!=='standard'}catch{}
  // A folder may contain just the master and one share copy. Keep the clicked
  // option fixed and find a playable combination for the remaining controls.
  function ranked(d:Display){
    const options=formats.filter(f=>!isFilm || available.has(source(f,captions)));
    const hasPair=(f:Display)=>paired && available.has(source(f,!captions));
    return options.sort((a,b)=>
      Number(a.height!==d.height)-Number(b.height!==d.height) ||
      Number(a.rate!==d.rate)-Number(b.rate!==d.rate) ||
      Number(a.quality!==d.quality)-Number(b.quality!==d.quality) ||
      Number(hasPair(b))-Number(hasPair(a)) ||
      Math.abs(a.height-d.height)-Math.abs(b.height-d.height)
    );
  }
  let preferred=read(),selected=ranked(preferred)[0],choices:Display[];
  const buttons=[...$('settingsPanel').querySelectorAll<HTMLButtonElement>('.choices button')];
  const optionOf=(button:HTMLButtonElement)=>button.parentElement!.dataset.option as keyof Display|'mode';
  function candidate(field:keyof Display,value:string){
    return choices.find(f=>String(f[field])===value);
  }
  function update(){
    choices=ranked(selected);
    const {height,rate,quality}=selected;
    const size=liveWidth?Math.round(liveWidth*9/16):height;
    const active={...selected,height:size,mode:optimized?'optimized':'standard'};
    const status=(isFilm?(quality==='high'?'高清':'省流'):'实时渲染')+' · '+(liveWidth||height*16/9)+' × '+size+' · '+rate+' FPS';
    $('qualityRow').hidden=!isFilm;
    $('settingsInfo').textContent=status;
    $('settings').title=status;
    $('frames').title='当前帧 · '+rate+' fps · 逗号 / 句号逐帧查看';
    for(const button of buttons) {
      const option=optionOf(button);
      button.setAttribute('aria-pressed',String(button.value===String(active[option])));
      button.disabled=option!=='mode' && !candidate(option,button.value);
    }
  }
  function apply(next:Display){
    preferred=selected=next;
    try{localStorage.setItem(key,JSON.stringify(selected))}catch{}
    update();
    change();
  }
  for(const button of buttons) {
    button.onclick=()=>{
      if(button.getAttribute('aria-pressed')==='true')return;
      const option=optionOf(button);
      if(option==='mode'){
        optimized=button.value==='optimized';
        try{localStorage.setItem(modeKey,button.value)}catch{}
        update();
        change();
        return;
      }
      if(option==='height')liveWidth=0;
      const next=candidate(option,button.value);
      if(next)apply(next);
    };
  }
  update();
  return {
    src:(cc:boolean)=>source(selected,cc),
    get optimized(){return optimized},
    get rate(){return selected.rate},
    get width(){return liveWidth||selected.height*16/9},
    setCaptions(cc:boolean){
      if(!isFilm || captions===(cc || !paired))return;
      captions=cc || !paired;
      // Don't overwrite an explicit choice just because its counterpart is missing.
      selected=ranked(preferred)[0];
      update();
    },
    customWidth(width:number){liveWidth=width;update()},
    fallback(src:string){
      available.delete(src);
      selected=master;
      update();
      change();
    },
  };
}
