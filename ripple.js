/* ===== 鼠标涟漪（水波纹，波纹调大） ===== */
(function(){
  var cv=document.createElement('canvas');
  cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:120';
  document.body.appendChild(cv);
  var ctx=cv.getContext('2d');
  var ripples=[];
  function resize(){cv.width=window.innerWidth;cv.height=window.innerHeight;}
  resize();window.addEventListener('resize',resize);
  var lastR=0;
  window.addEventListener('mousemove',function(e){
    var now=Date.now();
    if(now-lastR<55)return;lastR=now;
    ripples.push({x:e.clientX,y:e.clientY,r:8,maxR:120,alpha:.5,lw:2});
  });
  function draw(){
    ctx.clearRect(0,0,cv.width,cv.height);
    ripples=ripples.filter(function(r){return r.alpha>0;});
    for(var i=0;i<ripples.length;i++){
      var r=ripples[i];
      r.r+=(r.maxR-r.r)*0.05+1.4;
      r.alpha-=0.013;
      var a=Math.max(0,r.alpha);
      // 外圈
      ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,Math.PI*2);
      ctx.strokeStyle='rgba(110,180,230,'+a+')';ctx.lineWidth=r.lw;ctx.stroke();
      // 内圈（更淡）
      ctx.beginPath();ctx.arc(r.x,r.y,r.r*0.55,0,Math.PI*2);
      ctx.strokeStyle='rgba(150,210,245,'+(a*0.7)+')';ctx.lineWidth=r.lw*0.7;ctx.stroke();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
