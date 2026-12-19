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
  let drag
  const paper=leaf.parentElement
  function duplicate(offset,frame){
    const copy=sheet.cloneNode(true)
    copy.removeAttribute('id')
    copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'))
    copy.style.translate=`${-offset*stride}px 0`
    const windowBox=document.createElement('div')
    windowBox.className='curl-text'
    Object.assign(windowBox.style,frame)
    windowBox.append(copy)
    return windowBox
  }
  function resetDrag(){
    if(!drag)return
    cancelAnimationFrame(drag.frame)
    drag.layer.remove()
    drag=null
  }
  function beginDrag(direction,top){
    if(drag?.settling)display(drag.destination)
    else resetDrag()
    const target=page+direction*columns
    if(target<0&&current.item.n===1)return
    const bounds=paper.getBoundingClientRect()
    const textBounds=leaf.getBoundingClientRect()
    const textFrame={left:textBounds.left-bounds.left+'px',top:textBounds.top-bounds.top+'px',
      width:textBounds.width+'px',height:textBounds.height+'px'}
    const origin=Math.max(0,Math.min(1,(top-bounds.top)/bounds.height))
    const layer=document.createElement('div')
    layer.className='curl'
    layer.inert=true
    layer.setAttribute('aria-hidden','true')
    layer.innerHTML='<div class="under"></div><div class="cast"></div><div class="verso"></div><div class="ridge"></div>'
    const [under,cast,verso,ridge]=layer.children
    const adjacent=target>=0&&target<total
    const returning=columns===1&&direction<0
    const upcoming=current.volume.articles[current.item.n-1+direction]
    if(adjacent)under.append(duplicate(target,textFrame))
    else{
      const preview=document.createElement('article')
      preview.className='curl-chapter'
      const heading=document.createElement('h1')
      heading.textContent=upcoming?.title||'回书架'
      if(upcoming)preview.append(sheet.querySelector('.chapter-heading').cloneNode(true))
      preview.append(heading)
      for(const [index,paragraph] of (upcoming?.paras.slice(0,3)||[]).entries()){
        const excerpt=document.createElement('p')
        const note=medicalNote(current.book.id,upcoming.n,index)
        if(note){
          const annotation=document.createElement('span')
          annotation.className='medical-note'
          annotation.textContent='批注　'+note
          excerpt.append(annotation)
        }
        excerpt.append(paragraph)
        preview.append(excerpt)
      }
      preview.style.setProperty('--size',sheet.style.getPropertyValue('--size'))
      preview.style.top=textFrame.top
      const fit=Math.floor((textBounds.width/columns-3)/heading.textContent.length)
      preview.style.setProperty('--title-fit',fit>=20?`${fit}px`:'32px')
      preview.style[direction>0?'right':'left']='0'
      under.append(preview)
    }
    if(!reduced.matches){
      prepareCurve(returning?1:direction,origin)
      const back=returning?under.firstElementChild.cloneNode(true):duplicate(columns===2&&adjacent?target:page,textFrame)
      if(columns===1||!adjacent)back.classList.add('show-through')
      else back.style.transform='scaleX(-1)'
      verso.append(back)
    }
    paper.append(layer)
    const travel=bounds.width*(columns===1&&!returning?2:1)
    drag={direction,target,adjacent,returning,travel,layer,under,cast,verso,ridge,width:bounds.width,height:bounds.height,
      origin,progress:0,vertical:0}
    closeObject()
    showTools(false)
  }
  function draw(progress,vertical){
    const {direction,returning,width,height,origin,layer,under,cast,verso,ridge}=drag
    drag.progress=progress
    drag.vertical=vertical
    const face=returning?1:direction
    const edge=face>0?width:0
    const depth=width*(returning?1-progress:progress)/columns
    const lift=Math.sin(progress*Math.PI)
    const tilt=face*lift*((.5-origin)*.55+vertical/height)
    const limit=Math.min(.34,depth/height,(width-depth)/height)
    const slope=limit>0?limit*Math.tanh(tilt/limit):0
    const middle=edge-face*depth+slope*((.5-origin)*height-vertical*.5)
    const incline=Math.atan(slope)
    const angle=-incline*2
    const top=middle-height*slope/2
    const bottom=middle+height*slope/2
    const boundary=side=>`polygon(${top}px 0,${side}px 0,${side}px 100%,${bottom}px 100%)`
    under.style.clipPath=boundary(returning?0:edge)
    if(reduced.matches){
      verso.hidden=cast.hidden=ridge.hidden=true
      return
    }
    const originPoint=`${middle}px ${height/2}px`
    verso.style.transformOrigin=originPoint
    verso.style.clipPath=`polygon(${top-slope*24}px -24px,${edge+face*24}px -24px,${edge+face*24}px ${height+24}px,${bottom+slope*24}px ${height+24}px)`
    verso.style.transform=`rotate(${angle}rad) scaleX(-1)`
    const radius=Math.min(74,width*.16)*lift
    curve.scale.baseVal=radius
    for(const strip of [cast,ridge]){
      const span=strip===cast?radius*1.24:-radius
      strip.style.transform=`translate(${middle}px,${height/2}px) rotate(${-incline}rad) scaleX(${face*span/100})`
    }
    layer.style.setProperty('--lift',lift)
  }
  function moveDrag(distance,vertical,top){
    if(!drag||drag.settling)beginDrag(distance<0?1:-1,top)
    if(!drag)return
    const progress=Math.max(0,Math.min(1,-drag.direction*distance/drag.travel))
    draw(progress,vertical)
  }
  function releaseDrag(velocity,cancelled=false,automatic=false){
    if(!drag||drag.settling)return
    const {direction,progress,vertical,width,adjacent,target}=drag
    const speed=-direction*velocity
    const distance=progress*drag.travel
    const commit=automatic||!cancelled&&speed>-.4&&(distance>width*.3||distance>28&&speed>.45)
    const end=commit?1:0
    const remaining=Math.abs(end-progress)
    const momentum=Math.max(0,commit?speed:-speed)
    const duration=reduced.matches||cancelled||!remaining?0:
      Math.max(115,(105+335*Math.sqrt(remaining))/(1+Math.min(momentum,2)*.28))
    const tangent=duration?Math.min(2.6,momentum*duration/(drag.travel*remaining)):0
    const start=performance.now()
    drag.settling=true
    drag.destination=commit&&adjacent?target:page
    function settle(now){
      const fraction=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
      if(fraction===1){
        resetDrag()
        if(commit){
          if(adjacent)display(target)
          else turn(direction)
        }
        return
      }
      const eased=fraction*fraction*(3-2*fraction)+tangent*fraction*(1-fraction)**2
      draw(progress+(end-progress)*eased,vertical*(1-eased))
      drag.frame=requestAnimationFrame(settle)
    }
    settle(start)
  }
  let bendFace,bendOrigin
  const curve=document.querySelector('#paper-curve feDisplacementMap')
  function prepareCurve(face,origin){
    if(bendFace===face&&Math.abs(origin-bendOrigin)<.025)return
    const canvas=document.createElement('canvas')
    canvas.width=256
    canvas.height=128
    const context=canvas.getContext('2d')
    if(!context)return
    const field=context.createImageData(canvas.width,canvas.height)
    for(let col=0;col<canvas.width;col++){
      const position=(col+.5)/canvas.width
      const reach=face>0?position:1-position
      for(let row=0;row<canvas.height;row++){
        const offset=(row*canvas.width+col)*4
        const height=(row+.5)/canvas.height*1.12-.06
        const bow=1-Math.cos((height-origin)*Math.PI)
        field.data[offset]=128+face*reach**2*bow*37
        field.data[offset+1]=128-66*(height-.5)*Math.sin(reach*Math.PI)
        field.data[offset+3]=255
      }
    }
    context.putImageData(field,0,0)
    select('#bend-map').setAttribute('href',canvas.toDataURL())
    bendFace=face
    bendOrigin=origin
  }
  function display(target){
    resetDrag()
    const last=Math.floor((total-1)/columns)*columns
    page=Math.min(last,Math.max(0,Math.floor(target/columns)*columns))
    if(!active())return
    sheet.style.translate=`${-page*stride}px 0`
    const end=Math.min(page+columns,total)
    folio.firstElementChild.textContent=page+1
    folio.lastElementChild.textContent=columns===1?total:end>page+1?end:''
    folio.setAttribute('aria-label',`第 ${page+1}${end>page+1?' 至 '+end:''} 页，共 ${total} 页，显示阅读工具`)
    previous.disabled=page===0&&current.item.n===1
    previous.textContent=page===0&&!previous.disabled?'上一篇':''
    next.textContent=end===total?(current.item.n===current.volume.articles.length?'回书架':'下一篇'):''
    previous.setAttribute('aria-label',previous.textContent||'上一页')
    next.setAttribute('aria-label',next.textContent||'下一页')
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
    signature=[sheet.clientWidth,sheet.clientHeight,columns,prefs.size,!!prefs.py,!!prefs.lookup,prefs.font||'song'].join('/')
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
    resetDrag()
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
    if(drag?.settling)display(drag.destination)
    const target=page+direction*columns
    if(target>=0&&target<total){
      if(reduced.matches){display(target);return}
      beginDrag(direction,paper.getBoundingClientRect().bottom)
      releaseDrag(0,false,true)
      return
    }
    const number=current.item.n+direction
    if(number>current.volume.articles.length)location.hash='home'
    else if(number>0)location.hash=current.book.id+'/'+number
  }
  function follow(node){
    if(drag&&!drag.settling)return
    const rects=[...node.getClientRects()]
    if(!rects.length||rects.some(rect=>column(rect)>=page&&column(rect)<page+columns))return
    closeObject()
    const target=Math.floor(column(rects[0])/columns)*columns
    if(drag?.destination===target)return
    if(Math.abs(target-page)===columns)turn(target>page?1:-1)
    else display(target)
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
  return {get active(){return active()},layout,leave,turn,edge,moveDrag,releaseDrag,anchor:()=>place||locate(),follow,textEnd}
})()
