const terms=(()=>{
  const aliases={
    屎壳郎:[['屎克螂','shǐ kè láng']],
    蚊子:[['蚊虫','wén chóng']],
    温度计:[['寒暑表','hán shǔ biǎo'],['温度表','wēn dù biǎo']],
    甘薯:[['山芋','shān yù'],['白薯','bái shǔ'],['蕃薯','fān shǔ']],
    玉米:[['玉蜀黍','yù shǔ shǔ']],
    向日葵:[['葵花','kuí huā']],
    花生:[['落花生','luò huā shēng']],
    酵母菌:[['酵母','jiào mǔ']],
    圆柱体:[['圆柱','yuán zhù']],
    正方体:[['正六面体','zhèng liù miàn tǐ']],
    宇宙飞船:[['飞船','fēi chuán']],
    显微镜:[['光学显微镜','guāng xué xiǎn wēi jìng']],
    望远镜:[['天文望远镜','tiān wén wàng yuǎn jìng']],
    电池:[['干电池','gān diàn chí']],
    水稻:[['稻子','dào zi']],
    竹子:[['毛竹','máo zhú']],
    鸽子:[['家鸽','jiā gē']],
    蟋蟀:[['蛐蛐','qū qu']]
  }
  const plates={
    动物_1:[
      ['海蜇','hǎi zhé','016_0'],['蜉蝣','fú yóu','087_0'],['菜粉蝶','cài fěn dié','133_0'],
      ['桑叶','sāng yè','134_0'],['侧线','cè xiàn','189_0','动物'],['魟','hóng','211_0'],
      ['黄鳝','huáng shàn','229_0'],['比目鱼','bǐ mù yú','241_0'],
      ['蛾子','é zi','130_0'],['雄蚊','xióng wén','152_0'],['雌蚊','cí wén','152_0'],
      ['鱼鳍','yú qí','173_0'],['尾鳍','wěi qí','173_0','动物'],['背鳍','bèi qí','173_0','动物'],
      ['大马哈鱼','dà mǎ hǎ yú','207_0'],['攀鲈','pān lú','236_0']
    ],
    动物_2:[
      ['大雁','dà yàn','075_0'],['母鸡','mǔ jī','107_0'],['小鸡','xiǎo jī','117_0'],
      ['乳牛','rǔ niú','140_0'],['奶牛','nǎi niú','140_0'],['老鼠','lǎo shǔ','159_0'],
      ['雪豹','xuě bào','222_0'],['猴子','hóu zi','230_0'],
      ['四脚蛇','sì jiǎo shé','049_0'],['小狗','xiǎo gǒu','132_0'],['海牛','hǎi niú','201_0']
    ],
    植物_1:[
      ['根系','gēn xì','030_0','植物'],['鸡血藤','jī xuè téng','126_0'],['大立菊','dà lì jú','195_0'],
      ['盆景','pén jǐng','204_1'],['黄连','huáng lián','222_0','植物'],['甘草','gān cǎo','225_0'],
      ['石花菜','shí huā cài','252_0'],['树皮','shù pí','044_0']
    ],
    植物_2:[
      ['漆树','qī shù','124_0'],['桑树','sāng shù','127_0'],['檀香树','tán xiāng shù','133_0'],
      ['无花果','wú huā guǒ','166_1'],['西瓜','xī guā','182_1'],['菠萝','bō luó','186_1'],
      ['波罗','bō luó','186_1','植物'],['波罗蜜','bō luó mì','188_0'],['菠萝蜜','bō luó mì','188_0'],
      ['杧果','máng guǒ','189_0'],['芒果','máng guǒ','189_0'],['萝卜','luó bo','200_0'],
      ['洋葱','yáng cōng','206_0'],['森林','sēn lín','256_0'],['黑光灯','hēi guāng dēng','251_0']
    ],
    物理_1:[
      ['汽车','qì chē','023_0'],['车轮','chē lún','039_0'],['剪刀','jiǎn dāo','087_0'],
      ['锯子','jù zi','089_0'],['拱桥','gǒng qiáo','098_0'],['胶合板','jiāo hé bǎn','123_0'],
      ['火箭','huǒ jiàn','158_0'],['电子琴','diàn zǐ qín','191_0'],['回音壁','huí yīn bì','212_0'],
      ['旋涡','xuán wō','047_1','物理'],['破冰船','pò bīng chuán','062_0'],
      ['水压机','shuǐ yā jī','070_0'],['飞檐','fēi yán','104_0']
    ],
    物理_2:[
      ['暖气片','nuǎn qì piàn','032_0'],['透光镜','tòu guāng jìng','079_0'],
      ['摄像机','shè xiàng jī','178_0'],['放映机','fàng yìng jī','179_1'],
      ['电视机','diàn shì jī','180_0'],['电视电话','diàn shì diàn huà','199_1']
    ],
    地学_1:[
      ['地震带','dì zhèn dài','075_0'],['山崩','shān bēng','091_0'],['绿洲','lǜ zhōu','234_0'],
      ['地下水','dì xià shuǐ','197_1'],['井水','jǐng shuǐ','197_1']
    ],
    气象_1:[
      ['冻雨','dòng yǔ','161_0'],['卷积云','juǎn jī yún','110_0'],['鱼鳞天','yú lín tiān','110_0'],
      ['雨量筒','yǔ liàng tǒng','220_0'],['电子计算机','diàn zǐ jì suàn jī','241_0']
    ],
    化学_1:[
      ['打火机','dǎ huǒ jī','177_0'],['棕色瓶','zōng sè píng','192_0'],
      ['小刀','xiǎo dāo','122_0'],['陶瓷','táo cí','233_0']
    ],
    化学_2:[['辣椒','là jiāo','194_0'],['松花蛋','sōng huā dàn','201_0'],['皮蛋','pí dàn','201_0']],
    医学_1:[['小提琴','xiǎo tí qín','153_0'],['大提琴','dà tí qín','153_0'],['大蒜','dà suàn','189_0']]
  }
  function illustrated(rows){
    const entries=rows.map(row=>aliases[row.name]?{...row,forms:[...row.forms,...aliases[row.name]]}:row)
    for(const [volume,images] of Object.entries(plates)){
      for(const [name,py,page,subject] of images){
        entries.push({name,forms:[[name,py]],plate:`assets/illus/${volume}/p${page}.jpg`,only:subject?[subject]:null})
      }
    }
    return entries
  }
  const glossary={
    原生动物:'旧分类中对草履虫、变形虫等单细胞生物的统称。',
    污水:'生活或生产中被弄脏、含有污染物的水。',
    工业污水:'工厂在生产过程中排出的受污染的水。',
    生活污水:'洗衣、做饭、洗澡等日常活动排出的污水。',
    污水处理厂:'用沉淀、过滤和微生物分解等方法净化污水的工厂。',
    活性污泥:'含有大量微生物、能帮助分解水中污染物的泥状物。',
    食物泡:'草履虫等单细胞生物体内包住食物、帮助消化的小泡。',
    纤毛虫:'体表有许多细小纤毛、能靠纤毛运动或取食的单细胞生物。',
    聚沙成塔:'把细沙一点点堆成塔，比喻积少成多。',
    致癌物质:'能增加患癌风险的物质。',
    日常生活:'平时的生活，比如吃饭、穿衣和上学。',
    淘米:'用水清洗准备煮饭的米。',
    口针:'蚊子等昆虫用来刺入皮肤或植物组织的针状口器部分。',
    污水厂:'集中处理污水的工厂。',
    人畜:'人和家里饲养的牲畜。',
    寄生虫卵:'寄生虫产下的卵。',
    纵沟:'沿着物体长的方向延伸的凹槽。',
    洗菜:'用水把蔬菜上的泥沙等洗掉。',
    科学家:'通过观察、实验和推理研究科学问题的人。',
    天文学家:'研究恒星、行星等天体和宇宙的科学家。',
    数学家:'研究数量、形状、结构及其规律的人。',
    冷空气:'温度比周围或所到地区的空气低的气团。',
    大脑皮质:'也叫大脑皮层，是大脑表面参与感觉、思考和控制运动等活动的一层灰质。',
    盐分:'物质中所含的盐类，比如海水里溶解的盐。',
    叶片:'叶子通常扁平、展开的部分，是植物进行光合作用的重要场所。',
    自然数:'用来计数的数，如 0、1、2、3 等。有些旧书从 1 开始计数。',
    无线电波:'能在空间中传播、可用来传送广播等信号的一类电磁波。',
    钢轨:'用钢制成的轨道，承受车轮的重量并引导列车行驶。',
    各种各样:'有许多不同的种类或样子。',
    意义:'一个词或一句话的意思，也指一件事的价值。',
    实际上:'按真实情况来看。',
    有利于:'对某件事有帮助。',
    相当于:'在数量、程度或作用等方面大致相等。',
    大多数:'超过一半并占很大一部分。',
    近年来:'最近这几年。',
    这时候:'指说到的这个时间。',
    有时候:'有些时候，表示偶尔发生。',
    不再:'从某个时候起就停止了。',
    用来:'说明某种东西的用途或做一件事的目的。',
    工作者:'从事某一类工作的人。',
    海绵动物:'身体有许多小孔，靠过滤水来获取食物的一类动物。',
    多细胞动物:'身体由许多细胞共同组成的动物。',
    单细胞动物:'旧时对变形虫等只由一个细胞构成的生物的称呼。',
    吸盘:'能紧贴在物体表面、帮助附着的盘状结构。',
    角质膜:'覆盖在身体表面、起保护作用的一层薄膜。',
    真空:'几乎没有空气或其他物质的空间。',
    细胞:'构成生物体的基本单位。',
    分泌:'细胞把产生的物质释放出来的过程。',
    皮肤:'包在身体表面、保护身体的组织。',
    触角:'长在昆虫等动物头部、帮助感受周围环境的器官。',
    光合作用:'绿色植物等利用光能，把水和二氧化碳等转化为有机物的过程。',
    蒸发:'液体从表面变成气体的过程。',
    水蒸气:'气态的水，本身看不见。',
    太阳系:'太阳和围绕它运行的行星、卫星等天体组成的系统。'
  }
  const vocabulary=`身体 表面 表皮 吸血 收缩 保护 状态 破坏 吸住 真空 脱落 黏液 粘液 接触 形成 突然 袭击 物体 为什么 什么 时候 原来 因为 所以 如果 怎样 怎么 这样 那么 这个 那个 一种 一个 紧紧 立刻 附近 容易 发现 科学 动物 植物 昆虫 幼虫 幼体 成虫 变态 产卵 孵化 雌雄 雌性 雄性 雄蚊 雌蚊 鱼类 哺乳动物 脊椎动物 无脊椎动物 两栖动物 爬行动物 单细胞 多细胞 微生物 原生动物 腔肠动物 细胞膜 细胞壁 细胞质 细胞分裂 核酸 染色体 遗传基因 叶绿素 二氧化碳 一氧化碳 氧气 氢气 氮气 空气 温度 湿度 降水量 水循环 太阳光 太阳能 光年 自转 公转 万有引力 大气压 大气层 大气压力 海平面 地壳 地幔 地震 地震波 地心引力 磁场 磁力线 电流 电压 电阻 电路 电荷 电磁波 电磁感应 静电 杠杆 摩擦力 加速度 作用力 反作用力 重力 浮力 压强 密度 热量 热传导 折射 反射 透镜 凸透镜 凹透镜 超声波 声波 化学反应 化合物 混合物 原子 原子核 分子 电子 元素周期表 溶解 溶液 结晶 平方根 质数 约数 公约数 倍数 公倍数 最大公约数 最小公倍数 平行线 直线 半径 直径 圆周率 长方形 多边形 正比例 反比例 百分数 分数 小数 血管 血液 血液循环 神经系统 消化系统 呼吸系统 呼吸道 淋巴液 免疫力 蛋白质 维生素 碳水化合物 新陈代谢`.split(' ')
  const preferred=new RegExp([...Object.keys(glossary),...vocabulary,'又名','花露水','露水','圆柱细胞','细胞分泌物','细胞分裂','动植物','电子显微镜','电磁波','金属丝','长方体','滚珠轴承','蚊虫','体温计','口器','水生植物','水生动物','紫外线','摩擦阻力','消化液','向光性','向地性'].sort((left,right)=>right.length-left.length).join('|'),'g')
  function applies(word,text,index){
    const after=text.slice(index+word.length,index+word.length+2)
    if(word==='圆柱'&&/^(细胞|镜)/.test(after))return false
    if(word==='黄连'&&/^[木素碱]/.test(after))return false
    if(word==='波罗'&&text[index-1]==='阿')return false
    if(word==='萝卜'&&text[index-1]==='胡')return false
    if(word==='火箭'&&after.startsWith('筒'))return false
    if(word==='水塔'&&text.slice(index-2,index)==='天然')return false
    if(word==='直线'&&/^(上升|运动|距离|传播)/.test(after))return false
    if(word==='圆周'&&/^(率|运动)/.test(after))return false
    if(word==='曲线'&&after.startsWith('图'))return false
    return true
  }
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'word'}):null
  function boundaries(book,item){
    if(!(prefs.lookup||prefs.py)||typeof wordStarts==='undefined')return
    const encoded=wordStarts[book.id]?.[item.n]
    if(!encoded)return
    const bits=atob(encoded)
    return index=>!!(bits.charCodeAt(index>>3)&(1<<(index%8)))
  }
  function split(text,boundary,base=0){
    const words=[]
    if(boundary){
      let start=0
      const han=/[\u4e00-\u9fff]/
      for(let index=1;index<text.length;index++){
        if(boundary(base+index)||han.test(text[index-1])!==han.test(text[index])){
          words.push(text.slice(start,index))
          start=index
        }
      }
      if(text)words.push(text.slice(start))
      return words
    }
    function ordinary(fragment){
      if(!fragment)return
      if(segmenter)for(const part of segmenter.segment(fragment))words.push(part.segment)
      else words.push(...fragment)
    }
    let start=0
    for(const match of text.matchAll(preferred)){
      ordinary(text.slice(start,match.index))
      words.push(match[0])
      start=match.index+match[0].length
    }
    ordinary(text.slice(start))
    return words
  }
  function render(text,syllables,offset,whole=false,boundary,base){
    if(!prefs.py&&!prefs.lookup)return escapeText(text)
    const pieces=whole?[text]:split(text,boundary,base)
    return pieces.map((word,index)=>{
      const sounds=[]
      const html=Array.from(word,char=>{
        if(!/[\u4e00-\u9fff]/.test(char))return escapeText(char)
        const sound=syllables?.[offset++]||''
        sounds.push(sound)
        return prefs.py?`<ruby>${char}<rt>${escapeText(sound)}</rt></ruby>`:char
      }).join('')
      if(whole||!sounds.length)return html
      const keep=prefs.py&&sounds.length>1&&sounds.length<=3?' class="syllables"':''
      const gap=keep&&index&&/[\u4e00-\u9fff]$/.test(pieces[index-1])?'<wbr>':''
      if(!prefs.lookup)return keep?`${gap}<span${keep}>${html}</span>`:html
      return `${gap}<span${keep} data-sound="${escapeText(sounds.join(' '))}" data-word="${escapeText(word)}">${html}</span>`
    }).join('')
  }
  async function meaning(word){
    if(glossary[word])return glossary[word]
    if(/^[一二两三四五六七八九十几每][个种株件张天]$/.test(word)){
      const unit={个:'人或事物',种:'种类',株:'植物',件:'物品或事情',张:'纸、桌子等',天:'日子'}[word[1]]
      return `“${word[1]}”是数${unit}时用的量词。`
    }
    const entries=await data('meanings')
    if(entries[word])return entries[word]
    if(word.length>2){
      const root=word.replace(/[了的地着过们]$/,'')
      if(entries[root])return `“${root}”指${entries[root]}`
    }
    return ''
  }
  function prepare(){
    for(const file of ['meanings','words'])data(file).catch(()=>{})
  }
  return {illustrated,split,meaning,prepare,render,applies,boundaries}
})()
