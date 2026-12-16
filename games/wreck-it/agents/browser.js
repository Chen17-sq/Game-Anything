// The ordinary player uses only the original controls. This bridge operates
// on the live contract model when a client explicitly requests a step.
await ready
const gaParams = new URLSearchParams(location.search)
const requestedLanguage = gaParams.get('lang')
if (['zh-CN','en'].includes(requestedLanguage) && requestedLanguage!==document.documentElement.lang) {
  setLanguage(requestedLanguage)
  levelHeading()
  soundUI()
  update()
}
const rules=window.GAME_RULES
canvas.dataset.gaWorld=''
canvas.dataset.gaArtStage=''
$('mission').dataset.gaHud=''
$('stability').dataset.gaFeedback=''
$('reason').dataset.gaCause=''
// A replayable snapshot remains portable. Retain recent exact Rapier poses for
// repeated previews in the same page so every branch starts at the same pose.
const poseCache=new Map()
let episodeTask=null
let episodeSeed=Number(gaParams.get('seed'))>>>0, waits=0, lastReward=0
function gaState() {
  const level=levelNumber()
  if(!level)return {level:0,mode:timed()?'survival':'sandbox',score:points(),out:m.out.slice(),phase}
  const out=m.out.filter(id=>!m.items[id].prop)
  const seed=episodeSeed||1
  return {
    _rng:Math.imul(seed,2654435761)>>>0,seed,turn:out.length+waits+Number(phase==='won'),log:[],
    level,out,submitted:phase==='won',failed:['fall','lost','replay'].includes(phase)||!!m.failed(),
    ...(phase==='smash' && chosen ? {striking:chosen.id}:{}),
    reward:lastReward,xray,hits:[...m.damage.values()].reduce((n,a)=>n+a.length,0),
    score:m.score,eligible:m.eligible,goals:m.goals.map(({n,need})=>({n,need})),
    ...(m.reserved?{reserved:m.reserved}:{})
  }
}
function gaActions(){
  const s=gaState()
  if(!s.level)return []
  return rules.actions(s).filter(a=>!a.id.startsWith('remove-')||m.body(m.items[Number(a.id.slice(7))]).isEnabled())
}
function gaReset(seed=0) {
  const task=typeof seed==='object'?seed:null
  episodeSeed=(task?.seed??seed)>>>0
  waits=0
  lastReward=0
  if (pauseMenu.open) leavePause()
  modal.close()
  intro.close()
  episodeTask=task?.split?task:null
  const spec=episodeTask?rules.env.task(task):rules.init(episodeSeed)
  go(campaign[spec.level-1])
  m.reserved=spec.reserved
}
function gaStep(action){
  const before=gaState()
  if(!before.level)return false
  const accepted=driveContract(action)
  if(accepted){
    const after=gaState()
    lastReward=after.failed?-1:rules.progress(after)-rules.progress(before)
  }
  return accepted
}
function driveContract(action){
  const id=typeof action==='string'?action:action?.id
  if (!gaActions().some(a=>a.id===id)||phase!=='idle'||pauseMenu.open||modal.open) return false
  if(atHome()){showIntro();startGame()}
  if(id==='wait'){waits++;return true}
  if(id==='finish'){verifyCommission();return phase==='won'}
  holdKey=true
  try {
    begin(m.items[Number(id.slice(7))])
    for(let n=0;n<1200 && (phase==='smash'||liveTicks);n++) simulate()
  } finally {holdKey=false}
  return m.out.includes(Number(id.slice(7)))
}
if(gaParams.has('seed')&&!location.hash) gaReset(episodeSeed)
window.__GA__={
  version:1,reset:gaReset,state:gaState,legalActions:gaActions,step:gaStep,
  phase:()=>levelNumber()?rules.phase(gaState()):gaState().mode,
  status:()=>levelNumber()?rules.status(gaState()):phase==='won'?'won':phase==='lost'?'lost':'playing',
  progress:()=>levelNumber()?rules.progress(gaState()):0,
  actionTags(action){
    const a=gaActions().find(a=>a.id===(action?.id??action))
    return a?rules.tags(gaState(),a):[]
  },
  withoutNotifications(search){
    const previous = previewing
    previewing = true
    try { return search() }
    finally { previewing = previous }
  },
  snapshot(){
    if(!levelNumber())throw Error('Snapshots are available for Contracts only')
    const snap={seed:episodeSeed,task:m.reserved?episodeTask:null,level:levelNumber(),out:gaState().out,waits,submitted:phase==='won',home:atHome(),xray,lastReward}
    if(phase==='idle'&&!m.demolition&&!liveTicks) {
      const key=JSON.stringify(snap)
      poseCache.delete(key)
      if(poseCache.size>=12)poseCache.delete(poseCache.keys().next().value)
      poseCache.set(key,m.snapshot())
    }
    return snap
  },
  restore(s){
    const key=JSON.stringify(s)
    const pose=poseCache.get(key)
    if(pose){
      // Keep the root pose hot while evaluating sibling branches.
      poseCache.delete(key)
      poseCache.set(key,pose)
    }
    if(pose&&levelNumber()===s.level&&episodeSeed===s.seed&&phase==='idle'&&atHome()===s.home){
      m.restore(pose)
      m.history.length=0
      lastReward=s.lastReward
      waits=s.waits
      liveTicks=0
      xray=s.xray
      update()
      updateStability(true)
      return
    }
    gaReset(s.task??s.seed)
    if(levelNumber()!==s.level)go(campaign[s.level-1])
    if(s.home)document.body.dataset.screen='home'
    if(!s.home && atHome()){showIntro();startGame()}
    for(const id of s.out)if(!gaStep('remove-'+id))throw Error('Contract replay diverged')
    waits=s.waits
    xray=s.xray
    update()
    if(s.submitted)gaStep('finish')
    lastReward=s.lastReward
  },
}

for (const [id,role] of Object.entries({start:'start',pause:'pause',resume:'resume',backHome:'reset'})) {
  $(id).dataset.gaUi=role
}
function syncControls() {
  document.documentElement.dataset.gaState=atHome()?'ready':pauseMenu.open?'paused':$('result').hidden?'playing':'ended'
}
const flowObserver=new MutationObserver(syncControls)
flowObserver.observe(document.body,{attributes:true,attributeFilter:['data-screen']})
flowObserver.observe($('result'),{attributes:true,attributeFilter:['hidden']})
syncControls()
