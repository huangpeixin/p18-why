const shell='p18-why-shell-v33'
const reading='p18-why-reading-v2'
const assets=['./','index.html','style.css','app.js','listen.js','reading.js','pages.js','terms.js','segments.js','offline.js','mark.svg','pond.webp','manifest.webmanifest','icon-192.png','icon-512.png','assets/silence.wav']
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
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||request.headers.has('X-Book-Download'))return
  const url=new URL(request.url)
  url.search=''
  url.hash=''
  if(urls.has(url.href)){
    event.respondWith(caches.open(shell).then(async cache=>await cache.match(url.href)||fetch(request)))
  }else if(['data/','assets/illus/','assets/photos/'].some(path=>url.href.startsWith(self.registration.scope+path))){
    event.respondWith(read(request))
  }
})
