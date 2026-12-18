const pages=(()=>{
  const root=document.documentElement
  const leaf=document.querySelector('#leaf')
  const sheet=document.querySelector('#article')
  const previous=document.querySelector('#previous-page')
  const next=document.querySelector('#next-page')
  const folio=document.querySelector('#folio')
  const chapter=document.querySelector('#page-chapter')
  let page=0,total=1,columns=1,stride=0,signature='',place,frame
  const active=()=>root.classList.contains('paged')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function column(rect){
    return Math.max(0,Math.floor((rect.left-sheet.getBoundingClientRect().left+1)/stride))
  }
  function locate(){
    const sentences=sheet.querySelectorAll('#text>p>span')
    const index=Array.prototype.findIndex.call(sentences,node=>column(node.getBoundingClientRect())>=page)
    return {index:index<0?Math.max(0,sentences.length-1):index,page,signature}
  }
  let transition
  function snapshot(){
    const copy=leaf.cloneNode(true)
    copy.removeAttribute('id')
    copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'))
    copy.inert=true
    const surface=document.createElement('div')
    surface.className='spread-copy'
    surface.append(copy)
    leaf.after(surface)
    return surface
  }
  function display(target,animate=false){
    transition?.skipTransition()
    const last=Math.floor((total-1)/columns)*columns
    const before=page
    page=Math.min(last,Math.max(0,Math.floor(target/columns)*columns))
    if(animate&&before!==page&&!reduced.matches&&document.startViewTransition&&!transition){
      root.classList.toggle('turn-back',page<before)
      const copy=columns===2?snapshot():null
      const motion=document.startViewTransition(()=>{
        if(transition!==motion||!active())return
        paint()
        if(copy)copy.querySelector('article').style.translate=sheet.style.translate
      })
      transition=motion
      motion.ready.catch(()=>{})
      motion.finished.finally(()=>{
        copy?.remove()
        if(transition===motion)transition=null
      })
    }else paint()
  }
  function paint(){
    if(!active())return
    sheet.style.translate=`${-page*stride}px 0`
    const end=Math.min(page+columns,total)
    folio.firstElementChild.textContent=page+1
    folio.lastElementChild.textContent=columns===1?total:end>page+1?end:''
    folio.setAttribute('aria-label',`第 ${page+1}${end>page+1?' 至 '+end:''} 页，共 ${total} 页，显示阅读工具`)
    previous.disabled=page===0&&current.item.n===1
    previous.textContent=page===0&&!previous.disabled?'上一篇':'←'
    next.textContent=end===total?(current.item.n===current.volume.articles.length?'回书架':'下一篇'):'→'
    previous.setAttribute('aria-label',previous.textContent==='←'?'上一页':previous.textContent)
    next.setAttribute('aria-label',next.textContent==='→'?'下一页':next.textContent)
    select('#progress').style.transform=`scaleX(${end/total})`
    place=locate()
  }
  function measure(saved){
    const style=getComputedStyle(sheet)
    columns=Number(style.columnCount)
    const gap=parseFloat(style.columnGap)
    stride=(sheet.getBoundingClientRect().width+gap)/columns
    if(!stride)return
    const title=sheet.querySelector('h1')
    if(title){
      const fit=Math.floor((stride-gap-3)/Array.from(title.textContent).length)
      sheet.style.setProperty('--title-fit',fit>=20?`${fit}px`:'32px')
      const lines=document.createRange()
      lines.selectNodeContents(title)
      if(fit>20&&lines.getClientRects().length>1)sheet.style.setProperty('--title-fit',`${fit-1}px`)
    }
    total=Math.max(1,Math.round((sheet.scrollWidth+gap)/stride))
    if(columns===2&&total===2){
      const end=sheet.lastElementChild
      const rects=end.getClientRects()
      if(rects.length&&column(rects[rects.length-1])===0)total=1
    }
    signature=[sheet.clientWidth,sheet.clientHeight,columns,prefs.size,!!prefs.py,!!prefs.lookup].join('/')
    const node=saved&&sheet.querySelectorAll('#text>p>span')[saved.index]
    const target=saved?.signature===signature?saved.page:
      node&&(saved.page||saved.scroll||saved.index)?column(node.getBoundingClientRect()):0
    display(target)
    if(node&&saved.index>=0)place.index=saved.index
  }
  function refresh(){
    if(!active())return
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(()=>{if(active())measure(place)})
  }
  function leave(){
    transition?.skipTransition()
    transition=null
    root.classList.remove('turn-back')
    cancelAnimationFrame(frame)
    root.classList.remove('paged')
    sheet.style.removeProperty('translate')
    page=0
    place=null
  }
  function layout(saved){
    if(prefs.layout!=='book'){
      if(active())leave()
      return false
    }
    root.classList.add('paged')
    chapter.textContent=`${nameOf(current.book)} · 第 ${current.item.n} 篇`
    scrollTo(0,0)
    measure(saved)
    return true
  }
  function turn(direction){
    closeObject()
    showTools(false)
    const target=page+direction*columns
    if(target>=0&&target<total){display(target,true);return}
    const number=current.item.n+direction
    if(number>current.volume.articles.length)location.hash='home'
    else if(number>0)location.hash=current.book.id+'/'+number
  }
  function follow(node){
    const rects=[...node.getClientRects()]
    if(!rects.length||rects.some(rect=>column(rect)>=page&&column(rect)<page+columns))return
    closeObject()
    display(column(rects[0]),true)
  }
  function edge(left){
    const bounds=leaf.getBoundingClientRect()
    const fraction=(left-bounds.left)/bounds.width
    if(fraction>.2&&fraction<.8)return false
    turn(fraction<.5?-1:1)
    return true
  }
  function textEnd(){
    const rects=select('#text').getClientRects()
    return !rects.length||column(rects[rects.length-1])<page+columns
  }
  previous.onclick=()=>turn(-1)
  next.onclick=()=>turn(1)
  chapter.onclick=()=>select('#toc').click()
  folio.onclick=()=>showTools(tools.classList.contains('tucked'))
  document.addEventListener('keydown',event=>{
    if(!active()||dialog.open||lightbox.open||event.altKey||event.ctrlKey||event.metaKey)return
    if(!['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(event.key))return
    event.preventDefault()
    turn(['ArrowLeft','PageUp'].includes(event.key)?-1:1)
  })
  sheet.addEventListener('focusin',event=>{if(active())follow(event.target)})
  sheet.addEventListener('load',refresh,true)
  sheet.addEventListener('toggle',refresh,true)
  new MutationObserver(refresh).observe(sheet,{childList:true,subtree:true})
  window.addEventListener('resize',refresh)
  document.fonts?.addEventListener('loadingdone',refresh)
  return {get active(){return active()},layout,leave,turn,edge,anchor:()=>place||locate(),follow,textEnd}
})()
