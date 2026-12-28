type Frame={number:number,source:HTMLCanvasElement|HTMLVideoElement};

export function bindFrameMenu(player:HTMLElement,current:()=>Frame,revisionHash:string|undefined,notice:(text:string,ms:number)=>void){
  const menu=document.getElementById('frameMenu') as HTMLDialogElement;
  const copyFrame=document.getElementById('copyFrame') as HTMLButtonElement;
  const copyHash=document.getElementById('copyHash') as HTMLButtonElement;
  const save=document.getElementById('saveFrame') as HTMLButtonElement;
  const snapshot=document.createElement('canvas');
  let snapshotName='';

  player.addEventListener('contextmenu',e=>{
    if(e.target instanceof Element && e.target.closest('dialog:not(#frameMenu),a,input'))return;
    e.preventDefault();
    // Only the screenshot is frozen. Read the frame number when Copy is clicked.
    const {number,source}=current();
    const video=source instanceof HTMLVideoElement;
    copyFrame.disabled=number<0;
    save.disabled=copyFrame.disabled || (video && source.readyState<2);
    if(!save.disabled){
      snapshotName='稳稳地接住你 - #'+String(number).padStart(5,'0')+'.png';
      snapshot.width=video?source.videoWidth:source.width;
      snapshot.height=video?source.videoHeight:source.height;
      snapshot.getContext('2d')!.drawImage(source,0,0);
    }
    if(!menu.open)menu.showModal();
    menu.focus({preventScroll:true});
    menu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
  });
  menu.onclick=e=>{if(e.target===menu)menu.close()};
  menu.onclose=()=>{
    if(!menu.open)snapshot.width=snapshot.height=0;
  };
  window.addEventListener('resize',()=>menu.close());
  menu.onkeydown=e=>{
    if(e.key!=='ArrowDown' && e.key!=='ArrowUp')return;
    e.preventDefault();
    const items=[...menu.querySelectorAll<HTMLElement>('button:enabled,a')];
    const index=items.findIndex(item=>item===document.activeElement);
    if(index<0){items[e.key==='ArrowDown'?0:items.length-1].focus();return}
    items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
  };
  async function copy(value:string,label:string){
    menu.close();
    try{
      await navigator.clipboard.writeText(value);
      notice('已复制'+label+' '+value,1400);
    }catch{
      notice('无法写入剪贴板，'+label+'为 '+value,3000);
    }
  }
  copyFrame.onclick=()=>copy(String(current().number),'帧号');
  if(revisionHash){
    copyHash.disabled=false;
    copyHash.onclick=()=>copy(revisionHash,'提交号');
  }
  save.onclick=()=>{
    const name=snapshotName;
    snapshot.toBlob(blob=>{
      if(!blob){notice('截图生成失败',2400);return}
      const link=document.createElement('a');
      link.download=name;
      link.href=URL.createObjectURL(blob);
      link.click();
      window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    },'image/png');
    menu.close();
  };
}
