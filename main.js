/* ===== 电脑版 / 手机版 模式 自动判断 + 手动切换 ===== */
let isMobileMode=false;
function detectDevice(){
  const ua=navigator.userAgent;
  const mobUA=/Android|webOS|iPhone|iPad|iPod|BlackBerry|Windows Phone|IEMobile|Opera Mini|Mobile/i.test(ua);
  const coarse=(navigator.maxTouchPoints>0)&&window.matchMedia('(pointer:coarse)').matches;
  return mobUA||coarse;
}
function applyMode(mode){
  isMobileMode=(mode==='mobile');
  const css=document.getElementById('mobileCss');
  const icon=document.getElementById('modeIcon');
  if(css)css.disabled=!isMobileMode;
  if(icon)icon.textContent=isMobileMode?'📱':'🖥️';
  document.documentElement.classList.toggle('is-mobile',isMobileMode);
  try{localStorage.setItem('xjyMode',mode);}catch(e){}
}
function initMode(){
  let saved='';
  try{saved=localStorage.getItem('xjyMode')||'';}catch(e){}
  applyMode(saved? saved : (detectDevice()?'mobile':'desktop'));
  const btn=document.getElementById('modeToggle');
  if(btn)btn.addEventListener('click',()=>applyMode(isMobileMode?'desktop':'mobile'));
}
initMode();
/* ===== i18n ===== */
let lang='zh';
document.querySelectorAll('[data-en]').forEach(el=>{ el.dataset.zh=el.textContent; });
document.querySelectorAll('[data-en-placeholder]').forEach(el=>{ el.dataset.zhPlaceholder=el.getAttribute('placeholder'); });
function applyLang(){
  document.querySelectorAll('[data-en]').forEach(el=>{
    el.textContent = lang==='en' ? el.dataset.en : el.dataset.zh;
  });
  document.querySelectorAll('[data-en-placeholder]').forEach(el=>{
    el.setAttribute('placeholder', lang==='en' ? el.getAttribute('data-en-placeholder') : el.dataset.zhPlaceholder);
  });
  document.getElementById('langLabel').textContent = lang==='zh' ? 'EN' : '中';
}
document.getElementById('langToggle').addEventListener('click',()=>{
  lang = lang==='zh' ? 'en' : 'zh';
  applyLang();
});

/* ===== 经历卡片：自动循环、悬停加速、点击放大 ===== */
const experienceMarquee=document.querySelector('.exp-marquee');
const experienceDialog=document.getElementById('experienceDialog');
const experienceDialogClose=document.getElementById('experienceDialogClose');
const experienceDialogTime=document.getElementById('experienceDialogTime');
const experienceDialogTitle=document.getElementById('experienceDialogTitle');
const experienceDialogDesc=document.getElementById('experienceDialogDesc');
const experienceDialogTags=document.getElementById('experienceDialogTags');

function openExperience(card){
  experienceDialogTime.textContent=card.querySelector('.exp-time')?.textContent||'';
  experienceDialogTitle.textContent=card.querySelector('.exp-title')?.textContent||'';
  experienceDialogDesc.textContent=card.querySelector('.exp-desc')?.textContent||'';
  experienceDialogTags.replaceChildren(...[...card.querySelectorAll('.exp-tag')].map(tag=>tag.cloneNode(true)));
  experienceDialog.showModal();
}

if(experienceMarquee){
  const originalCards=[...experienceMarquee.querySelectorAll('.exp-card')];
  originalCards.forEach(card=>{
    card.tabIndex=0;
    card.setAttribute('role','button');
    card.setAttribute('aria-label','查看经历详情：'+(card.querySelector('.exp-title')?.textContent||''));
    card.addEventListener('click',()=>openExperience(card));
    card.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();openExperience(card);}
    });
  });
  originalCards.forEach(card=>{
    const clone=card.cloneNode(true);
    clone.tabIndex=-1;
    clone.setAttribute('aria-hidden','true');
    experienceMarquee.appendChild(clone);
  });
  const setMarqueeSpeed=rate=>{
    const animation=experienceMarquee.getAnimations()[0];
    if(animation)animation.updatePlaybackRate(rate);
  };
  experienceMarquee.addEventListener('pointerenter',()=>setMarqueeSpeed(3.4));
  experienceMarquee.addEventListener('pointerleave',()=>setMarqueeSpeed(1));
}
experienceDialogClose?.addEventListener('click',()=>experienceDialog.close());
experienceDialog?.addEventListener('click',event=>{
  const rect=experienceDialog.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)experienceDialog.close();
});


