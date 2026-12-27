// 首屏多场景动画：靠近 → 对位 → 磁场耦合 → 供电 → 离开。仅为原理示意。
(()=>{
const box=document.querySelector('.anim');if(!box)return;
const $=s=>box.querySelector(s),cv=$('canvas'),g=cv.getContext('2d'),tabs=[...box.querySelectorAll('[data-scene]')],steps=[...box.querySelectorAll('[data-at]')];
const bat=$('.bat b'),fill=$('.bat i'),batBox=$('.bat em'),batName=$('.bat span'),btn=$('.play'),desc=$('.desc span'),more=$('.desc a');
const cache={},load=n=>{if(!cache[n]){const i=new Image();i.onload=()=>draw();i.src='assets/art/'+n+'.webp';cache[n]=i}return cache[n]};
const T=13,still=matchMedia('(prefers-reduced-motion: reduce)');
let cur=0,locked=false,t=still.matches?7.6:0,paused=still.matches,seen=true,raf=0,last=0,W=0,H=0,m=false;
const clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-Math.pow(1-x,3),inn=x=>x*x*x;
const move=t=>t<3.4?1-out(t/3.4):t>10.6?inn(clamp((t-10.6)/2.4)):0; // 1=远离 0=到位
const power=t=>clamp((t-4.2)/.9)*(1-clamp((t-10)/.5));
const CYAN='#1fe0ee';
function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;m=W<900;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);draw()}

// ── 通用绘制 ──
function backdrop(img,ax,ay,X,Y){const k=Math.max(X/ax,(W-X)/(1536-ax),Y/ay,(H-Y)/(1024-ay));g.drawImage(img,X-ax*k,Y-ay*k,1536*k,1024*k)}
function shadow(x,y,r,a){g.save();g.translate(x,y);g.scale(1,.09);const s=g.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,`rgba(0,0,0,${a})`);s.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=s;g.fillRect(-r,-r,2*r,2*r);g.restore()}
// 两个耦合面 a→b 之间的磁场；half 为耦合面半宽，horizontal 表示能量沿水平方向传递
function field(cx,a,b,half,f,horizontal,dense=1){
 if(f<=0)return;g.save();g.globalCompositeOperation='lighter';
 if(horizontal){g.translate(a,cx);g.rotate(-Math.PI/2);g.translate(0,-a);cx=0}
 const h=b-a,z=Math.max(.45,Math.min(1,half/110))*dense;
 let r=g.createLinearGradient(0,a,0,b);r.addColorStop(0,`rgba(31,224,238,${.3*f})`);r.addColorStop(.5,`rgba(31,224,238,${.08*f})`);r.addColorStop(1,`rgba(31,224,238,${.28*f})`);g.fillStyle=r;g.fillRect(cx-half*.8,a,half*1.6,h);
 g.lineCap='round';
 for(let i=1;i<=5;i++)for(const d of[-1,1]){const x=cx+d*half*i/6,q=d*Math.min(h*.5,half*.35)*.3*i;g.beginPath();g.moveTo(x,b);g.bezierCurveTo(x+q,b-h*.25,x+q,a+h*.25,x,a);
  g.setLineDash([]);g.lineWidth=1;g.strokeStyle=`rgba(31,224,238,${.22*f})`;g.stroke();g.setLineDash([Math.max(3,h*.18),Math.max(7,h*.42)]);g.lineDashOffset=t*Math.max(40,h*1.1)+i*h*.13;g.lineWidth=2.2*z;g.strokeStyle=`rgba(150,250,255,${.85*f})`;g.stroke()}
 g.setLineDash([]);
 for(let i=0;i<30*z;i++){const p=(t*(.55+(i%5)*.09)+i*.618)%1,x=cx+(((i*.381)%1)-.5)*half*1.7;g.fillStyle=`rgba(190,252,255,${f*Math.sin(p*Math.PI)})`;g.fillRect(x,b-p*h,2*z,3*z)}
 for(const y of[a,b]){g.shadowColor=CYAN;g.shadowBlur=16*f;g.fillStyle=`rgba(120,245,255,${f})`;g.fillRect(cx-half,y-1.5,half*2,3)}
 g.restore()}
function tag(x,y,tx,ty,s,a){if(a<=0)return;g.save();g.globalAlpha=a;g.font=`${m?11:13}px "PingFang SC","Microsoft YaHei",sans-serif`;const w=g.measureText(s).width+16;
 let bx=tx>x?tx:tx-w;bx=Math.max(4,Math.min(W-w-4,bx));ty=Math.max(16,Math.min(H-16,ty));
 g.strokeStyle=CYAN;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(tx>x?bx:bx+w,ty);g.stroke();g.fillStyle=CYAN;g.beginPath();g.arc(x,y,3,0,7);g.fill();
 g.fillStyle='#000d';g.fillRect(bx,ty-12,w,24);g.strokeRect(bx+.5,ty-11.5,w-1,23);g.fillStyle='#fff';g.textBaseline='middle';g.fillText(s,bx+8,ty+1);g.restore()}
