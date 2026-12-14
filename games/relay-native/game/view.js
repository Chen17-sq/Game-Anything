import {receiver} from './receiver.js'
import * as T from './vendor/three.js'
import {platform,assembly,flare} from './platform.js'
import {ocean} from './ocean.js'

function surveyor(scene){
 const root=new T.Group()
 scene.add(root)
 const {pipe,box,finish}=assembly(root)
 const graphite=0x101921,paint=0xc49661
 for(const side of [-1,1]){
   const x=side*.87
   pipe(graphite,.486,[x,.02,0],[x,.26,0])
   pipe(paint,.499,[x,.14,0],[x,.22,0])
   pipe(graphite,.08,[x,.14,0],[0,.01,0])
   box(0xffd398,x,.12,.48,.25,.05,.02,0,true)
   pipe(graphite,.022,[.22*side,-.22,0],[.37*side,-.54,0])
   pipe(graphite,.031,[.37*side,-.54,-.3],[.37*side,-.54,.3])
 }
 pipe(graphite,.4,[0,0,-.44],[0,0,.44])
 pipe(paint,.42,[0,0,.03],[0,0,.34])
 pipe(graphite,.33,[0,0,.34],[0,0,.54])
 pipe(0xff4630,.155,[0,0,.52],[0,0,.56],true)
 pipe(graphite,.11,[0,0,.56],[0,0,.59])
 finish()
 const led=flare(root,[0,0,.6],0xff2910,2)
 flare(root,[0,0,.61],0xff5022,3.5,.09)
 return (s,t,ready)=>{
   root.visible=s.locks<3&&!ready
   root.position.set(Math.sin(t*.85)*1.54,2.35+.32*Math.sin(t*2.05),4-s.locks*2)
   root.rotation.z=.14*Math.cos(t*.85)
   led.material.opacity=.53+.46*Math.sin(t*4)
 }
}
function rain(scene){
 const count=5200
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*6),3)
 g.setAttribute('position',pos)
 const drops=new T.LineSegments(g,new T.LineBasicMaterial({color:0xbfdeff,transparent:true,opacity:.23,depthWrite:false}))
 drops.frustumCulled=false
 scene.add(drops)
 return (t,camera)=>{
   for(let i=0;i<count;i++){
     const fall=t*(10.7+i%6)
     const x=(i*19.327+fall*.32)%30-15
     const y=14-(i*4.6032+fall)%14
     const z=(i*1.5397)%39-16
     const l=.11+.025*(i%8)
     pos.setXYZ(i*2,x,y,z);pos.setXYZ(i*2+1,x+.32*l,y-l,z+.037*l)
   }
   pos.needsUpdate=true
 }
}
export function view(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.045,380)
 scene.fog=new T.FogExp2(0x587381,.018)
 const sky=new T.HemisphereLight(0x99bdda,0x253440,1.21)
 const moon=new T.DirectionalLight(0xd5eeff,2.8)
 moon.position.set(7,8,-5)
 const wash=new T.DirectionalLight(0xffbd7b,.69)
 wash.position.set(-8,3,5)
 scene.add(sky,moon,wash)
 const scope=receiver(r)
 const reflect=ocean(scene),station=platform(scene),drone=surveyor(scene),weather=rain(scene)
 const pulse=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{age:{value:0},hit:{value:true}},
   vertexShader:`varying vec2 v;
     void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v; uniform float age;uniform bool hit;
     void main(){float d=length(v);
       float a=exp(-abs(d-.39*age-.045)*115.)*(1.-age);
       gl_FragColor=vec4(hit?vec3(.35,.9,1.):vec3(1.,.16,.06),a);}`
 }))
 scene.add(pulse)
 let turn=0,impact=-2
 const lights=[]
 for(let x of [-3.84,3.84])for(let z of [3,13]){
   const lamp=new T.PointLight(0xff923d,55,10,2)
   lamp.position.set(x,5.16,z);lights.push(lamp);scene.add(lamp)
 }
 let mobile=false,tex=0
 function resize(){
   const w=innerWidth,h=innerHeight
   mobile=w/h<.82
   cam.aspect=w/h
   r.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2150000/(w*h))))
   r.setSize(w,h,false)
   const k=Math.min(.55,820/Math.max(canvas.width,canvas.height))
   tex=8*Math.floor(canvas.width*k)*Math.floor(canvas.height*k)+scope.bytes+65536+Math.ceil((128*128+512*256)*16/3)
 }
 resize();addEventListener('resize',resize)
 let z=16,last=0,drawCalls=0,instances=scope.instances
 scene.traverse(o=>{if(o.isMesh)instances+=o.count||1})
 window.__GA_PERF__=()=>({drawCalls,instances,textureBytes:tex})
 return (s,t,ready,snap)=>{
   const dt=Math.min(t-last,.08);last=t
   const target=16-s.distance*4.6
   z=snap||ready?target:T.MathUtils.lerp(z,target,1-Math.exp(-dt*4.9))
   const move=Math.min(1,Math.abs(target-z))
   const flash=Math.pow(Math.max(0,Math.cos(t*.58-2.5)),140)*(.36+.22*Math.sin(t*43))
   moon.intensity=2.8+flash*4; sky.intensity=1.21+flash*2.4
   cam.fov=mobile?70:56
   cam.updateProjectionMatrix()
   if(ready||s.status==='won'){
     cam.position.set(mobile?-.32:-2.12,1.48+.035*Math.sin(t*.8),mobile?20:18)
     cam.lookAt(mobile?.52:-7.44,mobile?9.95:5.85,-11)
   }else{
     cam.position.set(.11*Math.sin(t*1.1)+move*.08*Math.sin(t*12),1.69+.02*Math.sin(t*2)+move*.054*Math.sin(t*17),z)
     cam.lookAt(0,2.72+(s.locks<3?1.3:0),-7.8)
   }
   station(t,s.status==='won')
   drone(s,t,ready)
   if(turn!==s.turn){
     turn=s.turn
     impact=['lock','miss','pulse'].includes(s.event)?t:-2
     pulse.position.set(Math.sin(t*.85)*1.54,2.35+.32*Math.sin(t*2.05),Math.min(z-2,6-(s.locks-(s.event==='lock'?1:0))*2))
   }
   pulse.visible=!snap&&!ready&&t-impact<.63
   pulse.scale.setScalar(4)
   pulse.material.uniforms.age.value=(t-impact)/.63
   pulse.material.uniforms.hit.value=s.event!=='miss'
   weather(t,cam)
   const calls=reflect(r,cam,t,flash)
   r.render(scene,cam)
   drawCalls=calls+r.info.render.calls
   if(!ready&&s.status==='playing')drawCalls+=scope.draw(s,t,move)
 }
}
