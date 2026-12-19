# p18-why
《十万个为什么》少年科学书架。正文、拼音和索引保存在 `data/`，插图保存在 `assets/illus/`，随文识物图片保存在 `assets/photos/`。在线阅读和离线阅读均使用本仓库文件。下载并解压整个仓库，双击 index.html 即可离线阅读。

随文识物图片的作者、许可与来源记录在 `assets/photos/CREDITS.md` 和 `data/photos.js`，阅读时在卡片底部展示署名。

电子版资料来自 mazingyu/shiwan-ge-weishenme-1980s，版本 63c34e1509755c4bc162ee4cae3feae487bfee43。

轻点正文呼出工具栏，左右滑动切篇。打开“长按读词”后，长按词语听读音、看释义，轻点虚线词看图。长按标点从该句开始朗读，关闭读词后也可长按正文起读。阅读位置、收藏和声音偏好仅保存在本机。

默认使用设备的中文系统语音。长按“朗读”或在播放时点“…”可换声音，手动选择会保留。部分浏览器会在后台中断系统语音，返回时阅读器会尝试从中断的句子继续。手动暂停后需自行继续。

需要锁屏听书时，可选“后台朗读”播放本仓库内的整篇中文音频，支持整句高亮、切换应用后继续听及系统媒体控制。连续朗读时，临近篇尾会预取下一篇。安装离线服务后会按篇缓存音频，书架的离线保存只下载图文。音频不可用时尝试改用系统声音。强制关闭应用或系统回收页面后不能保证继续播放。

`audio/v1/` 下的 M4A 由本机 Microsoft Huihui 中文语音按句合成，包含标题、相关安全提醒和医学批注。`tracks.js` 按分册和篇号保存每句起点和篇尾时间，单位为毫秒。改动朗读内容时需同步更新对应音频、时间点和缓存版本。录音与系统语音均可能读错多音字、公式和专有名词。

医学上下册的补充说明保存在 `medical.js`，按册、篇号和从零开始的段落序号定位，置于相关段落前。修改原文分段时需要复核对应位置。批注只覆盖已识别的问题，未经临床专家逐句审校。

部分批注的核对资料

- 医学上册第 51、117 篇参考 [NHS 冻伤](https://www.nhs.uk/conditions/frostbite/) 和 [NCCIH 大蒜的安全性](https://www.nccih.nih.gov/health/garlic)。
- 医学下册第 15、16、50、98、120 篇参考 NHS 的[眼外伤](https://www.nhs.uk/conditions/eye-injuries/)、[严重过敏反应](https://www.nhs.uk/conditions/anaphylaxis/)和[烧烫伤](https://www.nhs.uk/conditions/burns-and-scalds/)。
- 医学上册第 105 篇、下册第 70、111 篇参考 [WHO 腹泻病](https://www.who.int/news-room/fact-sheets/detail/diarrhoeal-disease)，下册第 100、101 篇参考 [WHO 天花](https://www.who.int/health-topics/smallpox)。

`segments.js` 按分册和篇号保存正文的词首位置，每个 UTF-16 代码单元占一位。修改正文或 `terms.js` 科学词表后，在装有 jieba 0.42.1 的 Python 3 环境运行 `python segment.py` 重新生成。分词时参考本地整词词典，阅读时无需 Python 或外部服务。索引不可用时回退到内置术语和浏览器分词。

点读时先显示整词简释，带图词在图下显示，单字仍可单独查阅。`data/meanings.js` 选用 mapull/chinese-dictionary 的 word/word.json（版本 e804ada333b68afddfdccbe8dcc938a72da157a7）和 pwxcoo/chinese-xinhua 的 ci.json（版本 fe6d6c2e8baa82187f4c96bbe042e43f96c05666），按正文筛选、提取简释并补写部分常用词和科学词。`data/words.js` 选自同一版本的 pwxcoo/chinese-xinhua 的 word.json，按正文用字提取简释并补充部分词条。许可见 `data/words-LICENSE.txt`。简释列举常用义，未按上下文消歧。

旧书校读保留原有链接编号。动物上册第 62 篇收录蝽象、臭虫两问，第 63 篇为跳蚤。第 141 篇删去旧版家庭处理河豚的建议。医学内容仅供了解旧版科普。安全提示与分类补充可参阅 [CDC 海洋毒素](https://www.cdc.gov/yellow-book/hcp/environmental-hazards-risks/food-poisoning-from-marine-toxins.html)、[NASA 太阳系行星](https://science.nasa.gov/solar-system/planets/)。

正文默认上下滚动。在「阅读设置 → 翻页方式」选择「书本翻页」，窄屏显示单页，宽屏显示对页。左右滑动、点页脚箭头或按方向键翻页，轻点页码可呼出工具栏，页眉分册名可打开目录。翻到篇尾后再向前翻可进入下一篇。

发布时更新 `versions.json` 中 `data/` 文件的 SHA-256（UTF-8，换行统一为 LF），并同步递增 `sw.js` 的外壳版本和 `index.html` 页脚的阅读器版本号。已保存的书稿只重新下载内容变动的文件。