const labels=()=>clamp((t-5)/.5)*(1-clamp((t-9.8)/.4));
function marks(x,y,hw){const al=clamp((t-2.4)/.6)*(1-clamp((t-4.6)/.5));if(al<=0)return;g.save();g.globalAlpha=al;g.strokeStyle=CYAN;g.lineWidth=2;for(const d of[-1,1]){const px=x+d*hw;g.beginPath();g.moveTo(px-d*14,y+6);g.lineTo(px,y+6);g.lineTo(px,y-10);g.stroke()}g.restore()}
function pad(x,y,w,h){g.fillStyle='#14171b';g.fillRect(x-w/2,y-h,w,h);g.fillStyle='#59616b';g.fillRect(x-w/2,y-h,w,1.5)}

// ── 场景 ──
function agv(){const bg=load('plate'),car=load('agvside');if(!bg.naturalWidth||!car.naturalWidth)return;
 const X=W*(m?.5:W<1200?.6:.66),Y=H*(m?.8:.82),k=Math.max(X/980,(W-X)/556,Y/730,(H-Y)/294),v=m?.84*W/1477:Math.min(.54*k,.6*W/1477);
 backdrop(bg,980,730,X,Y);
 const p=move(t),x=X+(t<3.4?p*(W-X+800*v):-p*(X+800*v)),ox=x-769*v,oy=Y-779*v,w=1536*v,h=1024*v;
 marks(X,Y,240*v);shadow(x,Y,760*v,.85);g.drawImage(car,ox,oy,w,h);
 for(const wx of[313,1225]){const cx=ox+wx*v,cy=oy+616*v;g.save();g.beginPath();g.arc(cx,cy,112*v,0,7);g.clip();g.translate(cx,cy);g.rotate((x-X)/(165*v));g.translate(-cx,-cy);g.drawImage(car,ox,oy,w,h);g.restore()}
 field(X,Y-139*v,Y-5,215*v,power(t));
 const a=labels(),d=m?22:70;
 tag(X+170*v,Y-175*v,X+170*v+d*.6,Y-430*v-20,'车载接收端',a);tag(X-190*v,Y-3,X-190*v-d,Y+(m?22:34),'地面发射端',a)}

function drone(){const bg=load('bg-drone'),sp=load('spr-drone');if(!bg.naturalWidth||!sp.naturalWidth)return;
 const X=W*(m?.5:.68),Y=H*(m?.78:.76),v=Math.min(W*(m?.8:.4)/1480,H*(m?.55:.46)/562);
 backdrop(bg,768,545,X,Y);
 const p=move(t),lift=p*(Y+100),dx=p*(t<3.4?120:-160)*(v*2),x=X+dx,y=Y-lift;
 const pw=520*v;pad(X,Y+4,pw,8);
 shadow(x,Y,620*v*(1-p*.6),.8*(1-p));
 g.drawImage(sp,x-800*v,y-824*v,1536*v,1024*v);
 if(p>.001){g.save();g.strokeStyle=`rgba(190,200,210,.35)`;g.lineWidth=1.5;for(const rx of[100,215,1220,1335]){const px=x+(rx-800)*v,py=y-(824-(rx<150||rx>1300?272:322))*v;for(let i=0;i<3;i++){g.beginPath();g.ellipse(px,py,(150-i*30)*v*(.85+.15*Math.sin(t*60+i)),9*v,0,0,7);g.stroke()}}g.restore()}
 marks(X,Y,240*v);field(X,y-134*v,Y-4,150*v,power(t));
 const a=labels();tag(x+130*v,y-175*v,x+130*v+(m?20:90),y-300*v,'机腹接收端',a);tag(X-150*v,Y-4,X-150*v-(m?30:110),Y+(m?26:40),'坪面发射端',a)}

