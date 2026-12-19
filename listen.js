const narrator=(()=>{
  const synth=window.speechSynthesis
  const button=document.querySelector('#listen')
  const label=button.querySelector('span')
  const message=document.querySelector('#message')
  const icon=document.querySelector('#sound')
  const speaker=icon.getAttribute('d')
  const playIcon='M7 6.2Q7 3.8 9 5l10 5.8q2 1.2 0 2.4L9 19q-2 1.2-2-1.2Z'
  const pauseIcon='M8 5v14M16 5v14'
  const rates=[.75,.9,1,1.25,1.5]
  const speed=document.querySelector('#speed')
  const previous=document.querySelector('#back-line')
  const nextLine=document.querySelector('#next-line')
  const played=document.querySelector('#played')
  const audio=new Audio()
  let track=null,offsets=[],lines=[],resumeAt=null
  let loadingTimer
  const media='mediaSession' in navigator?navigator.mediaSession:null
  let parts=[],position=0,active=-1,playing=false,run=0,voice
  let heard=new Set()
  let deadline=0,sleepTimer,minutesLeft=0,pronouncing=false
  const voices=()=>synth?.getVoices().filter(entry=>/^(zh($|[-_](CN|Hans))|cmn)/i.test(entry.lang))||[]
  function chooseVoice(){
    return prefs.voice?voices().find(entry=>entry.voiceURI===prefs.voice):undefined
  }
  function setTimer(minutes){
    clearTimeout(sleepTimer)
    minutesLeft=minutes
    deadline=minutes?Date.now()+minutes*60000:0
    if(minutes)sleepTimer=setTimeout(expired,minutes*60000)
  }
  function expired(){
    if(!deadline||Date.now()<deadline)return false
    setTimer(0)
    pause()
    if(select('#sleep'))select('#sleep').value='0'
    message.textContent='定时时间到，已暂停朗读。'
    return true
  }
  function remember(index){
    try{
      const key='why-speech:'+current.key
      if(index>0)localStorage.setItem(key,String(index))
      else localStorage.removeItem(key)
    }catch{}
  }
  function saved(){
    try{return Number(localStorage.getItem('why-speech:'+current.key))||0}catch{return 0}
  }

  function sentences(text,paragraph){
    const lines=(text.match(/[^。！？；\n]*[。！？；\n]+[”’」』）】]*|[^。！？；\n]+$/gu)||[]).flatMap((sentence,group)=>{
      const chunks=sentence.length<=44?[sentence]:sentence.match(/[^，：]*[，：]+[”’」』]*|[^，：]+$/gu)
      return chunks.map((text,chunk)=>({text,group,chunk,remaining:chunks.length-chunk-1}))
    })
    const note=medicalNote(current.book.id,current.item.n,paragraph)
    if(note)lines.unshift({text:'批注。'+note+'以下是原文。',note})
    return lines
  }
  function setMode(mode){
    const player=parts.length>0
    tools.classList.toggle('player',player)
    tools.setAttribute('aria-label',player?'朗读控制':'阅读工具')
    if(player){
      select('#track-title').textContent=current.item.title
      updatePlayer()
    }
    label.textContent=mode==='playing'?'暂停':mode==='paused'?'继续':'朗读'
    icon.setAttribute('d',mode==='playing'?pauseIcon:mode==='paused'?playIcon:speaker)
  }
  function sentenceStart(index){
    const part=parts[index]
    if(part?.group===undefined)return index
    return index-part.chunk
  }
  function updatePlayer(){
    speed.textContent=(prefs.rate||1)+'×'
    previous.disabled=position===0
    nextLine.disabled=position+(parts[position]?.remaining||0)>=parts.length-1
    played.max=parts.length
    played.value=position+1
  }
  function step(delta){
    const index=delta<0?sentenceStart(sentenceStart(position)-1):position+(parts[position]?.remaining||0)+1
    if(!parts[index])return
    const restart=playing
    pause()
    resumeAt=null
    active=position=index
    remember(index)
    updatePlayer()
    if(restart)resume()
    else highlight(true)
  }
  function highlight(preview=false){
    document.querySelectorAll('#article .speaking').forEach(node=>node.classList.remove('speaking'))
    if(!playing&&!preview)return
    const part=parts[active]
    if(!part)return
    const node=part.notice?document.querySelector('.notice'):part.paragraph<0?document.querySelector('article h1'):document.querySelector('#text')?.children[part.paragraph]?.children[part.sentence]
    if(!node)return
    if(part.group===undefined)node.classList.add('speaking')
    else for(const line of node.parentElement.querySelectorAll(`[data-group="${part.group}"]`))line.classList.add('speaking')
    if(document.hidden)return
    if(pages.active)pages.follow(node)
    const bounds=node.getBoundingClientRect()
    if(bounds.bottom>innerHeight-tools.offsetHeight-30&&bounds.top<innerHeight&&tools.classList.contains('player')&&!tools.matches(':focus-within,:hover'))showTools(false)
    if(pages.active)return
    if(bounds.top<64||bounds.top>innerHeight*.7){
      window.scrollBy({top:bounds.top-90,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  function bookName(){
    const heading=document.querySelector('.chapter-heading')
    if(!heading)return '十万个为什么'
    return [...heading.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').trim()||'十万个为什么'
  }
  function updateMedia(){
    if(!media)return
    try{media.playbackState=playing?'playing':'paused'}catch{}
    if(!playing)return
    const title=document.querySelector('article h1')?.textContent||document.title.split('·')[0].trim()
    try{
      if('MediaMetadata' in window)media.metadata=new MediaMetadata({
        title,artist:bookName(),album:'十万个为什么',
        artwork:[{src:new URL('./icon-512.png?v=34',location.href).href,sizes:'512x512',type:'image/png'}]
      })
    }catch{}
  }
  function clearMedia(){
    if(!media)return
    try{media.playbackState='none';media.metadata=null}catch{}
  }
  function releaseAudio(){
    clearTimeout(loadingTimer)
    resumeAt=null
    if(!track)return
    track=null
    audio.onpause=audio.onplaying=audio.ontimeupdate=audio.onended=audio.onerror=audio.onloadedmetadata=null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
  function following(){
    const next=current.volume.articles[current.item.n]
    const book=next?current.book:books[books.indexOf(current.book)+1]
    return book?{book,key:book.id+'/'+(next?.n||1)}:null
  }
  function prepareNext(){
    if(prefs.continuous===false||!navigator.onLine||navigator.connection?.saveData)return
    const next=following()
    if(!next||!navigator.serviceWorker?.controller)return
    if(next.book!==current.book)data('vols/'+next.book.id).catch(()=>{})
    fetch(`./audio/v1/${next.key}.m4a`).catch(()=>{})
  }
  function markHeard(index){
    if(parts[index]?.paragraph<0||heard.has(index))return
    heard.add(index)
    reading.rememberLine(heard)
  }
  function syncTrack(){
    if(!track||!playing||!audio.readyState||expired())return
    const time=audio.currentTime*1000
    let line=0
    while(line+1<lines.length&&offsets[line+1]<=time)line++
    const index=lines[line]
    if(active===index)return
    const last=lines.indexOf(active)
    if(last>=0&&line>last&&offsets[last+1]===offsets[line]){
      for(let part=active;part<index;part++)markHeard(part)
    }
    active=position=index
    remember(index)
    updatePlayer()
    if(!document.hidden)highlight()
  }
  function playTrack(session,index){
    const url=new URL(`./audio/v1/${current.key}.m4a`,location.href).href
    const start=resumeAt??offsets[lines.indexOf(index)]/1000
    resumeAt=null
    let prepared=false
    const valid=()=>session===run&&track===url
    function unavailable(error){
      if(!valid())return
      if(error?.name==='NotAllowedError'){
        pause()
        message.textContent='请点继续播放。'
        return
      }
      releaseAudio()
      if(!synth||!window.SpeechSynthesisUtterance){fail();return}
      message.textContent=navigator.onLine?'音频加载失败，暂用系统声音。':'本篇音频尚未缓存，暂用系统声音。'
      playSystem(session,active)
    }
    try{
      if(track!==url){
        track=url
        audio.src=url
      }
      audio.defaultPlaybackRate=audio.playbackRate=prefs.rate||1
      const seek=()=>{
        if(!valid())return
        audio.currentTime=start
        audio.playbackRate=prefs.rate||1
      }
      if(audio.readyState)seek()
      else audio.onloadedmetadata=seek
      audio.onerror=unavailable
      audio.onplaying=()=>{
        if(!valid())return
        clearTimeout(loadingTimer)
        message.textContent=''
        remember(active)
        syncTrack()
        highlight()
      }
      audio.ontimeupdate=()=>{
        if(!valid())return
        syncTrack()
        if(playing&&!prepared&&audio.currentTime>0&&audio.duration-audio.currentTime<15){
          prepared=true
          prepareNext()
        }
      }
      audio.onpause=()=>{if(valid()&&audio.paused&&!audio.ended&&!audio.error)pause()}
      audio.onended=()=>{
        if(!valid()||expired())return
        for(let part=active;part<parts.length;part++)markHeard(part)
        finish()
      }
      loadingTimer=setTimeout(()=>{if(valid())message.textContent='正在加载本篇音频…'},1800)
      audio.play().catch(unavailable)
    }catch(error){unavailable(error)}
  }
  function finish(){
    if(parts.every((part,index)=>part.notice||part.paragraph<0||heard.has(index)))reading.complete()
    remember(0)
    const next=following()
    if(prefs.continuous!==false&&next&&!expired()){
      history.replaceState(null,'','#'+next.key)
      render(true)
    }else stop()
  }
  function fail(){
    setTimer(0)
    playing=false
    run++
    parts=[]
    position=0
    active=-1
    try{synth.cancel()}catch{}
    setMode('read')
    releaseAudio()
    clearMedia()
    highlight()
    message.textContent='朗读暂时不可用，请检查设备的中文语音或网络。'
  }
  function pause(){
    if(!playing)return
    playing=false
    run++
    clearTimeout(loadingTimer)
    message.textContent=''
    if(track){
      if(audio.readyState)resumeAt=audio.currentTime
      audio.pause()
    }else synth?.cancel()
    position=active>=0?active:position
    setMode('paused')
    updateMedia()
    highlight()
    if(!document.hidden)showTools(true)
  }
  function resume(){
    if(playing||!parts.length)return
    startQueue(Math.max(0,Math.min(position,parts.length-1)))
  }
  function stop(continuous=false){
    playing=false
    pronouncing=false
    run++
    synth?.cancel()
    parts=[]
    position=0
    active=-1
    setMode('read')
    if(!continuous){
      releaseAudio()
      setTimer(0)
      clearMedia()
    }
    message.textContent=''
    highlight()
  }
  function startQueue(index){
    if(expired())return
    index=sentenceStart(index)
    message.textContent=''
    voice=chooseVoice()
    playing=true
    active=index
    position=index
    const session=++run
    setMode('playing')
    updateMedia()
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    if((prefs.playback==='track'||!synth||!window.SpeechSynthesisUtterance)&&offsets?.length===lines.length+1){
      playTrack(session,index)
      return
    }
    releaseAudio()
    playSystem(session,index)
  }
  let backgroundSession,interrupted=false
  function playSystem(session,index){
    if(!synth||!window.SpeechSynthesisUtterance){fail();return}
    interrupted=false
    backgroundSession=document.hidden?session:null
    try{
      if(synth.paused)synth.resume()
      for(let cursor=index;cursor<parts.length;){
        const first=cursor
        let text=parts[cursor++].text
        while(parts[cursor]?.chunk&&text.length+parts[cursor].text.length<=90)text+=parts[cursor++].text
        const next=cursor
        const speech=new SpeechSynthesisUtterance(text)
        speech.lang='zh-CN'
        speech.rate=prefs.rate||1
        if(voice)speech.voice=voice
        speech.onstart=()=>{
          if(session!==run||expired())return
          active=position=first
          remember(first)
          updatePlayer()
          if(!document.hidden)highlight()
        }
        speech.onend=()=>{
          if(session!==run)return
          for(let line=first;line<next;line++)markHeard(line)
          if(next===parts.length){finish();return}
          if(next>position){position=active=next;remember(next)}
        }
        speech.onerror=event=>{
          if(session!==run)return
          if(document.hidden||event.error==='interrupted'||event.error==='canceled'){
            remember(position)
            if(document.hidden||backgroundSession===session){
              interrupted=true
              run++
              synth.cancel()
              if(!document.hidden)wake()
              return
            }
            pause()
            message.textContent='朗读已中断，点继续从本句重听。'
            return
          }
          fail()
        }
        synth.speak(speech)
      }
    }catch{fail()}
  }
  let recoveryTimer
  function wake(){
    clearTimeout(recoveryTimer)
    if(expired()||!playing)return
    if(document.hidden){backgroundSession=run;remember(position);return}
    if(track){syncTrack();highlight();return}
    highlight()
    if(synth?.paused)try{synth.resume()}catch{}
    const session=run
    recoveryTimer=setTimeout(()=>{
      if(session!==run||document.hidden||!playing||track||expired())return
      backgroundSession=null
      if(interrupted||!synth.speaking&&!synth.pending){
        pause()
        resume()
      }
    },350)
  }
  if(media){
    const on=(action,handler)=>{try{media.setActionHandler(action,handler)}catch{}}
    on('play',resume)
    on('pause',pause)
    on('stop',()=>stop())
    on('previoustrack',()=>step(-1))
    on('nexttrack',()=>step(1))
  }
  document.addEventListener('visibilitychange',wake)
  window.addEventListener('focus',wake)
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&current&&!parts.length)enter(false)
    wake()
  })
  function start(paragraph,sentence,beginning=false){
    endPronunciation()
    if(playing)pause()
    resumeAt=null
    const notice=document.querySelector('article .notice')?.textContent
    parts=[{text:current.item.title,paragraph:-1},...(notice?[{text:notice,notice:true}]:[]),...current.item.paras.flatMap((text,paragraph)=>
      sentences(text,paragraph).map((line,sentence)=>({...line,paragraph,sentence})))].filter(part=>part.text.trim())
    if(!parts.length)return
    offsets=typeof audioTracks==='undefined'?null:audioTracks[current.book.id]?.[current.item.n-1]
    lines=parts.flatMap((part,index)=>part.chunk?[]:[index])
    const index=paragraph===undefined?(beginning?0:saved()):parts.findIndex(part=>part.paragraph===paragraph&&part.sentence===sentence)
    startQueue(parts[index]?sentenceStart(index):0)
    if(!beginning)showTools(true)
  }
  function enter(continuous){
    heard=reading.heardLines()
    if(continuous)start(undefined,undefined,true)
    else setMode(saved()?'paused':'read')
  }
  function endPronunciation(){
    if(pronouncing)synth?.cancel()
    pronouncing=false
  }
  function pronounce(char){
    if(!synth||!window.SpeechSynthesisUtterance)return
    pause()
    endPronunciation()
    const speech=new SpeechSynthesisUtterance(char)
    speech.lang='zh-CN'
    speech.voice=chooseVoice()||null
    speech.rate=.8
    pronouncing=true
    synth.speak(speech)
  }
  function refresh(){
    if(parts.length)updatePlayer()
    if(track&&prefs.playback!=='system'){
      audio.defaultPlaybackRate=audio.playbackRate=prefs.rate||1
      return
    }
    if(playing){pause();resume()}
  }
  speed.onclick=()=>{
    prefs.rate=rates[(rates.indexOf(prefs.rate||1)+1)%rates.length]
    persist()
    refresh()
  }
  previous.onclick=()=>step(-1)
  nextLine.onclick=()=>step(1)
  document.querySelector('#exit-audio').onclick=()=>{
    stop()
    enter(false)
    button.focus({preventScroll:true})
  }
  button.onclick=()=>{
    if(!current)return
    if(playing)pause()
    else if(parts.length)resume()
    else start()
  }
  window.addEventListener('pagehide',()=>{if(playing&&!track)remember(position)})
  return {stop,highlight,sentences,start,enter,voices,pronounce,endPronunciation,refresh,setTimer,minutes:()=>minutesLeft,rates}
})()
