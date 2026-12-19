const shell='p18-why-shell-v43'
const reading='p18-why-reading-v2'
const core=['index.html','style.css','app.js','listen.js','reading.js','pages.js','terms.js','segments.js','plates.js','offline.js','medical.js','data/illus.js']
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
    if(core.includes(file))continue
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
    await caches.delete('p18-why-audio-v1')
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
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||request.headers.has('X-Book-Download'))return
  const url=new URL(request.url)
  url.search=''
  url.hash=''
  if(url.href===self.registration.scope)url.pathname+='index.html'
  if(urls.has(url.href)){
    event.respondWith(caches.open(shell).then(async cache=>await cache.match(url.href)||fetch(request)))
  }else if(['data/','assets/illus/','assets/photos/'].some(path=>url.href.startsWith(self.registration.scope+path))){
    event.respondWith(read(request))
  }
})
