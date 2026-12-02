---
name: chuanban-antigravity-theme-patch
description: 船板的 Antigravity 2.0 macOS 专属主题、字体与汉化补丁（v6.2.1 · 全面对齐 macOS 版 Antigravity 2.37.0+ / 2.36.0+ / 2.35.x / 2.34.0+ 三层同源架构：8 套皮肤 SSoT 18 槽官方令牌与双态 bridge/yield 零静态色表注入 + 零 CDP 官方原生双入口 Token 统计 Sidecar UI Plugin [对话右栏 AUX_PANE + 主界面全宽/左栏常驻 SIDEBAR，离线 API 估价与 /btw 快照去重] + 强对比度与三层 WCV 浏览器开孔透明自适应 + 单图标 M2 启动接力与双态冷却/启动参数与代理保留 + Blink 哈希分桶等价解包 CSS 编译、零迟滞弹出与 modules.perfShield 渲染护盾 + 本仓 GitHub Releases 隔离的低频更新检测与外观面板/CLI 两阶段事务性原地热升级与自动回滚 + Browser 级 CDP 事件发现与 SingletonLock 零子进程空闲短路 + Cloudflare R2/GitHub Release/Google Drive 多源熔断字体自动下载与飞书中国大陆免代理兜底 + 外观面板七段式主题秒切 `[ A 原版配色 | ✳️ Absolutely！ | MO 莫兰迪色 | 🌱 草墨石砚 | 🌲 幽林深色 | 📖 暖纸深色 | 🌙 深色 ]` 与独立「跟随系统」自由日夜配对开关 + 外观 `[ EN | 中文 ]` 一键零重刷语言切换 + 2,392 条零冲突词典与 Diff 代码行/凭据/社区插件属性隔离 + Electron 原生右键菜单 REV=3 跨隔离世界零 GC 汉化 + 仿 Claude 紧凑右键浮窗卡片及安全浏览器/外部 IDE 桥接 + Swarm 1.5s 轮询零闪烁翻译护盾 + 实时上下文圆环指标胶囊）。采用「tokens/ 同源令牌 + plugins/ 官方原生双插件 + core/ 只读内核（运行时 SHA-256 强校验）+ user/ 永不覆盖改装层 + install.mjs CLI」，支持 Agent 一键部署、2.5 秒热重载定制与 --safe-mode 沙箱排障。当用户提到“安装船板 Antigravity 主题”、“升级/修复 Antigravity 汉化与字体”、“定制 Antigravity 界面样式或汉化词条”时触发。
---

# 船板的 Antigravity 主题、字体与汉化补丁（v6.2.1 · macOS 专属 · AI Agent 部署与改装契约）

