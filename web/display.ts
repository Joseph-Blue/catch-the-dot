type Display = {quality:'high'|'lite', height:1080|720|540, rate:60|30};
const master:Display={quality:'high',height:1080,rate:60};
const $=(id:string)=>document.getElementById(id)!;
const key='catch-the-dot-display';

function source(d:Display,cc:boolean){
  const name=cc?'film':'clean';
  if(d.quality==='high' && d.height===1080 && d.rate===60) return '/'+name+'.mp4';
  return '/media/'+name+'-'+d.height+'-'+d.rate+'-'+d.quality+'.mp4';
}
function read():Display {
  try{
    const d=JSON.parse(localStorage.getItem(key)??'null');
    if(d && [1080,720,540].includes(d.height) && [30,60].includes(d.rate) &&
       ['high','lite'].includes(d.quality))return d;
  }catch{ /* Private windows may disable storage. */ }
  return {...master};
}

export function displayChoices(isFilm:boolean,files:string[],paired:boolean,change:()=>void){
  const available=new Set(['/film.mp4','/clean.mp4',...files]);
  const supports=(d:Display)=>!isFilm || (available.has(source(d,true)) && (!paired || available.has(source(d,false))));
  let selected=read(),liveWidth=0;
  if(!supports(selected))selected={...master};
  const buttons=[...$('settingsPanel').querySelectorAll<HTMLButtonElement>('.choices button')];
  function candidate(button:HTMLButtonElement):Display {
    const field=button.parentElement!.dataset.option!;
    return {...selected,[field]:field==='quality'?button.value:Number(button.value)};
  }
  function update(){
    const {height,rate,quality}=selected;
    const size=liveWidth?Math.round(liveWidth*9/16):height;
    const status=(isFilm?(quality==='high'?'高清':'省流'):'实时渲染')+' · '+(liveWidth||height*16/9)+' × '+size+' · '+rate+' FPS';
    $('qualityRow').hidden=!isFilm;
    $('resolutionLabel').textContent=size+'p';
    $('settingsInfo').textContent=status;
    $('settings').title=status;
    $('frames').title='当前帧 · '+rate+' fps · 逗号 / 句号逐帧查看';
    for(const button of buttons) {
      const option=button.parentElement!.dataset.option as keyof Display;
      const value=option==='height'?size:selected[option];
      button.setAttribute('aria-pressed',String(button.value===String(value)));
      button.disabled=!supports(candidate(button));
    }
  }
  function apply(next:Display){
    selected=next;
    try{localStorage.setItem(key,JSON.stringify(selected))}catch{}
    update();
    change();
  }
  for(const button of buttons) {
    button.onclick=()=>{
      if(button.getAttribute('aria-pressed')==='true')return;
      if(button.parentElement!.dataset.option==='height')liveWidth=0;
      apply(candidate(button));
    };
  }
  update();
  return {
    src:(cc:boolean)=>source(selected,cc),
    get rate(){return selected.rate},
    get width(){return liveWidth||selected.height*16/9},
    customWidth(width:number){liveWidth=width;update()},
    fallback(src:string){available.delete(src);apply({...master})},
  };
}
