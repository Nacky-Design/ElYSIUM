/* Optional delegated interactions. Booking is a local preview until the host handles elysium:request. */
(()=>{
if(window.elysiumUI)return;
function open(el){if(el&&!el.open)el.showModal()}
function setup(root=document){
 root.querySelectorAll('.el [data-el-gallery]').forEach(g=>{
 if(g.dataset.ready)return;g.dataset.ready='1';
 const cover=g.querySelector('.el-mainpic'),list=[...g.querySelectorAll('.el-thumb')];
 function show(i){let b=list[(i+list.length)%list.length];list.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));cover.style.cssText=b.style.cssText;cover.setAttribute('aria-label',b.getAttribute('aria-label'))}
 list.forEach((b,i)=>{b.onclick=()=>show(i);b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();let j=(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;show(j);list[j].focus()}}});
 let start;cover.ontouchstart=e=>start=e.touches[0].clientX;
 cover.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>50)show(list.findIndex(b=>b.ariaPressed==='true')+(dx<0?1:-1))};
 });
}
window.elysiumUI={setup,open};setup();
document.addEventListener('click',e=>{
 const x=e.target.closest('.el [data-el]');if(!x||x.disabled)return;
 const d=document.getElementById(x.dataset.el);
 if(x.dataset.el==='close')return x.closest('dialog')?.close();
 if(x.dataset.el==='toggle'){let group=x.closest('[data-single]');if(group)group.querySelectorAll('[aria-pressed]').forEach(b=>b.ariaPressed='false');x.ariaPressed=String(x.ariaPressed!=='true');return}
 if(!d)return;
 if(d.id==='request'){
 const choice=x.dataset.choice||'Помогите выбрать программу';
 d.querySelector('[data-choice-label]').textContent=choice;
 d.querySelector('textarea').value='Здравствуйте! '+choice+'. Подскажите, пожалуйста, какие есть варианты?';
 d.querySelector('[role=status]').textContent='';
 }
 if(d.id==='notice')d.querySelector('p').textContent=x.dataset.note;
 if(d.id==='viewer'){let c=x.closest('[data-el-gallery]').querySelector('.el-mainpic');d.querySelector('figure').style.cssText=c.style.cssText;d.querySelector('figure').ariaLabel=c.ariaLabel}
 if(d.id==='clip'){let v=d.querySelector('video');v.hidden=!x.dataset.src;d.querySelector('p').hidden=!!x.dataset.src;if(x.dataset.src){v.src=x.dataset.src;v.play().catch(()=>{});d.onclose=()=>v.pause()}}
 open(d)
});
document.addEventListener('click',async e=>{
 let x=e.target.closest('.el [data-copy]');if(!x)return;
 let d=x.closest('dialog'),t=d.querySelector('textarea'),s=d.querySelector('[role=status]');
 if(!x.dispatchEvent(new CustomEvent('elysium:request',{bubbles:true,cancelable:true,detail:{message:t.value,choice:d.querySelector('[data-choice-label]').textContent}})))return;
 try{await navigator.clipboard.writeText(t.value);s.textContent='Текст скопирован. Сообщение ещё не отправлено.'}
 catch{t.focus();t.select();s.textContent='Скопируйте выделенный текст вручную.'}
});
document.addEventListener('click',e=>{if(e.target.closest('dialog a'))e.target.closest('dialog').close()});
})();
