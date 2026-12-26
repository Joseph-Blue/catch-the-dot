export function bindPanels(isPlaying:()=>boolean, pause:()=>void, resume:()=>void):void {
  const player=document.getElementById('player')!;
  const aboutLink=document.getElementById('aboutLink') as HTMLAnchorElement;
  const settings=document.getElementById('settings') as HTMLButtonElement;
  const about=document.getElementById('aboutPage') as HTMLDialogElement;
  const panel=document.getElementById('settingsPanel') as HTMLDialogElement;
  const aboutPath='/2178/about';
  const atAbout=()=>location.pathname.replace(/\/$/,'')===aboutPath;
  const suffix=()=>location.search+location.hash;
  let resumeAfter=false, returning=false;

  function reflect() {
    player.classList.toggle('panel-open',panel.open || about.open);
    settings.setAttribute('aria-expanded',String(panel.open));
    aboutLink.setAttribute('aria-expanded',String(about.open));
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
    // edge, and at least 260px for the three resolution choices when possible.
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
    const opener=dialog===about ? aboutLink : settings;
    const keyboard=opener.matches(':focus-visible');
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

  // Back and Forward use the same playback transition as the close button.
  function route() {
    returning=false;
    aboutLink.href=aboutPath+suffix();
    if(atAbout()) {
      if(about.open) return;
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
      history.replaceState(history.state,'','/2178'+suffix());
      route();
    }
  }
  aboutLink.setAttribute('aria-controls',about.id);
  aboutLink.addEventListener('pointerdown',()=>{aboutLink.href=aboutPath+suffix()});
  aboutLink.addEventListener('click',e=>{
    aboutLink.href=aboutPath+suffix();
    if(e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    if(!atAbout()) history.pushState({catchTheDotAbout:true},'',aboutLink.href);
    route();
  });
  window.addEventListener('popstate',route);

  for(const dialog of [about,panel]) {
    const close=()=>dialog===about ? leaveAbout() : hide(panel);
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
