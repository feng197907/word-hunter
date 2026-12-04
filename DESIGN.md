# word-hunter 设计系统

> 本文档是**唯一设计真相来源**，供 AI 编程代理直接消费。
> 它取代 `word-hunter-UI规格.md` 的 §二（字号）、§六（圆角阴影）、§七（颜色）——那三节的数值已过期（品牌色当时写的是紫色 `#4F46E5`，实际已是军橙 `#E8630A`；字号阶梯落地后又退化成 31 种）。
> 其余章节（版式、点击区、层级、图鉴卡）仍然有效，本文档继承其结论不再复述。

| 项 | 值 |
|---|---|
| 设计基准 | 390 × 844 逻辑像素（iPhone 竖屏） |
| 构建方式 | DOM + CSS，无框架；`scripts/build.js` 打包成单文件 |
| 令牌位置 | `css/style.css` 第 1556 行 `:root`（v2 设计规格层） |
| 强制手段 | `scripts/lint-design.js`（见 §9.4） |

---

## 1. Visual Theme & Atmosphere

**明亮战术风 · 童趣纸上作业**。这不是"可爱卡通"路线，是"儿童把作战地图摊在作业本上"的混合体：方格纸底给秩序感，军橙给行动感，大圆角白卡给安全感和可点击感。

三个必须同时成立的特征：

| 特征 | 具体表现 | 为什么不能丢 |
|---|---|---|
| **纸张质感** | 34px 细网格 + 米灰绿底 `#F2F5EE`，不是纯白 | 纯白屏在孩子长时间注视下偏刺眼；网格提供"这是本子"的心理暗示 |
| **军令色只做指挥** | 军橙 `#E8630A` 只出现在"现在该点这里" | 一旦橙铺成面积色（如整块橙底卡），它就从"指令"退化成"装饰"，指令感消失 |
| **圆角即可点** | 可交互元素一律 ≥ 14px 圆角；纯展示区块可用直角 | 孩子对"能不能点"的判断主要来自形状，不来自光标 |

**光影**：单层软阴影 + 内高光（`inset 0 1px 0 #fff`），模拟纸张微微翘起。禁止多层堆叠阴影、发光、毛玻璃。

**质感的唯一例外**：战斗场景是唯一的"绘本插画区"，允许使用渐变与手绘描边（`battle-art.js` 的 SVG 精灵）。这是刻意的"换场景"信号，但**除场景与精灵外，战斗界面的按钮、卡片、文字必须回到本套令牌**。

---

## 2. Color Palette & Roles

### 2.1 中性（占屏面积 70% 以上）

| 角色 | 值 | CSS 变量 | 用途 |
|---|---|---|---|
| 页面底 | `#F2F5EE` | `--bg` | body 背景（含网格） |
| 卡面 | `#FFFFFF` | `--surface` | 卡片、弹窗、按钮常态 |
| 卡面次级 | `#F0F4ED` | `--surface-2` | 内嵌分组、输入框底 |
| 卡面三级 | `#E3EADF` | `--surface-3` | hover、选中底、血条槽 |
| 分割线 | `#D8E1D4` | `--line` | 所有 1px 边框 |
| 主文字 | `#1E2A20` | `--ink` | 标题、词面 |
| 次文字 | `#4C5A4E` | `--ink-2` | 说明、副文案 |
| 弱文字 | `#5A665C` | `--ink-3` | 页脚、时间戳、占位 |

对比度：`--ink` 对 `--surface` 为 13.4:1，`--ink-3` 对 `--surface` 为 5.6:1，均达 WCAG AA。

### 2.2 语义色族（每族三档，`*-soft` 是浅底、`*-deep` 是深字）

| 语义 | 主 | 深 | 浅 | 唯一允许的用途 | **禁止** |
|---|---|---|---|---|---|
| **brand 军橙** | `#E8630A` | `#B94C05` | `#FFF0E3` | 主行动按钮、当前选中、当前关卡 | 大色块背景、正文文字 |
| **mint 绿** | `#0E7A42` | `#0A5C30` | `#E3F6EA` | 答对、通过、已获得、连续天数 | 装饰、导航 |
| **coral 红** | `#C2352B` | `#9E2820` | `#FDE9E6` | 答错、欠账、危险操作 | 强调、促销 |
| **cyan 蓝** | `#0C6492` | `#08496E` | `#E3F3FB` | 信息、阅读、听觉类操作 | 主行动 |
| **gold 金** | `#8A5A00` | `#6B4500` | `#FFF5DA` | 星星、奖励、价格（**只用于钱**） | 普通按钮、选中态 |
| **pink 粉** | `#C13F7D` | `#9A2E60` | `#FCE9F1` | 仅换装/皮肤模块 | 全局任何其他位置 |
| **hud 橄榄** | `#547300` | — | `rgba(94,130,0,.12)` | 网格线、装饰描边、连击光效 | 文字主体、按钮底 |