/* ===== Fullpage 纵向导航 ===== */
const slidesTrack=document.getElementById('slidesTrack');
const topNav=[...document.querySelectorAll('.top-nav .dot')];
const mobileDockButtons=[...document.querySelectorAll('.mobile-dock [data-go]')];
const projectsGrid=document.getElementById('projectsGrid');
const SLIDE_COUNT=5;
let currentSlide=0,isLocked=false,lastWheelAt=0;
let touchStartY=0,isTouching=false,lastTouchAt=0;
const TOUCH_THRESHOLD=50,TOUCH_THROTTLE_MS=750;
let isIntroActive=true;
let isFoxGuideActive=false;
const slides=[...document.querySelectorAll('.slide')];

function updateBackgroundVideo(activeIndex){
  slides.forEach((slide,index)=>{
    const video=slide.querySelector('.bg-video');
    if(!video)return;
    if(index===activeIndex&&!document.hidden){
      video.preload='auto';
      video.play().catch(()=>{});
    }else{
      video.pause();
      if(index===activeIndex+1)video.preload='metadata';
    }
  });
}

const goToSlide=idx=>{
  if(idx<0||idx>=SLIDE_COUNT)return;
  if(idx===currentSlide)return;
  currentSlide=idx;isLocked=true;
  topNav.forEach((d,i)=>{d.classList.toggle('active', idx===i+1);});
  mobileDockButtons.forEach(button=>button.classList.toggle('is-active',Number(button.dataset.go)===idx));
  slidesTrack.classList.add('is-moving');
  slidesTrack.style.transform=`translate3d(0,${-idx*100}vh,0)`;
  updateBackgroundVideo(idx);
  setTimeout(()=>{isLocked=false},1500);
};
const navigateByDir=dir=>{
  if(isIntroActive||isFoxGuideActive||isLocked)return;
  if(dir==='next'){if(currentSlide<SLIDE_COUNT-1)goToSlide(currentSlide+1)}
  else{if(currentSlide>0)goToSlide(currentSlide-1)}
};
const handleWheel=e=>{
  if(isIntroActive||isFoxGuideActive||isLocked)return;
  // 在项目作品滚动列表内滚轮只滚动列表，不触发整屏翻页
  const t=e.target;
  if(t&&t.closest&&t.closest('.projects-grid'))return;
  const now=Date.now();
  if(now-lastWheelAt<750)return;
  if(Math.abs(e.deltaY)<18)return;
  lastWheelAt=now;
  navigateByDir(e.deltaY>0?'next':'prev');
};
const handleTouchStart=e=>{
  if(!isMobileMode)return;
  if(isIntroActive)return;
  if(e.target.closest('a,button,input,textarea,.projects-grid,.gallery-columns,.contact-layout'))return;
  isTouching=true;touchStartY=e.touches[0].clientY;
};
const handleTouchEnd=e=>{
  if(!isTouching)return;isTouching=false;
  if(isIntroActive)return;
  const endY=e.changedTouches[0].clientY;const dY=touchStartY-endY;
  if(Math.abs(dY)<TOUCH_THRESHOLD)return;
  const now=Date.now();if(now-lastTouchAt<TOUCH_THROTTLE_MS)return;lastTouchAt=now;
  navigateByDir(dY>0?'next':'prev');
};

/* ===== Init ===== */
const updateAppHeight=()=>{const h=window.visualViewport?.height||window.innerHeight;document.documentElement.style.setProperty('--app-height',h+'px');};
updateAppHeight();
window.addEventListener('resize',updateAppHeight);
document.addEventListener('visibilitychange',()=>updateBackgroundVideo(currentSlide));

const introOverlay=document.getElementById('introOverlay');
const orientationGuide=document.getElementById('orientationGuide');
const orientationFullscreen=document.getElementById('orientationFullscreen');
const orientationContinue=document.getElementById('orientationContinue');
const foxGuide=document.getElementById('foxGuide');
const foxGuideText=document.getElementById('foxGuideText');
const foxGuideSkip=document.getElementById('foxGuideSkip');
let foxGuideTimer=0;

function finishFoxGuide(interacted=false){
  if(!isFoxGuideActive)return;
  isFoxGuideActive=false;
  clearTimeout(foxGuideTimer);
  if(interacted&&foxGuide&&foxGuideText){
    foxGuide.classList.add('is-complete');
    foxGuideText.textContent=lang==='en'?'Interaction complete ✓ Scroll to explore':'互动完成 ✓ 向下探索我的作品';
    setTimeout(()=>foxGuide.classList.remove('is-active'),650);
  }else{
    foxGuide?.classList.remove('is-active');
  }
}

function startFoxGuide(){
  isFoxGuideActive=true;
  foxGuide?.classList.add('is-active');
  foxGuideTimer=setTimeout(()=>finishFoxGuide(false),3200);
}

function registerFoxInteraction(){
  if(isFoxGuideActive)finishFoxGuide(true);
}

