type Display = {quality:'high'|'lite', height:2160|1080|720|540, rate:60|30};
export type Movies = {film?:number,clean?:number,film4k?:number,clean4k?:number,media?:string[]};
const master:Display={quality:'high',height:1080,rate:60};
const uhd:Display={quality:'high',height:2160,rate:60};
const $=(id:string)=>document.getElementById(id)!;
const key='catch-the-dot-display';
const modeKey='catch-the-dot-mode';
const formats:Display[]=[];
for(const height of [1080,720,540] as const)
  for(const rate of [60,30] as const)
    for(const quality of ['high','lite'] as const) formats.push({height,rate,quality});
const movieFormats=[...formats,uhd];
const previewFormats:Display[]=[...formats,uhd,{...uhd,rate:30}];

function source(d:Display,cc:boolean){
  const name=cc?'film':'clean';
  if(d.height===2160)return '/'+name+'-4k.mp4';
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

export function displayChoices(isFilm:boolean,files:Movies,change:()=>void,try4k=false){
  const available=new Set(files.media);
  if(files.film)available.add('/film.mp4');
  if(files.clean)available.add('/clean.mp4');
  if(files.film4k)available.add('/film-4k.mp4');
  if(files.clean4k)available.add('/clean-4k.mp4');
  const hasMovie=(cc:boolean)=>available.has(source(master,cc)) || available.has(source(uhd,cc));
  let optimized=true,captions=!isFilm || hasMovie(true),liveWidth=0;
  try{optimized=localStorage.getItem(modeKey)!=='standard'}catch{}
  // A folder may contain just the master and one share copy. Keep the clicked
  // option fixed and find a playable combination for the remaining controls.
  function ranked(d:Display){
    const options=isFilm ? movieFormats.filter(f=>available.has(source(f,captions))) : [...previewFormats];
    const hasPair=(f:Display)=>hasMovie(!captions) && available.has(source(f,!captions));
    return options.sort((a,b)=>
      Number(a.height!==d.height)-Number(b.height!==d.height) ||
      Number(a.rate!==d.rate)-Number(b.rate!==d.rate) ||
      Number(a.quality!==d.quality)-Number(b.quality!==d.quality) ||
      Number(hasPair(b))-Number(hasPair(a)) ||
      Math.abs(a.height-d.height)-Math.abs(b.height-d.height)
    );
  }
  let preferred=try4k?uhd:read(),selected=ranked(preferred)[0],choices:Display[];
  const buttons=[...$('settingsPanel').querySelectorAll<HTMLButtonElement>('.choices button')];
  const optionOf=(button:HTMLButtonElement)=>button.parentElement!.dataset.option as keyof Display|'mode';
  function candidate(field:keyof Display,value:string){
    // There is one native 4K file per caption track. Don't silently change
    // resolution when the user clicks 30 FPS or a lower bitrate.
    if(isFilm && selected.height===2160 && field!=='height' && String(selected[field])!==value)return;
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
    $('settingsSummary').textContent=`${size===2160?'4K':size+'P'} ${rate} ${optimized?'优化':'标准'}`;
    $('settings').title='画面设置 · '+status;
    $('frames').title='当前帧 · '+rate+' fps · 逗号 / 句号逐帧查看';
    for(const button of buttons) {
      const option=optionOf(button);
      button.setAttribute('aria-pressed',String(button.value===String(active[option])));
      button.disabled=option!=='mode' && !candidate(option,button.value);
      if(button.value==='2160')button.title=button.disabled
        ? '没有可用的'+(captions?'带字幕':'无字幕')+' 4K 成片' : '3840 × 2160';
    }
  }
  function apply(next:Display){
    preferred=selected=next;
    // Trying 4K should not force it on the next visit or in the other player.
    if(next.height!==2160)try{localStorage.setItem(key,JSON.stringify(selected))}catch{}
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
    get src(){return source(selected,captions)},
    get optimized(){return optimized},
    get rate(){return selected.rate},
    get width(){return liveWidth||selected.height*16/9},
    get missing4k(){return isFilm && preferred.height===2160 && selected.height!==2160},
    hasMaster:(cc:boolean)=>available.has(source(master,cc)),
    setCaptions(cc:boolean){
      if(!isFilm)return false;
      const clock=hasMovie(cc)?cc:!cc;
      if(captions!==clock){
        captions=clock;
        // Keep the preferred size when only one caption track has a 4K file.
        selected=ranked(preferred)[0];
        update();
      }
      return captions===cc;
    },
    customWidth(width:number){liveWidth=width;update()},
    reducePreview(){
      if(isFilm || (liveWidth||selected.height*16/9)<3840)return false;
      liveWidth=0;
      preferred=selected=master;
      update();
      change();
      return true;
    },
    fallback(src:string){
      available.delete(src);
      if(!hasMovie(captions)){
        if(!hasMovie(!captions))return false;
        captions=!captions;
      }
      selected=ranked(master)[0];
      update();
      change();
      return true;
    },
  };
}