### 2.3 面积配比规则（解决"看起来花"的唯一有效规则）

一屏之内：

- **brand 实底面积 ≤ 3%**，且**只能有一处**。两个橙色实底按钮同屏 = 没有主按钮。
- **所有语义色合计 ≤ 15%**。超出说明在用颜色装饰而非传达状态。
- **pink 只能出现在换装小屋**；出现在主界面即违规。
- **禁止用色相区分"并列但同类"的元素**（反例：顶部四个数字分别是黄/红/绿/蓝，它们本来没有语义差异，上色纯粹是装饰）。

### 2.4 阴影色

统一 `rgba(30,42,32,α)`（深墨绿，不用纯黑）。理由：纯黑阴影在米绿底上会显脏。

---

## 3. Typography Rules

### 3.1 字体族

```css
--font: "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI",
        "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
--font-num: "Segoe UI", ui-rounded, "SF Pro Rounded", var(--font);
```

- 数字一律 `font-variant-numeric: tabular-nums`，避免星星数变化时跳动。
- 中文不额外加载 web font（首屏体积与离线可用性优先）。
- **不用 `ui-rounded` 单独打头**：Windows 无此关键字时会回落到衬线体，题面单词会变成 Times 字形。

### 3.2 字号阶梯（7 档，阶梯外一律不允许）

| Token | 值 | 行高 | 字重 | 用途 | 吸收的旧值 |
|---|---|---|---|---|---|
| `--fs-13` | 13px | 1.4 | 600 | 标签、单位、元信息、页脚 | 9 / 10 / 11 / 11.5 / 12 / 13 |
| `--fs-15` | 15px | 1.45 | 600 | 正文、说明、选项、提示 | 14 / 15 |
| `--fs-17` | 17px | 1.35 | 700 | 按钮主文案、列表项名、折叠条标题 | 16 / 17 / 18 |
| `--fs-20` | 20px | 1.25 | 800 | 区块标题、卡片标题 | 19 / 20 / 21 / 22 |
| `--fs-26` | 26px | 1.2 | 800 | 页面标题、结算标题 | 24 / 26 / 30 |
| `--fs-34` | 34px | 1.1 | 800 | 大数值（星星/连击）、题面小屏 | 34 / 40 |
| `--fs-display` | `clamp(38px, 11vw, 56px)` | 1.05 | 800 | 题面单词（`#zhWord`）、结算 emoji 旁大字 | 44 / 52 / 58 / 62 / 68 / 70 / 74 |

**硬规则**：正文（连续 ≥ 2 行的文字）不得低于 15px；短标签不得低于 13px；任何可见文字不得低于 13px。

### 3.3 字重纪律

只用 **600 / 700 / 800** 三档（中文屏显在 500 以下发虚）。

- 600 = 正文与说明
- 700 = 按钮、列表项、强调行
- 800 = 标题、数值、题面

禁止 400 / 900。禁止用 `font-weight: 600` 去模拟"标题"，标题必须靠 `--fs-20`/`--fs-26` 建立层级。

---

## 4. Component Stylings

### 4.1 按钮