window.addEventListener('pointermove',registerFoxInteraction,{passive:true});
window.addEventListener('touchmove',registerFoxInteraction,{passive:true});
foxGuideSkip?.addEventListener('click',()=>finishFoxGuide(false));

function updateOrientationGuide(force=false){
  if(!orientationGuide)return;
  const portrait=isMobileMode&&matchMedia('(orientation:portrait)').matches;
  const dismissed=orientationGuide.dataset.dismissed==='true';
  const visible=portrait&&!dismissed&&(force||!isIntroActive);
  orientationGuide.classList.toggle('is-visible',visible);
  orientationGuide.setAttribute('aria-hidden',String(!visible));
}
async function enterLandscapeFullscreen(){
  orientationGuide.dataset.dismissed='true';
  try{await document.documentElement.requestFullscreen?.();}catch(error){}
  try{await screen.orientation?.lock?.('landscape');}catch(error){}
  updateOrientationGuide();
}
orientationFullscreen?.addEventListener('click',enterLandscapeFullscreen);
orientationContinue?.addEventListener('click',()=>{
  orientationGuide.dataset.dismissed='true';
  updateOrientationGuide();
});
matchMedia('(orientation:portrait)').addEventListener?.('change',()=>{
  if(matchMedia('(orientation:landscape)').matches&&orientationGuide)orientationGuide.dataset.dismissed='false';
  updateOrientationGuide();
});

document.getElementById('introEnterBtn').addEventListener('click',()=>{
  if(!isIntroActive)return;
  isIntroActive=false;
  introOverlay.classList.add('is-leaving');
  introOverlay.setAttribute('aria-hidden','true');
  setTimeout(()=>{introOverlay.hidden=true},920);
  window.dispatchEvent(new Event('xjy:entered'));
  updateBackgroundVideo(currentSlide);
  setTimeout(startFoxGuide,260);
  setTimeout(()=>updateOrientationGuide(true),180);
  // 进入网站后自动播放背景音乐（利用本次点击的用户手势，浏览器不会拦截）
  startMusicOnce();
});

mobileDockButtons.forEach(button=>button.addEventListener('click',()=>{
  if(!isIntroActive&&!isFoxGuideActive)goToSlide(Number(button.dataset.go));
}));
mobileDockButtons[0]?.classList.add('is-active');

/* ===== 背景音乐控制 ===== */
const bgm=document.getElementById('bgm');
const musicToggle=document.getElementById('musicToggle');
const musicIcon=document.getElementById('musicIcon');
const volumeWrap=document.getElementById('volumeWrap');
const volumeSlider=document.getElementById('volumeSlider');
if(bgm){bgm.volume=0.3;}
let musicStarted=false;
function startMusicOnce(){
  if(!bgm||musicStarted)return;
  musicStarted=true;
  bgm.currentTime=0;
  bgm.play().then(updateMusicUI).catch(()=>{musicStarted=false;});
}
function updateMusicUI(){
  if(!bgm)return;
  const playing=!bgm.paused;
  if(musicIcon)musicIcon.textContent=playing?'🎶':'🎵';
  if(musicToggle)musicToggle.classList.toggle('playing',playing);
}
/* 相册交互：悬停/长按加速，轻点暂停，双击全屏查看 */
function photoTrackAnimation(track){
  return track.getAnimations().find(animation=>animation.animationName==='scrollUp'||animation.animationName==='scrollDown');
}
function setPhotoTrackRate(track,rate){
  if(track.dataset.paused==='true')return;
  const animation=photoTrackAnimation(track);
  if(animation)animation.updatePlaybackRate(rate);
}
function togglePhotoTrack(track){
  const animation=photoTrackAnimation(track);
  if(!animation)return;
  const shouldResume=track.dataset.paused==='true';
  track.dataset.paused=String(!shouldResume);
  if(shouldResume){
    animation.play();
    animation.updatePlaybackRate(track.closest('.photo-col')?.matches(':hover')?3.5:1);
  }else{
    animation.pause();
  }
}
const galleryImages=[];
const galleryImageSources=new Set();
document.querySelectorAll('.photo-item img').forEach(image=>{
  if(!galleryImageSources.has(image.src)){
    galleryImageSources.add(image.src);
    galleryImages.push(image);
  }
});
const photoViewer=document.getElementById('photoViewer');
const photoViewerImage=document.getElementById('photoViewerImage');
const photoViewerTitle=document.getElementById('photoViewerTitle');
const photoViewerStage=document.getElementById('photoViewerStage');
let photoViewerIndex=0,photoScale=1,photoX=0,photoY=0,pinchStartDistance=0,pinchStartScale=1;
function renderPhotoTransform(){
  if(photoViewerImage)photoViewerImage.style.transform=`translate3d(${photoX}px,${photoY}px,0) scale(${photoScale})`;
}
function resetPhotoTransform(){photoScale=1;photoX=0;photoY=0;renderPhotoTransform();}
function showPhoto(index){
  if(!galleryImages.length||!photoViewerImage)return;
  photoViewerIndex=(index+galleryImages.length)%galleryImages.length;
  const source=galleryImages[photoViewerIndex];
  photoViewerImage.src=source.currentSrc||source.src;
  photoViewerImage.alt=source.alt;
  photoViewerTitle.textContent=source.alt;
  resetPhotoTransform();
}
function openPhoto(source){
  const index=galleryImages.findIndex(image=>image.src===source.src);
  showPhoto(index<0?0:index);
  photoViewer?.showModal();
}
function closePhoto(){photoViewer?.close();resetPhotoTransform();}
document.getElementById('photoViewerClose')?.addEventListener('click',closePhoto);
document.getElementById('photoViewerPrev')?.addEventListener('click',()=>showPhoto(photoViewerIndex-1));
document.getElementById('photoViewerNext')?.addEventListener('click',()=>showPhoto(photoViewerIndex+1));
photoViewer?.addEventListener('click',event=>{if(event.target===photoViewer)closePhoto();});
photoViewer?.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft')showPhoto(photoViewerIndex-1);
  if(event.key==='ArrowRight')showPhoto(photoViewerIndex+1);
});
photoViewerStage?.addEventListener('touchstart',event=>{
  if(event.touches.length===2){
    pinchStartDistance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);
    pinchStartScale=photoScale;
  }
},{passive:true});
photoViewerStage?.addEventListener('touchmove',event=>{
  if(event.touches.length!==2||!pinchStartDistance)return;
  const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);
  photoScale=Math.min(4,Math.max(1,pinchStartScale*distance/pinchStartDistance));
  renderPhotoTransform();
  event.preventDefault();
},{passive:false});
photoViewerImage?.addEventListener('dblclick',()=>{photoScale=photoScale>1?1:2;photoX=0;photoY=0;renderPhotoTransform();});

