const narrator=(()=>{
  const synth=window.speechSynthesis
  const button=document.querySelector('#listen')
  const label=button.querySelector('span')
  const message=document.querySelector('#message')
  const icon=document.querySelector('#sound')
  const speaker=icon.getAttribute('d')
  let parts=[],position=0,utterance=null,voice

  function highlight(){
    document.querySelector('.speaking')?.classList.remove('speaking')
    if(!utterance)return
    const paragraph=parts[position].paragraph
    const node=paragraph<0?document.querySelector('article h1'):document.querySelector('#text').children[paragraph]
    if(!node)return
    node.classList.add('speaking')
    const bounds=node.getBoundingClientRect()
    if(bounds.top<64||bounds.top>innerHeight*.7){
      window.scrollBy({top:bounds.top-90,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  function stop(reset=true){
    const speaking=!!utterance
    utterance=null
    if(speaking)synth.cancel()
    if(reset){parts=[];position=0}
    label.textContent=reset?'朗读':'继续'
    icon.setAttribute('d',reset?speaker:'M6 4l13 8-13 8z')
    message.textContent=''
    highlight()
  }
  function speak(){
    if(position>=parts.length){stop();return}
    const speech=new SpeechSynthesisUtterance(parts[position].text)
    speech.lang='zh-CN'
    speech.rate=.95
    if(voice)speech.voice=voice
    utterance=speech
    speech.onstart=()=>{if(speech===utterance)highlight()}
    speech.onend=()=>{
      if(speech!==utterance)return
      position++
      speak()
    }
    speech.onerror=()=>{
      if(speech!==utterance)return
      stop()
      message.textContent='朗读暂时不可用，请检查设备的中文语音或网络。'
    }
    synth.speak(speech)
  }
  button.onclick=()=>{
    if(!synth||!window.SpeechSynthesisUtterance){
      message.textContent='当前浏览器不支持朗读，请用系统浏览器打开。'
      return
    }
    if(utterance){stop(false);return}
    if(!parts.length){
      const voices=synth.getVoices().filter(entry=>/^(zh[-_]CN|zh[-_]Hans|cmn)/i.test(entry.lang))
      voice=voices.find(entry=>entry.localService)||voices[0]
      parts=[current.item.title,...current.item.paras].flatMap((text,index)=>
        (text.match(/[^。！？；，、：\n]{1,55}[。！？；，、：”’」』]*/gu)||[]).map(sentence=>({text:sentence,paragraph:index-1})))
    }
    message.textContent=''
    label.textContent='暂停'
    icon.setAttribute('d','M8 5v14M16 5v14')
    speak()
  }
  window.addEventListener('pagehide',()=>stop())
  return {stop,highlight}
})()