```css
/* Primary —— 一屏只允许一处 */
.btn-primary {
  min-height: 48px; padding: 0 var(--sp-5);
  background: var(--brand); color: #fff;
  border: 1px solid var(--brand-deep); border-radius: var(--r-md);
  box-shadow: 0 3px 0 var(--brand-deep);      /* 实心"压下去"的立体感，不用模糊阴影 */
  font: 700 var(--fs-17) var(--font);
}
.btn-primary:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--brand-deep); }
.btn-primary:disabled { background: var(--surface-3); color: var(--ink-3); box-shadow: none; border-color: var(--line); }

/* Secondary —— 工具条、次级操作 */
.btn-secondary {
  min-height: var(--tap); padding: 0 var(--sp-4);
  background: var(--surface); color: var(--ink);
  border: 1px solid var(--line); border-radius: var(--r-md);
  font: 600 var(--fs-15) var(--font);
}
.btn-secondary:hover { background: var(--surface-2); border-color: var(--ink-3); }

/* Ghost —— 折叠条、纯文字入口 */
.btn-ghost { background: none; border: 0; color: var(--ink-2); font: 600 var(--fs-15) var(--font); }

/* Danger —— 只用于重置/删除，必须在弹窗内且有二次确认 */
.btn-danger { background: var(--coral); color: #fff; border-color: var(--coral-deep); }
```

**禁止**：线性渐变按钮（`linear-gradient(180deg, #7B79E8, ...)` 这类残留必须清除）。主按钮只允许纯色实底。

### 4.2 卡片

```css
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);        /* 20px */
  box-shadow: var(--sh-2), inset 0 1px 0 #fff;
  padding: var(--sp-4);              /* 16px，不是 24px */
}
```

卡片内边距规则：**16px**。例外只有主答题卡（`--sp-5` = 24px），因为它是内容主体。

### 4.3 输入框 / 下拉

```css
input, select, textarea {
  min-height: var(--tap);            /* 44px，触屏下限 */
  padding: 0 var(--sp-3);
  background: var(--surface);
  border: 1px solid var(--line); border-radius: var(--r-sm);
  font: 600 var(--fs-15) var(--font); color: var(--ink);
}
input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-soft); }
input::placeholder { color: var(--ink-3); }
```

### 4.4 胶囊 / 徽章

```css
.pill {
  height: 36px; padding: 0 var(--sp-3);
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  font: 700 var(--fs-13) var(--font-num);
}
```

同一行内的胶囊**尺寸必须完全一致**（当前"连击"比其他三个略高 1px，会显歪）。

### 4.5 折叠条（首页四个分区的唯一入口形态）

```css
.fold-head {
  display: flex; align-items: center; gap: var(--sp-2);
  width: 100%; min-height: 56px; padding: var(--sp-3) var(--sp-4);
  background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-md);
  font: 700 var(--fs-17) var(--font); text-align: left;
}
```

结构固定为**四段**：图标（SVG）· 标题 · 右侧状态小字（`--fs-13`, `--ink-2`）· 展开箭头。不得增删段位。

### 4.6 弹窗

```css
.modal-box {
  max-width: 620px; padding: var(--sp-5);
  background: var(--surface); border-radius: var(--r-lg);
  box-shadow: var(--sh-3);
  animation: modal-in .26s var(--ease-out);
}
.modal-mask { background: rgba(20,28,22,.62); backdrop-filter: none; }
```

**禁止弹窗顶部彩色渐变条**（现有 `.modal-box` 的 `linear-gradient(90deg, brand, cyan, gold)` 必须删掉）——三条色相并列，是最典型的"花"。

---

## 5. Layout Principles

| 项 | 值 | 说明 |
|---|---|---|
| 间距基数 | 4px | `--sp-1..6` = 4 / 8 / 12 / 16 / 24 / 32 |
| 页面外边距 | 手机 16px、平板 24px | body padding |
| 内容上限 | 820px | `.app { max-width: 820px }` |
| 分区间距 | 24px（`--sp-5`） | 折叠条之间、卡片与折叠条之间 |
| 卡内分组 | 12px（`--sp-3`） | 同一卡片内的逻辑分组 |
| 卡片内边距 | 16px（`--sp-4`） | 主答题卡例外 24px |
| 网格 | 单列流式；iPad 竖 ≥768 才允许双列 | 不引入 12 栅格（用不上，徒增复杂度） |

**留白哲学**：这个产品的留白不是"高级感"，是**降低一次要做的事的数量**。首屏每多一个可点元素，孩子判断"该干什么"的成本就多一分。留白的正确用法是把"不是现在这个动作"的东西收进折叠或二级页，而不是在元素之间硬塞空隙。

**首屏预算**：≤ 1.5 屏（844px 视口 ≈ 1270px 内容高）。

---

## 6. Depth & Elevation

### 6.1 阴影三档（复用，禁止新写）

