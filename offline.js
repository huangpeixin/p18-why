async function initOffline(){
  const button=select('#offline')
  const saveLabel=button.dataset.saveLabel??=button.textContent
  const panel=select('#download-state')
  const title=select('#download-title')
  const note=select('#download-note')
  const count=select('#download-count')
  const bar=select('#download-bar')
  const details=panel.querySelector('details')
  const key='why-full-v3'
  let running=false,waiting=false,paused=false
  let pendingUpdate=false
  function applyUpdate(){
    if(!pendingUpdate||running||waiting||document.hidden||select('#home').hidden||document.querySelector('dialog[open]'))return
    pendingUpdate=false
    location.reload()
  }
  const requests=new Set()

  function remember(value){
    try{localStorage.setItem(key,value)}catch{}
  }
  function show(label,message,action,errors=[]){
    panel.hidden=false
    title.textContent=label
    note.textContent=message
    button.hidden=false
    button.disabled=false
    button.textContent=action
    details.hidden=!errors.length
    details.open=false
    details.querySelector('pre').textContent=errors.join('\n')
  }
  function progress(done,total,unit='项'){
    bar.hidden=false
    bar.max=total
    bar.value=done
    count.textContent=`${done} / ${total} ${unit} · ${Math.floor(done*100/total)}%`
  }
  function stop(){
    for(const request of requests)request.abort()
  }
  function pause(){
    paused=true
    waiting=false
    remember('paused')
    stop()
    show('已暂停','已保存的内容会保留。','继续保存')
    button.disabled=running
  }
  function waitForNetwork(){
    waiting=true
    stop()
    show('网络已断开','联网后自动继续，只补齐未保存的内容。','暂停')
  }
  function failure(error){
    if(error.name==='QuotaExceededError')return '存储空间不足，请腾出空间后继续。'
    if(error.name==='SecurityError'||error.name==='NotAllowedError')return '浏览器未允许本站存储，请检查网站权限。'
    return error.reason||'无法读写离线内容，请检查浏览器的存储设置。'
  }
  async function save(store,file,retry){
    const controller=new AbortController()
    requests.add(controller)
    const timer=setTimeout(()=>controller.abort(),30000)
    let writing=false
    try{
      const response=await fetch(file,{
        headers:{'X-Book-Download':'1'},signal:controller.signal,cache:retry?'reload':'default'
      })
      if(!response.ok){
        const reason=response.status===404?'服务器上找不到文件':response.status===429?'请求太频繁，请稍后继续':'服务器暂时无法提供文件'
        throw Object.assign(new Error(`HTTP ${response.status}`),{reason,status:response.status})
      }
      if(response.headers.get('content-type')?.includes('text/html')){
        throw Object.assign(new Error('返回了网页'),{reason:'下载内容格式不对'})
      }
      const body=await response.blob()
      if(!body.size)throw Object.assign(new Error('文件为空'),{reason:'下载内容不完整'})
      if(controller.signal.aborted)throw new DOMException('下载已取消','AbortError')
      writing=true
      clearTimeout(timer)
      await store.put(file,new Response(body,{headers:{'Content-Type':body.type}}))
    }catch(error){
      if(controller.signal.aborted)throw Object.assign(new Error('30 秒超时'),{reason:'下载超时'})
      if(!writing&&!error.reason)throw Object.assign(new Error(error.message),{reason:'暂时连不上书库'})
      throw error
    }finally{
      clearTimeout(timer)
      requests.delete(controller)
    }
  }
  async function pictures(store){
    async function index(file){
      const response=await store.match(file)
      const text=await response.text()
      try{return JSON.parse(text.slice(text.indexOf('=')+1).trimEnd().replace(/;$/,''))}
      catch{
        await store.delete(file)
        throw Object.assign(new Error(file),{reason:'图片目录不完整，请重新获取。'})
      }
    }
    const photos=await index('data/photos.js')
    const plates=await data('illus')
    return [...new Set([
      ...photos.map(photo=>'assets/photos/'+photo.file),
      ...Object.values(plates).flatMap(volume=>Object.values(volume).flat().map(({src,colorName})=>
        colorName?colorSource(src):src))
    ])]
  }
  async function run(checkOnly=false){
    if(running)return
    running=true
    paused=false
    waiting=false
    if(!checkOnly)remember('saving')
    show('正在核对已保存内容','','暂停')
    try{
      const store=await caches.open(photoStore)
      const saved=new Set((await store.keys()).map(request=>request.url))
      const core=['catalog','words','meanings','concepts',...books.map(book=>'vols/'+book.id),'search','photos'].map(name=>`data/${name}.js`)
      const failures=new Map()
      let fatal
      const stopped=()=>paused||waiting||fatal
      const missing=file=>!saved.has(new URL(file,location.href).href)
      async function batch(files,label,unit){
        let pending=files.filter(missing)
        let done=files.length-pending.length
        if(stopped()||!pending.length)return
        progress(done,files.length,unit)
        if(checkOnly){pause();return}
        if(!navigator.onLine){waitForNetwork();return}
        const hint=unit==='张'?'正文已保存，可先离线阅读。':'先保存正文和目录，再保存图片。'
        show(label,hint,'暂停')
        let consecutive=0,lastWrite=Date.now()
        for(let attempt=0;attempt<3&&pending.length&&!stopped();attempt++){
          if(attempt){
            note.textContent=`${failure(failures.get(pending[0]))} · 正在重试 ${pending.length} 项（${attempt}/2）`
            await new Promise(resolve=>setTimeout(resolve,attempt*1000))
          }
          async function worker(){
            while(pending.length&&!stopped()){
              const file=pending.shift()
              try{
                await save(store,file,attempt)
                failures.delete(file)
                consecutive=0
                lastWrite=Date.now()
                if(!failures.size&&note.textContent!==hint)note.textContent=hint
                progress(++done,files.length,unit)
              }catch(error){
                if(stopped())return
                if(!navigator.onLine){waitForNetwork();return}
                failures.set(file,error)
                if(!error.reason||error.status===429||++consecutive>=10){
                  fatal=error
                  stop()
                  return
                }
                note.textContent=`${failure(error)} · ${failures.size} 项待补，继续保存其余内容`
              }
            }
          }
          const slow=setInterval(()=>{
            if(!stopped()&&!failures.size&&Date.now()-lastWrite>6000){
              note.textContent='下载较慢，单个文件超过 30 秒会自动重试。'
            }
          },1000)
          try{await Promise.all(Array.from({length:attempt?2:5},worker))}
          finally{clearInterval(slow)}
          pending=[...failures.keys()].filter(file=>failures.get(file).status!==404)
        }
        if(paused||waiting)return
        if(failures.size){
          const reason=failure(fatal||failures.values().next().value)
          const remaining=files.length-done
          remember('retry')
          show(unit==='张'?`正文已保存，还差 ${remaining} 张图`:`还有 ${remaining} 项书稿未保存`,
            reason,'继续保存',[...failures].map(([file,error])=>`${file} · ${error.name} ${error.message}`))
        }
      }
      await batch(core,'正在保存正文和目录','项')
      if(stopped()||failures.size)return
      const images=await pictures(store)
      await batch(images,'正在保存图片','张')
      if(stopped()||failures.size)return
      const all=core.concat(images)
      const verified=new Set((await store.keys()).map(request=>request.url))
      if(stopped())return
      const lost=all.filter(file=>!verified.has(new URL(file,location.href).href))
      if(lost.length){
        progress(all.length-lost.length,all.length)
        remember('retry')
        show('保存后有文件缺失',`本机还缺 ${lost.length} 项，请检查可用空间。`,'继续保存',lost)
        return
      }
      remember(String(all.length))
      panel.hidden=true
      button.disabled=true
      button.classList.add('complete')
      button.textContent='全书已离线保存'
    }catch(error){
      if(!paused&&!waiting){
        remember('retry')
        show('保存中断',failure(error),'继续保存',[String(error)])
      }
    }finally{
      running=false
      applyUpdate()
      if(paused)button.disabled=false
      if(waiting&&navigator.onLine)run()
    }
  }
  button.hidden=false
  button.disabled=true
  button.textContent='正在准备离线阅读…'
  const link=select('#check-update')
  const version=Number(new URL(link.href).searchParams.get('v'))
  const workers=navigator.serviceWorker
  async function shelfVersion(online,signal){
    const response=await fetch(online?`index.html?check=${Date.now()}`:'./',{
      cache:'no-store',headers:online?{'X-Book-Download':'1'}:{},signal
    })
    return response.ok&&Number(/阅读器 v(\d+) /.exec(await response.text())?.[1])
  }
  let checking=false,resetLabel
  link.onclick=async event=>{
    event.preventDefault()
    if(checking)return
    if(!navigator.onLine||running||waiting){
      showDialog('检查更新',navigator.onLine?'请等离线保存完成后再检查更新。':'请联网后再检查更新。')
      return
    }
    checking=true
    clearTimeout(resetLabel)
    link.textContent='检查中…'
    const request=new AbortController()
    const timeout=setTimeout(()=>request.abort(),10000)
    try{
      const latest=await shelfVersion(true,request.signal)
      if(!latest||latest<version)link.textContent='版本未确认，重试'
      else if(latest===version&&workers.controller&&await shelfVersion(false,request.signal)===latest){
        link.textContent='已是最新'
        workers.controller.postMessage('fill-cache')
      }else if(!running&&!waiting)location.assign(`update.html?v=${latest}&check=${Date.now()}`)
      else link.textContent='请在保存后重试'
    }catch{
      link.textContent=request.signal.aborted?'超时，重试':navigator.onLine?'连接失败，重试':'已断网'
    }finally{
      clearTimeout(timeout)
      checking=false
      resetLabel=setTimeout(()=>{link.textContent='检查更新'},5000)
    }
  }
  let timer
  try{
    if(!('caches' in window))throw new DOMException('Cache Storage 不可用','SecurityError')
    const existing=workers.controller
    const registration=await Promise.race([
      (async()=>{
        const current=await workers.getRegistration('./')
        if(current?.active&&current.scope===new URL('./',location.href).href)return current
        const result=await workers.register(`./sw.js?v=${version}`,{updateViaCache:'none'})
        const worker=result.installing
        if(!worker)return workers.ready
        return Promise.race([workers.ready,new Promise((resolve,reject)=>{
          function changed(){
            if(worker.state==='redundant')reject(new Error('书架文件下载失败'))
            if(worker.state==='activated'||worker.state==='redundant')worker.removeEventListener('statechange',changed)
          }
          worker.addEventListener('statechange',changed)
          changed()
        })])
      })(),
      new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(new Error('离线阅读初始化超时')),30000)})
    ])
    async function changed(){
      const controller=workers.controller
      if(!controller)return
      controller.postMessage('fill-cache')
      const installed=await shelfVersion(false).catch(()=>0)
      if(installed>version)pendingUpdate=true
      applyUpdate()
    }
    workers.addEventListener('controllerchange',changed)
    if(workers.controller)changed()
    function checkUpdate(){
      if(document.hidden)return
      if(pendingUpdate)applyUpdate()
      else if(navigator.onLine){
        registration.active?.postMessage('fill-cache')
        if(!registration.installing)registration.update().catch(()=>{})
      }
    }
    document.addEventListener('visibilitychange',checkUpdate)
    window.addEventListener('online',checkUpdate)
    window.addEventListener('hashchange',()=>requestAnimationFrame(applyUpdate))
    document.addEventListener('close',applyUpdate,true)
    if(existing&&navigator.onLine&&!registration.installing)registration.update().catch(()=>{})
  }catch(error){
    show('离线阅读未就绪',error.name==='SecurityError'?failure(error):'书架未能离线保存，请联网重试。','重试',[String(error)])
    button.onclick=()=>initOffline()
    return
  }finally{clearTimeout(timer)}
  button.disabled=false
  button.textContent=saveLabel
  button.onclick=()=>running||waiting?pause():run()
  window.addEventListener('offline',()=>{if(running&&!paused)waitForNetwork()})
  window.addEventListener('online',()=>{if(waiting)run()})
  let state
  try{state=localStorage.getItem(key)}catch{}
  if(state)run(state==='paused'||state==='retry')
}
