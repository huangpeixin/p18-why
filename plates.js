const colorPlates=new Map([
  ['p003_0','动物分类树'],['p005_0','绿眼虫'],['p006_0','胞囊'],['p006_1','痢疾内变形虫与显微标本'],
  ['p007_0','显微镜下的原生生物'],['p009_0','岩石上的海绵'],['p010_0','单体海绵与群体海绵'],
  ['p011_0','海绵网状支架'],['p012_0','海绵纵剖面'],['p016_0','水母与小鱼'],['p037_0','乌贼喷墨']
].map(([file,name])=>[`assets/illus/动物_1/${file}.jpg`,name]))

function colorSource(src){
  return src.replace(/\.jpg$/,'.webp')
}

function articlePlate(src,title){
  const image=new Image()
  const name=colorPlates.get(src)
  if(!name){
    image.alt=title+' 插图'
    image.src=src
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
      image.src=color?src:colorSource(src)
      label.textContent=(color?'彩色图':'原图')+'加载失败，轻点重试'
      button.onclick=()=>display(color)
    }
    image.src=target
  }
  display(true)
  return button
}
