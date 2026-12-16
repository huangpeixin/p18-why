const reading=(()=>{
  const progress=document.querySelector('#progress')
  const system=matchMedia('(prefers-color-scheme: dark)')
  let timer,gesture,held=false,lookupToken=0,ready=false
  function notice(book,item){
    if(book.subject==='医学')return '这是旧版医学读物。身体不舒服请告诉大人，听医生的建议，不要照书用药或治疗。'
    if(book.id==='动物_1'&&item.n===141)return '安全提醒：不要自行处理或食用河豚。旧版中有关家庭处理的段落已删去。'
    if(book.id==='动物_2'&&[18,19].includes(item.n))return '遇到蛇请远离，让大人找专业人员处理，不要靠近辨认或捕捉。'
    if(book.id==='化学_1'&&item.n===35)return '安全提醒：不要在室内烧炭取暖。怀疑一氧化碳中毒时，立即离开现场，到安全处求助。'
    if(item.paras.some(text=>/九大行星|冥王星/.test(text)))return '今天的分类中，太阳系有八颗行星，冥王星属于矮行星。'
    return ''
  }
  function theme(){
    const dark=prefs.theme==='dark'||(!prefs.theme&&system.matches)
    document.documentElement.classList.toggle('dark',dark)
    select('meta[name="theme-color"]').content=dark?'#172420':'#f8f6ec'
  }
  function anchor(){
    const nodes=article.querySelectorAll('#text>p>span')
    let low=0,high=nodes.length
    while(low<high){
      const mid=(low+high)>>1
      if(nodes[mid].getBoundingClientRect().bottom<68)low=mid+1
      else high=mid
    }
    const rect=nodes[low]?.getBoundingClientRect()
    return {index:low,top:rect?.top,scroll:scrollY}
  }
  function save(){
    clearTimeout(timer)
    if(!ready||!current)return
    try{localStorage.setItem('why-page:'+current.key,JSON.stringify(anchor()))}catch{}
  }
  function update(){
    const end=article.offsetTop+article.offsetHeight-innerHeight
    progress.style.transform=`scaleX(${end<=0?1:Math.min(1,Math.max(0,scrollY/end))})`
  }
  function restore(place){
    const node=place&&article.querySelectorAll('#text>p>span')[place.index]
    if(place?.scroll>0)scrollTo(0,node?scrollY+node.getBoundingClientRect().top-place.top:place.scroll)
    update()
  }
  function enter(continuous){
    ready=true
    let place
    if(!continuous)try{place=JSON.parse(localStorage.getItem('why-page:'+current.key))}catch{}
    restore(place)
    if(prefs.lookup)data('words').catch(()=>{})
  }
  function leave(){
    save()
    ready=false
    cancel()
    lookupToken++
    progress.style.transform='scaleX(0)'
    if(dialog.open)dialog.close()
  }
  function reflow(change){
    const place=anchor()
    change()
    persist()
    restore(place)
  }
  function options(values,chosen){
    return values.map(([value,label])=>`<option value="${escapeText(value)}"${String(value)===String(chosen)?' selected':''}>${escapeText(label)}</option>`).join('')
  }
  function settings(){
    const voices=()=>options([['','系统默认'],...narrator.voices().map(voice=>[voice.voiceURI,voice.name])],prefs.voice||'')
    showDialog('阅读设置',`<div class="settings">
      <label>外观<select id="theme">${options([['','跟随系统'],['light','日间'],['dark','夜间']],prefs.theme||'')}</select></label>
      <label>生字点读<input type="checkbox" id="lookup" ${prefs.lookup?'checked':''}></label>
      <label>连续朗读<input type="checkbox" id="continuous" ${prefs.continuous!==false?'checked':''}></label>
      <label>语速<select id="rate">${options([.75,1,1.25,1.5].map(rate=>[rate,rate+' ×']),prefs.rate||1)}</select></label>
      <label>声音<select id="voice">${voices()}</select></label>
      <label>定时停止<select id="sleep">${options([[0,'关闭'],[15,'15 分钟'],[30,'30 分钟'],[60,'60 分钟']],narrator.minutes())}</select></label>
      <small>长按正文从该句开始听。开启点读后，轻点汉字查字义。</small>
    </div>`)
    select('#theme').onchange=event=>{prefs.theme=event.target.value;theme();persist()}
    select('#lookup').onchange=event=>{
      reflow(()=>{prefs.lookup=event.target.checked;body()})
      if(prefs.lookup)data('words').catch(()=>{})
    }
    select('#continuous').onchange=event=>{prefs.continuous=event.target.checked;persist()}
    select('#sleep').onchange=event=>narrator.setTimer(Number(event.target.value))
    select('#voice').onfocus=event=>{event.target.innerHTML=voices()}
    for(const key of ['voice','rate'])select('#'+key).onchange=event=>{
      prefs[key]=key==='rate'?Number(event.target.value):event.target.value
      persist()
      narrator.refresh()
    }
  }
  async function lookup(node){
    const token=++lookupToken
    const char=node.textContent
    const sound=node.dataset.sound
    closeObject()
    showDialog(char+'　'+sound,'正在查字…')
    narrator.pronounce(char)
    try{
      const words=await data('words')
      if(token!==lookupToken||!dialog.open)return
      results.innerHTML=`<div class="definition">${escapeText(words[char]||'字典暂未收录这个字。')}</div><button id="repeat">再听一遍</button>`
      select('#repeat').onclick=()=>narrator.pronounce(char)
    }catch{if(token===lookupToken)results.textContent='字典暂时无法加载，请联网后再试。'}
  }
  function cancel(){
    clearTimeout(gesture?.timer)
    gesture=null
  }
  function init(){
    history.scrollRestoration='manual'
    theme()
    if(window.ResizeObserver)new ResizeObserver(()=>{if(ready)update()}).observe(article)
    system.addEventListener?.('change',theme)
    select('#settings').onclick=settings
    window.addEventListener('scroll',()=>{
      if(!ready)return
      update()
      clearTimeout(timer)
      timer=setTimeout(save,180)
    },{passive:true})
    window.addEventListener('pagehide',save)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
    dialog.addEventListener('close',()=>{lookupToken++;narrator.endPronunciation()})
    document.addEventListener('pointerdown',event=>{
      cancel()
      held=false
      if(!current||dialog.open||!event.isPrimary||event.button!==0)return
      const target=event.target
      if(!target.closest('#article,#listen,#lightbox')||target.closest('details,a,#gallery,#lightbox-close'))return
      const sentence=target.closest('#text>p>span')
      if(target.closest('#listen')&&event.pointerType!=='touch')return
      gesture={left:event.clientX,top:event.clientY,photo:lightbox.open,mobile:event.pointerType==='touch'}
      if(sentence||target.closest('#listen'))gesture.timer=setTimeout(()=>{
        held=true
        cancel()
        window.getSelection()?.removeAllRanges()
        if(!sentence){settings();return}
        const paragraph=sentence.parentElement
        narrator.start([...paragraph.parentElement.children].indexOf(paragraph),[...paragraph.children].indexOf(sentence))
      },520)
    })
    document.addEventListener('pointermove',event=>{
      if(!gesture)return
      const vertical=Math.abs(event.clientY-gesture.top)
      if(vertical>10||Math.abs(event.clientX-gesture.left)>10)clearTimeout(gesture.timer)
      if(vertical>48)cancel()
    })
    document.addEventListener('pointercancel',cancel)
    document.addEventListener('pointerup',event=>{
      if(!gesture)return
      const {left,top,photo,mobile}=gesture
      cancel()
      const distance=event.clientX-left
      if(!mobile||Math.abs(distance)<Math.max(55,Math.abs(event.clientY-top)*2))return
      held=true
      const direction=distance<0?1:-1
      if(photo){movePhoto(direction);return}
      const next=current.item.n+direction
      if(current.volume.articles[next-1])location.hash=current.book.id+'/'+next
    })
    document.addEventListener('contextmenu',event=>{
      if(event.target.closest('#text>p>span,#listen')&&(held||gesture?.mobile))event.preventDefault()
    })
    document.addEventListener('click',event=>{
      const glyph=!event.target.closest('.object')&&event.target.closest('#text [data-sound]')
      if(held&&event.detail||glyph){
        event.preventDefault()
        event.stopPropagation()
        if(!held&&glyph)lookup(glyph)
        held=false
      }
    },true)
  }
  return {init,enter,leave,reflow,notice}
})()
