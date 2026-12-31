(() => {
  const pad=document.getElementById('stick'), knob=pad.lastElementChild;
  let finger=null;
  const stick=window.cafeStick={x:0,y:0,reset};
  function reset(e){
    if(e?.pointerId!==undefined && e.pointerId!==finger)return;
    finger=null;stick.x=stick.y=0;knob.style.transform='';
    pad.classList.remove('held');
  }
  function set(e){
    if(e.pointerId!==finger)return;
    const b=pad.getBoundingClientRect(),r=b.width*.32;
    const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    const len=Math.hypot(dx,dy)||1, magnitude=Math.min(1,len/r);
    const speed=Math.max(0,(magnitude-.10)/.9);
    stick.x=speed*dx/len;stick.y=speed*dy/len;
    knob.style.transform='translate('+dx/len*magnitude*r+'px,'+dy/len*magnitude*r+'px)';
  }
  pad.addEventListener('pointerdown',e=>{
    if(finger!==null||e.button!==0)return;
    e.preventDefault();finger=e.pointerId;pad.setPointerCapture(finger);
    pad.classList.add('held');set(e);
  });
  pad.addEventListener('pointermove',set);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,reset);
  addEventListener('blur',()=>reset());
  document.addEventListener('visibilitychange',()=>reset());
})();
