const select = selector => document.querySelector(selector)
const dialog = select('dialog')
const results = select('#results')
const query = select('#query')
const article = select('#article')
const tools = select('#tools')
const objectCard = select('#object-card')
const objectPhoto = select('#object-photo')
const photoButton = select('#object-photo-button')
const lightbox = select('#lightbox')
const lightboxPhoto = select('#lightbox-photo')
const photoStore = 'p18-why-reading-v2'
let scrollAnchor=0
let dismissTimer
let objectRows=[]
let objectMap=new Map()
let activeObject=null
let objectAnchor=0
let photoToken=0
const photoCache=new Map()
let gallery=[],photoIndex=0,galleryToken=0,photoObserver
function closeObject(){
  photoToken++
  photoButton.classList.remove('loading')
  objectPhoto.removeAttribute('src')
  if(objectCard.hidden)return
  narrator.endPronunciation()
  activeObject?.classList.remove('selected-word')
  objectCard.hidden=true
  objectCard.classList.remove('show')
  activeObject=null
}
function photoUrl(row){
  return new URL(row.plate||'./assets/photos/'+row.file,location.href).href
}
async function cachePhoto(url){
  if(!('caches' in window))return
  try{
    const store=await caches.open(photoStore)
    if(await store.match(url))return
    const response=await fetch(url,{headers:{'X-Book-Download':'1'},signal:AbortSignal.timeout(30000)})
    if(response.ok)await store.put(url,response).catch(()=>{})
  }catch{}
}
function preloadPhoto(row){
  const url=photoUrl(row)
  if(photoCache.has(url)){
    const task=photoCache.get(url)
    photoCache.delete(url)
    photoCache.set(url,task)
    return task
  }
  const task=(async()=>{
    await cachePhoto(url)
    const image=new Image()
    image.decoding='async'
    await new Promise((resolve,reject)=>{
      image.onload=resolve
      image.onerror=reject
      image.src=url
      if(image.complete&&image.naturalWidth)resolve()
    })
    if(image.decode)await image.decode().catch(()=>{})
    return image
  })()
  task.catch(()=>{if(photoCache.get(url)===task)photoCache.delete(url)})
  photoCache.set(url,task)
  if(photoCache.size>10)photoCache.delete(photoCache.keys().next().value)
  return task
}
function preloadArticlePhotos(){
  photoObserver?.disconnect()
  gallery=[]
  if(window.IntersectionObserver)photoObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting||!entry.target.isConnected)continue
      photoObserver.unobserve(entry.target)
      preloadPhoto(objectRows[Number(entry.target.dataset.row)]).catch(()=>{})
    }
  },{rootMargin:'80% 0px'})
  for(const button of article.querySelectorAll('#text .object')){
    const row=objectRows[Number(button.dataset.row)]
    if(!gallery.includes(row))gallery.push(row)
    if(photoObserver)photoObserver.observe(button)
    else if(gallery.length<=5)preloadPhoto(row).catch(()=>{})
  }
  const queue=gallery.slice(),source=gallery
  async function saveRemaining(){
    while(source===gallery&&queue.length){
      const url=photoUrl(queue.shift())
      if(!photoCache.has(url))await cachePhoto(url)
    }
  }
  if(!navigator.connection?.saveData)setTimeout(saveRemaining,600)
}
function positionObject(){
  if(!activeObject||objectCard.hidden)return
  const rect=Array.from(activeObject.getClientRects()).find(box=>box.right>0&&box.left<innerWidth&&box.bottom>0&&box.top<innerHeight)||activeObject.getBoundingClientRect()
  const available=Math.max(rect.top,innerHeight-rect.bottom)-24
  objectCard.style.maxHeight=`min(calc(100dvh - 24px),${Math.max(165,available)}px)`
  const width=objectCard.offsetWidth
  const height=objectCard.offsetHeight
  const margin=12
  const gap=10
  const left=Math.max(margin,Math.min(rect.left+rect.width/2-width/2,innerWidth-width-margin))
  let top=rect.bottom+gap
  if(top+height>innerHeight-margin){
    const above=rect.top-gap-height
    top=above>=margin?above:Math.max(margin,innerHeight-height-margin)
  }
  objectCard.style.left=Math.round(left)+'px'
  objectCard.style.top=Math.round(top)+'px'
  objectCard.style.transformOrigin=`${rect.left+rect.width/2-left}px ${top<rect.top?'bottom':'top'}`
}
function openWord(button,sound,note,withPhoto,speak=true){
  closeObject()
  const word=button.dataset.word
  activeObject=button
  activeObject.classList.add('selected-word')
  photoButton.hidden=!withPhoto
  select('#object-word').textContent=word
  select('#object-py').textContent=sound
  select('#object-note').textContent=note
  select('#object-credit').replaceChildren()
  select('#characters').replaceChildren()
  const replay=select('#word-audio')
  replay.hidden=!prefs.lookup
  replay.onclick=()=>narrator.pronounce(word)
  objectCard.hidden=false
  objectCard.scrollTop=0
  objectAnchor=window.scrollY
  positionObject()
  requestAnimationFrame(()=>{if(activeObject===button)objectCard.classList.add('show')})
  if(!tools.hidden)showTools(false)
  if(speak&&prefs.lookup)narrator.pronounce(word)
  return photoToken
}
if(window.ResizeObserver)new ResizeObserver(positionObject).observe(objectCard)
async function showObject(button,speak=false){
  if(activeObject===button&&!speak){closeObject();return}
  const row=objectRows[Number(button.dataset.row)]
  if(!row)return
  const word=button.dataset.word
  const form=(row.forms||[]).find(([text])=>text===word)||(row.forms||[])[0]||[row.name,'']
  const pictured=button.dataset.pictured||word
  const token=openWord(button,button.dataset.sound||form[1]||'',pictured===word?row.note||'':'',true,speak)
  photoButton.classList.remove('failed')
  photoButton.classList.add('loading')
  objectPhoto.removeAttribute('src')
  objectPhoto.alt=pictured
  photoButton.setAttribute('aria-label','放大查看'+pictured)
  if(prefs.lookup){
    terms.meaning(word).then(meaning=>{
      if(token!==photoToken||activeObject!==button||!meaning)return
      select('#object-note').textContent=meaning
      positionObject()
    }).catch(()=>{
      if(token===photoToken&&!row.note)select('#object-note').textContent='词典暂时无法加载，请联网后重试。'
    })
  }
  const credit=select('#object-credit')
  const subject=pictured===word?'':`图中是${pictured}。`
  const label=`${subject}图：${row.author||'Wikimedia Commons'} · ${row.license||''}`
  if(/^https?:\/\//.test(row.source||'')){
    const link=document.createElement('a')
    link.href=row.source
    link.target='_blank'
    link.rel='noopener'
    link.textContent=label
    link.title='查看图片来源'
    credit.append(link)
  }else credit.textContent=row.plate?subject:label
  positionObject()
  try{
    await preloadPhoto(row)
    if(token!==photoToken||activeObject!==button)return
    const reveal=()=>{if(token===photoToken)photoButton.classList.remove('loading')}
    objectPhoto.onload=reveal
    objectPhoto.onerror=()=>{if(token===photoToken)photoError()}
    objectPhoto.src=photoUrl(row)
    if(objectPhoto.complete&&objectPhoto.naturalWidth)reveal()
  }catch{
    if(token===photoToken)photoError()
  }
}
function photoError(){
  photoButton.classList.replace('loading','failed')
  photoButton.setAttribute('aria-label','图片未加载，点此重试')
}
function showTools(visible){
  clearTimeout(dismissTimer)
  tools.classList.toggle('tucked',!visible)
  scrollAnchor=Math.max(0,window.scrollY)
  if(visible) dismissTimer=setTimeout(()=>{
    if(!dialog.open&&!tools.matches(':has(:focus-visible)')&&!(matchMedia('(hover:hover)').matches&&tools.matches(':hover')))showTools(false)
  },5000)
}
window.addEventListener('scroll',()=>{
  if(!objectCard.hidden&&Math.abs(window.scrollY-objectAnchor)>6)closeObject()
  if(tools.hidden||dialog.open||tools.matches(':has(:focus-visible)'))return
  const position=Math.max(0,Math.min(window.scrollY,document.documentElement.scrollHeight-innerHeight))
  const delta=position-scrollAnchor
  if(position===0||delta<=-20)showTools(true)
  else if(delta>=32)showTools(false)
},{passive:true})
tools.addEventListener('focusin',()=>showTools(true))
tools.addEventListener('click',()=>showTools(true))
tools.addEventListener('pointerleave',()=>{
  if(!tools.classList.contains('tucked'))showTools(true)
})
let dismissedCard=false
article.addEventListener('click',event=>{
  if(event.defaultPrevented||!current)return
  const object=event.target.closest('button.object')
  if(object){showObject(object);return}
  if(dismissedCard)return
  if(event.target.closest('a,button,details')||!window.getSelection()?.isCollapsed)return
  if(pages.active&&pages.edge(event.clientX))return
  showTools(tools.classList.contains('tucked'))
})
document.addEventListener('pointerdown',event=>{
  dismissedCard=false
  if(objectCard.hidden)return
  if(event.target.closest('#object-card,#lightbox,button.object'))return
  dismissedCard=true
  closeObject()
},{passive:true})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!objectCard.hidden&&!lightbox.open){
    activeObject?.focus({preventScroll:true})
    closeObject()
  }
})
window.addEventListener('resize',()=>closeObject())
photoButton.onclick=()=>{
  if(photoButton.classList.contains('failed')&&activeObject){
    const button=activeObject
    closeObject()
    showObject(button)
    return
  }
  if(!activeObject||!objectPhoto.naturalWidth||photoButton.classList.contains('loading'))return
  photoIndex=gallery.indexOf(objectRows[Number(activeObject.dataset.row)])
  lightbox.showModal()
  movePhoto(0)
}
async function movePhoto(direction){
  if(!lightbox.open||!gallery.length)return
  const token=++galleryToken
  photoIndex=(photoIndex+direction+gallery.length)%gallery.length
  const row=gallery[photoIndex]
  const label=select('#gallery span')
  label.textContent=`${row.name}　${photoIndex+1} / ${gallery.length}`
  for(const button of select('#gallery').querySelectorAll('button'))button.hidden=gallery.length<2
  lightboxPhoto.removeAttribute('src')
  lightboxPhoto.alt=row.name
  try{
    const image=await preloadPhoto(row)
    if(token!==galleryToken||!lightbox.open)return
    lightboxPhoto.src=image.src
    if(gallery.length>1)preloadPhoto(gallery[(photoIndex+1)%gallery.length]).catch(()=>{})
  }catch{if(token===galleryToken)label.textContent='图片暂时无法加载'}
}
select('#gallery button').onclick=()=>movePhoto(-1)
select('#gallery button:last-child').onclick=()=>movePhoto(1)
lightbox.onkeydown=event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight')movePhoto(event.key==='ArrowLeft'?-1:1)
}
select('#lightbox-close').onclick=()=>lightbox.close()
lightbox.onclick=event=>{
  if(event.target!==lightbox)return
  const rect=lightbox.getBoundingClientRect()
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)lightbox.close()
}
lightbox.addEventListener('close',()=>{galleryToken++;lightboxPhoto.removeAttribute('src')})
const install=select('#install')
let promptInstall
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptInstall=event
})
window.addEventListener('appinstalled',()=>{install.hidden=true})
install.onclick=async()=>{
  if(promptInstall){
    const request=promptInstall
    promptInstall=null
    try{
      const choice=await request.prompt()
      if(choice?.outcome==='accepted')install.hidden=true
      return
    }catch{}
  }
  const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
  showDialog('安装十万个为什么',appleMobile?
    '用 Safari 打开书架，轻点「分享」，选择「添加到主屏幕」，再点「添加」。':
    '在浏览器菜单中选择「安装应用」或「添加到主屏幕」。Mac 上的 Safari 可选择「文件」里的「添加到程序坞」。')
}
if(location.protocol!=='file:'&&'serviceWorker' in navigator&&window.isSecureContext){
  install.hidden=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches
  initOffline()
}
window.SWHY_VOL={}
const prefix = '《十万个为什么》'
const palette = {
  动物:['#255b4e','#9e4d34'],植物:['#637746','#397069'],天文:['#304761'],
  地学:['#9d6436'],气象:['#47768a'],物理:['#3b546a','#47716d'],
  化学:['#854441','#996634'],数学:['#315e54'],医学:['#935044','#69546a']
}
const drawings = {
  动物_2:`<path d="M9 50Q34 17 72 46L92 30Q85 50 92 70L72 54Q34 83 9 50ZM32 33Q44 13 61 26L56 38M36 66L52 79L55 65M31 34Q43 50 31 66M9 50L19 52M46 49L61 43L55 55Z"/><circle cx="23" cy="45" r="3"/><circle cx="15" cy="27" r="4"/><circle cx="26" cy="15" r="2"/>`,
  植物_2:`<path d="M48 94Q56 75 50 38M51 83Q18 81 15 55Q45 55 51 83L22 61M53 73Q63 48 87 51Q84 74 53 73L80 55"/>${Array.from({length:8},(_,index)=>`<ellipse transform="rotate(${45*index} 50 33)" cx="50" cy="16" rx="6" ry="11"/>`).join('')}<circle cx="50" cy="33" r="7"/>`,
  物理_2:`<path d="M38 70C38 54 22 55 22 33A28 28 0 0 1 78 33C78 55 62 54 62 70ZM38 76H62M40 82H60M45 88H55M46 69L39 36L46 43L50 36L54 43L61 36L54 69M12 32H4M88 32H96M15 15L9 9M85 15L91 9M17 53L10 60M83 53L90 60"/>`,
  化学_2:`<path d="M30 29L44 20L61 29V47L45 56L30 47ZM61 29L77 20M61 47L78 56M30 47L15 56M45 56V74M34 31V45M45 25L57 32M56 45L45 51"/><circle cx="82" cy="17" r="6"/><circle cx="84" cy="60" r="7"/><circle cx="45" cy="81" r="7"/><circle cx="11" cy="59" r="5"/>`,
  医学_2:`<path d="M23 13H15V37Q15 66 38 66T61 37V13H53M15 36Q38 50 61 36M38 66Q38 90 60 90T82 65V50"/><circle cx="82" cy="39" r="11"/><circle cx="82" cy="39" r="6"/><circle cx="26" cy="13" r="3"/><circle cx="50" cy="13" r="3"/>`,
  动物:`<path d="M50 35Q45 20 42 17m8 18q5-15 8-18M50 33Q46 51 50 74Q54 51 50 33"/>
    ${['','translate(100 0) scale(-1 1)'].map(transform=>`<g transform="${transform}">
    <path d="M48 45C34 16 6 5 8 22S15 52 30 52C3 62 28 98 41 75L49 55M11 19L47 50L16 36M47 51L23 76M47 52L17 61M47 52L34 81M21 20L30 35L17 29M40 43L22 46"/><circle cx="30" cy="63" r="4"/></g>`).join('')}`,
  植物:`<path d="M28 92Q57 53 54 12M47 64Q84 59 82 24M37 80Q25 53 13 48"/>
    ${Array.from({length:6},(_,index)=>`<path transform="translate(${54-index*1.6} ${14+index*9})" d="M0 0Q-6-12-22-12Q-14 1 0 0Q14 1 22-12Q6-12 0 0"/>`).join('')}
    <path d="M38 81Q3 76 12 42Q44 48 38 81M52 63Q54 29 86 21Q93 54 52 63M67 53V38M67 53L80 45M25 60L24 51"/>`,
  天文:`<circle cx="50" cy="50" r="26"/><g transform="rotate(-27 50 50)"><ellipse cx="50" cy="50" rx="48" ry="10"/><ellipse cx="50" cy="50" rx="45" ry="7"/><path d="M30 34Q50 41 70 34M26 40Q50 48 74 40M26 61Q50 69 74 61M33 70Q50 74 67 70"/></g><path d="M12 14V30M4 22H20M83 68V84M75 76H91"/><circle cx="69" cy="12" r="2"/>`,
  地学:`<circle cx="50" cy="49" r="37"/><ellipse cx="50" cy="49" rx="19" ry="37"/><path d="M13 49H87M50 12V86M19 29Q50 43 81 29M19 69Q50 55 81 69M28 20L39 28L36 34L48 38L43 48L32 43L23 51L32 60L43 61L37 73L32 78M65 17L56 27L67 41L82 42L73 57L68 50L59 55L66 73L77 71"/>`,
  气象:`<circle cx="38" cy="38" r="16"/>${Array.from({length:12},(_,index)=>`<path transform="rotate(${index*30} 38 38)" d="M38 6V17"/>`).join('')}<path d="M20 72C-3 65 13 44 26 49C35 26 69 26 69 49C94 43 100 74 79 72ZM16 80H61M44 86H77" fill="var(--color)"/>`,
  物理:`<circle cx="50" cy="50" r="5" fill="currentColor"/>${[0,60,120].map(angle=>`<g transform="rotate(${angle} 50 50)"><ellipse cx="50" cy="50" rx="45" ry="16"/><circle cx="87" cy="41" r="3.4" fill="currentColor"/></g>`).join('')}`,
  化学:`<path d="M29 11H56V16H29ZM33 16V41L10 80Q7 88 16 88H69Q78 88 74 80L51 41V16M23 59Q32 54 42 59T62 59M28 69H36M24 76H32M20 83H28M72 20H90V25H72ZM75 25V62Q81 76 87 62V25M75 42H87"/><circle cx="49" cy="73" r="5"/><circle cx="40" cy="50" r="3"/><circle cx="59" cy="80" r="2"/>`,
  数学:`<circle cx="50" cy="50" r="40"/><path d="M50 10L15 70H85ZM22 22H78V78H22ZM50 10V90M10 50H90M22 78L78 22M22 22L78 78"/><circle cx="50" cy="50" r="20"/>`,
  医学:`<path d="M49 86C20 64 2 37 19 24Q34 12 49 32Q66 12 81 24C98 37 80 64 49 86Z"/><path d="M4 50H30L37 39L46 65L55 33L62 50H96"/>`
}
const books = Object.entries(palette).flatMap(([subject,colors])=>colors.map((color,index)=>({
  drawing:drawings[`${subject}_${index+1}`]||drawings[subject],
  subject,color,id:`${subject}_${index+1}`,part:colors.length===1?'':index?'下':'上'
})))
const escapeText = text => String(text??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const nameOf = book => book.subject+(book.part?`（${book.part}）`:'')
const cache = new Map()
const prefs = {saved:{},size:0,py:false}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('why-reader-v1')))}catch{}
delete prefs.playback
const sizes = [20,23,26,17]
function persist(){
  try{localStorage.setItem('why-reader-v1',JSON.stringify(prefs))}catch{
    select('#recent').textContent='浏览器未允许保存进度'
  }
}
let current, searchToken=0, renderToken=0
function validateVolume(id,volume){
  if(volume?.meta?.id!==id||!Array.isArray(volume.articles)||!volume.articles.length||
    !volume.articles.every((item,index)=>item?.n===index+1&&typeof item.title==='string'&&
      Array.isArray(item.paras)&&Array.isArray(item.py)&&Array.isArray(item.links)&&Array.isArray(item.progress))){
    throw new Error('分册数据不完整')
  }
  return volume
}
async function loadVolume(file){
  const id=prefix+file.slice(5)
  const url=new URL(`./data/${file}.js`,location.href)
  const assignment=`window.SWHY_VOL[${JSON.stringify(id)}]=`
  async function parse(response){
    if(!response.ok)throw new Error(`HTTP ${response.status}`)
    const text=await response.text()
    if(!text.startsWith(assignment))throw new Error('分册格式有误')
    return {text,volume:validateVolume(id,JSON.parse(text.slice(assignment.length).trimEnd().replace(/;$/,'')))}
  }
  async function local(){
    const store=await caches.open(photoStore)
    const saved=await store.match(url)
    if(saved)return parse(saved)
  }
  async function save(text){
    const store=await caches.open(photoStore)
    await store.put(url,new Response(text,{headers:{'Content-Type':'text/javascript; charset=utf-8'}}))
  }
  if('caches' in window){
    const saved=await Promise.race([local().catch(()=>null),new Promise(resolve=>setTimeout(resolve,1500))])
    if(saved)return saved.volume
  }
  const controller=new AbortController()
  const deadline=setTimeout(()=>controller.abort(),35000)
  let retryTimer
  async function download(retry){
    const target=new URL(url)
    if(retry)target.searchParams.set('retry',Date.now())
    const response=await fetch(target,{signal:controller.signal,cache:'no-store',headers:{'X-Book-Download':'1'}})
    return parse(response)
  }
  try{
    const first=download(false)
    const second=new Promise((resolve,reject)=>{
      const retry=()=>{
        retryTimer=null
        if(!navigator.onLine||controller.signal.aborted){reject();return}
        resolve(download(true))
      }
      retryTimer=setTimeout(retry,12000)
      first.catch(()=>{if(retryTimer){clearTimeout(retryTimer);retryTimer=setTimeout(retry,400)}})
    })
    const {text,volume}=await Promise.any([first,second])
    if('caches' in window)save(text).catch(()=>{})
    return volume
  }catch(error){
    if(!navigator.onLine)throw new Error('这本书还没保存到本机，联网后会自动打开。')
    if(error.errors?.every(reason=>reason instanceof TypeError))throw new TypeError('暂时连不上书架，请检查网络。')
    throw new Error(controller.signal.aborted?'连接超时，请再试一次。':'这本书暂时没能打开，请重试。')
  }finally{
    clearTimeout(deadline)
    clearTimeout(retryTimer)
    retryTimer=null
    controller.abort()
  }
}
function decodeBook(file){
  const payload=file.startsWith('vols/')?window.SWHY_VOL[prefix+file.slice(5)]:window['SWHY_'+file.toUpperCase()]
  if(!payload)throw new Error('书库文件不完整')
  if(file.startsWith('vols/'))return validateVolume(prefix+file.slice(5),payload)
  if(file!=='search')return payload
  const positions=new Map()
  return payload.map(([id,page,title,text])=>{
    const number=(positions.get(id)||0)+1
    positions.set(id,number)
    return [id,number,title,text]
  })
}
async function fetchData(file){
  if(file.startsWith('vols/')&&books.some(book=>file==='vols/'+book.id)&&location.protocol!=='file:')return loadVolume(file)
  const script=document.createElement('script')
  let timer
  try{
    if(!['search','catalog','illus','concepts','photos','words','meanings'].includes(file)&&!books.some(book=>file==='vols/'+book.id))throw new Error()
    await new Promise((resolve,reject)=>{
      timer=setTimeout(reject,30000)
      script.onload=resolve
      script.onerror=reject
      script.src=`./data/${file}.js`
      document.head.append(script)
    })
    return decodeBook(file)
  }catch{
    throw new Error(location.protocol==='file:'?'请解压完整书库后再打开。':'内容暂时无法加载，请稍后重试。')
  }finally{
    clearTimeout(timer)
    script.remove()
  }
}
function data(file){
  if(!cache.has(file)){
    const pending=fetchData(file)
    cache.set(file,pending)
    pending.catch(()=>{if(cache.get(file)===pending)cache.delete(file)})
  }
  return cache.get(file)
}
function cover(book){
  return `<div class="cover" style="--color:${book.color}" aria-hidden="true">
        <span>十万个为什么</span><svg viewBox="0 0 100 100">${book.drawing}</svg><b>${book.subject}${book.part?`<small>${book.part}</small>`:''}</b>
      </div>`
}
function shelf(subject='全部'){
  select('#books').innerHTML=books.filter(book=>subject==='全部'||subject===book.subject).map(book=>`
    <a class="book" data-book="${book.id}" href="#${book.id}/${reading.record(book.id).last||1}" aria-label="${nameOf(book)} ${reading.status(book)}">${cover(book)}${reading.marker(book)}</a>`).join('')
}
const filters=select('#filters')
for(const subject of Object.keys(palette))filters.add(new Option(subject,subject))
filters.onchange=()=>shelf(filters.value)
function showDialog(title,html,search=false){
  select('#heading').textContent=title
  query.hidden=!search
  results.innerHTML=html
  dialog.showModal()
  if(search){query.value='';query.focus()}
  let first=results.querySelector('[aria-current]')
  if(first){
    for(let step=0;step<3&&first.previousElementSibling;step++)first=first.previousElementSibling
    results.scrollTop=first.offsetTop-results.offsetTop
  }else results.scrollTop=0
}
function row(key,title,info,term='',text=''){
  const highlight=(value,index)=>escapeText(value.slice(0,index))+'<mark>'+escapeText(value.slice(index,index+term.length))+'</mark>'+escapeText(value.slice(index+term.length))
  const titleIndex=term?title.toLowerCase().indexOf(term):-1
  const match=term&&titleIndex<0?text.toLowerCase().indexOf(term):-1
  let excerpt=''
  if(match>=0){
    const start=Math.max(0,match-9),end=match+term.length+14
    excerpt=`<span class="excerpt">${start?'…':''}${highlight(text.slice(start,end),match-start)}${end<text.length?'…':''}</span>`
  }
  return `<a href="#${escapeText(key)}">${titleIndex<0?escapeText(title):highlight(title,titleIndex)}${excerpt}<small>${escapeText(info)}</small></a>`
}
select('#close').onclick=()=>dialog.close()
dialog.onclick=event=>{
  if(event.target.closest('a'))dialog.close()
  if(event.target===dialog){
    const rect=dialog.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()
  }
}
dialog.onclose=()=>{
  searchToken++
  if(!select('#reader').hidden)showTools(!pages.active)
}
select('#find').onclick=()=>showDialog('搜索全书','',true)
select('#clear-query').onclick=()=>{
  query.value=''
  query.dispatchEvent(new Event('input'))
  query.focus()
}
document.onkeydown=event=>{
  if(event.key==='Escape'&&!objectCard.hidden&&!lightbox.open){closeObject();return}
  if(event.key==='/'&&!dialog.open&&!lightbox.open){event.preventDefault();select('#find').click()}
}
query.oninput=async()=>{
  const token=++searchToken
  const term=query.value.trim().toLowerCase()
  results.textContent=term?'正在搜索…':''
  if(!term)return
  try{
    const index=await data('search')
    if(token!==searchToken)return
    const matches=index.filter(([,num,title,text])=>`${title} ${text}`.toLowerCase().includes(term))
    matches.sort((left,right)=>Number(right[2].toLowerCase().includes(term))-Number(left[2].toLowerCase().includes(term)))
    results.innerHTML=matches.length?matches.map(([id,num,title,text])=>row(id.slice(prefix.length)+'/'+num,title,nameOf(books.find(book=>prefix+book.id===id)),term,text)).join(''):'没有找到相关篇目，试试更短的关键词。'
    results.scrollTop=0
  }catch(error){
    if(token!==searchToken)return
    results.textContent=error.message
    const retry=document.createElement('button')
    retry.textContent='重新搜索'
    retry.onclick=()=>query.dispatchEvent(new Event('input'))
    results.append(retry)
  }
}
select('#saved').onclick=()=>showDialog('我的收藏',Object.entries(prefs.saved).reverse().map(([key,item])=>row(key,item.title,item.name)).join('')||'在阅读页点「收藏」，就能在这里找到喜欢的篇目。')
select('#shuffle').onclick=async()=>{
  select('#recent').textContent=''
  try{
    const catalog=await data('catalog')
    const book=books[Math.floor(Math.random()*books.length)]
    location.hash=book.id+'/'+(1+Math.floor(Math.random()*catalog[prefix+book.id].entries.length))
  }catch(error){select('#recent').textContent=error.message}
}
function countHan(text){
  return (text.match(/[\u4e00-\u9fff]/g)||[]).length
}
function indexPhotos(rows){
  objectRows=terms.illustrated(Array.isArray(rows)?rows:[])
  objectMap=new Map()
  objectRows.forEach((row,rowIndex)=>{
    for(const [word,py] of row.forms||[]){
      if(!word)continue
      const first=word[0]
      if(!objectMap.has(first))objectMap.set(first,[])
      objectMap.get(first).push({word,py,row,rowIndex})
    }
  })
  for(const list of objectMap.values())list.sort((a,b)=>b.word.length-a.word.length)
}
function matchObjects(text,subject,boundary,base){
  const ranges=[]
  let index=0
  while(index<text.length){
    const candidates=objectMap.get(text[index])
    let hit=null
    if(candidates){
      for(const candidate of candidates){
        if(text.startsWith(candidate.word,index)&&(!candidate.row.only||candidate.row.only.includes(subject))&&terms.applies(candidate.word,text,index)){
          hit=candidate
          break
        }
      }
    }
    if(hit){
      let start=index,end=index+hit.word.length
      if(boundary){
        while(start>0&&/[\u4e00-\u9fff]/.test(text[start])&&!boundary(base+start))start--
        while(/[\u4e00-\u9fff]/.test(text.charAt(end))&&!boundary(base+end))end++
        if(end-start>hit.word.length&&(hit.word.length===1||end-start>6||start<(ranges.at(-1)?.end||0)||terms.split(text.slice(start,end),boundary,base+start).length!==1)){
          index+=hit.word.length
          continue
        }
      }
      ranges.push({start,end,hit})
      index=end
    }else index++
  }
  return ranges
}
function phonetics(text,sounds,subject,offset,boundary,base){
  const ranges=objectMap.size?matchObjects(text,subject,boundary,base):[]
  if(!ranges.length)return terms.render(text,sounds,offset,false,boundary,base)
  let html=''
  let last=0
  for(const range of ranges){
    const before=text.slice(last,range.start)
    html+=terms.render(before,sounds,offset,false,boundary,base+last)
    offset+=countHan(before)
    const word=text.slice(range.start,range.end)
    const inner=terms.render(word,sounds,offset,true)
    const extra=word===range.hit.word?'':` data-pictured="${escapeText(range.hit.word)}" data-sound="${escapeText(sounds?.slice(offset,offset+countHan(word)).join(' ')||'')}"`
    html+=`<button type="button" class="object" data-row="${range.hit.rowIndex}" data-word="${escapeText(word)}"${extra}>${inner}</button>`
    offset+=countHan(word)
    last=range.end
  }
  return html+terms.render(text.slice(last),sounds,offset,false,boundary,base+last)
}
function setSize(){
  article.style.setProperty('--size',sizes[prefs.size]+'px')
}
function body(){
  const {item}=current
  const boundary=terms.boundaries(current.book,item)
  let base=0
  closeObject()
  article.classList.toggle('phonetic',prefs.py)
  select('#text').innerHTML=item.paras.map((text,index)=>{
    let offset=0
    const sounds=(prefs.py||prefs.lookup)?item.py[index]?.split(' '):null
    const lines=narrator.sentences(text,index).map(({text:sentence,group,note})=>{
      if(note)return `<span class="medical-note" role="note"><b>批注</b>${escapeText(note)}</span>`
      const html=phonetics(sentence,sounds,current.book.subject,offset,boundary,base)
      base+=sentence.length
      offset+=countHan(sentence)
      return `<span data-group="${group}">${html}</span>`
    })
    return `<p>${lines.join('')}</p>`
  }).join('')
  narrator.highlight()
  preloadArticlePhotos()
}
function saveState(){
  const saved=!!prefs.saved[current.key]
  select('#save').title=saved?'取消收藏':'收藏本篇'
  select('#save').setAttribute('aria-label',select('#save').title)
  select('#save').setAttribute('aria-pressed',saved)
  persist()
}
select('#save').onclick=()=>{
  if(prefs.saved[current.key])delete prefs.saved[current.key]
  else prefs.saved[current.key]=prefs.recent
  saveState()
}
select('#toc').onclick=()=>showDialog(nameOf(current.book),current.volume.articles.map(reading.chapter).join(''))
async function extras(token,book,item){
  const [pictures,concepts]=await Promise.allSettled([data('illus'),data('concepts')])
  if(token!==renderToken)return
  for(const picture of pictures.value?.[prefix+book.id]?.[item.n]||[]){
    if(!/^assets\/illus\/[^/]+\/[\w.-]+\.jpg$/.test(picture.src))continue
    const image=new Image()
    image.alt=item.title+' 插图'
    image.src='./'+picture.src
    select('#pictures').append(image)
  }
  const notes=concepts.value?.concepts.filter(concept=>item.progress.includes(concept.id)&&concept.note)||[]
  if(notes.length)select('#notes').innerHTML='<details><summary>科学补充</summary>'+notes.map(({note})=>
    `<h3>${escapeText(note.title)}</h3>${escapeText(note.text)}<br><small>${escapeText(note.source)}</small>`).join('')+'</details>'
}
function openBook(book,fromShelf,origin){
  const animate=fromShelf&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  article.innerHTML=`<div class="book-loading" role="status" style="--color:${book.color}">
    <div class="spread" aria-hidden="true">
      <div class="paper"><svg viewBox="0 0 100 100">${book.drawing}</svg></div>
      <div class="binding">${cover(book)}<div class="endpaper"></div></div>
      <i></i><i></i><i></i>
    </div>
    <strong>${nameOf(book)}</strong>
    <small>正在加载…</small>
  </div>`
  if(!animate)return
  const spread=select('.spread')
  spread.classList.add('opening')
  if(origin&&origin.bottom>0&&origin.top<innerHeight&&spread.animate){
    const target=spread.getBoundingClientRect()
    const deltaX=origin.left+origin.width/2-target.left-target.width/2
    const deltaY=origin.top+origin.height/2-target.top-target.height/2
    spread.animate([
      {transform:`translate(${deltaX}px,${deltaY}px) scale(${origin.width*2/target.width}) translateX(-25%)`},
      {transform:'translateX(-25%)'}
    ],{duration:260,easing:'cubic-bezier(.2,.75,.25,1)'})
  }
  return new Promise(resolve=>setTimeout(resolve,1080))
}
async function render(continuous=false,canRetry=true){
  article.classList.remove('load-error')
  reading.leave()
  photoObserver?.disconnect()
  gallery=[]
  narrator.stop(continuous)
  current=null
  closeObject()
  if(lightbox.open)lightbox.close()
  const token=++renderToken
  let hash=''
  try{hash=decodeURIComponent(location.hash.slice(1))}catch{}
  const [id,value]=hash.split('/')
  const book=books.find(entry=>entry.id===id)
  const fromShelf=token>1&&!select('#home').hidden
  const origin=fromShelf&&book?select(`[data-book="${book.id}"] .cover`)?.getBoundingClientRect():null
  select('#home').hidden=!!book
  select('#reader').hidden=!book
  select('header').hidden=!!book
  window.scrollTo(0,0)
  if(!book){
    shelf(filters.value)
    article.querySelector('.book-loading')?.remove()
    tools.hidden=true
    clearTimeout(dismissTimer)
    document.title='十万个为什么 · 少年科学书架'
    if(prefs.recent){
      select('#start small').textContent='继续阅读 · '+prefs.recent.name
      select('#start').href='#'+prefs.recent.key
      select('#start strong').textContent=prefs.recent.title
    }
    return
  }
  tools.hidden=true
  select('#pager').innerHTML='<a href="#home">回书架</a>'
  const slow=setTimeout(()=>{
    if(token===renderToken&&select('.book-loading small'))select('.book-loading small').textContent='还在下载，请稍候…'
  },4500)
  try{
    if(!objectRows.length)data('photos').then(photos=>{
      if(token!==renderToken)return
      indexPhotos(photos)
      if(current&&select('#text'))reading.reflow(body)
    }).catch(()=>{})
    const [volume]=await Promise.all([data('vols/'+id),openBook(book,fromShelf,origin)])
    if(token!==renderToken)return
    const item=volume.articles[Number(value)-1]||volume.articles[0]
    const key=`${id}/${item.n}`
    current={volume,book,item,key}
    prefs.recent={key,name:nameOf(book),title:item.title}
    if(prefs.saved[key])prefs.saved[key]=prefs.recent
    document.title=item.title+' · 十万个为什么'
    tools.hidden=false
    showTools(prefs.layout!=='book')
    const notice=reading.notice(book,item)
    article.innerHTML=`<div class="chapter-heading" style="--color:${book.color}"><svg aria-hidden="true" viewBox="0 0 100 100">${book.drawing}</svg>${nameOf(book)}<span>第 ${item.n} 篇</span></div>
      <h1>${escapeText(item.title)}</h1>${notice?`<small class="notice">${escapeText(notice)}</small>`:''}<div id="text"></div><div id="pictures"></div><div id="notes"></div>`
    body()
    if(fromShelf&&article.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      article.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
    }
    setSize()
    saveState()
    if(item.links.length)article.insertAdjacentHTML('beforeend','<details><summary>相关问题</summary>'+item.links.map(link=>
      `<a href="#${escapeText(link.v.slice(prefix.length))}/${Number(link.n)}">${escapeText(link.t)}</a>`).join('')+'</details>')
    select('#pager').innerHTML=`${item.n>1?`<a href="#${id}/${item.n-1}">上一篇</a>`:'<span></span>'}
      <a href="#home">回书架</a>${item.n<volume.articles.length?`<a href="#${id}/${item.n+1}">下一篇</a>`:'<span></span>'}`
    extras(token,book,item)
    reading.enter(continuous)
    narrator.enter(continuous)
  }catch(error){
    if(token!==renderToken)return
    narrator.stop()
    current=null
    tools.hidden=true
    article.classList.add('load-error')
    article.textContent=error.message
    const retry=document.createElement('button')
    retry.textContent='重新加载'
    retry.onclick=()=>render()
    article.append(retry)
    if(canRetry&&error instanceof TypeError)setTimeout(()=>{
      if(token===renderToken&&navigator.onLine)render(false,false)
    },4000)
  }finally{
    clearTimeout(slow)
  }
}
window.addEventListener('online',()=>{
  if(article.classList.contains('load-error')&&!select('#reader').hidden)render()
})
window.onhashchange=()=>render()
reading.init()
render()
if(!select('#home').hidden&&!navigator.connection?.saveData){
  const first=prefs.recent?.key.split('/')[0]||'动物_1'
  data('vols/'+first).catch(()=>{})
}