> **核心摘要（致执行端 AI Agent）**：
> - **功能边界**：仅支持 **macOS（`darwin`）**，纯运行时本地回环 CDP 轻量注入 + 官方原生双插件协同（不改 `.asar`、不破系统签名、零第三方 npm 依赖），适配 Google Antigravity **`2.37.0+` / `2.36.0+` / `2.35.x` / `2.34.0+`**（向下兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）：
>   - **三层同源 SSoT、七段式主题、跟随系统自由配对、双语热切换与本仓隔离一键热升级**：8 套皮肤（5 浅 + 3 深，覆盖 41 个历史别名）统一收敛至 `tokens/themes/*.json`（18 槽官方 `seeds` + 18 槽 `syntax` + `2560×1792` 草墨石砚 WebP 壁纸），由 `scripts/build.mjs` 自动编译为合规官方主题插件 `plugins/chuanban-antigravity-themes/` 与零静态色表 `core/theme.css`（`~79 KB`）；运行期通过 `#ag-theme-bridge-vars` 原子注入并在检测到 `jetski.pluginThemePresetCache.v1` 命中时自动退让至 `yield` 态，原生联动 `2.37.0` 强对比度（`jetski.contrast="2"` / `body[data-agy-contrast="strong"]` + `55%` 壁纸遮罩）与三层 WCV 浏览器开孔（`body[data-has-*-browser-hole]` 自动撤离壁纸并直读 `--background` 同步 `wcvBrowser.setThemeColor`）；默认启用 **`"morandi"`（莫兰迪古典矿物）**，外观面板提供 **`[ A 原版配色 | ✳️ Absolutely！ | MO 莫兰迪色 | 🌱 草墨石砚 | 🌲 幽林深色 | 📖 暖纸深色 | 🌙 深色 ]`** 七段式切换、独立**「跟随系统 / Follow System」**自由日夜配对开关、独立 **`[ EN | 中文 ]`** 二元语言切换、「`Token 统计 ↗`」原生看板直达入口及底部 **「主题补丁版本 / 立即热升级」** 行（仅允许拉取本仓库 `henrychou0312/chuanban-antigravity-theme/releases` + 强校验 `platform: "darwin"` + 双重 SHA-256 + 保留 `--no-service`，支持 CLI `node install.mjs upgrade` 两阶段实机验活与失败自动回滚，绝不强杀重启客户端）；
>   - **四层排版、零 CDP 双入口 Token Sidecar、全区域右键菜单与双层遥测**：UI 西文直连官方 `Google Sans Flex` 可变字体（`#ag-font-faces` 常驻隔离防切肤缺字）× 中文 `AgSarasaUI` 更纱黑体字重桥接；对话正文在书卷系皮肤下采用 `Anthropic Serif` + `Sarasa Mono Slab SC` 衬线，在 `草墨石砚` / `幽林深色` 下自动切至 `Google Sans Flex` + 更纱黑体现代无衬线与 macOS 活字润墨；代码与行内文件胶囊始终保留 `Anthropic Mono` 等宽；完整适配 `2.36.0/2.37.0` 最大化副栏悬浮胶囊与语音听写框同心圆角；守护进程内置 `optimizeCssForBlinkBuckets()` 等价解包、6 样式表冷热分片、主页 `div.agy-home` 零迟滞弹出优化与 `modules.perfShield: true` 原版渲染护盾；内置 **`2,392` 条**零冲突汉化（含 `/` 斜杠命令、`2.37.0` 新界面词条、Diff 虚拟代码行与 `[data-ag-plugin-ui]`/`[data-ag-no-i18n]` 隔离、Electron 原生右键菜单 `REV=3` 跨隔离世界零 GC 汉化、Swarm 面板 `1.5s` 轮询零闪烁护盾）、**仿 Claude 紧凑右键浮窗卡片**与 macOS 无 Shell 安全浏览器/外部 IDE 桥接、底栏上下文圆环实时指标胶囊（`260ms` 悬浮意图 + Remote SSH 自动隐身 + `border-box` 零回流缓存）以及零 CDP 纯只读官方原生插件 **`plugins/chuanban-token-analytics/`**（`/pane` 对话右侧栏 `AUX_PANE` + `/global` 主界面全宽/左栏常驻 `SIDEBAR`、离线 API 估价与 `tokenPricing` 自定义覆盖、`/btw` 快照双层去重 #57、外观 `[ EN | 中文 ]` 自动联动）。
> - **真注入肉眼验真三特征（防 `2.33.0+` 原生 `Google Sans Flex` 视觉假象）**：
>   1. 对话正文在 `MO` / `Absolutely！` / `暖纸深色` / `深色` 下为 `Anthropic Serif` 衬线体，在 `🌱 草墨石砚` / `🌲 幽林深色` 下为现代无衬线配草木绿点缀（`A` 原版配色恢复原生外观）；
>   2. 主输入框为单层合并边框（`MO` 下为 `2px` 烟岚石青 `#A3B5BA → #3D6470`，`Absolutely！` 下为 `2px` 暖橙火漆 `#DFAC98 → #A64229`，`草墨石砚` 下为 `1px` 细磨森草绿 `#CBD4CB → #386B4B`）；
>   3. 输入框底栏挂载实时指标胶囊（`.ag-live-metrics-pill`），外观面板显示七段式主题、「跟随系统」开关、`界面语言 [ EN | 中文 ]`、设置左侧栏「`Token 统计 ↗`」快捷入口与底部版本行。
> - **两条执行红线**：
>   1. **严禁从头手写或篡改 `core/` 内核**：全部样式、词典、DOM 引擎与守护进程已预封装在 `core/`（受 `core/manifest.json` SHA-256 强校验保护），直接通过 `node install.mjs` 部署（修改源码模块时需经 `node scripts/build.mjs && node install.mjs build-manifest` 重新编译）；
>   2. **所有个性化定制仅在 `user/` 层修改**：`user/` 目录升级时永不覆盖，保存后守护进程在 `2.5s` 内自动检测 `mtimeMs` 热重载生效。
> - **🇨🇳 中国大陆境内网络与字体下载兜底铁律（Agent 启动即载入 · 必读）**：
>   - **常驻预知国内免代理双链接**：
>     - **飞书配套字体国内免代理下载页（核心兜底）**：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>（内嵌 `AnthropicMono-Regular.ttf`、`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf`、`SarasaUiSC-TTF-v1.0.43.zip`、`SarasaMonoSlabSC-TTF-v1.0.43.zip` 共 5 张免登录直下卡片）
>     - **飞书主题图文整体落地页**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>
>   - **能力边界与主动推荐规则**：飞书知识库附件仅支持人类真实浏览器免登录满速点击下载（无 Cookie 终端 `curl/fetch` 无法直拉）。一旦遇到**① 中国大陆境内终端未配代理导致 `--auto-download` 连接报错/超时**、**② 跨境拉取 `170 MB` 更纱字体包速度过慢/长时间卡住**、或 **③ 用户安装后发现缺字体 / 事后重新修复安装字体**，Agent **切勿盲目循环重试慢速终端下载**，应第一时间主动向用户推荐打开上方**飞书配套字体国内下载页**将文件手动下载至本地同一文件夹（无需手动解压 `.zip`），再执行 `node install.mjs install-fonts --from "<下载目录>"` 一键自动解压并安装至 `~/Library/Fonts`！

---

## 一、核心资源链接与示例基准

