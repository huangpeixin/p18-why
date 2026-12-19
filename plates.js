const colorPlates=new Map([
  ['p003_0','动物分类树'],['p005_0','绿眼虫'],['p006_0','胞囊'],['p006_1','痢疾内变形虫与显微标本'],
  ['p007_0','显微镜下的原生生物'],['p009_0','岩石上的海绵'],['p010_0','单体海绵与群体海绵'],
  ['p011_0','海绵网状支架'],['p012_0','海绵纵剖面'],['p016_0','水母与小鱼'],['p037_0','乌贼喷墨']
].map(([file,name])=>[`assets/illus/动物_1/${file}.jpg`,name]))

function colorSource(src){
  return src.replace(/\.jpg$/,'.webp')
}

async function preloadPlates(token,id,number){
  const index=await data('illus').catch(()=>null)
  if(!index||token!==renderToken)return
  function prepare(page){
    return (index[prefix+id]?.[page]||[])
      .filter(picture=>/^assets\/illus\/[^/]+\/[\w.-]+\.jpg$/.test(picture.src))
      .map(picture=>articlePlate(picture.src))
  }
  const plates=prepare(number)
  return item=>{
    if(token!==renderToken)return
    const nodes=item.n===number?plates:prepare(item.n)
    for(const node of nodes)if(node.tagName==='IMG')node.alt=item.title+' 插图'
    select('#pictures').append(...nodes)
  }
}

function articlePlate(src){
  const image=new Image()
  image.loading='eager'
  image.decoding='async'
  image.fetchPriority='high'
  function load(target){
    image.src=target
    image.decode?.().catch(()=>{})
  }
  const name=colorPlates.get(src)
  if(!name){
    load(src)
    return image
  }
  const button=document.createElement('button')
  const label=document.createElement('span')
  button.className='plate'
  button.append(image,label)
  function display(color){
    const target=color?colorSource(src):src
    image.alt=name+(color?' · 彩色重绘':' · 原书插图')
    label.textContent=color?'查看原图':'查看彩色图'
    button.onclick=()=>display(!color)
    image.onerror=()=>{
      image.onerror=null
      image.alt=name+(color?' · 原书插图':' · 彩色重绘')
      load(color?src:colorSource(src))
      label.textContent=(color?'彩色图':'原图')+'加载失败，轻点重试'
      button.onclick=()=>display(color)
    }
    load(target)
  }
  display(true)
  if(!navigator.connection?.saveData){
    const original=new Image()
    original.fetchPriority='low'
    original.src=src
  }
  return button
}