function med(){const bg=load('bg-med'),sp=load('spr-med');if(!bg.naturalWidth||!sp.naturalWidth)return;
 const X=W*(m?.5:.7),Y=H*(m?.86:.82),v=Math.min(W*(m?.5:.3)/627,H*(m?.74:.52)/926);
 backdrop(bg,768,830,X,Y);
 const p=move(t),x=X+(t<3.4?p*(W-X+400*v):-p*(X+400*v));
 pad(X,Y+5,330*v,9);marks(X,Y,190*v);shadow(x,Y,430*v,.85);
 g.drawImage(sp,x-769*v,Y-957*v,1536*v,1024*v);
 field(X,Y-70*v,Y-4,135*v,power(t));
 const a=labels();tag(x+100*v,Y-72*v,x+340*v+(m?10:30),Y-230*v,'底部接收端',a);tag(X-120*v,Y-4,X-330*v-(m?10:40),Y-(m?-22:-36),'地面耦合板',a)}

function port(){const bg=load('bg-port'),sp=load('spr-usv');if(!bg.naturalWidth||!sp.naturalWidth)return;
 const X=W*(m?.2:.44),Y=H*(m?.74:.8),v=Math.min(W*(m?.74:.5)/1473,H*(m?.66:.5)/627);
 backdrop(bg,470,700,X,Y);
 const p=move(t),bob=Math.sin(t*2.2)*2.5,gap=Math.max(16,95*v),x0=X+gap+p*(W-X)*1.05,y0=Y+bob,cy=y0-99*v;
 const sx=x0-40*v,sy=y0-735*v;
 g.save();g.beginPath();g.rect(0,0,W,Y);g.clip();g.drawImage(sp,sx,sy,1536*v,1024*v);g.restore();
 g.save();g.translate(0,2*Y);g.scale(1,-1);g.globalAlpha=.16;g.drawImage(sp,sx,sy+bob,1536*v,1024*v);g.restore();
 g.strokeStyle='rgba(160,190,230,.35)';g.lineWidth=1;for(let i=0;i<4;i++){const yy=Y+1+i*5;g.beginPath();g.moveTo(x0+i*18+Math.sin(t*2+i)*6,yy);g.lineTo(x0+(1430-i*150)*v+Math.sin(t*1.7+i)*8,yy);g.stroke()}
 // 码头侧发射支架
 g.fillStyle='#2a2f36';g.fillRect(X-44*v-60,cy-8,60,16);g.fillStyle='#15181c';g.fillRect(X-44*v,cy-105*v,44*v,210*v);g.strokeStyle='#59616b';g.strokeRect(X-44*v,cy-105*v,44*v,210*v);
 marks(X+gap/2,cy+100*v,gap/2+14);
 field(cy,X,x0+52*v,90*v,power(t),true);
 const a=labels();tag(X-22*v,cy-105*v,X-(m?20:90),cy-260*v,'泊位发射端',a);tag(x0+150*v,cy,x0+330*v,cy+(m?62:48),'船体接收端',a)}

// 剖视类场景的公共底色与缩放
function stage(dw,dh){const s=Math.min(W*(m?.96:.5)/dw,H*(m?.94:.66)/dh),X=W*(m?.5:.72),Y=H*(m?.5:.53);
 const r=g.createRadialGradient(X,Y,0,X,Y,Math.max(W,H)*.7);r.addColorStop(0,'#1a212a');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,W,H);
 g.strokeStyle='#ffffff0a';g.lineWidth=1;for(let x=X%48;x<W;x+=48){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=Y%48;y<H;y+=48){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 return{s,X,Y,P:(x,y)=>[X+(x-dw/2)*s,Y+(y-dh/2)*s]}}
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const steel=(x,w)=>{const r=g.createLinearGradient(x,0,x+w,0);r.addColorStop(0,'#3b434d');r.addColorStop(.45,'#8b95a1');r.addColorStop(1,'#353c45');return r};
function turns(x,y,n,step){for(let i=0;i<n;i++){g.fillStyle='#d28a4c';g.beginPath();g.arc(x,y+i*step,8,0,7);g.fill();g.fillStyle='#f4bd85';g.beginPath();g.arc(x-2,y+i*step-2,3,0,7);g.fill()}}

