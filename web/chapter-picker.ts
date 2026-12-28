import {chapters} from '../src/chapters';
import {chapterLabel} from './chapter-titles';

export function bindChapterPicker(clock:(seconds:number)=>string,seek:(index:number)=>void){
  const trigger=document.getElementById('chapters')!;
  const time=document.getElementById('chapterTime')!;
  const name=document.getElementById('chapterName')!;
  const menu=document.getElementById('chapterMenu') as HTMLDialogElement;
  const list=document.getElementById('chapterList')!;
  const rows=chapters.map(([start],index)=>{
    const row=document.createElement('button'),stamp=document.createElement('span');
    row.setAttribute('role','option');
    row.setAttribute('aria-selected','false');
    row.tabIndex=-1;
    row.value=String(start);
    stamp.textContent=clock(start);
    row.append(stamp,' '+chapterLabel(index));
    row.onclick=()=>{
      menu.close();
      seek(index);
    };
    list.append(row);
    return row;
  });

  // Playback can cross a chapter boundary while the user browses the list.
  let selected=0,focused=0,pageSize=9;
  function display(index:number){
    rows[selected].setAttribute('aria-selected','false');
    selected=index;
    rows[index].setAttribute('aria-selected','true');
    time.textContent=clock(chapters[index][0]);
    name.textContent=chapterLabel(index);
    trigger.setAttribute('aria-label','跳转到章节，'+time.textContent+' '+name.textContent);
  }
  function place(){
    if(!menu.open)return;
    const rect=trigger.getBoundingClientRect();
    const {clientWidth:w,clientHeight:h}=document.documentElement;
    const above=rect.top,below=h-rect.bottom,rowHeight=rows[0].offsetHeight;
    // Leave room for a 10px viewport margin, 8px gap and the dialog's 12px frame.
    pageSize=Math.max(1,Math.min(9,Math.floor((Math.max(above,below)-30)/rowHeight)));
    list.style.height=pageSize*rowHeight+'px';
    menu.style.left=Math.max(10,Math.min(rect.left+(rect.width-menu.offsetWidth)/2,w-menu.offsetWidth-10))+'px';
    menu.style.top=(above>=below?rect.top-8-menu.offsetHeight:rect.bottom+8)+'px';
  }
  function focus(index:number){
    rows[focused].tabIndex=-1;
    focused=Math.max(0,Math.min(index,rows.length-1));
    rows[focused].tabIndex=0;
    rows[focused].focus({preventScroll:true});
    rows[focused].scrollIntoView({block:'nearest'});
  }
  function open(){
    trigger.setAttribute('aria-expanded','true');
    menu.showModal();
    place();
    focus(selected);
    list.scrollTop=(selected-Math.floor(pageSize/2))*rows[selected].offsetHeight;
  }
  trigger.onclick=open;
  trigger.onkeydown=e=>{
    if(e.key!=='ArrowDown' && e.key!=='ArrowUp')return;
    e.preventDefault();
    open();
  };
  menu.onkeydown=e=>{
    switch(e.key){
      case 'ArrowDown': focus(focused+1); break;
      case 'ArrowUp': focus(focused-1); break;
      case 'Home': focus(0); break;
      case 'End': focus(rows.length-1); break;
      case 'PageDown': focus(focused+pageSize); break;
      case 'PageUp': focus(focused-pageSize); break;
      default:return;
    }
    e.preventDefault();
  };
  menu.onclick=e=>{if(e.target===menu)menu.close()};
  menu.onclose=()=>trigger.setAttribute('aria-expanded','false');
  window.addEventListener('resize',place);
  window.addEventListener('scroll',place,{passive:true});
  display(0);
  return display;
}
