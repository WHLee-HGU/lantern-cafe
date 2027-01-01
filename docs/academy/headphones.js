// Measured on each cropped cutout, not the original image. A scarf, tail or
// raised paw can put the center of a face well away from the sprite center.
// [horizontal offset, ear height, half-span, crown height, tilt in radians]
const fit={
 cat:[0.144,0.367,0.288,0.125,-0.11],
 dino:[0.093,0.297,0.309,0.058,-0.19],
 sprout:[-0.042,0.5,0.407,0.268,-0.08],
 rice:[0,0.437,0.37,-0.023,-0.02],
 puff:[0,0.431,0.421,-0.017,-0.02],
 fox:[0.031,0.4,0.37,0.143,0],
 otter:[0.046,0.31,0.37,-0.002,-0.055],
 owl:[-0.021,0.422,0.401,0.126,0],
 bear:[-0.062,0.376,0.385,0.038,0],
 professor:[0,0.45,0.439,0.123,0],
 ta1:[0.007,0.483,0.42,0.247,0],
 ta2:[-0.041,0.418,0.365,0.169,0]
};
const ink='#352e32',leather='#335453',trim='#779284',gold='#f2bd64',cream='#fff1cf';

function dot(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function moon(c){
 c.beginPath();c.arc(0,0,10,.22*Math.PI,1.35*Math.PI);
 c.bezierCurveTo(-6,0,0,7,8,6);
 c.fillStyle=gold;c.fill();
 dot(c,5,-6,3,cream);
}
function cup(c,side,span){
 c.save();c.translate(side*span,0);c.rotate(-side*.15);
 const size=Math.min(1,span/102);
 c.scale(side*size,size);
 c.strokeStyle=ink;c.lineWidth=5;
 const patch=(x,y,w,h,r,color)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();c.stroke();
 };
 patch(-23,-34,32,68,14,'#6d554d');
 patch(-13,-30,33,59,15,leather);
 c.translate(4,-1);moon(c);
 c.restore();
}
// For photos and drawings we do not know where the face is. Attach a small
// headphone pin to the clear paper margin instead of drawing over the image.
function pin(c,anchorX,anchorY,h){
 c.translate(Math.min(142,anchorX+13),Math.max(h-376,anchorY-22));
 dot(c,0,0,31,cream);dot(c,0,0,28,ink);dot(c,0,0,25,leather);
 c.strokeStyle=gold;c.lineWidth=5;c.lineCap='round';
 c.beginPath();c.arc(0,0,15,Math.PI,2*Math.PI);c.stroke();
 for(const side of [-1,1]){
  c.fillStyle=gold;c.beginPath();c.roundRect(side*15-5,-3,10,16,4);c.fill();
 }
 c.scale(.75,.75);moon(c);
}

export function drawFocus(c,p,w,h,anchorX=w/2,anchorY=0){
 const id=(!p.avatar||p.avatar==='staff')&&['professor','ta1','ta2'].includes(p.role)?p.role:p.avatar;
 c.save();
 if(id==='bunny'){
  // This drawing already wears a band and two pink ear pads.
  c.translate(-.352*w,.517*h);
  dot(c,0,0,18,ink);dot(c,0,0,14,leather);moon(c);
 }else if(Object.hasOwn(fit,id)){
  const [offset,ear,half,crown,angle]=fit[id];
  const x=half*w,rise=(ear-crown)*h;
  c.translate(offset*w,ear*h);c.rotate(angle);
  // Place the arch behind ears, sprouts, spikes and hats. Only the
  // soft pads sit over the face. The far pad of the dinosaur is occluded.
  c.save();c.globalCompositeOperation='destination-over';c.lineCap='round';
  c.beginPath();c.moveTo(-x,0);
  const bend=id==='rice'?.28:.62,splay=id==='rice'?.78:1.02;
  c.bezierCurveTo(-x*splay,-rise*.62,-x*bend,-rise,0,-rise);
  c.bezierCurveTo(x*bend,-rise,x*splay,-rise*.62,x,0);
  for(const [color,weight] of [[trim,4],[leather,13],[ink,21],[cream,25]]){
   c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  c.restore();
  cup(c,-1,x);
  if(id!=='dino')cup(c,1,x);
 }else pin(c,anchorX,anchorY,h);
 c.restore();
}