```css
--sh-1: 0 1px 2px rgba(30,42,32,.05);                        /* 静态卡、胶囊 */
--sh-2: 0 8px 24px rgba(30,42,32,.08);                        /* 主答题卡、浮层 */
--sh-3: 0 24px 64px rgba(30,42,32,.22);                       /* 弹窗、全屏层 */
```

按钮不用这三档，用**实心下沿**（`box-shadow: 0 3px 0 var(--brand-deep)`）——它表达"可按下去"，模糊阴影表达不了。

### 6.2 表面层级

| 层 | 背景 | 典型元素 |
|---|---|---|
| 0 页面 | `--bg` + 网格 | body |
| 1 卡面 | `--surface` + `--sh-1` | 折叠条、奖励卡 |
| 2 主卡 | `--surface` + `--sh-2` | 答题卡、图鉴容器 |
| 3 浮层 | `--surface` + `--sh-3` | 弹窗、结算、换装小屋 |
| 4 强制 | 遮罩 `rgba(20,28,22,.62)` | 登录闸门、横屏提示 |

### 6.3 z-index 阶梯

```
0    内容          （不设 z-index）
10   HUD / 顶部栏
100  toast / 飘字
200  弹窗 / 抽屉
320  强制遮罩
```

禁止出现 999 / 9999。

---

## 7. Do's and Don'ts

### Do

1. **先查令牌再加值**：写任何尺寸前，先在 `:root` 里找有没有对应档位；没有就提案新增，不就地写死。
2. **一屏一处主行动**：用"去掉其他所有橙色实底"的方式反推出主按钮，而不是给当前按钮加橙色。
3. **颜色承载语义**：每个色相先回答"它表示什么状态"，回答不出来就不该出现。
4. **功能图标用 SVG**：内联 `<svg>` 或 `sprites.js`，尺寸 20/24/32 三档，`stroke-width` 统一 1.75。
5. **先折叠再删减**：信息太多时优先收进折叠区（已有 `.fold-head` 模式），保留可发现性。
6. **动效只做位移与缩放**，时长 180–260ms，缓动 `cubic-bezier(.2,.9,.3,1)`。
7. **中文标点用全角**，中英文之间不加空格（现有文案已如此，与新文案保持一致）。
8. **每改一处，跑 `node scripts/lint-design.js`**。

### Don't

1. **禁止在覆盖层里写死色值**。所有新增规则必须引用 `var(--*)`。当前 219 个 hex 值里，约 180 个是绕过令牌的。
2. **禁止 `!important` 解决优先级**。它一出现，说明选择器结构错了，要改结构而不是加压。
3. **禁止用 emoji 做功能图标**。🦊⭐🎯 这类"内容图像"可留；⚔️📖↩️⏭️ 这类"操作图标"全部换 SVG——emoji 字形由系统字体决定，Windows 安卓 iOS 三端不一样，同屏还会出现彩色与单色混排。
4. **禁止彩色渐变条 / 渐变按钮**。唯一例外：战斗场景插画与 logo 图标。
5. **禁止用色相区分同类并列元素**（四个 HUD 数字各上一色是反例）。
6. **禁止新增字号**。要"更大一点"就用阶梯的下一档，不要写 23px。
7. **禁止新增圆角值**。20 种圆角是当前视觉显散的主因之一。
8. **禁止在同一屏出现两个实底主按钮**。

---

## 8. Responsive Behavior

### 8.1 断点

| 断点 | 内容列宽 | 变化 |
|---|---|---|
| ≤ 374 | 343px | 模式栏 4+3 两行；字号不变 |
| 375–429 | 343–398px | **基准**（390 视为设计基准） |
| 430–767 | 398–720px | 卡片留白放大，主答题卡设 `max-height` 防空洞 |
| 768–1023（iPad 竖） | 720px | 允许双列：答题卡 + 侧栏；图鉴锁 6 列 |
| ≥ 1024 | 820px（上限） | 居中，两侧留白；**不拉满宽度** |

### 8.2 触摸目标

最小 **44 × 44**（`--tap`）。视觉小于 44 的图标按钮，必须用 `::after` 把命中区扩到 44，且与相邻元素间距 ≥ 8px。

### 8.3 字号缩放

不随视口缩放字号（`-webkit-text-size-adjust: 100%` 已设），只让 `--fs-display` 用 `clamp()` 弹性。理由：字号随屏宽变化会破坏"同一档位视觉一致"的判断。

