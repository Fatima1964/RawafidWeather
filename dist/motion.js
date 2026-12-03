import { easeOut, landSquash, rng } from './vendor/anidoodle.js';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
export function land(token, layer, seed) {
  if (reduced.matches || !token.animate) return;
  const frames = Array.from({length:31}, (_, frame) => {
    const [sx, sy] = landSquash(frame, 15);
    const y = frame < 15 ? -24*(1-(frame/15)**2) : -5*Math.sin(Math.PI*Math.min(1,(frame-15)/15));
    return {transform:'translateY('+y+'px) scale('+sx+','+sy+')'};
  });
  token.querySelector('img').animate(frames,{duration:510,easing:'linear'});
  const random = rng(seed);
  for (let i=0;i<7;i++) {
    const dot=document.createElement('span');
    dot.className='spark';
    dot.style.left=token.style.left;
    dot.style.top=token.style.top;
    dot.style.background=['#fff3a6','#fff','#fdbd64'][i%3];
    layer.append(dot);
    const angle=(i+random()*.3)*2*Math.PI/7;
    const radius=24+18*random();
    const trail=Array.from({length:12},(_,f)=>{
      const t=f/11,d=radius*easeOut(t);
      return {transform:'translate('+Math.cos(angle)*d+'px,'+(-10+Math.sin(angle)*d)+'px) scale('+(1-t*.8)+')',opacity:1-t};
    });
    const animation=dot.animate(trail,{duration:480,delay:200,fill:'backwards'});
    animation.onfinish=()=>dot.remove();
    animation.oncancel=()=>dot.remove();
  }
}

// Every frame is a pure function of the frame number and the canvas size.
// Three wind strokes follow the sea breeze beside the illustrated sailboat.
export function animateSea(canvas) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  const size=()=>{
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(window.devicePixelRatio||1,2);
    const w=Math.round(rect.width*scale),h=Math.round(rect.height*scale);
    if(canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
  };
  const observer=new ResizeObserver(size);observer.observe(canvas);size();
  const entries=[{x:140,y:236,w:27,phase:0},{x:157,y:240,w:22,phase:.26},{x:178,y:234,w:16,phase:.47}];
  function draw(frame) {
    ctx.setTransform(canvas.width/760,0,0,canvas.height/510,0,0);
    ctx.clearRect(0,0,760,510);
    entries.forEach(({x,y,w,phase})=>{
      const t=(frame/140+phase)%1;
      ctx.globalAlpha=.7*Math.sin(Math.PI*t);
      const drift=easeOut(t)*9;
      ctx.strokeStyle='#f5ffff';ctx.lineWidth=1.7;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(x+drift,y);
      ctx.bezierCurveTo(x+drift+w*.3,y-2,x+drift+w*.7,y+3,x+drift+w,y);
      ctx.stroke();
    });
    ctx.globalAlpha=1;
  }
  let visible=true,frameId=0,previous=-1;
  function loop(now) {
    const frame=Math.floor(now*24/1000);
    if(frame!==previous){draw(frame);previous=frame;}
    frameId=requestAnimationFrame(loop);
  }
  function run() {
    cancelAnimationFrame(frameId);
    if(reduced.matches || !visible || document.hidden) {draw(0);return;}
    frameId=requestAnimationFrame(loop);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run();}).observe(canvas);
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',run);
  run();
}
