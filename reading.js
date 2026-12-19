const reading=(()=>{
  const progress=document.querySelector('#progress')
  const system=matchMedia('(prefers-color-scheme: dark)')
  let timer,gesture,held=false,ready=false
  let elapsed=0,lastTick=0,clock,required=0
  const volumes=new Map()
  function record(id){
    if(!volumes.has(id)){
      let saved
      try{saved=JSON.parse(localStorage.getItem('why-read:'+id))}catch{}
      volumes.set(id,saved?.done&&saved.total>0?saved:{done:{},total:0,heard:{}})
    }
    return volumes.get(id)
  }
  function store(){
    const id=current.book.id
    try{localStorage.setItem('why-read:'+id,JSON.stringify(record(id)))}catch{
      select('#recent').textContent='浏览器未允许保存进度'
    }
  }
  function heardLines(){
    const volume=record(current.book.id)
    return new Set(volume.heard?.[current.item.n]||[])
  }
  function rememberLine(lines){
    const volume=record(current.book.id)
    if(volume.done[current.item.n])return
    volume.heard??={}
    volume.heard[current.item.n]=[...lines]
    store()
  }
  function complete(){
    if(!ready||!current)return
    clearInterval(clock)
    const volume=record(current.book.id)
    volume.done[current.item.n]=true
    delete volume.heard?.[current.item.n]
    store()
  }
  function tick(){
    const now=performance.now()
    const delta=Math.min(1100,now-lastTick)
    lastTick=now
    if(!ready||document.hidden||dialog.open||lightbox.open||!objectCard.hidden||tools.classList.contains('player'))return
    elapsed+=delta
    if(elapsed>=required&&(pages.active?pages.textEnd():select('#text').getBoundingClientRect().bottom<=innerHeight+2))complete()
  }
  function status(book){
    const volume=record(book.id)
    const count=Object.keys(volume.done).length
    if(!volume.total)return ''
    if(count>=volume.total)return '已读完'
    return '在读'
  }
  function marker(book){
    const state=status(book)
    if(!state)return ''
    const volume=record(book.id)
    const progress=Object.keys(volume.done).length/volume.total
    const line=progress>0&&progress<1?`<i class="read-line" style="width:${progress*100}%"></i>`:''
    return `<i aria-hidden="true" class="ribbon${state==='已读完'?' finished':''}"></i>${line}`
  }
  function chapter(item){
    const selected=item.n===current.item.n
    const done=record(current.book.id).done[item.n]
    const label=done?'已读':'未读'
    return `<a class="chapter${done?' read':''}" href="#${current.book.id}/${item.n}"${selected?' aria-current="page"':''} aria-label="${item.n} ${escapeText(item.title)} ${label}"><span>${item.n}</span>${escapeText(item.title)}</a>`
  }
  function notice(book,item){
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
    if(pages.active)return pages.anchor()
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
    if(pages.active)return
    const end=article.offsetTop+article.offsetHeight-innerHeight
    progress.style.transform=`scaleX(${end<=0?1:Math.min(1,Math.max(0,scrollY/end))})`
  }
  function restore(place){
    if(pages.layout(place))return
    const node=place&&article.querySelectorAll('#text>p>span')[place.index]
    if(place?.scroll>0||place?.page>0)scrollTo(0,node?scrollY+node.getBoundingClientRect().top-(place.top??64):place.scroll||0)
    update()
  }
  function enter(continuous){
    ready=true
    const volume=record(current.book.id)
    volume.total=current.volume.articles.length
    volume.last=current.item.n
    store()
    if(!volume.done[current.item.n]){
      elapsed=0
      lastTick=performance.now()
      required=Math.min(60000,Math.max(8000,current.item.paras.join('').length*60))
      clock=setInterval(tick,500)
    }
    let place
    if(!continuous)try{place=JSON.parse(localStorage.getItem('why-page:'+current.key))}catch{}
    restore(place)
    if(prefs.lookup)terms.prepare()
  }
  function leave(){
    clearInterval(clock)
    save()
    pages.leave()
    ready=false
    cancel()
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
  const fonts=[['song','宋体'],['kai','文楷'],['fang','仿宋'],['sans','黑体']]
  function settings(){
    showDialog('阅读设置',`<div class="settings">
      <label>翻页方式<select id="layout">${options([['scroll','上下滚动'],['book','书本翻页']],prefs.layout||'scroll')}</select></label>
      <div class="fonts" role="radiogroup" aria-label="字体">字体
        ${fonts.map(([value,name])=>`<label data-font="${value}"><input type="radio" name="font" value="${value}" ${value===(prefs.font||'song')?'checked':''}><span>${name}</span></label>`).join('')}
      </div>
      <div class="fonts" id="size" role="radiogroup" aria-label="字号">字号
        ${[3,0,1,2].map(value=>`<label><input type="radio" name="size" value="${value}" ${value===prefs.size?'checked':''}><span style="font-size:${sizes[value]-2}px">${['标准','大','特大','小'][value]}</span></label>`).join('')}
      </div>
      <label>外观<select id="theme">${options([['','跟随系统'],['light','日间'],['dark','夜间']],prefs.theme||'')}</select></label>
      <label>拼音<input type="checkbox" id="py" ${prefs.py?'checked':''}></label>
      <label>长按读词<input type="checkbox" id="lookup" ${prefs.lookup?'checked':''}></label>
      <small>长按词语听读音、看释义。轻点虚线词看图。</small>
    </div>`)
    select('#layout').onchange=event=>reflow(()=>{prefs.layout=event.target.value})
    select('.fonts').onchange=event=>reflow(()=>{
      prefs.font=event.target.value
      select('#paper').dataset.font=prefs.font
    })
    select('#size').onchange=event=>reflow(()=>{prefs.size=Number(event.target.value);setSize()})
    select('#py').onchange=event=>reflow(()=>{prefs.py=event.target.checked;body()})
    select('#theme').onchange=event=>{prefs.theme=event.target.value;theme();persist()}
    select('#lookup').onchange=event=>{
      reflow(()=>{prefs.lookup=event.target.checked;body()})
      if(prefs.lookup)terms.prepare()
    }
  }
  function audioSettings(){
    const voices=()=>options([['','系统默认'],...narrator.voices().map(voice=>[voice.voiceURI,voice.name]),['track','后台朗读']],prefs.playback==='system'?prefs.voice||'':'track')
    showDialog('朗读设置',`<div class="settings">
      <label>声音<select id="voice">${voices()}</select></label>
      <small id="voice-note"></small>
      <label>语速<select id="rate">${options(narrator.rates.map(rate=>[rate,rate+' ×']),prefs.rate||1)}</select></label>
      <label>连续朗读<input type="checkbox" id="continuous" ${prefs.continuous!==false?'checked':''}></label>
      <label>定时停止<select id="sleep">${options([[0,'关闭'],[15,'15 分钟'],[30,'30 分钟'],[60,'60 分钟']],narrator.minutes())}</select></label>
      <small>${prefs.lookup?'长按标点从该句开始听，长按词语听读音。':'长按正文，从那一句开始听。'}</small>
    </div>`)
    select('#continuous').onchange=event=>{prefs.continuous=event.target.checked;persist()}
    select('#sleep').onchange=event=>narrator.setTimer(Number(event.target.value))
    select('#voice').onfocus=event=>{event.target.innerHTML=voices()}
    function describeVoice(){
      select('#voice-note').textContent=prefs.playback==='system'?'锁屏后若停读，可切换到「后台朗读」。':'按篇加载音频，听过的篇目可离线播放。'
    }
    describeVoice()
    for(const key of ['voice','rate'])select('#'+key).onchange=event=>{
      if(key==='rate')prefs.rate=Number(event.target.value)
      else{
        prefs.playback=event.target.value==='track'?'track':'system'
        if(prefs.playback==='system')prefs.voice=event.target.value
        describeVoice()
      }
      persist()
      narrator.refresh()
    }
  }
  async function lookup(node){
    if(activeObject===node){closeObject();return}
    const word=node.dataset.word
    const token=openWord(node,node.dataset.sound,'正在查词…',false)
    const definition=select('#object-note')
    const chars=[...new Set([...word].filter(char=>/[\u4e00-\u9fff]/.test(char)))]
    const single=word.length===1
    const active=()=>token===photoToken&&activeObject===node
    const dictionary=data('words')
    if(!single){
      terms.meaning(word).then(async meaning=>{
        if(!meaning){
          const words=await dictionary
          const entry=chars.flatMap(char=>(words[char]||'').split('\n')).find(line=>line.startsWith(`〔${word}〕`))
          meaning=entry?.slice(word.length+2)
        }
        if(active())definition.textContent=meaning||'暂未收录这个词。可展开下方单字查看字义。'
      }).catch(()=>{if(active())definition.textContent='词典暂时无法加载，请联网后重试。'})
    }
    try{
      const words=await dictionary
      if(!active())return
      const meaning=char=>words[char]||'字典暂未收录这个字。'
      if(single){definition.textContent=meaning(word);return}
      for(const char of chars){
        const details=document.createElement('details')
        details.innerHTML=`<summary>${char}</summary>${escapeText(meaning(char))}`
        details.ontoggle=()=>{if(details.open&&active())narrator.pronounce(char)}
        select('#characters').append(details)
      }
    }catch{if(active()&&single)definition.textContent='字典暂时无法加载，请联网后再试。'}
  }
  function cancel(){
    if(gesture?.dragging)pages.releaseDrag(0,true)
    clearTimeout(gesture?.timer)
    gesture=null
  }
  function init(){
    select('#paper').dataset.font=prefs.font||'song'
    history.scrollRestoration='manual'
    theme()
    if(window.ResizeObserver)new ResizeObserver(()=>{if(ready)update()}).observe(article)
    system.addEventListener?.('change',theme)
    select('#settings').onclick=settings
    select('#audio-settings').onclick=audioSettings
    window.addEventListener('scroll',()=>{
      if(!ready)return
      update()
      clearTimeout(timer)
      timer=setTimeout(save,180)
    },{passive:true})
    window.addEventListener('pagehide',save)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
    dialog.addEventListener('close',()=>narrator.endPronunciation())
    document.addEventListener('pointerdown',event=>{
      cancel()
      held=false
      if(!current||dialog.open||!event.isPrimary||event.button!==0)return
      const target=event.target
      const book=pages.active&&!!target.closest('#paper')
      if((!book&&!target.closest('#article,#listen,#lightbox'))||target.closest('summary,a,#gallery,#lightbox-close,#page-chapter'))return
      const sentence=target.closest('#text>p>span')
      const word=prefs.lookup&&target.closest('#text [data-word]')
      if(target.closest('#listen')&&event.pointerType!=='touch')return
      gesture={left:event.clientX,top:event.clientY,photo:lightbox.open,mobile:event.pointerType==='touch',
        book,id:event.pointerId,last:event.clientX,time:event.timeStamp,speed:0}
      if(sentence||target.closest('#listen'))gesture.timer=setTimeout(()=>{
        held=true
        cancel()
        window.getSelection()?.removeAllRanges()
        if(!sentence){audioSettings();return}
        if(word){
          if(word.matches('.object'))showObject(word,true)
          else lookup(word)
          return
        }
        const paragraph=sentence.parentElement
        narrator.start([...paragraph.parentElement.children].indexOf(paragraph),[...paragraph.children].indexOf(sentence))
      },520)
    })
    document.addEventListener('pointermove',event=>{
      if(!gesture||gesture.id!==event.pointerId)return
      const vertical=Math.abs(event.clientY-gesture.top)
      const distance=event.clientX-gesture.left
      if(vertical>8||Math.abs(distance)>8)clearTimeout(gesture.timer)
      if(gesture.book&&pages.active&&(gesture.dragging||Math.abs(distance)>Math.max(8,vertical*1.25))){
        if(!gesture.dragging){
          gesture.dragging=true
          held=true
          const paper=select('#paper')
          if(!paper.hasPointerCapture(event.pointerId)&&event.buttons)paper.setPointerCapture(event.pointerId)
        }
        const duration=event.timeStamp-gesture.time
        if(duration>0){
          gesture.speed=(event.clientX-gesture.last)/duration
          gesture.time=event.timeStamp
          gesture.last=event.clientX
        }
        pages.moveDrag(distance,event.clientY-gesture.top,gesture.top)
        return
      }
      if(vertical>48)cancel()
    })
    document.addEventListener('pointercancel',cancel)
    window.addEventListener('blur',cancel)
    window.addEventListener('resize',cancel)
    document.addEventListener('lostpointercapture',event=>{
      if(event.target===select('#paper')&&gesture?.id===event.pointerId)cancel()
    })
    document.addEventListener('pointerup',event=>{
      if(!gesture||gesture.id!==event.pointerId)return
      if(gesture.dragging){
        pages.releaseDrag(event.timeStamp-gesture.time<100?gesture.speed:0)
        gesture=null
        return
      }
      const {left,top,photo,mobile}=gesture
      cancel()
      const distance=event.clientX-left
      if(!mobile||Math.abs(distance)<Math.max(55,Math.abs(event.clientY-top)*2))return
      held=true
      const direction=distance<0?1:-1
      if(photo){movePhoto(direction);return}
      if(pages.active){pages.turn(direction);return}
      const next=current.item.n+direction
      if(current.volume.articles[next-1])location.hash=current.book.id+'/'+next
    })
    document.addEventListener('contextmenu',event=>{
      if(event.target.closest('#text>p>span,#listen')&&(held||gesture?.mobile))event.preventDefault()
    })
    document.addEventListener('click',event=>{
      if(held&&event.detail){
        event.preventDefault()
        event.stopPropagation()
        held=false
      }
    },true)
  }
  return {init,enter,leave,reflow,notice,complete,record,rememberLine,heardLines,status,marker,chapter}
})()
