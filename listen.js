const narrator=(()=>{
  const synth=window.speechSynthesis
  const button=document.querySelector('#listen')
  const label=button.querySelector('span')
  const message=document.querySelector('#message')
  const icon=document.querySelector('#sound')
  const speaker=icon.getAttribute('d')
  const playIcon='M6 4l13 8-13 8z'
  const pauseIcon='M8 5v14M16 5v14'
  const silence=new Audio(new URL('./assets/silence.wav',location.href).href)
  silence.loop=true
  silence.preload='auto'
  silence.volume=0.02
  const media='mediaSession' in navigator?navigator.mediaSession:null
  let parts=[],position=0,active=-1,playing=false,run=0,voice

  function sentences(text){
    return (text.match(/[^。！？；\n]*[。！？；\n]+[”’」』）】]*|[^。！？；\n]+$/gu)||[]).flatMap(sentence=>{
      if(sentence.length<=44)return [sentence]
      return sentence.match(/[^，：]*[，：]+[”’」』]*|[^，：]+$/gu)
    })
  }
  function setMode(mode){
    label.textContent=mode==='playing'?'暂停':mode==='paused'?'继续':'朗读'
    icon.setAttribute('d',mode==='playing'?pauseIcon:mode==='paused'?playIcon:speaker)
  }
  function highlight(){
    document.querySelector('.speaking')?.classList.remove('speaking')
    if(!playing)return
    const part=parts[active]
    if(!part)return
    const node=part.paragraph<0?document.querySelector('article h1'):document.querySelector('#text')?.children[part.paragraph]?.children[part.sentence]
    if(!node)return
    node.classList.add('speaking')
    if(document.hidden)return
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
    playing=false
    run++
    parts=[]
    position=0
    active=-1
    setMode('read')
    releaseAudio()
    clearMedia()
    highlight()
  }
  function fail(){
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
    keepAlive()
  }
  function resume(){
    if(playing||!parts.length)return
    startQueue(Math.max(0,Math.min(position,parts.length-1)))
  }
  function stop(reset=true){
    playing=false
    run++
    try{synth.cancel()}catch{}
    if(reset){
      parts=[]
      position=0
      active=-1
      setMode('read')
      releaseAudio()
      clearMedia()
      message.textContent=''
    }else{
      position=active>=0?active:position
      setMode(parts.length?'paused':'read')
      if(parts.length){updateMedia();keepAlive()}else{releaseAudio();clearMedia()}
    }
    highlight()
  }
  function startQueue(index){
    if(!synth||!window.SpeechSynthesisUtterance)return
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
        speech.rate=.95
        if(voice)speech.voice=voice
        speech.onstart=()=>{
          if(session!==run)return
          active=i
          position=i
          highlight()
        }
        speech.onend=()=>{
          if(session!==run)return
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
    if(!playing)return
    if(!document.hidden)highlight()
    try{if(synth.paused)synth.resume()}catch{}
    keepAlive()
  }
  if(media){
    const on=(action,handler)=>{try{media.setActionHandler(action,handler)}catch{}}
    on('play',resume)
    on('pause',pause)
    on('stop',()=>stop())
  }
  document.addEventListener('visibilitychange',wake)
  window.addEventListener('focus',wake)
  window.addEventListener('pageshow',wake)
  button.onclick=()=>{
    if(!synth||!window.SpeechSynthesisUtterance){
      message.textContent='当前浏览器不支持朗读，请用系统浏览器打开。'
      return
    }
    if(playing){pause();return}
    if(parts.length){resume();return}
    const voices=synth.getVoices().filter(entry=>/^(zh[-_]CN|zh[-_]Hans|cmn)/i.test(entry.lang))
    voice=voices.find(entry=>entry.localService)||voices[0]
    parts=[{text:current.item.title,paragraph:-1},...current.item.paras.flatMap((text,paragraph)=>
      sentences(text).map((text,sentence)=>({text,paragraph,sentence})))].filter(part=>part.text.trim())
    if(!parts.length)return
    message.textContent=''
    startQueue(0)
  }
  return {stop,highlight,sentences}
})()
