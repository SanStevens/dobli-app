// Fixed script shared by exported and hosted pages. Personal data stays in the DOM.
export const behavior = String.raw`
(()=>{
const all=q=>Array.from(document.querySelectorAll(q))
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const animate=(el,frames,duration=320)=>!reduce.matches&&el.animate?.(frames,{duration,easing:'cubic-bezier(.2,.82,.25,1)'})
const gallery=all('.gallery img,.grid .zoom img')
const photos=all('img.portrait,img[alt="Foto de perfil"]')
const viewer=document.createElement('dialog')
viewer.className='viewer'
viewer.setAttribute('aria-label','Visualização ampliada')
viewer.innerHTML='<div class="viewer-bar"><output aria-live="polite"></output><button type="button" data-exit>Fechar ×</button></div><div class="screen"></div><div class="viewer-bar"><button data-prev aria-label="Anterior">←</button><b></b><button data-next aria-label="Próximo">→</button></div>'
document.body.append(viewer)
const screen=viewer.querySelector('.screen')
let current=0,slides=[],closing=false,origin
function bounds(source,photo){
 const from=source.getBoundingClientRect(),to=photo.getBoundingClientRect()
 if(!to.width||!from.width||from.bottom<0||from.top>innerHeight)return {opacity:.2,transform:'scale(.94)'}
 return {opacity:.6,transform:'translate('+(from.left+from.width/2-to.left-to.width/2)+'px,'+(from.top+from.height/2-to.top-to.height/2)+'px) scale('+Math.min(from.width/to.width,from.height/to.height)+')'}
}
function display(delta=0){
 if(closing||!slides.length)return
 current=(current+delta+slides.length)%slides.length
 const src=slides[current],img=new Image()
 img.src=src.src
 img.alt=src.alt
 const old=screen.firstElementChild
 screen.replaceChildren(img)
 const title=src.closest('article')?.querySelector('h3')?.textContent||src.dataset.label||src.alt
 viewer.querySelector('b').textContent=title
 viewer.querySelector('output').textContent=slides.length>1?(current+1)+' / '+slides.length:''
 viewer.querySelectorAll('[data-next],[data-prev]').forEach(b=>b.hidden=slides.length<2)
 if(!delta)viewer.showModal()
 if(delta&&old&&!reduce.matches){
  old.removeAttribute('id');old.setAttribute('aria-hidden','true');screen.append(old)
  const a=animate(old,[{opacity:1},{opacity:0,transform:'translateX('+(-delta*14)+'%) scale(.95)'}],235)
  if(a)a.onfinish=()=>old.remove();else old.remove()
 }
 animate(img,[delta?{opacity:0,transform:'translateX('+(delta*24)+'%)'}:bounds(origin,img),{opacity:1,transform:'none'}])
}
function openImage(img){
 origin=img
 slides=photos.includes(img)?[img]:gallery
 current=Math.max(0,gallery.indexOf(img))
 display()
}
function dismiss(){
 if(closing)return
 closing=true
 const img=screen.firstElementChild
 const a=animate(img,[{transform:'none',opacity:1},bounds(origin,img)],190)
 const finish=()=>{viewer.close();screen.replaceChildren();closing=false}
 if(a){a.onfinish=finish;a.oncancel=finish}else finish()
}
viewer.oncancel=e=>{e.preventDefault();dismiss()}
viewer.onclick=e=>{
 if(e.target===viewer||e.target.closest('[data-exit]'))dismiss()
 if(e.target.closest('[data-prev]'))display(-1)
 if(e.target.closest('[data-next]'))display(1)
}
viewer.onkeydown=e=>{
 if(slides.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();display(e.key==='ArrowRight'?1:-1)}
}
let start
screen.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
screen.addEventListener('touchend',e=>{
 if(!start||slides.length<2)return
 const end=e.changedTouches[0],dx=end.clientX-start.clientX
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.4)display(dx<0?1:-1)
 start=null
},{passive:true})
for(const img of [...photos,...gallery,...all('.strip .zoom img')]){
 const trigger=img.closest('button')||img
 if(trigger===img){
  img.setAttribute('role','button');img.tabIndex=0
  img.setAttribute('aria-label','Ampliar '+img.alt)
  img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
 }
 trigger.onclick=()=>openImage(img.closest('.strip')?gallery[all('.strip img').indexOf(img)]:img)
}
const profile=photos[0]
if(profile){
 profile.classList.add('spotlight')
 profile.dataset.label=document.querySelector('h1')?.textContent||profile.alt
}
if(matchMedia('(pointer:fine)').matches){
 for(const el of all('.spotlight,.hero aside,.sky,.grid article')){
 let frame=0
 el.addEventListener('pointermove',e=>{
 if(reduce.matches||e.pointerType==='touch'||frame)return
 frame=requestAnimationFrame(()=>{
 frame=0
 const rect=el.getBoundingClientRect()
 const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5
 el.style.rotate=(-y)+' '+x+' 0 '+Math.min(5,Math.hypot(x,y)*8)+'deg'
 })
 })
 el.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);frame=0;el.style.rotate=''})
 }
}
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('button,a,summary')
 if(!el||reduce.matches)return
 animate(el,[{scale:'1'},{scale:'.95',offset:.27},{scale:'1.035',offset:.7},{scale:'1'}],330)
})

const menu=document.querySelector('[data-menu]')
if(menu){
 all('form[data-email]').forEach(form=>form.onsubmit=e=>{
 e.preventDefault()
 const values=new FormData(form)
 location.href="mailto:"+encodeURIComponent(form.dataset.email)+"?subject="+encodeURIComponent("Contato de "+values.get('person'))+"&body="+encodeURIComponent(values.get('message'))
 })
 const nav=document.querySelector('header nav'),dialog=document.querySelector('dialog')
 function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'Fechar':'Menu'}
 menu.onclick=()=>toggle(!nav.classList.contains('open'))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
 document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(a){
 e.preventDefault()
 const id=a.getAttribute('href')
 document.querySelector(id)?.scrollIntoView()
 all('header a').forEach(n=>n.classList.toggle('active',n.getAttribute('href')===id))
 }
 if(!menu.contains(e.target))toggle(false)
 if(e.target.closest('[data-resume]'))dialog.showModal()
 if(e.target.closest('[data-close]'))dialog.close()
 if(e.target.closest('[data-print]'))window.print()
 })
}
let z=10
const windows=all('.window')
function show(id){
 const w=windows.find(v=>v.id===id)
 if(!w)return
 w.hidden=false;w.style.zIndex=++z;w.querySelector('button').focus({preventScroll:true})
 const task=document.querySelector('[data-task="'+id+'"]')
 if(task)task.hidden=false
}
all('[data-open]').forEach(b=>b.onclick=()=>show(b.dataset.open))
windows.forEach(w=>{
 const bar=w.querySelector('header')
 w.onpointerdown=()=>w.style.zIndex=++z
 bar.onpointerdown=e=>{
 if(e.target.closest('button')||innerWidth<720||w.classList.contains('max'))return
 const x=e.clientX-w.offsetLeft,y=e.clientY-w.offsetTop
 bar.setPointerCapture(e.pointerId)
 bar.onpointermove=a=>{w.style.left=Math.max(0,Math.min(innerWidth-w.offsetWidth,a.clientX-x))+'px';w.style.top=Math.max(0,Math.min(innerHeight-115,a.clientY-y))+'px'}
 bar.onlostpointercapture=()=>bar.onpointermove=null
 }
 bar.onclick=e=>{
 const action=e.target.dataset.control
 if(action==='max')w.classList.toggle('max')
 if(action==='min'||action==='close')w.hidden=true
 if(action==='close')document.querySelector('[data-task="'+w.id+'"]').hidden=true
 }
})
if(windows.length){
 const clock=document.querySelector('time')
 const tick=()=>clock.textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
 tick();setInterval(tick,30000)
 const search=document.querySelector('input')
 search.oninput=()=>all('.desk button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(search.value.toLowerCase()))
 search.onkeydown=e=>{if(e.key==='Enter')document.querySelector('.desk button:not([hidden])')?.click()}
 const requested=new URLSearchParams(location.search).get('app')
 if(requested)show(requested)
}
all('[data-panel]').forEach(b=>b.onclick=()=>{
 all('[data-panel]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)))
 all('.pane').forEach(a=>a.hidden=a.id!==b.dataset.panel)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.open)windows.filter(w=>!w.hidden).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0]?.querySelector('[data-control=close]').click()})
})()
`;
