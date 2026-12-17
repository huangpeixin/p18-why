# p18-why
《十万个为什么》少年科学书架。正文、拼音和索引保存在 `data/`，插图保存在 `assets/illus/`，随文识物图片保存在 `assets/photos/`。在线阅读和离线阅读均使用本仓库文件。下载并解压整个仓库，双击 index.html 即可离线阅读。

随文识物图片的作者、许可与来源记录在 `assets/photos/CREDITS.md` 和 `data/photos.js`，阅读时在卡片底部展示署名。

电子版资料来自 mazingyu/shiwan-ge-weishenme-1980s，版本 63c34e1509755c4bc162ee4cae3feae487bfee43。

轻点正文呼出工具栏。长按句子从这里朗读，左右滑动切篇。在阅读设置开启词语点读后，轻点词语听整词读音，展开单字可查字义。带虚线的词同时展示照片或书中插图。`terms.js` 提供科学词语、别名和原书插图对应关系，普通词用浏览器内置中文分词，不支持分词时未匹配的字仍可单独点读。阅读位置、收藏和声音偏好仅保存在本机。后台朗读依赖设备语音服务和浏览器的后台策略。

点读时先显示整词简释，带图词在图下显示，单字仍可单独查阅。`data/meanings.js` 选用 mapull/chinese-dictionary 的 word/word.json（版本 e804ada333b68afddfdccbe8dcc938a72da157a7）和 pwxcoo/chinese-xinhua 的 ci.json（版本 fe6d6c2e8baa82187f4c96bbe042e43f96c05666），按正文筛选、提取简释并补写部分常用词和科学词。`data/words.js` 选自同一版本的 pwxcoo/chinese-xinhua 的 word.json，按正文用字提取简释并补充部分词条。许可见 `data/words-LICENSE.txt`。简释列举常用义，未按上下文消歧。

旧书校读保留原有链接编号。动物上册第 62 篇收录蝽象、臭虫两问，第 63 篇为跳蚤。第 141 篇删去旧版家庭处理河豚的建议。医学内容仅供了解旧版科普。安全提示与分类补充可参阅 [CDC 海洋毒素](https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/food-poisoning-from-marine-toxins.html)、[NASA 太阳系行星](https://science.nasa.gov/solar-system/planets/)。

正文默认上下滚动。在「阅读设置 → 翻页方式」选择「书本翻页」，窄屏显示单页，宽屏显示对页。左右滑动、点页脚箭头或按方向键翻页，轻点页码可呼出工具栏，页眉分册名可打开目录。翻到篇尾后再向前翻可进入下一篇。

发布时更新 `versions.json` 中 `data/` 文件的 SHA-256（UTF-8，换行统一为 LF），并递增 `sw.js` 的外壳版本。已保存的书稿只重新下载内容变动的文件。
