function colorSource(src){
  return src.replace(/\.jpg$/,'.webp')
}

async function preloadPlates(token,id,number){
  const index=await data('illus').catch(()=>null)
  if(!index||token!==renderToken)return
  function prepare(page){
    return (index[prefix+id]?.[page]||[])
      .filter(picture=>/^assets\/illus\/[^/]+\/[\w.-]+\.jpg$/.test(picture.src))
      .map(articlePlate)
  }
  const plates=prepare(number)
  return item=>{
    if(token!==renderToken)return
    const nodes=item.n===number?plates:prepare(item.n)
    for(const node of nodes){
      const image=node.querySelector('img')
      if(image)image.alt=item.title+' 插图'
    }
    select('#pictures').append(...nodes)
  }
}

function articlePlate({src,colorName:name}){
  const frame=document.createElement('figure')
  const status=document.createElement('span')
  const image=new Image()
  frame.className='plate'
  frame.dataset.state='loading'
  status.className='plate-status'
  status.setAttribute('role','status')
  status.textContent='\u63d2\u56fe\u52a0\u8f7d\u4e2d\u2026'
  frame.append(image,status)
  image.loading='eager'
  image.decoding='async'
  image.fetchPriority='high'
  image.alt=(name||'原书')+' 插图'
  image.onload=()=>{
    frame.dataset.state='ready'
  }
  image.onerror=()=>{
    frame.dataset.state='error'
    status.textContent='\u56fe\u7247\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u68c0\u67e5\u7f51\u7edc\u540e\u91cd\u8bd5'
  }
  image.src=name?colorSource(src):src
  image.decode?.().catch(()=>{})
  return frame
}
