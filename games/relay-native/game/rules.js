export function episode(onChange) {
 let s
 const inBand=()=>s.phase===s.band
 const task=()=>s.locks<3?'lock':s.distance<4?'walk':'pulse'
 const api={
   version:1,
   state:()=>structuredClone(s),snapshot:()=>structuredClone(s),
   status:()=>s.status,
   reset(seed=1){
     s={seed,locks:0,phase:1,band:1,distance:0,power:3,turn:0,status:'playing',event:'start'}
     onChange(s);return api.state()
   },
   restore(snapshot){s=structuredClone(snapshot);onChange(s)},
   legalActions(){
     if(s.status!=='playing')return []
     return [{id:task()},{id:'wait',idle:true}]
   },
   step(action){
     const id=typeof action==='string'?action:action?.id
     if(!api.legalActions().some(a=>a.id===id))return false
     s.turn++
     s.event=id
     if(id==='walk')s.distance++
     else if(id!=='wait'){
       if(!inBand()){
         s.power--;s.event='miss'
       }else if(id==='pulse')s.status='won'
       else{
         s.locks++
         s.band=(s.band+2+(Math.abs(s.seed+s.locks)%3))%5
       }
     }
     s.phase=(s.phase+1)%5
     if(s.status==='playing'&&(!s.power||s.turn>=24))s.status='lost'
     onChange(s)
     return true
   },
   actionTags(action){
     const id=typeof action==='string'?action:action?.id
     return id===task()&&id!=='walk'?[inBand()?'K1:follow':'K1:violate']:[]
   },
   phase:()=>s.status==='playing'?task():s.status,
   progress:()=>s.status==='won'?1:(s.locks*2+s.distance)/11,
 }
 return api
}
