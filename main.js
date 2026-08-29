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
const projectsGrid=document.getElementById('projectsGrid');
const SLIDE_COUNT=5;
let currentSlide=0,isLocked=false,lastWheelAt=0;
let touchStartY=0,isTouching=false,lastTouchAt=0;
const TOUCH_THRESHOLD=50,TOUCH_THROTTLE_MS=750;
let isIntroActive=true;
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
    }
  });
}

const goToSlide=idx=>{
  if(idx<0||idx>=SLIDE_COUNT)return;
  if(idx===currentSlide)return;
  currentSlide=idx;isLocked=true;
  topNav.forEach((d,i)=>{d.classList.toggle('active', idx===i+1);});
  slidesTrack.classList.add('is-moving');
  slidesTrack.style.transform=`translate3d(0,${-idx*100}vh,0)`;
  updateBackgroundVideo(idx);
  setTimeout(()=>{isLocked=false},1500);
};
const navigateByDir=dir=>{
  if(isIntroActive||isLocked)return;
  if(dir==='next'){if(currentSlide<SLIDE_COUNT-1)goToSlide(currentSlide+1)}
  else{if(currentSlide>0)goToSlide(currentSlide-1)}
};
const handleWheel=e=>{
  if(isIntroActive||isLocked)return;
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
document.getElementById('introEnterBtn').addEventListener('click',()=>{
  if(!isIntroActive)return;
  isIntroActive=false;
  introOverlay.classList.add('is-leaving');
  introOverlay.setAttribute('aria-hidden','true');
  setTimeout(()=>{introOverlay.hidden=true},920);
  window.dispatchEvent(new Event('xjy:entered'));
  updateBackgroundVideo(currentSlide);
  // 进入网站后自动播放背景音乐（利用本次点击的用户手势，浏览器不会拦截）
  if(bgm){bgm.play().then(updateMusicUI).catch(()=>{});}
});

/* ===== 背景音乐控制 ===== */
const bgm=document.getElementById('bgm');
const musicToggle=document.getElementById('musicToggle');
const musicIcon=document.getElementById('musicIcon');
const volumeWrap=document.getElementById('volumeWrap');
const volumeSlider=document.getElementById('volumeSlider');
if(bgm){bgm.volume=0.3;}
function updateMusicUI(){
  if(!bgm)return;
  const playing=!bgm.paused;
  if(musicIcon)musicIcon.textContent=playing?'🎶':'🎵';
  if(musicToggle)musicToggle.classList.toggle('playing',playing);
}
/* 相册交互：悬停加速，双击当前照片列暂停或继续 */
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
document.querySelectorAll('.photo-col').forEach(column=>{
  const track=column.querySelector('.photo-track');
  if(!track)return;
  track.dataset.paused='false';
  column.addEventListener('pointerenter',()=>setPhotoTrackRate(track,3.5));
  column.addEventListener('pointerleave',()=>setPhotoTrackRate(track,1));
  column.querySelectorAll('.photo-item').forEach(item=>{
    item.title='双击暂停或继续滚动';
    item.addEventListener('dblclick',event=>{
      event.preventDefault();
      togglePhotoTrack(track);
    });
  });
});

if(musicToggle){musicToggle.addEventListener('click',()=>{
  if(!bgm)return;
  if(bgm.paused){bgm.play();}else{bgm.pause();}
  updateMusicUI();
  if(volumeWrap)volumeWrap.classList.toggle('show');
});}
if(volumeSlider){volumeSlider.addEventListener('input',()=>{
  if(bgm)bgm.volume=parseFloat(volumeSlider.value);
});}

window.addEventListener('wheel',handleWheel,{passive:true});
window.addEventListener('touchstart',handleTouchStart,{passive:true});
window.addEventListener('touchend',handleTouchEnd,{passive:true});
topNav.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(!isIntroActive)goToSlide(parseInt(a.dataset.go));}));
window.addEventListener('keydown',e=>{
  if(isIntroActive)return;
  if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();navigateByDir('next')}
  else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();navigateByDir('prev')}
  else if(e.key==='Home'){goToSlide(0)}
  else if(e.key==='End'){goToSlide(SLIDE_COUNT-1)}
  else if(e.key==='Escape'&&experienceDialog?.open){experienceDialog.close();}
});
goToSlide(0);
