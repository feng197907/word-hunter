# 单词猎手 Word Hunter

给孩子边玩边学英语的单词/句子拼写游戏。单文件可直接发到微信打开，也可以用源码结构继续开发。

## 项目结构

```
word-hunter/
├── index.html              # 开发入口（引用拆分后的 CSS/JS）
├── css/style.css           # 全部样式
├── js/
│   ├── polyfills.js        # 老版微信 WebView 兼容补丁 + Babel 辅助函数
│   ├── data.js             # 教材词库、句型库、默认配置
│   ├── store.js            # localStorage、积分规则、家长密码、词句解析
│   ├── game.js             # 游戏状态、出题、渲染、计分
│   ├── ui.js               # 弹窗、家长管理、事件绑定
│   └── app.js              # 启动入口
├── scripts/
│   ├── build.js            # 打包成单文件 HTML
│   └── serve.js            # 零依赖本地静态服务器
├── dist/word-hunter.html   # 构建产物：可直接分享的单文件
└── README.md
```

工作区根目录的 `word-hunter.html` 也是构建产物，方便沿用原来的分享路径。

## 本地运行

```bash
cd word-hunter
npm run dev
```

浏览器打开 `http://localhost:8080`。

## 打包单文件

```bash
npm run build
```

会生成：

- `word-hunter/dist/word-hunter.html`
- 同时覆盖工作区根目录的 `word-hunter.html`

打包后仍是零依赖、无 CDN 的单文件。

## 微信打开注意事项

微信会缓存收到的文件副本。重新发送新版 `dist/word-hunter.html`，并从**新消息**里打开，不要点旧记录。

脚本已降级为 ES5 并补齐老 WebView 缺失的内置方法，可在微信内置浏览器运行。

## 数据来源与存储

- 教材：北师大三起 4–6 年级，六册，共 412 词 / 129 句。
- 存档全部在浏览器 `localStorage`：
  - `wordHunter_v1`：星星、连击、图鉴、兑换记录、模式、教材
  - `wordHunter_caught_v1`：按册隔离的图鉴熟练度
  - `wordHunter_words_v1_<册次>` / `wordHunter_sentences_v1_<册次>`：自定义词句库
  - `wordHunter_score_v1`：家长设置的积分规则
  - `wordHunter_rewards_v1`：家长设置的奖品
  - `wordHunter_parent_v1`：家长密码摘要（不存明文）

## 家长管理

右上角「🔒 家长管理」首次进入设置 4–8 位数字密码；之后输入密码解锁。可配置：

- 积分规则：基础星星、新精灵奖励、提示扣星、答错扣星、连击加成开关
- 奖品：图标、名称、所需星数
- 修改家长密码

关闭弹窗、点遮罩、点「锁定并退出」或刷新页面都会自动上锁。这是纯前端保护，能防孩子误改，不能防专业篡改浏览器存储。

> 忘记密码没有后门，清除该站点的浏览器数据会连游戏进度一起清掉。

## 扩展方向

- 新增教材版本：在 `js/data.js` 的 `TEXTBOOKS` 里按 `4上` 结构追加即可。
- 新增题型：在 `js/game.js` 的 `currentTask()` / `pickNext()` 里扩展。
- 家长端统计：可基于 `state.caught` 和 `redeems` 做错词排行。
- 真安全需求：把家长密码和积分/奖品配置移到服务端。
