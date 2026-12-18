# p18-why
《十万个为什么》少年科学书架。正文、拼音和索引保存在 `data/`，插图保存在 `assets/illus/`，随文识物图片保存在 `assets/photos/`。在线阅读和离线阅读均使用本仓库文件。下载并解压整个仓库，双击 index.html 即可离线阅读。

随文识物图片的作者、许可与来源记录在 `assets/photos/CREDITS.md` 和 `data/photos.js`，阅读时在卡片底部展示署名。

电子版资料来自 mazingyu/shiwan-ge-weishenme-1980s，版本 63c34e1509755c4bc162ee4cae3feae487bfee43。

轻点正文呼出工具栏。长按句子从这里朗读，左右滑动切篇。在阅读设置开启词语点读后，轻点词语听整词读音，展开单字可查字义。带虚线的词同时展示照片或书中插图。阅读位置、收藏和声音偏好仅保存在本机。后台朗读依赖设备语音服务和浏览器的后台策略。支持 CSS 自定义高亮的浏览器会标出当前字，语音引擎提供的词边界用于校准进度，回调间隔内按语速估算。

`segments.js` 按分册和篇号保存正文的词首位置，每个 UTF-16 代码单元占一位。修改正文或 `terms.js` 科学词表后，在装有 jieba 0.42.1 的 Python 3 环境运行 `python segment.py` 重新生成。分词时参考本地整词词典，阅读时无需 Python 或外部服务。索引不可用时回退到内置术语和浏览器分词。

点读时先显示整词简释，带图词在图下显示，单字仍可单独查阅。`data/meanings.js` 选用 mapull/chinese-dictionary 的 word/word.json（版本 e804ada333b68afddfdccbe8dcc938a72da157a7）和 pwxcoo/chinese-xinhua 的 ci.json（版本 fe6d6c2e8baa82187f4c96bbe042e43f96c05666），按正文筛选、提取简释并补写部分常用词和科学词。`data/words.js` 选自同一版本的 pwxcoo/chinese-xinhua 的 word.json，按正文用字提取简释并补充部分词条。许可见 `data/words-LICENSE.txt`。简释列举常用义，未按上下文消歧。

旧书校读保留原有链接编号。动物上册第 62 篇收录蝽象、臭虫两问，第 63 篇为跳蚤。第 141 篇删去旧版家庭处理河豚的建议。医学内容仅供了解旧版科普。安全提示与分类补充可参阅 [CDC 海洋毒素](https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/food-poisoning-from-marine-toxins.html)、[NASA 太阳系行星](https://science.nasa.gov/solar-system/planets/)。

正文默认上下滚动。在「阅读设置 → 翻页方式」选择「书本翻页」，窄屏显示单页，宽屏显示对页。左右滑动、点页脚箭头或按方向键翻页，轻点页码可呼出工具栏，页眉分册名可打开目录。翻到篇尾后再向前翻可进入下一篇。

发布时更新 `versions.json` 中 `data/` 文件的 SHA-256（UTF-8，换行统一为 LF），并同步递增 `sw.js` 的外壳版本和 `index.html` 页脚的阅读器版本号。已保存的书稿只重新下载内容变动的文件。
