const shell='p18-why-shell-v2'
const reading='p18-why-reading-v1'
const assets=['./','index.html','style.css','app.js','listen.js','mark.svg','pond.webp','manifest.webmanifest','icon-192.png','icon-512.png']
const urls=new Set(assets.map(file=>new URL(file,self.registration.scope).href))
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(shell).then(cache=>cache.addAll(assets.map(file=>new Request(file,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith('p18-why-shell-')&&name!==shell)await caches.delete(name)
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
  if(request.method!=='GET')return
  const url=new URL(request.url)
  url.search=''
  url.hash=''
  if(urls.has(url.href)){
    event.respondWith(caches.open(shell).then(async cache=>await cache.match(url.href)||fetch(request)))
  }else if(request.destination==='image'&&(url.href.startsWith('https://mazingyu.github.io/shiwan-ge-weishenme-1980s/')||
           url.href.startsWith('https://raw.githubusercontent.com/mazingyu/shiwan-ge-weishenme-1980s/'))){
    event.respondWith(read(request))
  }
})
