const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const m=$('.menu');m&&m.addEventListener('click',()=>{const o=$('nav.main').classList.toggle('open');m.setAttribute('aria-expanded',o)});
$$('.roles button').forEach(b=>b.addEventListener('click',()=>{$$('.roles button').forEach(x=>x.setAttribute('aria-selected',x===b));$$('[data-role]').forEach(p=>p.hidden=p.dataset.role!==b.dataset.t)}));
// 收益测算
const roi=$('#roi');
if(roi){const yuan=n=>(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('zh-CN')+' 元';
const calc=()=>{const v={};let bad=false;$$('#roi input').forEach(i=>{const n=Number(i.value);if(i.value===''||!(n>=0)||n>Number(i.max||1e12))bad=true;v[i.name]=n});
if(v.ew<=0||v.el<=0)bad=true;
if(bad){$('#net').textContent='请检查输入';$('#payback').textContent='—';$('#parts').textContent='各项需为非负数字，效率为 1–100。';$('#brief').innerHTML='';return}
const labor=v.units*v.plugs*v.mins/60*v.days*v.wage, down=v.stops*12*v.hours*v.loss*v.cut/100, parts=v.units*v.spare, upkeep=v.units*v.upkeep;
const power=v.units*v.kwh*v.days*(1/(v.el/100)-1/(v.ew/100))*v.price, net=labor+down+parts-upkeep+power, inv=v.units*v.capex;
const pb=net>0?(inv/net*12).toFixed(1)+' 个月':'按当前输入无法回收';
$('#net').textContent=yuan(net);$('#payback').textContent=pb;
$('#parts').textContent=`人工 ${yuan(labor)}｜停机 ${yuan(down)}｜备件维修 ${yuan(parts)}｜无线维护 ${yuan(-upkeep)}｜电费差 ${yuan(power)}｜增量投资 ${yuan(inv)}`;
$('#brief').innerHTML=`<h2>无线供电项目立项简版（初步测算）</h2><p>生成日期：${new Date().toLocaleDateString('zh-CN')}。以下基于填写人输入的假设，不是报价或性能承诺。</p><table><tbody><tr><th>问题</th><td>${v.units} 台设备，每台每天插拔 ${v.plugs} 次；每月接口相关停机 ${v.stops} 次</td></tr><tr><th>建议方案</th><td>停靠式非接触供电，替代人工插拔与裸露触点</td></tr><tr><th>增量投资（假设）</th><td>${yuan(inv)}</td></tr><tr><th>年净收益（测算）</th><td>${yuan(net)}</td></tr><tr><th>静态回收期</th><td>${pb}</td></tr><tr><th>主要风险</th><td>实际效率、气隙与偏移适配、现场异物与散热、认证要求、改造停产时间</td></tr><tr><th>试点计划</th><td>选 1–2 台设备做样机评估；事先约定效率、温升、对位范围和故障次数验收指标；达标后再批量</td></tr></tbody></table><h3>本次测算使用的全部假设</h3><table><tbody>${$$('#roi label').map(l=>`<tr><th>${l.firstChild.textContent}</th><td>${l.querySelector('input').value}</td></tr>`).join('')}</tbody></table>`};
roi.addEventListener('input',calc);roi.addEventListener('submit',e=>e.preventDefault());calc();
$('#print').addEventListener('click',()=>window.print())}
// 询盘：本页生成文本，由访客自行发送
const f=$('#inq');
if(f){const q=new URLSearchParams(location.search);['scene','need'].forEach(k=>{const el=f.elements[k],v=q.get(k);if(el&&v&&[...el.options].some(o=>o.value===v))el.value=v});
if(q.get('product'))f.elements.product.value=q.get('product').slice(0,60);
const build=()=>[...f.querySelectorAll('[data-l]')].filter(e=>e.value.trim()).map(e=>e.dataset.l+'：'+e.value.trim()).join('\n');
f.addEventListener('submit',e=>{e.preventDefault();const text=build();$('#result').hidden=false;$('#text').value=text;
$('#mail').href='mailto:xuetongling@enerark.com?subject='+encodeURIComponent('['+f.elements.need.value+'] '+f.elements.company.value+' - '+f.elements.scene.value)+'&body='+encodeURIComponent(text);$('#result').scrollIntoView({behavior:'smooth'})});
$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#text').value);$('#copied').textContent='已复制，可粘贴到邮件或发给我们。'}catch{$('#text').select();$('#copied').textContent='请按 Ctrl/⌘+C 复制。'}})}

// 证书放大
const lb=$('#lb');
$$('.cert').forEach(b=>b.addEventListener('click',()=>{lb.querySelector('img').src=b.dataset.full;lb.querySelector('img').alt=b.dataset.cap;lb.querySelector('p').textContent=b.dataset.cap;lb.showModal()}));
lb&&lb.addEventListener('click',e=>{if(e.target===lb||e.target.closest('button'))lb.close()});
// 视频章节
const v=$('#v');
if(v){const bs=$$('.chap button');bs.forEach(b=>b.addEventListener('click',()=>{const t=+b.dataset.t;const go=()=>{v.currentTime=t;v.play().catch(()=>{})};if(v.readyState)go();else{v.addEventListener('loadedmetadata',go,{once:true});v.load()}}));
v.addEventListener('timeupdate',()=>{let c=null;bs.forEach(b=>{if(v.currentTime>=+b.dataset.t-.2)c=b});bs.forEach(b=>b.classList.toggle('on',b===c))})}
const av=$('video.auto');
if(av&&!matchMedia('(prefers-reduced-motion: reduce)').matches)new IntersectionObserver(e=>{if(e[0].isIntersecting)av.play().catch(()=>{});else av.pause()},{threshold:.4}).observe(av);
// 问题索引线稿联动
$$('.index a').forEach(a=>['mouseenter','focus'].forEach(e=>a.addEventListener(e,()=>{$$('.peek>div').forEach(d=>d.hidden=d.dataset.k!==a.dataset.k);$$('.index a').forEach(x=>x.classList.toggle('on',x===a))})));
// 插拔工时
const hr=$('#hr');
hr&&hr.addEventListener('input',()=>{$('#hu').textContent=hr.value;$('#hh').textContent=(hr.value*4*3/60*360).toLocaleString('zh-CN')});

document.querySelectorAll('.art').forEach(f=>{const set=i=>f.querySelectorAll('[data-i]').forEach(e=>e.classList.toggle('on',e.dataset.i===i));f.querySelectorAll('[data-i]').forEach(e=>['click','mouseenter','focus'].forEach(t=>e.addEventListener(t,()=>set(e.dataset.i))))});
