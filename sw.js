const shell='p18-why-shell-v36'
const reading='p18-why-reading-v2'
const core=['index.html','style.css','app.js','listen.js','tracks.js','reading.js','pages.js','terms.js','segments.js','offline.js','medical.js']
const reusable=['pond.webp','assets/wenkai.woff2','assets/fangsong.woff2']
const extras=[...reusable,'mark.svg','manifest.webmanifest','icon-192.png','icon-512.png']
const urls=new Set([...core,...extras].map(file=>new URL(file,self.registration.scope).href))
async function download(file){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),12000)
  try{
    const response=await fetch(`${file}?build=${shell}`,{cache:'no-store',signal:controller.signal})
    if(response.status!==200||file!=='index.html'&&response.headers.get('content-type')?.includes('text/html'))throw new Error(file)
    const body=await response.blob()
    if(!body.size||file==='index.html'&&!(await body.text()).includes(`阅读器 ${shell.split('-').pop()} `))throw new Error(file)
    return new Response(body,{headers:{'Content-Type':body.type}})
  }finally{clearTimeout(timer)}
}
async function install(){
  const cache=await caches.open(shell)
  await Promise.all(core.map(async file=>{
    try{
      const response=await download(file).catch(()=>download(file))
      await cache.put(file,response)
    }catch(error){
      const clients=await self.clients.matchAll({includeUncontrolled:true})
      for(const client of clients)client.postMessage({type:'install-error',file,reason:error.name})
      throw error
    }
  }))
  await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
async function refreshBooks(cache){
  if(await cache.match('versions.json'))return
  const saved=await caches.open(reading)
  const manifest=await download('versions.json')
  const versions=await manifest.clone().json()
  for(const [file,hash] of Object.entries(versions)){
    const response=await saved.match(file)
    if(!response||await digest(response)===hash)continue
    const fresh=await download(file)
    if(await digest(fresh.clone())!==hash)throw new Error(file)
    await saved.put(file,fresh)
  }
  await cache.put('versions.json',manifest)
}
let filling
self.addEventListener('message',event=>{
  if(event.data!=='fill-cache')return
  if(!filling)filling=caches.open(shell).then(cache=>Promise.allSettled([
    refreshBooks(cache),
    ...extras.map(async file=>{
      if(!await cache.match(file))await cache.put(file,await download(file))
    })
  ])).finally(()=>{filling=null})
  event.waitUntil(filling)
})
async function digest(response){
  const content=new TextEncoder().encode((await response.text()).replaceAll('\r\n','\n'))
  const bytes=await crypto.subtle.digest('SHA-256',content)
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')
}
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim()
    const cache=await caches.open(shell)
    for(const name of await caches.keys()){
      if(!name.startsWith('p18-why-shell-')||name===shell)continue
      const previous=await caches.open(name)
      for(const file of reusable){
        const response=await previous.match(file)
        if(response)await cache.put(file,response).catch(()=>{})
      }
      await caches.delete(name)
    }
  })())
})
async function read(request){
  const cache=await caches.open(reading)
  const saved=await cache.match(request)
  if(saved)return saved
  const response=await fetch(request)
  if(response.ok)await cache.put(request,response.clone()).catch(()=>{})
  return response
}
const downloads=new Map()
async function loadAudio(url){
  const cache=await caches.open('p18-why-audio-v1').catch(()=>null)
  const saved=await cache?.match(url)
  if(saved)return saved.blob()
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),25000)
  try{
    const response=await fetch(url,{signal:controller.signal})
    if(response.status!==200||response.headers.get('Content-Type')?.includes('text/html'))throw new Error('音频加载失败')
    const blob=await response.blob()
    if(!blob.size)throw new Error('音频为空')
    await cache?.put(url,new Response(blob)).catch(()=>{})
    return blob
  }finally{clearTimeout(timer)}
}
async function playAudio(request){
  const url=request.url
  if(!downloads.has(url))downloads.set(url,loadAudio(url).finally(()=>downloads.delete(url)))
  const blob=await downloads.get(url)
  const headers={'Accept-Ranges':'bytes','Content-Type':'audio/mp4','Content-Length':String(blob.size)}
  const range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')||'')
  if(!range||!range[1]&&!range[2])return new Response(blob,{headers})
  const start=range[1]?Number(range[1]):Math.max(0,blob.size-Number(range[2]))
  const end=range[1]&&range[2]?Math.min(Number(range[2]),blob.size-1):blob.size-1
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${blob.size}`}})
  headers['Content-Length']=String(end-start+1)
  headers['Content-Range']=`bytes ${start}-${end}/${blob.size}`
  return new Response(blob.slice(start,end+1),{status:206,headers})
}
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||request.headers.has('X-Book-Download'))return
  const url=new URL(request.url)
  url.search=''
  url.hash=''
  if(url.href===self.registration.scope)url.pathname+='index.html'
  if(url.href.startsWith(self.registration.scope+'audio/v1/')&&url.pathname.endsWith('.m4a')){
    event.respondWith(playAudio(request))
  }else if(urls.has(url.href)){
    event.respondWith(caches.open(shell).then(async cache=>await cache.match(url.href)||fetch(request)))
  }else if(['data/','assets/illus/','assets/photos/'].some(path=>url.href.startsWith(self.registration.scope+path))){
    event.respondWith(read(request))
  }
})
