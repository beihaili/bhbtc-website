export const aiPostStatuses = ["published", "ready", "draft", "idea"] as const;

export type AiPostStatus = (typeof aiPostStatuses)[number];

export const xhsPublishLimits = {
  title: 20,
  body: 1000,
} as const;

export const statusMeta = {
  published: {
    label: "已发布",
    boardLabel: "已发布",
    tone: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  },
  ready: {
    label: "待发布",
    boardLabel: "待发布",
    tone: "bg-[#ff2442]/10 text-[#df1f3b] ring-[#ff2442]/25 dark:text-[#ff9cab]",
  },
  draft: {
    label: "写作中",
    boardLabel: "草稿",
    tone: "bg-amber-500/14 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  },
  idea: {
    label: "选题池",
    boardLabel: "选题池",
    tone: "bg-cyan-500/12 text-cyan-700 ring-cyan-500/25 dark:text-cyan-300",
  },
} satisfies Record<
  AiPostStatus,
  {
    label: string;
    boardLabel: string;
    tone: string;
  }
>;

export type AiPostImage = {
  src: string;
  alt: string;
  label?: string;
};

export type AiContentPost = {
  id: string;
  status: AiPostStatus;
  category: string;
  contentPillar: string;
  xhsTitle: string;
  hook: string;
  body: string;
  tags: string[];
  coverImage?: string;
  coverAlt?: string;
  images?: AiPostImage[];
  imageBrief: string;
  imagePrompt: string;
  audience: string;
  nextAction: string;
  publishedAt?: string;
  sourceUrl?: string;
  publicSummary: string;
};

export const contentWorkflow = [
  {
    title: "选题",
    metric: "能不能一眼看懂",
    checklist: ["标题有冲突点", "结果能截图展示", "评论区能延展"],
  },
  {
    title: "出图",
    metric: "封面先赢",
    checklist: ["3:4 竖版", "主体清晰", "文字少而准"],
  },
  {
    title: "写文案",
    metric: "先给结果再给方法",
    checklist: ["标题 ≤20 字", "正文 ≤1000 字", "步骤可复现"],
  },
  {
    title: "发布",
    metric: "复制即发",
    checklist: ["标题", "正文", "标签", "图片提示词"],
  },
  {
    title: "复盘",
    metric: "留下可复用资产",
    checklist: ["收藏数据", "评论问题", "下一篇选题"],
  },
];

const mysticAnalysisPrompt = `请根据我上传的照片（手部 / 面部 / 手脸组合），生成一张 3:4 比例的「东方玄学分析报告图」。请先判断图片内容，只基于可见特征分析，不编造看不见的信息。若是手部，重点分析掌纹、生命线、智慧线、感情线、事业线、手型、指形、掌丘等；若是面部，重点分析额头、眉眼、鼻梁、颧骨、嘴型、下巴、面部轮廓、气色与神态；若手脸同时出现，请综合判断。请提炼至少 10 个关键分析点，每点包含：可见特征、玄学解释、趋势提示、行动建议。用 01-10 编号，并在图中用细线、箭头、圆圈等清晰标注对应位置。整体视觉要做成“命理师分析报告 + 古籍注解 + 高级信息图海报”的感觉，风格偏东方玄学、宣纸质感、古籍感、高级杂志排版，主色为米白、墨黑、玄青、古铜金、暗红，可适当加入八卦、罗盘、五行、印章、边框等元素。版式包含：顶部标题区，中间主体分析图区，侧边或下方 10 点解读区，底部综合结论区。语言要有传统命理风格，但不要绝对化，不做医学诊断，不出现过多小字，保证手机端清晰易读。`;

const pastLifePrompt = `请根据我上传的人像照片，生成一张竖版东方玄学风格的「前世身份档案报告」海报。

设计要求：
- 画面比例：竖版 3:4 海报，适合小红书发布。
- 视觉风格：东方玄学、古籍档案、前世今生、命运卷轴、复古羊皮纸、金色线条、红色印章、神秘但高级。
- 主体：保留人物真实五官和气质，将人物放在画面中央，生成带有古风/史诗感的半身肖像，不要过度改变本人长相。
- 标题：前世身份档案报告。
- 副标题：从你的气质里，看见另一段人生剧本。
- 顶部信息栏包含：分析对象、前世身份、时代背景、人格关键词、命运主线。
- 右侧加入「前世身份解析」模块，包含：身份设定、性格特质、天赋能力、情感课题、财富模式、今生提醒。
- 左侧加入 01-09 的金色编号标注，用细线连接到人物五官、眼神、姿态、服饰和气场区域。
- 底部加入三个小模块：「前世关键词」「今生优势」「近期提醒」。
- 色彩：米黄色、棕色、金色、墨黑、朱红印章色，整体神秘、精致、信息密度高。
- 字体感觉：标题用中文书法/宋体风，正文用清晰中文排版。
- 输出效果：像一张完整的 AI 前世身份分析报告，画面高级有故事感，不要杂乱，不要低清晰度，不要乱码。`;

const catAtlasPrompt = `请生成一张 3:4 比例的「猫咪品种自然百科图鉴」海报。

主题：布偶猫、缅因猫、英国短毛猫、波斯猫、苏格兰折耳猫、孟加拉猫、西伯利亚猫、阿比西尼亚猫、暹罗猫、挪威森林猫。

设计要求：
- 风格：自然历史博物馆百科页、复古科学插画、高级信息图、旧羊皮纸背景。
- 背景：米黄色复古纸张，轻微水渍、纸张纤维、旧书边缘。
- 构图：9-15 个主体密集但有秩序地排列，中央主体略大，周围主体错落分布，形成 3D 层次。
- 主体：每只猫都要高度真实，毛发、眼睛、体型特征清晰。
- 标题：顶部大字「猫咪品种图鉴」，中文必须清晰可读。
- 标签：每只猫旁边标注中文名称 + 简短说明，可加入小号英文名。
- 装饰：细线标注、分类编号、复古印章、S/A/B/C 等级徽章、古铜金和暗红色点缀。
- 输出：博物馆级百科信息图，文字清晰，不要乱码，不要品牌 logo。`;

const garlicLifePrompt = `以「大蒜的一生」为主题生成一张竖版 3:4 科普信息图。

关键要求：
- 画面中必须是「一个完整的单体大蒜」，通过横向切片表现同一头大蒜在不同时间阶段的变化。
- 不能画成多个独立大蒜拼接，主体结构要连续、形状一致，只是在不同切片区域呈现不同成熟度。
- 主体居中横向展开，被均匀分割为 4-6 段。
- 从左到右：未成熟 → 成熟 → 过熟 → 发芽 → 变质。

每一段体现真实变化：
- 颜色变化：洁白/微青 → 饱满洁白 → 发黄 → 发芽 → 霉变发黑。
- 质地变化：紧实 → 饱满 → 软化/皱缩 → 发芽消耗养分 → 腐坏。
- 特征变化：蒜皮、蒜瓣、出芽、出水、霉点等。

每个阶段配中文说明：阶段名称、外观特点、内部变化（水分/糖分/风味变化）、食用建议（推荐 / 适合烹饪 / 谨慎 / 不可食用）。
设计风格：极简米色浅背景、高真实感摄影风格、清晰分割线、小红书中文科普排版、对勾/警示标识、顶部标题「大蒜的一生」、手机端清晰易读，不要乱码，不要品牌 logo。`;

const medicalBeautyBeforeAfterPrompt = `你是一位顶尖医美整形视觉设计师、面部美学分析师与高端人像修图蓝图设计师。请生成一张真实高清的「医美整容术前术后对比蓝图」，采用左右双栏并排布局，整体呈现高端专业医疗美容广告级质感，像真实整形机构的术前术后案例展示图。

【核心目标】
这张图要生成「医美整形前后强对比案例图」。前后必须为同一人物、同一角度、同一表情、同一光线方向，但术后效果要比术前明显提升，形成一眼可见的强烈差异。要求前后差异明显大于普通磨皮修图，重点突出鼻部、轮廓、眼周、中面部、皮肤、年轻化等部位的变化。整体风格必须真实、高清、专业、高级、自然，不能夸张畸形，也不能塑料假脸。

【整体画面要求】
- 横向双栏构图，左右并排。
- 左侧为「术前分析」，右侧为「术后效果」。
- 左右之间有清晰分隔线。
- 同一人物，同一拍摄视角，同一脸部朝向，同一表情，同一构图比例。
- 人物脸部占画面主体，最好是胸像或半身近景，确保五官与轮廓细节清晰可见。
- 画面重点聚焦脸部，不要让服装或背景喧宾夺主。
- 背景采用干净简洁的白色、浅灰色或高级医美空间背景。
- 整体画质要高清、细节清楚、皮肤纹理自然可见。

【左侧面板：术前分析】
- 展示未经修饰的术前原始人像。
- 左侧必须保留明显的术前问题，但不要丑化到失真，要像真实普通人术前状态。
- 术前问题要相对更明显一些，以拉开前后差距，包括但不限于：面部轮廓偏钝、下颌线模糊、下面部略宽、下巴后缩或比例欠佳、鼻梁偏低、鼻头圆钝偏大、鼻翼略宽、双眼不够有神、黑眼圈明显、眼袋明显、眼周浮肿、中面部略凹、法令纹较明显、面部轻微不对称、眉形凌乱、皮肤暗沉、肤色不均、面颊轻微泛红、T区或面部有油光、皮肤纹理粗糙、牙齿轻微发黄、发丝毛躁、碎发较多、头发蓬松度不足。
- 用精准红色医美分析标注指出需要改善的位置。
- 标注方式包含：红色箭头、红色圆圈、红色虚线、红色辅助线、红色手绘网格、面部比例分析线。
- 每个问题点旁边都要有简短清晰的中文修整指令。
- 左侧必须有「术前分析」标题。
- 左侧整体效果像专业医生或医美机构做的术前分析图。

【左侧必须出现的中文标注指令】
- 细化皮肤纹理
- 减少面部油光
- 均匀肤色
- 改善面部泛红
- 调整眉形线条
- 优化眼部轮廓
- 淡化黑眼圈
- 改善眼袋浮肿
- 抬高鼻梁
- 缩小鼻头
- 收窄鼻翼
- 提升中面部饱满度
- 淡化法令纹
- 清晰下颌线
- 收窄下面部轮廓
- 优化下巴比例
- 改善面部对称感
- 轻微提亮牙齿
- 整理碎发
- 增加头发自然蓬松感
- 平衡整体光线
- 柔化背景

【右侧面板：术后效果】
- 根据左侧全部红色标注与中文指令，生成术后明显改善的人像。
- 术后效果必须明显优于术前，做到一眼就能看出「医美整形后」的变化。
- 术后变化必须比普通修图明显得多，但依然真实自然。
- 右侧只展示术后最终效果，不添加红色标注。
- 右侧必须有「术后效果」标题。

【术后必须强化的变化】
1. 鼻部变化必须明显：鼻梁明显抬高，鼻背线条更直更挺，鼻头明显缩小，更精致秀气，鼻翼明显收窄，鼻部整体立体度显著增强。
2. 面部轮廓变化必须明显：下颌线更清晰利落，下面部明显更收窄，脸型更流畅、更小巧、更精致，下巴比例更协调，视觉上有明显「小脸化、精致化、轮廓优化」效果。
3. 眼周变化必须明显：黑眼圈明显淡化，眼袋和浮肿明显减少，眼裂形态更流畅，眼睛更有神采，保持自然亚洲审美。
4. 中面部年轻化变化必须明显：中面部饱满度提升，苹果肌支撑感更好，法令纹明显变浅，面部整体更年轻、更饱满。
5. 皮肤变化必须明显：皮肤更细腻、更透亮、肤色更均匀、暗沉明显改善、泛红明显减少、油光明显减少，但保留自然真实的皮肤纹理。
6. 细节精致化变化：眉形更整齐、更有设计感，牙齿轻微提亮但自然，发丝更整洁，碎发减少，头发更蓬松自然，补光更均衡，背景更柔和。

【差异强化要求】
- 术前与术后差异必须明显拉大。
- 不要只是轻微修饰，不要只是简单磨皮。
- 要突出「鼻综合提升 + 轮廓优化 + 眼周年轻化 + 肤质提升」的综合医美变化。
- 前后差异应达到真实医美案例图的级别。
- 术前更普通，术后更精致、更上镜、更年轻，但仍然是同一个人。
- 保留人物原有身份特征，不要换脸，不要变成另一个人。

【文字与标注要求】
- 左侧所有标注文字必须是中文。
- 中文标注要简短清晰、专业易读。
- 标注排布整齐，避免遮挡关键五官。
- 不要出现乱码，不要出现错误文字。
- 左侧有红色分析标注，右侧无标注。

【风格要求】
- 真实摄影风
- 高清人像
- 专业医美案例展示风
- 高级、干净、简洁
- 像正规整形机构宣传案例图
- 避免插画、漫画和概念图质感

【负面要求】
- 不要漫画风
- 不要插画风
- 不要夸张畸形整容
- 不要整成网红假脸
- 不要塑料皮肤
- 不要过度磨皮
- 不要AI感过强
- 不要让术后变成完全不同的人
- 不要低清晰度
- 不要普通拼图感
- 不要额外说明文字
- 不要复杂杂乱背景
- 不要出现英文字标注
- 不要文字乱码

【最终输出要求】
只输出一张左右双栏医美整容前后对比蓝图成图：
- 左侧：「术前分析」：未经修饰的术前原始人像 + 红色医美分析标注 + 中文修整指令
- 右侧：「术后效果」：明显改善后的自然真实术后人像
最终效果必须真实、高清、专业、高级，并且前后差异显著，一眼可见整容医美前后变化。`;

const personalCareerIdPrompt = `请基于我上传的人像照片生成一张正式商务档案头像海报。保留人物真实身份特征、五官比例、脸型基础和整体气质，不要改变人物身份。

可以适度优化面部轮廓，使脸部线条更清晰、自然、上镜；平滑皮肤质感，减少瑕疵、暗沉和肤色不均，但不要过度磨皮，保留真实皮肤细节和自然光影。

请根据人物脸型设计一款匹配的商务发型。发型应干净利落、成熟专业、适合正式场合，发丝自然、有层次，不夸张。请为人物搭配正式商务穿搭，例如深色西装外套、白色或浅色衬衫，可搭配领带。整体造型应高级、简洁、专业、可信赖。

画面为正面半身肖像，人物居中，直视镜头，表情自然自信。背景为纯白色素色背景，光线柔和均匀，类似专业证件照、企业头像摄影或大学官网个人档案照。整体风格干净、正式、商务、高清写实摄影质感，方形比例 1:1。

画面下方预留简洁信息栏，并添加现代简洁排版文字：
姓名：[杨幂]
身份/职位：[演员]
专业/部门/机构：[嘉行傳媒]

重要文字规则：
如果用户输入的姓名、身份、职位、专业、部门、机构或其他需要显示在图片上的文字是中文或其他语言，请先将这些内容翻译成自然、准确、正式的英文，再放入图片中。除非用户明确要求保留中文，否则图片中不要显示中文文字。

排版要求：
第一行姓名使用深蓝色粗体大字号英文文字；第二行和第三行使用黑色常规字号英文文字。整体排版参考大学官网个人档案、学术会议人物介绍卡片或专业商务头像海报风格。`;

const mimoV25Prompt = `请生成一张适合小红书发布的「Xiaomi MiMo-V2.5 开源速览」信息图。

设计要求：
- 画面比例：竖版 3:4 或 4:5，适合手机端阅读。
- 风格：干净科技媒体卡片、白底、黑灰正文、蓝色重点链接色、少量高亮。
- 标题：Xiaomi MiMo-V2.5 正式开源。
- 核心信息模块：MIT License、支持商业部署、支持继续训练和微调、100 万 token 上下文窗口。
- 两个模型模块：MiMo-V2.5-Pro、MiMo-V2.5。
- 加入权重、博客、应用场景三个小模块。
- 不要过度装饰，不要乱码，不要虚构链接。`;

const oldPhotoRepairPrompt = `请根据我上传的老照片，生成一张「老照片修复前后对比」海报。

设计要求：
- 左右双栏：左侧保留老照片原始状态，右侧为自然高清修复效果。
- 修复方向：提升清晰度、修复划痕、恢复五官细节、自然上色、改善光线。
- 保留人物身份特征，不要换脸，不要现代化过度，不要塑料皮肤。
- 画面加入简洁中文标注：修复前、AI 修复后、清晰度提升、自然上色、细节还原。
- 风格温暖、有年代感，适合讲故事的小红书内容。`;

const sloppyDoodlePrompt = `请用最笨拙、最潦草、最可悲的方式重绘附件中的图片。使用白色背景，并使其看起来像是用鼠标在画图软件中绘制的。它应该与原图有几分相似，但又不太像，某种程度上似是而非，以一种令人困惑、别扭的方式偏离，并带有那种低劣的像素感，以凸显其荒谬的糟糕程度。其实，算了，随便你，想怎么画就怎么画。`;

export const aiPosts: AiContentPost[] = [
  {
    id: "face-reading-report",
    status: "published",
    category: "AI 玄学报告",
    contentPillar: "互动测试",
    xhsTitle: "gpt image2最强破圈场景玄学分析",
    hook: "最近发现一个 image2 巨上头的玩法，用一张自拍就能生成手相面相分析。",
    body: [
      "最近发现一个 image2 巨上头的玩法👇\n用一张自拍，就能生成手相面相分析",
      "📌怎么做（重点来了）\n1️⃣ 准备一张照片（脸或手都行）\n2️⃣ 打开 AI（我用的是 ChatGPT / 其他也行）\n3️⃣ 输入这个提示词👇（字数限制完整版评论区获取）\n【简版提示词】",
      mysticAnalysisPrompt,
      "4️⃣ 等它生成图就行了",
      "⚠️几个小技巧（很关键）\n✔ 光线干净的照片效果最好\n✔ 正脸 or 手掌摊开最清晰",
      "欢迎评论区分享起来",
    ].join("\n\n"),
    tags: ["性格分析", "个人性格探索"],
    coverImage: "/images/xhs/face-reading-yangmi.png",
    coverAlt: "AI 东方玄学分析报告效果图",
    images: [
      {
        src: "/images/xhs/yangmi-source.jpg",
        alt: "面相分析原始参考图",
        label: "面相原图",
      },
      {
        src: "/images/xhs/face-reading-yangmi.png",
        alt: "AI 面相玄学分析报告效果图",
        label: "面相分析图",
      },
      {
        src: "/images/xhs/palm-source.jpeg",
        alt: "手相分析原始参考图",
        label: "手相原图",
      },
      {
        src: "/images/xhs/palm-reading.png",
        alt: "AI 手相玄学分析报告效果图",
        label: "手相分析图",
      },
    ],
    imageBrief: "手部、面部或手脸组合照片都可以转成东方玄学分析报告图。",
    imagePrompt: mysticAnalysisPrompt,
    audience: "AI 新手、喜欢互动测试和视觉报告的用户",
    nextAction: "补评论区完整版提示词、数据表现和读者投稿案例",
    publishedAt: "2026-04-25",
    sourceUrl:
      "https://www.xiaohongshu.com/discovery/item/69ec8b2e0000000020038f2d",
    publicSummary:
      "上传面部、手部或手脸组合照片，就能生成一张东方玄学分析报告图。",
  },
  {
    id: "past-life-archive",
    status: "ready",
    category: "AI 玄学报告",
    contentPillar: "人格故事",
    xhsTitle: "一张照片生成前世档案",
    hook: "把一张照片做成「前世身份档案」，效果会比普通头像更有故事感。",
    body: [
      "最近试了一个很有故事感的 AI 图片玩法：上传一张人像照片，让 AI 根据气质生成一张古籍档案风的前世身份报告。",
      "画面里会有前世身份、时代背景、人格关键词、命运主线，还有一些像命理档案一样的细节标注。",
      "这种图偏视觉设定和人格故事，像给自己生成一张东方幻想人物卡。",
      "想试的话，尽量选正脸清楚、光线干净的照片，效果会更稳定。",
    ].join("\n\n"),
    tags: ["AI提示词", "前世身份", "AI写真", "玄学报告", "AIGC"],
    imageBrief: "人像照片转古籍档案风身份报告，带前世设定和命运主线。",
    imagePrompt: pastLifePrompt,
    audience: "喜欢人格测试、玄学内容和古风视觉的用户",
    nextAction: "生成 2-3 张封面，选一张信息最清楚的作为首图",
    publicSummary: "上传一张人像图，生成带人物故事感的前世身份档案报告。",
  },
  {
    id: "cat-atlas",
    status: "published",
    category: "AI 图鉴百科",
    contentPillar: "收藏型科普",
    xhsTitle: "图解百科起号提示词",
    hook: "继续免费分享一个万粉博主起号 prompt：图解百科。",
    body: [
      "继续给大家免费分享一个万粉博主起号的 prompt：“图解百科”。学会你也能快速做出这个图啦！",
      "这里免费分享给大家～更多提示词去我的 ai 学习资源整理网站 https://bhbtc.xyz/ 免费获取！",
      "提示词：",
      catAtlasPrompt,
    ].join("\n\n"),
    tags: ["ai关键词", "AI工具", "大模型", "image2太牛了", "gpt", "ai"],
    coverImage: "/images/xhs/golden-shaded-cat.png",
    coverAlt: "AI 金渐层图解百科效果图",
    images: [
      {
        src: "/images/xhs/golden-shaded-cat.png",
        alt: "AI 金渐层图解百科效果图",
        label: "金渐层图解百科",
      },
    ],
    imageBrief: "复古博物馆风猫咪图解百科，画面信息密集但容易收藏。",
    imagePrompt: catAtlasPrompt,
    audience: "养宠用户、猫咪爱好者和收藏型科普读者",
    nextAction: "后续可继续补猫咪总览版成图，或把金渐层拆成单品种图解系列",
    publishedAt: "2026-04-27",
    sourceUrl:
      "https://www.xiaohongshu.com/discovery/item/69ef5d87000000002202b96c",
    publicSummary: "复制图解百科提示词，就能生成复古博物馆风猫咪百科海报。",
  },
  {
    id: "garlic-life-prompt",
    status: "published",
    category: "AI 科普信息图",
    contentPillar: "生活科普",
    xhsTitle: "万粉博主起号prompt",
    hook: "复刻小红书生活科普配图，用 image2 做食材生命周期信息图。",
    body: [
      "最近看小红书上有博主-懂吃研究所 30 条推文涨粉 1.3w，复刻一下他的配图 prompt。学会你也能快速做出这个图啦！",
      "这里免费分享给大家～更多提示词去我的 ai 学习资源整理网站 https://bhbtc.xyz/ 免费获取！",
      "参考出图提示词：",
      garlicLifePrompt,
    ].join("\n\n"),
    tags: ["image2太牛了", "gpt", "AI工具", "AI生成", "ai"],
    coverImage: "/images/xhs/ginger-life.png",
    coverAlt: "AI 生姜的一生科普信息图",
    images: [
      {
        src: "/images/xhs/ginger-life.png",
        alt: "AI 生姜的一生科普信息图",
        label: "生姜的一生图",
      },
    ],
    imageBrief: "同一个食材的生命周期变化，一眼能看懂的生活科普图。",
    imagePrompt: garlicLifePrompt,
    audience: "想用 AI 做小红书起号、生活科普和收藏型内容的用户",
    nextAction: "核对是否要把图片文件名或正文提示词统一成同一种食材",
    publishedAt: "2026-04-27",
    sourceUrl:
      "https://www.xiaohongshu.com/discovery/item/69ef5cd7000000001a037fe8",
    publicSummary:
      "用同一个食材的连续切片变化，生成一张清晰的生命周期科普信息图。",
  },
  {
    id: "medical-beauty-before-after",
    status: "draft",
    category: "AI 图像改造",
    contentPillar: "效果对比",
    xhsTitle: "AI医美对比提示词",
    hook: "AI 医美前后对比图想要明显，提示词不能只写“变好看”。",
    body: [
      "我试了一版 AI 医美模拟图，发现如果只写“变精致、变漂亮”，出来很容易只是轻微磨皮。",
      "真正有效的是把变化拆细：鼻梁、鼻头、脸部轮廓、下颌线、眼周、中面部、皮肤质感、发丝整洁度，每一块都写清楚。",
      "这样生成出来的前后对比会更像一张完整的视觉分析图，普通修图拼图的感觉会少很多。",
      "注意：这个只做 AI 视觉模拟，不提供医美建议，也不代表真实案例，别拿它替代专业判断。",
    ].join("\n\n"),
    tags: ["AI修图", "AI提示词", "医美模拟", "前后对比", "AIGC"],
    imageBrief: "AI 视觉模拟前后对比图，包含术前分析和术后效果。",
    imagePrompt: medicalBeautyBeforeAfterPrompt,
    audience: "AI 修图用户、视觉设计用户和内容创作者",
    nextAction: "补免责声明，生成时避免真实机构背书感",
    publicSummary:
      "把人像做成 AI 视觉模拟前后对比图，重点是具体写清每个变化部位。",
  },
  {
    id: "personal-career-id",
    status: "published",
    category: "AI 证件照头像",
    contentPillar: "身份设定",
    xhsTitle: "商务证件照头像提示词",
    hook: "上传一张清晰正脸照，就能生成正式商务头像海报。",
    body: [
      "这个很适合用来做正式头像、个人介绍图、简历封面或者职业身份海报。",
      "成片会更接近大学官网、企业介绍页、学术会议人物卡那种正式档案风。",
      "提示词里我重点写了三件事：保留本人真实特征、商务发型和穿搭、底部信息栏用英文排版。",
      "如果要替换成自己的版本，只需要把姓名、身份/职位、机构信息改掉，再上传一张清晰正脸照就行。",
    ].join("\n\n"),
    tags: ["AI证件照", "商务头像", "AI写真", "AI提示词", "职业头像"],
    coverImage: "/images/xhs/personal-career-id.png",
    coverAlt: "AI 个人职业身份档案卡效果图",
    images: [
      {
        src: "/images/xhs/personal-career-id.png",
        alt: "AI 个人职业身份档案卡效果图",
        label: "职业档案卡",
      },
    ],
    imageBrief: "人像照片转正式商务头像海报，适合做职场人设和企业档案图。",
    imagePrompt: personalCareerIdPrompt,
    audience: "AI 人像用户、职场头像用户和个人品牌内容创作者",
    nextAction: "补小红书原文链接和发布数据表现",
    publishedAt: "2026-05-02",
    publicSummary: "把人像照片变成正式商务头像海报，适合做 AI 证件照头像系列。",
  },
  {
    id: "mimo-v25-open-source",
    status: "draft",
    category: "AI 工具资讯",
    contentPillar: "模型资讯",
    xhsTitle: "MiMo-V2.5开源速览",
    hook: "小米 MiMo-V2.5 正式开源了，做 AI Agent 的朋友可以关注一下。",
    body: [
      "我看了一下这次比较值得关注的点：MIT License、支持商业部署、支持继续训练和微调，还有 100 万 token 上下文窗口。",
      "对普通用户来说，最直接的价值是长上下文和复杂任务处理能力；对开发者来说，可以重点看它在 Agent、代码任务和长文档任务里的表现。",
      "目前可以先把它当成一个值得测试的国产开源模型方向，尤其是经常做 AI Agent、自动化工作流、代码辅助的人。",
      "后面我会继续测它在实际项目里的表现，先把这张速览图整理出来。",
    ].join("\n\n"),
    tags: ["MiMo", "开源模型", "AI工具", "AIAgent", "小米"],
    coverImage: "/images/xhs/mimo-v25-open-source.png",
    coverAlt: "Xiaomi MiMo-V2.5 开源信息截图",
    images: [
      {
        src: "/images/xhs/mimo-v25-open-source.png",
        alt: "Xiaomi MiMo-V2.5 开源信息截图",
        label: "开源信息",
      },
    ],
    imageBrief: "MiMo-V2.5 开源速览，涵盖长上下文、Agent 和代码任务。",
    imagePrompt: mimoV25Prompt,
    audience: "AI Agent 用户、开源模型关注者、开发者",
    nextAction: "补官方链接、权重链接和个人测试结论",
    publicSummary:
      "MiMo-V2.5 开源速览，适合快速了解长上下文、Agent 和代码任务相关信息。",
  },
  {
    id: "sloppy-doodle-redraw",
    status: "ready",
    category: "AI 图像改造",
    contentPillar: "反差整活",
    xhsTitle: "GPT Image2抽象画提示词",
    hook: "很火的 GPT Image 2 抽象画提示词，真的很抽象，拿走不谢。",
    body: [
      "英文版：",
      "“Redraw the attached image in the most clumsy, scribbly, and utterly pathetic way possible. Use a white background, and make it look like it was drawn in MS Paint with a mouse. It should be vaguely similar but also not really, kind of matching but also off in a confusing, awkward way, with that low-quality pixel-by-pixel feel that really emphasizes how ridiculously bad it is. Actually, you know what, whatever, just draw it however you want.”",
      "中文版：",
      "“请用最笨拙、最潦草、最可悲的方式重绘附件中的图片。使用白色背景，并使其看起来像是用鼠标在画图软件中绘制的。它应该与原图有几分相似，但又不太像，某种程度上似是而非，以一种令人困惑、别扭的方式偏离，并带有那种低劣的像素感，以凸显其荒谬的糟糕程度。其实，算了，随便你，想怎么画就怎么画。”",
    ].join("\n\n"),
    tags: ["GPTImage2", "AI绘画", "AI提示词", "抽象画", "整活"],
    coverImage: "/images/xhs/sloppy-doodle.png",
    coverAlt: "AI 鼠标乱画风重绘效果图",
    images: [
      {
        src: "/images/xhs/sloppy-doodle.png",
        alt: "AI 鼠标乱画风重绘效果图",
        label: "简笔画效果",
      },
    ],
    imageBrief: "把参考图故意重绘成鼠标乱画风，做出反差感效果。",
    imagePrompt: sloppyDoodlePrompt,
    audience: "AI 绘画用户、整活内容读者和小红书互动玩法创作者",
    nextAction: "待发布；可补第二张对照图或评论区互动引导",
    publicSummary:
      "很火的 GPT Image 2 抽象画提示词，让 AI 故意画出鼠标乱画感。",
  },
  {
    id: "mimo-orbit-creator-plan",
    status: "published",
    category: "AI 工具教程",
    contentPillar: "工具申请",
    xhsTitle: "小米MiMo申请教程",
    hook: "小米 MiMo 百亿 token 申请通过啦，推荐大家也去试一下。",
    body: [
      "我这边申请通过了，推荐大家也去试一下。申请通过后可以使用 MiMo V2.5 系列模型，包括旗舰推理模型、多模态模型和语音合成模型。",
      "申请方式很直接：准备一个邮箱，进入 MiMo API 开放平台，填写常用 AI 开发/Agent 工具、常用底层模型系列，以及你用 Agent 或 AI 驱动构建的具体成果。",
      "申请描述建议认真写，重点写清楚项目解决的核心痛点、核心逻辑流、是否包含长链推理或多 Agent 协作，以及实际成果。",
      "如果你平时会用 AI 写代码、做 Agent、搭工作流，或者有自己的 AI 项目，可以把真实使用场景写清楚，成功率会更高。",
    ].join("\n\n"),
    tags: ["MiMo", "小米", "AI工具", "AIAgent", "Token", "AI教程"],
    coverImage: "/images/xhs/mimo-orbit-email.png",
    coverAlt: "Xiaomi MiMo Orbit 创作者激励计划入选邮件",
    images: [
      {
        src: "/images/xhs/mimo-orbit-email.png",
        alt: "Xiaomi MiMo Orbit 创作者激励计划入选邮件",
        label: "入选邮件",
      },
      {
        src: "/images/xhs/mimo-orbit-application.png",
        alt: "Xiaomi MiMo Orbit 创作者激励计划申请页",
        label: "申请页",
      },
    ],
    imageBrief: "MiMo Orbit 入选截图和申请页截图，方便对照申请流程。",
    imagePrompt: mimoV25Prompt,
    audience: "关注 AI Agent、开源模型、模型 API 和 token 额度的用户",
    nextAction: "补申请填写模板和开放平台链接，方便读者照着申请",
    publishedAt: "2026-04-28",
    sourceUrl:
      "https://www.xiaohongshu.com/discovery/item/69f14eb1000000003802310c",
    publicSummary:
      "MiMo 百亿 token 创作者激励计划申请流程和填写重点，可以照着准备材料。",
  },
  {
    id: "old-photo-repair",
    status: "idea",
    category: "AI 图像修复",
    contentPillar: "故事感",
    xhsTitle: "AI老照片修复提示词",
    hook: "老照片修复最打动人的地方，是把记忆重新变清楚。",
    body: [
      "最近越来越喜欢这种 AI 修复老照片的玩法。它会把一张模糊、褪色、有划痕的照片重新变清楚，同时保留原来的年代感。",
      "提示词里最重要的是“自然修复”：保留人物原本的五官和年代感，不要换脸，也不要修成完全现代的照片。",
      "适合做前后对比：左边放原图，右边放修复后，一眼就能看到清晰度、划痕、颜色和光线的变化。",
      "如果是家人的老照片，建议先征得同意再公开发布；自己私下修复收藏也很有意义。",
    ].join("\n\n"),
    tags: ["AI修复", "老照片", "AI提示词", "照片修复", "AIGC"],
    imageBrief: "老照片修复前后对比，展示清晰度、划痕、颜色和光线变化。",
    imagePrompt: oldPhotoRepairPrompt,
    audience: "家庭照片修复用户、怀旧内容读者和 AI 新手",
    nextAction: "准备一张可公开使用的老照片，补授权说明",
    publicSummary:
      "把模糊、褪色、有划痕的老照片自然修复，保留原本人物和年代感。",
  },
];

export function countXhsChars(text: string) {
  return Array.from(text).length;
}

export function getXhsTitle(post: AiContentPost) {
  return post.xhsTitle;
}

export function getXhsTags(post: AiContentPost) {
  return post.tags.map(tag => `#${tag}`).join(" ");
}

export function getXhsBody(post: AiContentPost) {
  return `${post.hook}\n\n${post.body}\n\n${getXhsTags(post)}`;
}

export function getXhsLengthStatus(post: AiContentPost) {
  const title = getXhsTitle(post);
  const body = getXhsBody(post);

  return {
    titleLength: countXhsChars(title),
    bodyLength: countXhsChars(body),
    titleOk: countXhsChars(title) <= xhsPublishLimits.title,
    bodyOk: countXhsChars(body) <= xhsPublishLimits.body,
  };
}

export function getPostImages(post: AiContentPost) {
  if (post.images?.length) {
    return post.images;
  }

  if (post.coverImage) {
    return [
      {
        src: post.coverImage,
        alt: post.coverAlt ?? post.xhsTitle,
        label: "封面图",
      },
    ];
  }

  return [];
}

export function getFullPublishPack(post: AiContentPost) {
  const imageLines = getPostImages(post).map(
    (image, index) => `${index + 1}. ${image.label ?? image.alt}: ${image.src}`
  );

  return [
    `标题：${getXhsTitle(post)}`,
    "",
    "正文：",
    getXhsBody(post),
    ...(imageLines.length ? ["", "配图：", ...imageLines] : []),
    "",
    "图片提示词：",
    post.imagePrompt,
  ].join("\n");
}