// 井下内外套筒：内筒（仪器芯轴）下入外套筒，线圈同轴对位，经环形气隙耦合
function sleeve(){const{s,X,Y}=stage(820,660),p=move(t),f=power(t),dy=-p*460;
 g.save();g.translate(X-410*s,Y-330*s);g.scale(s,s);
 // 纵剖面（中心 x=580）
 for(const x of[390,716]){R(x,0,54,660,'#231c16');for(let i=0;i<60;i++){R(x+(i*37%46),(i*83%650),10,3,i%2?'#3a2e23':'#171210')}}
 R(444,0,272,660,'#0b1117');for(const x of[444,700])R(x,0,16,660,steel(x,16));
 g.save();g.beginPath();g.rect(440,0,280,660);g.clip();
 for(const x of[482,628]){R(x,160,50,390,steel(x,50))}
 for(const x of[508,628]){R(x,250,24,190,'#131920')}
 turns(520,262,9,20.5);turns(640,262,9,20.5);
 g.save();g.translate(0,dy);
 R(544,-60,72,610,steel(544,72));R(538,240,18,206,'#1b222a');R(604,240,18,206,'#1b222a');turns(546,262,9,20.5);turns(614,262,9,20.5);
 R(560,30,40,190,'#11171d');for(let i=0;i<4;i++){R(565,42+i*44,30,34,'#2c3640');R(565,42+i*44,30,34*clamp((t-5)/5)*(f>.05?1:0),'#1fe0ee99')}
 R(560,460,40,70,'#163226');for(let i=0;i<4;i++)R(566,470+i*14,28,6,'#4a8a6a');
 g.beginPath();g.moveTo(544,550);g.lineTo(616,550);g.lineTo(580,598);g.fillStyle='#4b545f';g.fill();
 g.restore();g.restore();
 if(f>0){field(352,532,546,104,f,true,.55);field(352,614,628,104,f,true,.55)}
 // 轴向对位线
 const al=clamp((t-2.4)/.6)*(1-clamp((t-4.6)/.5));if(al>0){g.globalAlpha=al;g.strokeStyle=CYAN;g.setLineDash([8,6]);for(const y of[250,455]){g.beginPath();g.moveTo(470,y);g.lineTo(690,y);g.stroke()}g.setLineDash([]);g.globalAlpha=1}
 // 横截面
 const cx=190,cy=352,ring=(r,c)=>{g.beginPath();g.arc(cx,cy,r,0,7);g.fillStyle=c;g.fill()};
 ring(150,'#8b95a1');ring(138,'#0b1117');ring(122,'#5d6772');ring(92,'#d28a4c');ring(80,'#0c1a20');
 if(p<.02){ring(66,'#d28a4c');ring(54,'#6b7581');ring(24,'#11171d')}
 if(f>0&&p<.02){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<36;i++){const a=i/36*Math.PI*2,q=(t*1.4+i*.31)%1;g.strokeStyle=`rgba(31,224,238,${.5*f})`;g.lineWidth=1.5;g.beginPath();g.moveTo(cx+Math.cos(a)*66,cy+Math.sin(a)*66);g.lineTo(cx+Math.cos(a)*80,cy+Math.sin(a)*80);g.stroke();g.fillStyle=`rgba(200,255,255,${f})`;const rr=66+14*q;g.fillRect(cx+Math.cos(a)*rr-1.5,cy+Math.sin(a)*rr-1.5,3,3)}g.restore()}
 g.strokeStyle='#59616b';g.setLineDash([4,5]);g.beginPath();g.moveTo(cx+160,cy);g.lineTo(378,cy);g.stroke();g.setLineDash([]);
 g.fillStyle='#9aa3ad';g.font=`${m?24:17}px "PingFang SC",sans-serif`;g.textAlign='center';g.fillText('横截面',cx,cy+182);g.textAlign='left';
 g.restore();
 const P=(x,y)=>[X+(x-410)*s,Y+(y-330)*s],a=labels(),T_=(px,py,qx,qy,n)=>tag(...P(px,py),...P(qx,qy),n,a);
 T_(546,285,420,180,'内筒线圈');T_(640,330,736,250,'外套筒线圈');T_(540,400,420,480,'环形气隙');T_(508,520,420,580,'外套筒');T_(600,130,736,110,'内筒（仪器芯轴）');T_(708,560,736,590,'套管与地层')}

// 旋转结构：三维参考模型渲染（拆解 → 装配 → 起转通电 → 旋转供电）。坐标为画面归一化位置。
let sv=null;
function slipVideo(){if(!sv){sv=document.createElement('video');sv.muted=true;sv.playsInline=true;sv.preload='auto';sv.src='assets/slip.mp4';['loadeddata','seeked'].forEach(e=>sv.addEventListener(e,()=>{if(!raf)draw()}))}return sv}
function slip(){const v=slipVideo(),poster=load('slip-poster'),target=t<8?t:6+(t-6)%2,live=raf&&!paused;
 if(v.readyState){if(Math.abs(v.currentTime-target)>(live?.3:.04)&&!v.seeking)v.currentTime=target;if(live){if(v.paused)v.play().catch(()=>{})}else if(!v.paused)v.pause()}
 const src=v.readyState>=2?v:poster.naturalWidth?poster:null;if(!src)return;
 const{s,X,Y}=stage(820,520),w=820*s*(m?1:1.1),h=w*.625,x=X-w/2,y=Y-h*(m?.47:.48);
 g.save();g.globalCompositeOperation='lighten';g.drawImage(src,x,y,w,h);g.restore();
 const a=clamp((t-5.4)/.5)*(1-clamp((t-12.4)/.4)),T_=(px,py,qx,qy,n)=>tag(x+px*w,y+py*h,x+qx*w,y+qy*h,n,a);
 T_(.476,.23,.3,m?.2:.1,'静止侧磁芯与绕组');T_(.542,.255,.7,m?.18:.13,'旋转侧磁芯与绕组');T_(.627,.43,.8,.3,'支撑轴承');T_(.8,.62,.84,.78,'用户转轴');if(!m)T_(.352,.85,.16,.74,'防转臂（静止）');
 g.save();g.fillStyle='#9aa3ad';g.font=`${m?10:12}px "PingFang SC",sans-serif`;g.textAlign='center';g.fillText('结构参考动画 · 非实拍 · 非具体型号',X,Math.min(H-4,y+h+4));g.restore()}

