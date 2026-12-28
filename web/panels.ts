export function showRevision(revision:string) {
  const value=document.getElementById('revisionValue')!;
  const copy=document.getElementById('copyRevision') as HTMLButtonElement;
  const notice=document.getElementById('copyNotice')!;
  const hash=revision.match(/^[a-f0-9]{7}(?=（|$)/i)?.[0];
  value.textContent=hash ?? revision;
  if(!hash)return;
  // Keep the working tree status visible, but outside the copy target.
  copy.after(revision.slice(hash.length));
  copy.hidden=false;
  const title=copy.title;
  let timer=0;
  copy.onclick=async()=>{
    clearTimeout(timer);
    try{
      await navigator.clipboard.writeText(hash);
      copy.dataset.result='copied';
      copy.title='已复制提交号';
    }catch{
      window.getSelection()?.selectAllChildren(value);
      copy.dataset.result='manual';
      copy.title='已选中，请手动复制';
    }
    notice.textContent=copy.title;
    timer=window.setTimeout(()=>{
      delete copy.dataset.result;
      copy.title=title;
      notice.textContent='';
    },copy.dataset.result==='copied'?1500:3200);
  };
  return hash;
}

export function bindPanels(isPlaying:()=>boolean, pause:()=>void, resume:()=>void, staticSite:boolean):void {
  const player=document.getElementById('player')!;
  const aboutLinks=player.querySelectorAll<HTMLAnchorElement>('a[aria-controls="aboutPage"]');
  const shortcutButtons=player.querySelectorAll<HTMLButtonElement>('button[aria-controls="shortcuts"]');
  const settings=document.getElementById('settings') as HTMLButtonElement;
  const about=document.getElementById('aboutPage') as HTMLDialogElement;
  const panel=document.getElementById('settingsPanel') as HTMLDialogElement;
  const menu=document.getElementById('frameMenu') as HTMLDialogElement;
  const chapterMenu=document.getElementById('chapterMenu') as HTMLDialogElement;
  const shortcuts=document.getElementById('shortcuts') as HTMLDialogElement;
  // The local server accepts deep paths. Static hosting shares one HTML document.
  const aboutPath='/2178/about';
  const atAbout=()=>staticSite ? location.hash==='#about' : location.pathname.replace(/\/$/,'')===aboutPath;
  const aboutURL=()=>staticSite ? location.pathname+location.search+'#about' : aboutPath+location.search+location.hash;
  const playerURL=()=>staticSite ? location.pathname+location.search : '/2178'+location.search+location.hash;
  let resumeAfter=false, returning=false;

  function reflect() {
    player.classList.toggle('panel-open',panel.open || about.open || shortcuts.open);
    settings.setAttribute('aria-expanded',String(panel.open));
    for(const button of shortcutButtons) button.setAttribute('aria-expanded',String(shortcuts.open));
    for(const link of aboutLinks) link.setAttribute('aria-expanded',String(about.open));
  }

  // Anchor the lower edge so hidden quality options or a wrapping status
  // line change the height upwards. Leave scroll room on short displays.
  function place() {
    if(!panel.open) return;
    const rect=settings.getBoundingClientRect();
    const {clientWidth:w,clientHeight:h}=document.documentElement;
    const view=window.visualViewport;
    const x=view?.offsetLeft ?? 0, y=view?.offsetTop ?? 0;
    const width=view?.width ?? w, height=view?.height ?? h;
    // Keep a 10px viewport margin, a 4px inset from the button's right
    // edge, and at least 260px for the resolution choices when possible.
    const right=Math.min(x+width-10,Math.max(x+270,rect.right-4));
    const bottom=Math.min(y+height-10,Math.max(y+110,rect.top-8));
    panel.style.right=w-right+'px';
    panel.style.bottom=h-bottom+'px';
    panel.style.maxWidth=Math.max(0,right-x-10)+'px';
    panel.style.maxHeight=Math.max(0,bottom-y-10)+'px';
  }
  const layout=new ResizeObserver(place);
  layout.observe(settings);
  layout.observe(player);
  window.addEventListener('resize',place);
  window.addEventListener('scroll',place,{passive:true});
  window.visualViewport?.addEventListener('resize',place);
  window.visualViewport?.addEventListener('scroll',place);
  document.addEventListener('fullscreenchange',place);

  function show(dialog:HTMLDialogElement) {
    if(dialog===about) {
      // Returning via browser history must not expose a previously opened sheet.
      for(const section of about.querySelectorAll('details')) section.open=false;
    }
    // Opening by pointer should not highlight the close button. The next
    // Tab reaches it normally, and keyboard openers keep native focus order.
    const keyboard=document.activeElement?.matches(':focus-visible');
    dialog.style.outline='none';
    dialog.showModal();
    if(!keyboard) dialog.focus({preventScroll:true});
    dialog.scrollTop=0;
    reflect();
  }
  function hide(dialog:HTMLDialogElement) {
    dialog.close();
    reflect();
  }
  settings.addEventListener('click',()=>{
    if(panel.open) { hide(panel); return }
    if(about.open) return;
    show(panel);
    place();
  });
  for(const button of shortcutButtons) button.onclick=()=>{
    menu.close();
    show(shortcuts);
  };

  // Back and Forward use the same playback transition as the close button.
  function route() {
    returning=false;
    for(const link of aboutLinks) link.href=aboutURL();
    if(atAbout()) {
      if(about.open) return;
      menu.close();
      chapterMenu.close();
      shortcuts.close();
      if(panel.open) hide(panel);
      resumeAfter=isPlaying();
      if(resumeAfter) pause();
      show(about);
    } else {
      if(about.open) hide(about);
      if(resumeAfter) { resumeAfter=false; resume() }
    }
  }
  function leaveAbout() {
    if(returning || !atAbout()) return;
    if(history.state?.catchTheDotAbout && history.length>1) {
      returning=true;
      history.back();
    } else {
      // A direct link may have come from a different site.
      history.replaceState(history.state,'',playerURL());
      route();
    }
  }
  for(const link of aboutLinks) {
    link.addEventListener('pointerdown',()=>{link.href=aboutURL()});
    link.addEventListener('click',e=>{
      link.href=aboutURL();
      if(e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if(!atAbout()) history.pushState({catchTheDotAbout:true},'',link.href);
      route();
    });
  }
  window.addEventListener('popstate',route);
  if(staticSite)window.addEventListener('hashchange',route);

  for(const dialog of [about,panel,shortcuts]) {
    const close=()=>dialog===about ? leaveAbout() : hide(dialog);
    dialog.querySelector('.close')!.addEventListener('click',close);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    // The backdrop targets the dialog itself, as do the gaps inside it.
    const outside=(e:MouseEvent)=>{
      const r=dialog.getBoundingClientRect();
      return e.target===dialog && (e.clientX<r.left || e.clientX>=r.right || e.clientY<r.top || e.clientY>=r.bottom);
    };
    let downOutside=false;
    dialog.addEventListener('pointerdown',e=>{downOutside=outside(e)});
    dialog.addEventListener('click',e=>{if(downOutside && outside(e)) close()});
    dialog.addEventListener('close',()=>{
      if(dialog.open) return;
      reflect();
      if(dialog===about) leaveAbout();
    });
  }
  reflect();
  route();
}
