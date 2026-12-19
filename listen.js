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
  const silence=new Audio(new URL('./assets/silence.wav',location.href).href)
  silence.loop=true
  silence.preload='auto'
  silence.volume=0.02
  const media='mediaSession' in navigator?navigator.mediaSession:null
  let parts=[],position=0,active=-1,playing=false,run=0,voice
  let heard=new Set()
  let deadline=0,sleepTimer,minutesLeft=0,pronouncing=false
  let cursor=0,clock,spokenNode,letters=[],lastBoundary=0
  function clearCursor(){
    clearInterval(clock)
    spokenNode=null
    letters=[]
    CSS.highlights?.delete('read-aloud')
    CSS.highlights?.delete('reading-now')
  }
  function pointAt(index){
    cursor=index
    if(document.hidden||!spokenNode)return
    const letter=letters[index]
    if(!letter)return
    const currentRange=new Range()
    currentRange.setStart(letter.node,letter.offset)
    currentRange.setEnd(letter.node,letter.offset+1)
    if(CSS.highlights){
      const elapsed=currentRange.cloneRange()
      elapsed.setStart(letters[0].node,0)
      elapsed.setEnd(letter.node,letter.offset)
      CSS.highlights.set('read-aloud',new Highlight(elapsed))
      CSS.highlights.set('reading-now',new Highlight(currentRange))
    }
    if(pages.active)pages.follow(currentRange)
    if(tools.classList.contains('player')&&!tools.classList.contains('tucked')&&!tools.matches(':focus-within,:hover')){
      const line=currentRange.getBoundingClientRect()
      if(line.bottom>innerHeight-tools.offsetHeight-30&&line.top<innerHeight)showTools(false)
    }
  }
  function track(node){
    spokenNode=node
    letters=[]
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
    while(walker.nextNode()){
      const text=walker.currentNode
      if(text.parentElement.closest('rt'))continue
      for(let offset=0;offset<text.length;offset++)letters.push({node:text,offset})
    }
    pointAt(cursor)
  }
  function beginCursor(speech){
    clearCursor()
    cursor=0
    lastBoundary=performance.now()
    highlight()
    clock=setInterval(()=>{
      if(cursor+1>=speech.text.length){clearInterval(clock);return}
      const delay=/[，。？！、：；]/.test(speech.text[cursor])?320:230
      if(performance.now()-lastBoundary>=delay/speech.rate){
        lastBoundary=performance.now()
        pointAt(cursor+1)
      }
    },50)
  }
  const voices=()=>synth?.getVoices().filter(entry=>/^(zh[-_]CN|zh[-_]Hans|cmn)/i.test(entry.lang))||[]
  function chooseVoice(){
    const available=voices()
    return available.find(entry=>entry.voiceURI===prefs.voice)||available.find(entry=>entry.localService)||available[0]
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

  function sentences(text){
    return (text.match(/[^。！？；\n]*[。！？；\n]+[”’」』）】]*|[^。！？；\n]+$/gu)||[]).flatMap(sentence=>{
      if(sentence.length<=44)return [sentence]
      return sentence.match(/[^，：]*[，：]+[”’」』]*|[^，：]+$/gu)
    })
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
  function updatePlayer(){
    speed.textContent=(prefs.rate||1)+'×'
    previous.disabled=position===0
    nextLine.disabled=position>=parts.length-1
    played.max=parts.length
    played.value=position+1
  }
  function step(delta){
    const index=position+delta
    if(!parts[index])return
    const restart=playing
    pause()
    active=position=index
    remember(index)
    updatePlayer()
    if(restart)resume()
    else highlight(true)
  }
  function highlight(preview=false){
    document.querySelector('#article .speaking')?.classList.remove('speaking')
    if(!playing)clearCursor()
    if(!playing&&!preview)return
    const part=parts[active]
    if(!part)return
    const node=part.notice?document.querySelector('.notice'):part.paragraph<0?document.querySelector('article h1'):document.querySelector('#text')?.children[part.paragraph]?.children[part.sentence]
    if(!node)return
    node.classList.add('speaking')
    if(playing)track(node)
    if(document.hidden)return
    if(pages.active){if(!playing)pages.follow(node);return}
    const bounds=node.getBoundingClientRect()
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
        artwork:[{src:new URL('./icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]
      })
    }catch{}
  }
  function clearMedia(){
    if(!media)return
    try{media.playbackState='none';media.metadata=null}catch{}
  }
  function keepAlive(){
    if(!silence.paused)return
    const attempt=silence.play()
    if(attempt?.catch)attempt.catch(()=>{})
  }
  function releaseAudio(){
    if(silence.paused)return
    silence.pause()
    try{silence.currentTime=0}catch{}
  }
  function finish(){
    if(parts.every((part,index)=>part.notice||part.paragraph<0||heard.has(index)))reading.complete()
    remember(0)
    const next=current.volume.articles[current.item.n]
    const book=next?current.book:books[books.indexOf(current.book)+1]
    if(prefs.continuous!==false&&book&&!expired()){
      history.replaceState(null,'','#'+book.id+'/'+(next?.n||1))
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
    try{synth.cancel()}catch{}
    position=active>=0?active:position
    setMode('paused')
    updateMedia()
    highlight()
    releaseAudio()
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
      setTimer(0)
      releaseAudio()
      clearMedia()
    }
    message.textContent=''
    highlight()
  }
  function startQueue(index){
    if(!synth||!window.SpeechSynthesisUtterance)return
    if(expired())return
    message.textContent=''
    voice=chooseVoice()
    playing=true
    active=index
    position=index
    const session=++run
    keepAlive()
    setMode('playing')
    updateMedia()
    try{
      for(let i=index;i<parts.length;i++){
        const part=parts[i]
        const speech=new SpeechSynthesisUtterance(part.text)
        speech.lang='zh-CN'
        speech.rate=prefs.rate||1
        if(voice)speech.voice=voice
        speech.onstart=()=>{
          if(session!==run||expired())return
          active=i
          position=i
          remember(i)
          updatePlayer()
          beginCursor(speech)
        }
        speech.onboundary=event=>{
          if(session!==run||active!==i||event.name==='sentence'||event.charIndex>=part.text.length)return
          lastBoundary=performance.now()
          pointAt(Math.max(cursor,event.charIndex))
        }
        speech.onend=()=>{
          if(session!==run)return
          if(active===i)clearCursor()
          if(part.paragraph>=0&&!heard.has(i)){
            heard.add(i)
            reading.rememberLine(heard)
          }
          if(i===parts.length-1){finish();return}
          if(i>=position){position=i+1;active=position}
        }
        speech.onerror=()=>{
          if(session!==run)return
          fail()
        }
        synth.speak(speech)
      }
    }catch{fail()}
  }
  function wake(){
    if(expired()||!playing)return
    if(!document.hidden)highlight()
    try{if(synth.paused)synth.resume()}catch{}
    keepAlive()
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
    if(event.persisted&&current)enter(false)
    wake()
  })
  function start(paragraph,sentence,beginning=false){
    endPronunciation()
    if(!synth||!window.SpeechSynthesisUtterance){
      message.textContent='当前浏览器不支持朗读，请用系统浏览器打开。'
      return
    }
    if(playing)pause()
    const notice=document.querySelector('article .notice')?.textContent
    parts=[{text:current.item.title,paragraph:-1},...(notice?[{text:notice,notice:true}]:[]),...current.item.paras.flatMap((text,paragraph)=>
      sentences(text).map((text,sentence)=>({text,paragraph,sentence})))].filter(part=>part.text.trim())
    if(!parts.length)return
    const index=paragraph===undefined?(beginning?0:saved()):parts.findIndex(part=>part.paragraph===paragraph&&part.sentence===sentence)
    startQueue(parts[index]?index:0)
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
  silence.addEventListener('pause',()=>{if(playing&&silence.paused)pause()})
  window.addEventListener('pagehide',()=>stop())
  return {stop,highlight,sentences,start,enter,voices,pronounce,endPronunciation,refresh,setTimer,minutes:()=>minutesLeft,rates}
})()