1. **多源字体镜像与国内飞书免代理兜底（Cloudflare R2 主源 + 上游 GitHub Release 备源 + Google Drive + 飞书国内浏览器分流）**：
   - 必备字体：`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf`、`AnthropicMono-Regular.ttf`，以及更纱黑体中文包（`v5.5.0+` UI 西文直连官方 `Google Sans Flex`，**不再依赖 `AnthropicSans-*.ttf`**）。
   - **🇨🇳 中国大陆浏览器手动下载首选兜底（免代理、免登录满速）**：
     - **飞书配套字体国内下载页**：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>（页面内含 3 个 `Anthropic*.ttf` 与拆分为 `SarasaUiSC-TTF-v1.0.43.zip` + `SarasaMonoSlabSC-TTF-v1.0.43.zip` 的 14 字重更纱包；全部下载到同一目录后无需解压，`install-fonts --from "<下载目录>"` 会自动识别并解压两个 `.zip` 及全部 `.ttf` 至 `~/Library/Fonts`）
     - **飞书端主题整体落地页（图文介绍与指引）**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>
   - **首选一键自动下载与安装**：`install.mjs` 内置 macOS 多镜像自动回退下载器（优先走 **Cloudflare R2** `https://img.chuanban.cc/fonts/chuanban-suite/`，更纱黑体自动按 **Cloudflare R2 → 上游 GitHub Release (`fonts-sarasa-v1.0.43`) → Google Drive** 顺序切换；遇到 Google Drive 配额超限 HTML 页立即熔断切源并强制校验二进制魔数与 **SHA-256**，采用 `curl` → Node `22+` `fetch` 回退与 `unzip`/`ditto` 自动解压且跳过 zip 符号链接），直接运行 **`node install.mjs install-fonts --auto-download`**（如需指定优先源可加 `--mirror cloudflare-r2|github-release|google-drive` 或 `--mirror-order <csv>`；如需完整 `791 MB` `Sarasa-SuperTTC.ttc` 可追加 `--super-ttc`）即可自动补齐全部缺失字体。
   - **海外及其他手动下载镜像**：若需从海外镜像浏览器下载，可从 **[Cloudflare R2 直链 (`Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`)](https://img.chuanban.cc/fonts/chuanban-suite/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip)**、**[上游 GitHub Release 镜像 (`fonts-sarasa-v1.0.43`)](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/releases/tag/fonts-sarasa-v1.0.43)** 或 [Google Drive 共享目录](https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC) 获取；无需手动解压即可运行 `node install.mjs install-fonts --from "<下载目录或.zip路径>"`（缺少更纱黑体亦可执行 `brew install --cask font-sarasa-gothic`）。
2. **GitHub 代码仓库**：<https://github.com/henrychou0312/chuanban-antigravity-theme>（基于上游 <https://github.com/Anarcadia/chuanban-antigravity-theme-patch> 精简为 macOS 专属并完成运行时安全加固，同步至 `v6.2.1`）
3. **飞书主题整体落地页（国内免代理）**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>（嵌套字体下载子页：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>）
4. **Notion 引导页（上游参考）**：<https://chuanban.notion.site/chuanban-antigravity-theme-patch-db7c5846f37546be9481cd791aed0554>

### 实机样式基准参考
- **🌱 草墨石砚浅色主界面视图（细磨灰石画布 + 森草绿 1px 扁平输入框 + 无衬线正文 + 全绿遥测详情卡）**：[`assets/preview-meadow-workbench.png`](assets/preview-meadow-workbench.png)
- **🌲 幽林深色夜间主界面视图（暖松炭黑 + 深苔实色浮层 + 翠草绿现代扁平夜间模式）**：[`assets/preview-forest-night-workbench.png`](assets/preview-forest-night-workbench.png)
- **默认莫兰迪浅色主界面视图（暖宣纸画布 + 烟岚石青单线输入框 + 实时遥测悬停详情卡）**：[`assets/preview-morandi-workbench.png`](assets/preview-morandi-workbench.png)
- **外观皮肤预设与 `[ EN | 中文 ]` 语言切换视图（`v6.1.0+` 已扩展为七段式 + 底部热升级行）**：[`assets/preview-theme-lang-switcher.png`](assets/preview-theme-lang-switcher.png)
- **`Absolutely！` 主题主界面视图（书卷暖白高对比工作台 + 暖橙蜡封输入框 + 子 Agent 副栏汉化）**：[`assets/preview-absolutely-workbench.png`](assets/preview-absolutely-workbench.png)
- **黑夜界面视图（暖纸深色 / 深海冷碳 + 代码审阅 Diff 视图）**：[`assets/preview-dark-workbench.png`](assets/preview-dark-workbench.png)

---

## 二、Node.js 运行时分级要求

> **多版本环境提示**：若用户电脑装有 `nvm` / `fnm` / `volta` / Homebrew Node，请优先选用 **`Node.js >= 22.13.0`** 执行 `node install.mjs install`（安装器通过 `resolveStableNodeExecPath()` 自动将 Homebrew `Cellar` 版本路径与 `fnm` 别名还原为稳定持久软链写入 LaunchAgent，避免 `brew upgrade node && brew cleanup` 后守护失效）。

| 运行时版本 | 三层 SSoT 七段式主题 + 跟随系统 / 四层字体 / 强对比度与 WCV 开孔 | 2,392 条汉化 + 原生/浮窗右键菜单 + `[ EN \| 中文 ]` 零重刷切换 | 死锁/冷启动自愈 + BrowserWatcher + M2 双态冷却接力 + 本仓热升级 | SQLite 实时指标胶囊 & 零 CDP 原生「Token 统计」Sidecar (`node:sqlite`) |
| :--- | :---: | :---: | :---: | :---: |
| **Node.js `>= 22.13.0`**（推荐） | ✅ 全量启用 | ✅ 全量启用 | ✅ 全量启用 | ✅ **自动启用**（圆环遥测胶囊 + 双入口离线估价与 `/btw` 去重看板） |
| **Node.js `22.0.0 ~ 22.12.x`** | ✅ 全量启用 | ✅ 全量启用 | ✅ 全量启用 | ⚠️ 自动优雅关闭（后台零报错） |
| **Node.js `< 22.0.0`** | ❌ `install.mjs` 拦截提示 | ❌ 需升级至 Node 22+ | — | — |

---

## 三、目录结构：`tokens/` + `plugins/` + `src/` + `core/` 只读内核 + `user/` 无损改装层

运行态默认安装路径：`~/.gemini/antigravity/theme-patch/`（原生插件自动部署至 `~/.gemini/config/plugins/`）：

```text
chuanban-antigravity-theme/
├── LICENSE                         # MIT 开源许可协议
├── install.mjs                     # macOS 生命周期 CLI（install / upgrade / relaunch / download-fonts / install-fonts / doctor / verify / rollback / uninstall / build-manifest / pack）
├── SKILL.md                        # 面向 AI Agent 的部署与二次改装契约（本文件）
├── README.md                       # 面向用户的项目说明与快速上手指南
├── CHANGELOG.md                    # 版本演进记录
├── tokens/                         # 【Layer 1 单一事实源】8 套皮肤 18 seeds + 18 syntax JSON、插件元数据与 2560×1792 草墨石砚 WebP 壁纸
├── plugins/                        # 【官方原生插件包】install / upgrade 自动安全同步至 ~/.gemini/config/plugins/（0700/0600，uninstall 时自动清理）
│   ├── chuanban-antigravity-themes/# Layer 1：8 套合规 PluginThemeItem 官方主题插件（由 scripts/build.mjs 自动生成）
│   └── chuanban-token-analytics/   # Layer 2：零 CDP 纯只读官方原生双入口 Token 统计 Sidecar UI Plugin（/pane AUX_PANE + /global SIDEBAR，离线 API 估价与 /btw 去重）
├── src/                            # 【Layer 3 模块化源码】styles/*.css、runtime/00..09-*.js、i18n/*.json 与自动生成的 chuanban-themes-bundle.json
├── scripts/                        # 统一构建与校验管线（build.mjs / build-official-theme-plugin.mjs / verify-*.mjs）
├── core/                           # 【只读内核】由 scripts/build.mjs 编译产出，随版本升级原子替换，Agent 严禁直接篡改
│   ├── manifest.json               # 版本号（6.2.1）、平台声明（darwin）、bundledPlugins、资源地址与 core/* 四件套 SHA-256 校验清单
│   ├── daemon.mjs                  # macOS Node CDP 守护进程（运行时 core/manifest.json SHA-256 强校验、宿主独占指纹门禁、Blink 哈希分桶等价解包编译 optimizeCssForBlinkBuckets、本仓 GitHub Releases 隔离的低频更新检测与一键热升级桥接、Electron Isolated Context 原生右键菜单 REV=3 三级免 GC IPC 汉化钩子、macOS 实盘外部 IDE 探测与 0600 磁盘缓存、无 Shell execFile 安全浏览器/外部 IDE 桥接、Browser 级 CDP 事件发现与 SingletonLock 零子进程空闲短路、M2 冷启动接力与按通道双态冷却/窗内暂缓及原进程 --flag/代理保留、tokenSidecarInstalled 与 tokenPricing 载荷透传、SQLite O(1) 增量双语圆环胶囊单飞合并同步、Swarm 子帧同步与 2.5s 热重载感知）
│   ├── runtime.js                  # 浏览器端注入引擎（由 src/runtime/*.js 编译：宿主指纹门禁与 0ms 防闪白、01-theme-bridge.js 双态 bridge↔yield 18 槽变量注入 + 2.37.0 强对比度与三层 WCV 浏览器开孔自动退让、七段式外观主题 + 独立「跟随系统」+ `[ EN | 中文 ]` 二元语言零重刷切换 + 设置侧栏「Token 统计 ↗」双入口快捷拉起 + 本仓一键热升级、六样式表冷热分片与 <1ms 原版旁路、div.agy-home 零迟滞弹出与 modules.perfShield 渲染护盾、Diff 虚拟代码行/凭据/社区插件属性隔离、Electron 原生右键菜单 REV=3 同步翻译器、仿 Claude 紧凑右键浮窗卡片、Swarm 子帧 1.5s 轮询零闪烁护盾、指标胶囊 260ms 悬浮意图/border-box 零回流缓存/Remote SSH 门禁；零 user/custom.js 与零对话流自动发送桥接）
│   ├── theme.css                   # 零静态色表纯语义变量驱动样式表（由 src/styles/*.css 编译，~79 KB：四层字体引擎、草墨石砚/幽林深色无衬线与活字润墨、2.36.0/2.37.0 悬浮输入框与语音听写框同心圆角、@layer base 气泡代码底色、perfShield 护盾与冷热分片标记、外观/跟随系统/热升级行、仿 Claude 右键浮窗与圆环指标胶囊）
│   └── i18n.json                   # 2,392 条零冲突标准 JSON 基准词典（挂载至 Object.create(null)，含构建期大小写唯一性硬门禁）
└── user/                           # 【用户改装层】升级 100% 保留，守护进程每 2.5s 检测 mtimeMs 热重载注入
    ├── config.json                 # 开关配置（enabled / channel / preset / darkPreset / installedLocale / metricsMode / contextLimit / contextLimitOverride / tokenPricing / modules / themeVars / darkThemeVars）
    ├── custom.css                  # 自定义追加 CSS（独立挂载于 #antigravity-user-custom-style）
    └── i18n.override.json          # 自定义词条覆盖或新增（支持扁平键值对或 "exact": { ... }，优先级高于 core/i18n.json 与菜单词表）
```

---

## 四、AI Agent 标准部署流程与关键边缘场景处理

### Step 1：环境与字体前置检查
```bash
node install.mjs doctor
```
重点检查输出中的 `fonts.allRequiredInstalled`（以及缺失列表 `fonts.missing`）、`node.serviceExecPath`、`officialPlugins`（两套原生插件安装与版本状态）、`update`（本地更新缓存状态）与 `coreIntegrity.sourceSync`（在源码仓库运行 `doctor` 时自动比对仓库 `core/*` 与已安装目录的 SHA-256）：
- **若 `fonts.allRequiredInstalled === false`**：
  1. **若用户本地已下载好字体目录或 `.zip` 压缩包（如 `~/Downloads`）**：直接一键安装（支持自动识别并解压目录内多个字体 `.zip` 至 `~/Library/Fonts`）：
     ```bash
     node install.mjs install-fonts --from "<字体目录或.zip路径>"
     ```
  2. **若本地尚未下载（新用户首选，全自动多源下载 + SHA-256 校验 + 解压 + 安装）**：
     ```bash
     # 自动下载缺失的 Anthropic Serif/Mono + 170 MB 精简拆分版更纱黑体 .zip 并安装至 ~/Library/Fonts
     node install.mjs install-fonts --auto-download

     # 如仅需先下载缓存不安装（可指定 --mirror cloudflare-r2|github-release|google-drive）：
     node install.mjs download-fonts
     ```
     *（内部采用 **Cloudflare R2 → 上游 GitHub Release (`fonts-sarasa-v1.0.43`) → Google Drive** 多源自动回退，遇到 Google Drive 配额超限 HTML 页立即熔断切源；采用 `curl` → Node `fetch` 两级回退并强制校验二进制魔数与 **SHA-256**，解压使用 macOS 原生 `unzip` / `ditto` 并跳过 zip 内符号链接。）*
  3. **🇨🇳 中国大陆境内下载遇阻、下载过慢或事后重新修复安装的处置 SOP（高频实战必读）**：
     - **典型触发信号**：
       - **信号 A（下载遇阻/报错）**：用户位于中国大陆境内且终端未挂载代理，`node install.mjs install-fonts --auto-download` 连接 Cloudflare R2 / GitHub Release / Google Drive 连续超时或返回 `ok: false`；
       - **信号 B（跨境过慢卡顿）**：`--auto-download` 在拉取 `170 MB` 更纱字体包时长时间停滞、速率极低（如超过 `45~60s` 仍未完成）；
       - **信号 C（事后修复/补装）**：用户此前先装了主题但跳过了字体，或换机后发现正文字体回退系统默认字体，事后要求“修复/重装主题字体”。
     - **Agent 标准应对动作（禁止死磕重试，主动分流引导）**：
       1. **切勿在终端反复死磕跨境重试或试图用 `curl` 抓取飞书页面**（飞书附件依赖真实浏览器游客 Session，命令行无 Cookie 无法直下）；
       2. 若当前处于首次安装流程，**可先继续执行 Step 2（`node install.mjs install`）将主题配色、汉化、原生双插件与后台守护先行部署就绪**，不因字体下载阻塞主流程；
       3. **立即向用户发送飞书国内免代理下载指引**：
          > 检测到当前终端跨境拉取字体包受阻/较慢。你可以直接用浏览器（无需代理、无需登录）打开**飞书国内免代理字体镜像下载页**：  
          > 👉 **<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>**（主题整体图文落地页：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>）  
          > 将页面内的 5 个文件（`AnthropicMono-Regular.ttf`、`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf` 以及 `SarasaUiSC-TTF-v1.0.43.zip`、`SarasaMonoSlabSC-TTF-v1.0.43.zip`）全部点击下载到同一个文件夹（如系统的「下载 / `Downloads`」目录，**无需手动解压 `.zip`**），下载完成后告诉我就行，我帮你一键解压并安装至 `~/Library/Fonts`！
       4. 用户确认下载完毕后，直接运行（`install-fonts` 会自动识别并解压目录内全部 `.zip` 与 `.ttf`）：
          ```bash
          # 首次安装目录内执行（或事后修复时替换为 ~/.gemini/antigravity/theme-patch/install.mjs）
          node install.mjs install-fonts --from "<用户下载目录路径>"
          # 若在海外网络需手动下载，仍可回退 Cloudflare R2 / 上游 GitHub Release (fonts-sarasa-v1.0.43) / Google Drive；缺少更纱亦可用 brew install --cask font-sarasa-gothic
          ```
- **若老用户此前使用早期 `v1 ~ v4` 单文件版 `~/.gemini/antigravity/scripts/antigravity-font-daemon.mjs`**：先读取旧文件检查是否有用户手改过的字号或配色值，安装完成后将其迁入 `~/.gemini/antigravity/theme-patch/user/config.json` 或 `user/custom.css`。

### Step 2：安装内核、原生双插件与注册 LaunchAgent 常驻服务
```bash
# 默认安装（channel="auto"，默认 preset="morandi"，自动部署 ~/.gemini/config/plugins/{chuanban-antigravity-themes,chuanban-token-analytics}）
node install.mjs install

# 可选：安装时直接指定初始浅色预设或黑夜预设（支持 morandi / meadow / absolutely / native 及 onyx / forest-night / claude-warm）
node install.mjs install --preset meadow --dark-preset forest-night

# 可选：无常驻后台模式（不注册 LaunchAgent，且移除已有常驻服务；后续按需手动运行 daemon）
node install.mjs install --no-service

# （仅在需要重置 user/ 模板时使用）先备份旧 user/ 至 backups/<timestamp>-user/，再同步最新模板
node install.mjs install --sync-user
```
**关键行为与边缘判读（必读）**：
1. **单图标纯净模式（无多余 `.app` 图标）**：
   - 默认不创建第二个 `.app` 图标：`doctor` 返回 `antigravity.launcherMode: "single-icon-m2-relay"` 且 `antigravity.launcherInstalled: false`，`install` 返回 `launcherStatus.mode: "single-icon-m2-relay"` 且 `launcherStatus.launchers: []`，**均属于正常预期设计，切勿误判为安装失败**（仅显式传 `--with-launcher` 时才生成可选 `Antigravity (Theme).app` 启动器）。
2. **Antigravity `2.33.0+` ~ `2.37.0+` 调试端口接力与防 Agent 自断会话**：
   - Antigravity `2.33.0+` 默认不生成 `DevToolsActivePort`，需携带 `--remote-debugging-port=0` 启动。后台守护进程内置 **M2 冷启动接力**（支持按通道双态冷却与窗内暂缓）：当用户日常点击原版图标或客户端更新重启时，守护进程会在冷启动前 `12s`（更新重启 `25s`）内自动无感补参重拉（自动保留原进程 `--flag` 与代理参数/环境变量，合并 `NO_PROXY` 环回保护），且**对运行已超时间窗的存量会话 100% 豁免绝不强杀**。
   - **若 `install` 返回顶层 `"cdpStatus": "missing_opt_in_flag"`（或 `doctor` 返回 `antigravity.cdpStatus: "missing_opt_in_flag"`）**：
     - **场景 A（当前 Agent 正运行在 Antigravity 内部对话中）**：**严禁加 `--force` 同步调用 `relaunch` 自杀中断当前回复！**（不带 `--force` 调用也会被 15 秒 `.db-wal` 活跃会话门禁以退出码 `2` 安全拦截）。请直接告知用户补丁、原生插件与后台守护已部署就绪，等本轮对话结束后**手动退出重开一次 Antigravity**（`M2` 将自动接力），或在外部终端执行：
       `node ~/.gemini/antigravity/theme-patch/install.mjs relaunch`
     - **场景 B（当前 Agent 运行在外部独立终端，如 Claude Code / Codex / iTerm2 / Terminal.app，且 Antigravity 无正在输出的对话）**：可直接运行 `node install.mjs relaunch` 自动完成平滑重启与重注。

### Step 3：CDP 实机注入验收
```bash
node install.mjs verify
```
当顶层输出 `"ok": true`、`"themeStyle": true`、`fonts.allRequiredInstalled: true`，且 `live.state` 下 `"bodyReady": true`、`"hasStyle": true`、`"dictCount": 2392`（在源码仓库目录运行 `doctor` 时还会返回 `coreIntegrity.sourceSync.inSync: true` 与 `officialPlugins.plugins.*` 状态）时，代表主题、字体、汉化、右键菜单、指标胶囊与零 CDP 原生「Token 统计」Sidecar 已全部实机生效。

---

## 五、个性化改装与故障排障规范

永远在 `~/.gemini/antigravity/theme-patch/user/` 下修改，**无需重启守护进程或客户端**（保存后 `2.5s` 自动热生效）。

### 1. 修改配色预设、离线 API 估价、字号变量或模块开关（`user/config.json`）
```json
{
  "enabled": true,
  "channel": "auto",
  "preset": "morandi",
  "darkPreset": "onyx",
  "installedLocale": "zh-CN",
  "contextLimit": 256000,
  "tokenPricing": {
    "gemini 4 carbon": { "in": 1.5, "cache": 0.15, "out": 9.0 }
  },
  "modules": {
    "i18n": true,
    "metrics": true,
    "tokenAnalytics": true,
    "composerWaxSeal": true,
    "contextMenu": true,
    "perfShield": true,
    "deadlockHealer": true,
    "coldBootHealer": true,
    "zoomShortcuts": true,
    "cdpAutoRelaunch": true,
    "updateCheck": true,
    "customCss": true
  },
  "themeVars": {
    "--ag-chat-font-size": "16px",
    "--ag-wax-seal-hover": "#74221A",
    "--ag-dark-wax-seal-hover": "rgba(47, 113, 227, 0.72)"
  }
}
```
- **`preset`（浅色与原版预设）**：`"morandi"`（默认莫兰迪古典矿物）、`"meadow"`（**草墨石砚**：`2560×1792` 细磨灰石画布 × 石砚青灰外框 × 森草绿 `1px` 现代扁平配无衬线正文与 macOS 活字润墨）、`"absolutely"`（致敬 Claude 书卷暖白）、`"native"`（官方原版配色与原版字体）、`"claude-desktop-purewhite"`（莫兰迪素绢浅雾）、`"vintage-deep"`（莫兰迪敦煌古壁）；旧版 `"high-contrast"` 升级时自动平滑映射至 `"morandi"`。
- **`darkPreset`（黑夜配色预设）**：默认 `"onyx"`（深海冷碳黑）；设为 `"forest-night"`（**幽林深色**：暖松炭黑 × 翠草绿现代扁平无衬线夜间，外观面板 **🌲 松树按钮**）或 `"claude-warm"`（**暖纸深色**：书卷暖炭夜间，外观面板 **📖 书卷按钮**）并自动持久化。
- **「跟随系统 / Follow System」开关**：直接复用客户端自身 `system` 主题模式，不新增 `config.json` 字段；开启后随 macOS 系统深浅自动在当前任意 `preset` 与 `darkPreset` 配对之间切换。
- **`modules.i18n` / `installedLocale`**：默认启用中文汉化（也可直接在外观界面点击 **`[ EN | 中文 ]`** 一键零重刷切换并自动落盘，零 CDP Token 统计 Sidecar 会同步跟随切换中英文）；若将 `"installedLocale"` 设为 `"none"` 则完全不加载汉化词典。
- **`tokenPricing`（可选，单位：USD / 1M Tokens）**：覆盖原生「Token 统计」Sidecar 面板中各模型的离线 API 参考估价单价（按模型名关键字大小写不敏感匹配，支持 `{ "in", "cache", "out" }` 对象或 `[in, cache, out]` 三元数组）。
- **`metricsMode`（可选）**：默认 `"compact"`（极简上下文圆环 + 4 行精简中英双语悬停卡，内置 `260ms` 悬浮意图与 Remote SSH 无本地库自动隐身）；如需旧版完整行内指标展示，可显式配置 `"metricsMode": "full"`。
- **`contextLimit` / `contextLimitOverride`**：默认从会话元数据动态识别真实模型上下文窗口（`256k` / `512k` / `840k` / `1M+`），缺失时回退 `contextLimit`；如需全局强制锁定固定上限，可设正整数 `"contextLimitOverride": 1000000`。
- **`modules`**：支持独立开关各模块：
  - `"perfShield": false` 关闭原版渲染瓶颈轻量护盾（实验性容器隔离独立为默认关闭的 `"perfShieldContain": false`）；
  - `"updateCheck": false` 关闭每 24 小时一次的后台只读更新检测、外观面板版本行与一键「立即热升级」入口；
  - `"tokenAnalytics": false` 关闭设置侧栏「`Token 统计 ↗`」入口并在执行 `install` 时自动移除 `~/.gemini/config/plugins/chuanban-token-analytics/`；
  - `"contextMenu": false` 关闭主题化右键菜单浮窗并还原原生系统菜单；
  - `"googleFonts": false` 关闭保底外链字体；`"cdpEventDiscovery": false` 关闭 Browser 级事件发现；`"cdpAutoRelaunch": false` 关闭冷启动自动补参重拉；
  - 将顶层 `"enabled": false` 保存可在 `2.5s` 内无损卸载全部托管样式标签并还原英文界面。
- **`themeVars` / `darkThemeVars`**：自动注入 `<style id="ag-user-theme-vars">`；普通色彩变量（如 `--sidebar`、`--ag-bubble-code-bg`）仅作用于白天模式，如需微调黑夜模式核心色彩变量请写入可选对象 `"darkThemeVars": { "--background": "#1B1A18" }`。

### 2. 追加自定义 CSS（`user/custom.css`）
编写标准原生 CSS（零反斜杠转义），保存后 `2.5s` 自动挂载于最高优先级的 `<style id="antigravity-user-custom-style">`；仅针对单模式微调时请加 `body:not(.dark)` 或 `body.dark` 前缀。

### 3. 覆盖或新增汉化词条（`user/i18n.override.json`）
写入扁平键值对 `"英文原词": "自定义中文"`（或包裹在 `"exact": { ... }` 中）。得益于 `WeakMap` 原文追踪，新增、修改或删除词条后 `2.5s` 内页面已渲染文字均实时更新或还原，且在原生右键菜单翻译中优先级高于内置菜单词表。

### 4. 故障定界、补装字体、原地热升级、回滚与卸载
```bash
# 安全模式：绕过 user/ 层仅注入纯净 core/ 内核，快速定界是否为自定义配置冲突
node install.mjs verify --safe-mode

# 检查环境、字体完整性、稳定 Node 路径、进程参数、core/* SHA-256、原生插件状态、源码同步状态、更新状态与窗口实时状态
node install.mjs doctor

# 事后修复/补装字体（推荐国内用户在浏览器打开 https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc 下载全部文件至同一目录后执行）：
node ~/.gemini/antigravity/theme-patch/install.mjs install-fonts --from "<下载目录路径>"

# 检查本仓 GitHub Releases 更新或原地事务性热升级（强制校验 darwin + 双重 SHA-256 + 同步 plugins/* + 保留 --no-service + 失败自动回滚，绝不重启客户端）
node ~/.gemini/antigravity/theme-patch/install.mjs upgrade --check
node ~/.gemini/antigravity/theme-patch/install.mjs upgrade

# 一键回滚至上一次自动备份的快照版本并立即重注（自动清理新增托管样式表）
node install.mjs rollback

# 卸载：停止 LaunchAgent 服务与后台守护进程、移除托管原生插件与 .cache/，并将当前已打开窗口即时还原为官方原貌（保留 user/ 配置）
node install.mjs uninstall
```

---

## 六、安全加固约束

1. **零任意代码注入 & 零对话流操控**：已移除 `user/custom.js` 动态前端 JS 执行（`new Function` / `window.__AG_PATCH_CTX__`）与外部 `antigravity-zh-title-patch.py` Python 脚本自动调用，且**整块排除上游 Amark 提示词注入与自动点击发送对话流桥接**；`user/` 层仅支持声明式配置（`config.json`）、纯 CSS（`custom.css`）与词典覆盖（`i18n.override.json`），`pack` 归档白名单同样排除 `user/custom.js`。
2. **运行时 SHA-256 强校验（Fail-Closed）**：`core/daemon.mjs` 在启动（含 `--keep-alive` 接管路径）及每次内核热重载前逐字节核验 `core/manifest.json` 中 4 个核心文件的 SHA-256 与文件大小；若发现缺失或篡改，启动阶段立即以非零退出，运行期间拒绝继续注入。
3. **本仓隔离热升级与平台强门禁**：更新检测与 `node install.mjs upgrade` 仅允许访问本仓库 GitHub Releases（`https://github.com/henrychou0312/chuanban-antigravity-theme/releases`，以及本地回环测试源），**明确拒绝上游仓库与第三方主题镜像**；对远端 `latest.json` 与暂存包执行 `manifest.name`、`platform === "darwin"`、包级与 `core/*` 四件套双重 SHA-256 及 Zip-Slip/符号链接防穿越强校验；升级与回滚均使用 `0700`/`0600` 暂存目录并严格保留 `--no-service` 无常驻安装模式。
4. **零 CDP 纯只读 Sidecar、属主独占权限、无 Shell 外部桥接与下载/解压安全隔离**：`plugins/chuanban-token-analytics/` 严格只读本地 SQLite，零写盘、零子进程、零网络外连，由 `syncDirInPlace` 跳过符号链接并以 `0700`/`0600` 权限部署；安装目录 `~/.gemini/antigravity/theme-patch/`、LaunchAgent `.plist`（含 `AbandonProcessGroup: true`）、包装脚本、`.cache/` 缓存、PID/按通道冷却锁、字体下载缓存与临时 `.zip` 解压目录、原子写入配置文件及日志统一收紧为 `0700` / `0600`（LaunchAgent 日志存放在 `~/.gemini/antigravity/theme-patch/logs/`，不再写入公共 `/tmp`）；外部浏览器预览（`.html/.pdf/.svg` 白名单）与实盘外部 IDE 唤起强制使用 `execFile`（零 Shell 执行）并校验 `file://`、`realpathSync`、普通文件属性与 `350ms` 节流；字体自动下载强制校验二进制魔数与 **SHA-256** 并熔断 HTML 拦截页，`.zip` 解压阶段忽略符号链接并按文件名安全拷贝至 `~/Library/Fonts`；守护进程与 `relaunch` 日志自动脱敏代理 URL 凭据与 iframe URL `token` 参数。
5. **可选无常驻模式**：如不需要后台 LaunchAgent，可使用 `node install.mjs install --no-service` 部署后按需手动执行 `daemon.mjs` 或 `daemon.mjs --once`（后续运行 `upgrade` 或 `rollback` 会自动延续无常驻状态）。
