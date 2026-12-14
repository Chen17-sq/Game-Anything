import {cue,toggle,silence} from './sound.js'
import {episode} from './rules.js'
import {view} from './view.js'
window.__GA_READY__=false
const $=q=>document.getElementById(q), query=new URLSearchParams(location.search)
const lang=query.get('lang')==='en'?'en':'zh-CN'
document.documentElement.lang=lang
const l=await (await fetch('./i18n/'+lang+'.json')).json()
const fast=query.get('fast')==='1', seed=Number(query.get('seed'))||1
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let last=-100,dirty=true
function draw(now){
 render(current,reduced.matches?0:now*.001,flow==='ready',fast||reduced.matches)
 last=now
 dirty=false
}
addEventListener('resize',()=>dirty=true)
reduced.onchange=()=>dirty=true
let current,flow='ready'
const render=view($('world'))
document.title=l.title
document.querySelector('h1 span').textContent=l.name
$('intro').textContent=l.subtitle
function mark(path){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 const line=document.createElementNS(svg.namespaceURI,'path')
 line.setAttribute('d',path)
 svg.append(line)
 return svg
}
$('wait').replaceChildren(mark('M6 3H18 M6 21H18 M7 3V7L17 17V21 M17 3V7L7 17V21'),document.createTextNode(l.wait))
$('reset').textContent=lang==='en'?'End run':'返回首页'
$('pause').ariaLabel=lang==='en'?'Pause':'暂停'
$('resume').textContent=lang==='en'?'Resume':'继续'
$('mute').ariaLabel=l.sound
$('mute').onclick=()=> $('mute').setAttribute('aria-pressed',toggle())
$('again').textContent=l.reset
function change(next){
 const previous=flow
 dirty=true
 flow=next
 document.body.dataset.flow=flow
 document.documentElement.dataset.gaState=['won','lost'].includes(flow)?'ended':flow
 $('menu').hidden=flow!=='paused'
 $('title').hidden=flow!=='ready'
 $('hud').hidden=flow!=='playing'
 $('result').hidden=flow!=='won'&&flow!=='lost'
 if(previous!==flow){
   if(flow==='paused')$('resume').focus()
   else if(previous==='paused'&&flow==='playing')$('pause').focus()
   else if(flow==='ready')$('start').focus()
   else if(flow==='won'||flow==='lost')$('again').focus()
   else if(flow==='playing')$('commit').focus()
 }
 silence(flow==='ready'||flow==='paused')

}
function update(s){
 current=s
 dirty=true
 if(s.status!=='playing'){
   change(s.status)
   if(!fast)draw(performance.now())
   document.querySelector('h2').textContent=l[s.status]
   $('reason').dataset.gaCause=s.power?'turn':'power'
   $('reason').textContent=s.status==='won'?l.safe:s.power?l.late:l.empty
   return
 }
 if(s.turn||flow!=='ready')change('playing')
 const pick=s.locks<3?'lock':s.distance<4?'walk':'pulse'
 $('commit').dataset.gaAction=pick
 $('commit').dataset.phase=s.band===s.phase?'match':'off'
 const icon=pick==='walk'?'M4 14L12 6L20 14 M4 20L12 12L20 20':pick==='pulse'?'M2 13H8L11 4L14 20L17 13H22':'M12 2V7 M12 17V22 M2 12H7 M17 12H22 M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12'
 $('commit').replaceChildren(mark(icon),document.createTextNode(l[pick]))
 if(!s.turn)$('commit').dataset.gaPrompt='lock'
 else delete $('commit').dataset.gaPrompt
 if(s.locks>0&&pick==='lock')$('objective').dataset.gaConfirmed='lock'
 else delete $('objective').dataset.gaConfirmed
 $('objective').textContent=pick==='lock'?(s.locks?l.confirmed:l.contact)+'   '+s.locks+' / 3':pick==='walk'?l.approach+'   '+s.distance+' / 4':l.shield
 $('channel').textContent=l.time+' '+(24-s.turn)+' '+l.unit
 $('info').textContent=s.event==='miss'?l.miss:pick==='walk'?l.path:s.phase===s.band?pick==='lock'?l.open:l.fire:l.hold
 if(!fast&&s.turn)draw(performance.now())

}
const api=window.__GA__=episode(update)
api.reset(seed)
// Public resets and restored snapshots resume in the playable scene, even at turn zero.
const reset=api.reset,restore=api.restore
api.reset=seed=>{change('playing');return reset(seed)}
api.restore=s=>{if(s.status==='playing')change('playing');return restore(s)}
function start(){
 const retry=flow!=='ready'
 change('playing');api.reset(seed)
 cue(retry?'retry':'start',$('objective'))
}
function move(id){
 if(flow!=='playing'||!api.step(id))return
 const s=current
 if(s.status!=='playing')cue(s.status==='won'?'win':'loss',$('reason'))
 else cue(s.event==='miss'?'costly':id==='lock'?'success':id==='walk'?'step':s.band===s.phase?'sync':'wait',$('info'))
}
function home(){change('ready');reset(seed)}
$('start').onclick=start;$('again').onclick=start;$('reset').onclick=home
$('pause').onclick=()=>change('paused')
$('resume').onclick=()=>change('playing')
$('wait').onclick=()=>move('wait')
$('commit').onclick=()=>move($('commit').dataset.gaAction)
addEventListener('keydown',e=>{
 if(e.repeat||!window.__GA_READY__)return
 if(flow==='paused'&&e.code==='Tab'){
   e.preventDefault()
   $(document.activeElement===$('resume')?'reset':'resume').focus()
   return
 }
 if(e.target instanceof HTMLButtonElement&&['Enter','Space'].includes(e.code)&&e.target.matches(':focus-visible'))return
 if(e.code==='Escape'&&['playing','paused'].includes(flow))change(flow==='playing'?'paused':'playing')
 else if(e.code==='Enter'&&flow!=='playing'){e.preventDefault();flow==='paused'?change('playing'):start()}
 else if(e.code==='KeyR')home()
 else if(flow==='playing'&&['Space','KeyW','KeyE','KeyX','ArrowUp'].includes(e.code)){
   e.preventDefault();move(e.code==='KeyX'?'wait':$('commit').dataset.gaAction)
 }
})
document.addEventListener('visibilitychange',()=>silence(document.hidden||['paused','ready'].includes(flow)))
function frame(now){
 if(flow!=='paused'&&(dirty||(!reduced.matches&&now-last>=(fast?65:16))))draw(now)
 requestAnimationFrame(frame)
}
frame(performance.now())
$('start').textContent=l.start
$('start').disabled=false
window.__GA_READY__=true
