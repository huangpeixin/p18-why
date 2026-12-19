const shell='p18-why-shell-v35'
const reading='p18-why-reading-v2'
const assets=['./','index.html','style.css','app.js','listen.js','tracks.js','reading.js','pages.js','terms.js','segments.js','offline.js','mark.svg','pond.webp','manifest.webmanifest','icon-192.png','icon-512.png']
assets.push('medical.js','assets/wenkai.woff2','assets/fangsong.woff2')
const urls=new Set(assets.map(file=>new URL(file,self.registration.scope).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shell)
  await Promise.all(assets.map(async file=>{
    const response=await fetch(`${file}?build=${shell}`,{cache:'no-store'})
    if(!response.ok)throw new Error(`${file} ${response.status}`)
    await cache.put(file,response)
  }))
  const saved=await caches.open(reading)
  const versions=await fetch('./versions.json',{cache:'no-store'}).then(response=>response.json())
  for(const [file,hash] of Object.entries(versions)){
    const response=await saved.match(file)
    if(!response||await digest(response)===hash)continue
    const fresh=await fetch(file,{cache:'reload'})
    if(!fresh.ok||await digest(fresh.clone())!==hash)throw new Error(file)
    await cache.put(file,fresh)
  }
  await self.skipWaiting()
})()))
async function digest(response){
  const content=new TextEncoder().encode((await response.text()).replaceAll('\r\n','\n'))
  const bytes=await crypto.subtle.digest('SHA-256',content)
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')
}
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const staged=await caches.open(shell)
    const library=await caches.open(reading)
    for(const request of await staged.keys()){
      if(urls.has(request.url))continue
      await library.put(request,await staged.match(request))
      await staged.delete(request)
    }
    for(const name of await caches.keys()){
      if(name.startsWith('p18-why-shell-')&&name!==shell||name==='p18-why-reading-v1')await caches.delete(name)
    }
    await self.clients.claim()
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
  if(url.href.startsWith(self.registration.scope+'audio/v1/')&&url.pathname.endsWith('.m4a')){
    event.respondWith(playAudio(request))
  }else if(urls.has(url.href)){
    event.respondWith(caches.open(shell).then(async cache=>await cache.match(url.href)||fetch(request)))
  }else if(['data/','assets/illus/','assets/photos/'].some(path=>url.href.startsWith(self.registration.scope+path))){
    event.respondWith(read(request))
  }
})