const A4=[[.2,'驶入'],[3.3,'停靠对位'],[4.6,'磁场耦合'],[7.6,'充电中']],N=(...n)=>A4.map(([a],i)=>[a,n[i]]);
const S=[
 {draw:agv,steps:A4,href:'s-logistics.html',desc:'AGV/AMR 停到充电位，地面发射端向车底接收端供电。',bat:'电量示意'},
 {draw:sleeve,steps:N('内筒下入','轴向对位','磁场耦合','套筒供电'),href:'s-energy.html',desc:'井下内外套筒：两组线圈同轴嵌套，能量经环形气隙径向传递。',bat:'电量示意'},
 {draw:slip,steps:[[.2,'结构拆解'],[1.8,'装配'],[4.6,'起转通电'],[6.2,'旋转供电']],href:'slipring.html',desc:'无线滑环：静止侧向旋转侧供电，不用碳刷和滑道。',bat:'负载供电'},
 {draw:drone,steps:N('降落','落位对位','磁场耦合','充电中'),href:'s-drone.html',desc:'无人机落到机巢坪面，经机腹接收端补能。',bat:'电量示意'},
 {draw:med,steps:A4,href:'s-medical.html',desc:'院内机器人停靠补能，设备侧不设外露充电触点。',bat:'电量示意'},
 {draw:port,steps:N('靠泊','位置对准','磁场耦合','充电中'),href:'s-port.html',desc:'无人艇靠泊后隔空补能，浮动范围须现场实测。',bat:'电量示意'}];

function draw(){if(!W)return;g.clearRect(0,0,W,H);if(cur!==2&&sv&&!sv.paused)sv.pause();S[cur].draw();
 const sc=S[cur],at=sc.steps,n=cur===2?at.reduce((k,a,i)=>t>=a[0]-.1?i:k,0):t<at[1][0]-.1?0:t<4.2?1:t<5?2:t<10.4?3:-1;steps.forEach((e,i)=>e.classList.toggle('on',i===n));
 const f=cur===2?t>5.3:power(t)>.5;box.classList.toggle('charging',f);
 if(cur===2){batBox.hidden=true;bat.textContent=f?'已接通':'待接通'}else{batBox.hidden=false;const p=35+Math.round(43*clamp((t-5)/5));bat.textContent=p+'%';fill.style.width=p+'%'}}
function select(i,user){cur=i;t=paused?7.6:0;if(user)locked=true;const sc=S[i];
 tabs.forEach((e,j)=>e.setAttribute('aria-pressed',j===i));steps.forEach((e,j)=>{e.querySelector('span').textContent=sc.steps[j][1];e.dataset.at=sc.steps[j][0]});
 desc.textContent=sc.desc;more.href=sc.href;batName.textContent=sc.bat;draw()}
function loop(now){t+=Math.min(.05,(now-last)/1000);last=now;if(t>=T){if(!locked)select((cur+1)%S.length);else t=0}draw();raf=requestAnimationFrame(loop)}
function run(){cancelAnimationFrame(raf);raf=0;if(sv&&(paused||!seen))sv.pause();btn.textContent=paused?'播放':'暂停';if(!paused&&seen){last=performance.now();raf=requestAnimationFrame(loop)}}
btn.onclick=()=>{paused=!paused;run()};
tabs.forEach((e,i)=>e.onclick=()=>select(i,true));
steps.forEach(e=>e.onclick=()=>{t=+e.dataset.at;locked=true;draw()});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()}).observe(box);
new ResizeObserver(size).observe(cv);
still.onchange=()=>{paused=still.matches;run()};
})();