### 8.4 安全区

顶部 `env(safe-area-inset-top)`，底部 `env(safe-area-inset-bottom) + 24px`。

---

## 9. Agent Prompt Guide

### 9.1 快速参考（复制给 AI 的上下文摘要）

```
项目：儿童背单词游戏 word-hunter
风格：明亮战术风 + 童趣纸张。米灰绿底#F2F5EE + 34px网格，军橙#E8630A做唯一主行动色
字号：13/15/17/20/26/34 + clamp(38,11vw,56) 共7档，禁止新增
间距：4/8/12/16/24/32 共6档
圆角：10/14/20/999 共4档
阴影：--sh-1/2/3 三档；按钮用实心下沿不用模糊阴影
颜色语义：brand=主行动 mint=对/成 coral=错/危 cyan=信息 gold=星星钱 pink=仅换装
一屏只允许一处橙色实底；语义色总面积≤15%
图标：功能图标必须内联SVG；emoji只用于精灵与奖励物
禁止：写死色值、!important、渐变按钮/渐变条、新增字号或圆角、emoji当操作图标
```

### 9.2 组件生成 Prompt 示例

**改一个卡片**
> 按 DESIGN.md §4.2 重写 `.reward-card`：圆角 `var(--r-lg)`、内边距 `var(--sp-4)`、`--sh-1`、边框 `1px solid var(--line)`。内部标题用 `--fs-17`/700，价格用 `--fs-13`/`--font-num` 且颜色 `var(--gold)`。不要新增任何字号或色值。

**删掉一处"花"**
> 首页顶部四个 `.pill` 现在分别是金/粉/绿/蓝底。按 §2.3「禁止用色相区分同类并列元素」，改为统一 `--surface` 底 + `--line` 边框，仅保留图标本身的原色。数字用 `--fs-20`/800/`--ink`。

**把一个 emoji 换图标**
> 把 `#skipBtn` 的 ⏭️ 换成 24×24 内联 SVG（两个三角 + 竖线），`stroke="currentColor"` `stroke-width="1.75"` `stroke-linecap="round"`。按钮高度保持 `var(--tap)`。

**新增一个状态色**
> 需要表达"待复习"。先检查 §2.2 是否已有语义覆盖（cyan = 信息/计划类，符合）。直接复用 `--cyan`，不要新增色相。

### 9.3 迭代建议

1. 一次只改一类（只改字号，或只改圆角），改完立刻跑 lint——混着改无法归因。
2. 改前先 `grep` 该属性的全部出现处，估一下波及面；超过 20 处就拆成两批。
3. 改覆盖层时**优先删除而不是追加**。这个文件已经有 8 层覆盖，第 9 层只会让下一次更难。
4. 每删掉一层覆盖，把等价规则合并回主规则区，而不是"留一个更短的覆盖"。
5. 视觉验收看截图，不看代码：同一元素在 390 与 1280 下各截一张。
6. 遇到"必须写 `!important` 才生效"，停下，先查为什么被盖——通常是选择器权重设计错了。
7. 文案里的数字（60 星/天、12 词）改动时要同步家长页说明，两边对不上比写错更糟。
8. 不要顺手"优化"未在需求内的组件。这个项目的每一次视觉退化都来自"顺便"。

### 9.4 执行机制（关键：光有文档守不住）

`scripts/lint-design.js` 在构建时扫描 `css/style.css`，违规即非 0 退出：

| 检查项 | 规则 |
|---|---|
| 写死色值 | `#hex` / `rgb()` 只允许出现在 `:root` 块内 |
| 写死字号 | `font-size: <n>px` 只允许出现在 `:root` 块内 |
| 写死圆角 | `border-radius: <n>px` 只允许出现在 `:root` 块内 |
| `!important` | 除 `[hidden]` 兜底一条外，一律禁止 |
| 新增圆角值 | 只允许 10 / 14 / 20 / 999 |
| 新增字号值 | 只允许 13 / 15 / 17 / 20 / 26 / 34 |

```bash
node scripts/lint-design.js          # 报告违规数
node scripts/lint-design.js --fix    # 打印可自动替换的建议（不直接改文件）
```

**存量豁免**：首次接入时用 `--baseline` 记录当前违规数（约 549 处），之后只允许下降，不允许上升。这样不必一次清完，但**新增代码一律不许违规**。
