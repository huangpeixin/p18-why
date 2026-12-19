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
    for(const node of nodes)if(node.tagName==='IMG')node.alt=item.title+' 插图'
    select('#pictures').append(...nodes)
  }
}

function articlePlate({src,colorName:name}){
  const image=new Image()
  image.loading='eager'
  image.decoding='async'
  image.fetchPriority='high'
  image.alt=(name||'原书')+' 插图'
  image.src=name?colorSource(src):src
  image.decode?.().catch(()=>{})
  return image
}