document.querySelectorAll('.photo-col').forEach(column=>{
  const track=column.querySelector('.photo-track');
  if(!track)return;
  track.dataset.paused='false';
  column.addEventListener('pointerenter',()=>setPhotoTrackRate(track,3.5));
  column.addEventListener('pointerleave',()=>setPhotoTrackRate(track,1));
  let holdTimer=0,held=false;
  column.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse')return;
    held=false;
    holdTimer=setTimeout(()=>{held=true;setPhotoTrackRate(track,3.5);},420);
  });
  const endHold=()=>{clearTimeout(holdTimer);if(held)setPhotoTrackRate(track,1);};
  column.addEventListener('pointerup',endHold);
  column.addEventListener('pointercancel',endHold);
  column.addEventListener('pointerleave',endHold);
  column.querySelectorAll('.photo-item').forEach(item=>{
    const image=item.querySelector('img');
    if(!image)return;
    let clickTimer=0;
    item.title='轻点暂停或继续，双击放大查看';
    item.addEventListener('click',()=>{
      if(held)return;
      clearTimeout(clickTimer);
      clickTimer=setTimeout(()=>togglePhotoTrack(track),260);
    });
    item.addEventListener('dblclick',event=>{
      event.preventDefault();
      clearTimeout(clickTimer);
      const animation=photoTrackAnimation(track);
      if(animation)animation.pause();
      track.dataset.paused='true';
      openPhoto(image);
    });
  });
});

if(musicToggle){musicToggle.addEventListener('click',()=>{
  if(!bgm)return;
  if(bgm.paused){musicStarted=true;bgm.play();}else{bgm.pause();}
  updateMusicUI();
  if(volumeWrap)volumeWrap.classList.toggle('show');
});}
if(volumeSlider){volumeSlider.addEventListener('input',()=>{
  if(bgm)bgm.volume=parseFloat(volumeSlider.value);
});}

window.addEventListener('wheel',handleWheel,{passive:true});
window.addEventListener('touchstart',handleTouchStart,{passive:true});
window.addEventListener('touchend',handleTouchEnd,{passive:true});
topNav.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(!isIntroActive&&!isFoxGuideActive)goToSlide(parseInt(a.dataset.go));}));
window.addEventListener('keydown',e=>{
  if(isIntroActive)return;
  if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();navigateByDir('next')}
  else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();navigateByDir('prev')}
  else if(e.key==='Home'&&!isFoxGuideActive){goToSlide(0)}
  else if(e.key==='End'&&!isFoxGuideActive){goToSlide(SLIDE_COUNT-1)}
  else if(e.key==='Escape'&&experienceDialog?.open){experienceDialog.close();}
});
goToSlide(0);
