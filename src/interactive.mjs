// Fixed script shared by exported and hosted pages. Personal data stays in the DOM.
export const behavior = String.raw`
(()=>{
const all=q=>Array.from(document.querySelectorAll(q))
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
 const zoom=e.target.closest('.zoom')
 if(zoom||e.target.closest('[data-resume]')){
 const large=dialog.querySelector('.large')
 large.replaceChildren()
 dialog.querySelector('.resume').hidden=!!zoom
 if(zoom)large.append(zoom.querySelector('img').cloneNode())
 dialog.showModal()
 }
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
document.addEventListener('keydown',e=>{if(e.key==='Escape')windows.filter(w=>!w.hidden).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0]?.querySelector('[data-control=close]').click()})
})()
`;
