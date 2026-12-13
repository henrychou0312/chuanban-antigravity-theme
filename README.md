# 船板的 Antigravity 主题、字体与汉化补丁 (v6.3.16)

[![Version](https://img.shields.io/badge/version-6.3.16-3D6470.svg)](https://github.com/henrychou0312/chuanban-antigravity-theme)
[![Antigravity](https://img.shields.io/badge/Antigravity-2.40.0%2B-3F6E7A.svg)](https://github.com/henrychou0312/chuanban-antigravity-theme)
[![Node](https://img.shields.io/badge/node-%3E%3D22.0.0%20(22.13%2B%20Full)-339933.svg)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/platform-macOS-lightgrey.svg)](https://github.com/henrychou0312/chuanban-antigravity-theme)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **🇨🇳 中国大陆免代理直连镜像（飞书公开知识库 · 免登录）**：**[主题图文整体落地页](https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd)** · **[配套字体国内高速下载页](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc)**（若终端自动拉取字体过慢、遇阻或需事后补装修复，直接用浏览器打开下载后交给脚本安装即可）
>
> **上游语言平行版参考**：本仓库为 **macOS 专属简体中文安全加固版**；若你仅需纯英文无汉化轻量版，可参考上游作者物理分仓的 **[Global English Lightweight Edition (`Anarcadia/chuanban-antigravity-theme`)](https://github.com/Anarcadia/chuanban-antigravity-theme)**。

面向 **macOS** 版 Google Antigravity（全面对齐最新 **`2.40.0+` / `2.39.x` / `2.38.x` / `2.37.x` / `2.36.x` / `2.35.x` / `2.34.0+`** 与 macOS Insiders `1.0.20261208+`）的轻量级非侵入式外观、排版、汉化与本地只读统计增强补丁（**macOS 专属精简低内存安全加固版**）。采用**「同源令牌 SSoT (`tokens/`) + 原生双插件 (`plugins/`) + 构建期预编译按需裁剪注入 (`bridge` ↔ `yield`)」三层架构**：内置 8 套合规官方主题令牌（默认**莫兰迪古典矿物 `morandi`**、现代草木双皮肤**「🌱 草墨石砚 `meadow`」**与**「🌲 幽林深色 `forest-night`」**、`Absolutely！`、`暖纸深色`、`深海石青` 等）、七段式外观切换 **`[ A | ✳️ | MO | 🌱 | 🌲 | 📖 | 🌙 ]`**、独立**「跟随系统」自由日夜配对开关**、**`[ EN | 中文 ]`** 一键零重刷语言双切、外观底部独立**「插件设置」绿框分区**（统一控制 Token 统计侧栏单色/原色图标、底栏配额按钮显隐与默认关闭的官方 CLI 侧栏配额卡片及可选「按消耗自动刷新」开关）、原生联动 `2.37.0+` 强对比度与三层 WCV 浏览器开孔透明自适应、**零 `:has()` / 零主题位置伪类与 O(1) PDF 预览分层隔离**（彻底消除 PDF 侧栏滚动卡顿 #84 / #86）、**零 CDP 官方原生双入口「Token 统计」Sidecar UI Plugin**（支持实时昼夜与预设主题联动 #71、空闲 `2min` 自动释放内存缓存、`All / Stable / Insiders / CLI` 4 桶统计、`step_type=23` 自动压缩计价、免修饰键多日期并集筛选、2026-12-01 Gemini 4 官方公开费率、流式 `spawn` 官方公开 `agy usage --json` CLI 与独立浏览器模式 `node install.mjs token-analytics`）、**4,391 条**零冲突精校汉化（懒构建二级索引 + `2.40.0` 词条、Issue #89 分段权限按钮无损翻译与控件短词守卫、`/` 斜杠命令双行折行 #74、Diff/代码行与 PDF/用户路径/动态文本免翻隔离、Swarm 1.5s 轮询零闪烁护盾与 Electron 原生右键菜单 `REV=3` 跨隔离世界零 GC 汉化）、**输入框底栏融合指标胶囊**（无干扰绿阶数字 + 上下文三段拆解条 + 点击直达官方原生配额弹窗 + `modules.metricsOfficialBtn` 独立显隐开关）、**可选侧栏实时配额卡片（`modules.quotaBar: false` 默认关闭且零代码注入，纯官方公开 `agy usage --json` 流式 CLI 驱动，开启后支持 `90s` 会话冷启动水合与默认关闭的 `quotaBarSmartRefresh` 按消耗智能刷新，零私有 RPC）**、**macOS LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈（#79）、`doctor` 独立 `i18n` 诊断段与 M1+M2 自动接管状态机**、**构建期预编译 Blink 哈希分桶 CSS + 渲染/守护低内存优化 + `perfShield` 渲染护盾**、**仿 Claude 紧凑右键浮窗卡片（`2.40.0` `Shift+右键` 与原生编辑区无损透传）**与无 Shell 安全浏览器/外部 IDE 桥接，以及 **Cloudflare R2 → GitHub Release → Google Drive** 多源自动字体下载器（含 SHA-256 校验）；不修改客户端 `.asar` 与系统签名，零第三方 npm 依赖，由 AI Agent 一键部署并通过 `user/` 层实现 `2.5s` 热重载定制。

> 供 AI Agent 读取的完整部署与改装技术契约见仓库根目录 **[`SKILL.md`](https://github.com/henrychou0312/chuanban-antigravity-theme/blob/main/SKILL.md)**，完整版本演进见 **[`CHANGELOG.md`](CHANGELOG.md)**。

---

## ✨ 核心特性（v6.3.16 · macOS 专属精简低内存安全加固版）

- **三层同源 SSoT 架构、零 `:has()` / O(1) PDF 隔离与 `2.40.0+` 原生引擎深度对齐（`bridge` ↔ `yield`）**：8 套皮肤（5 浅 + 3 深，覆盖 41 个历史别名）统一收敛至 `tokens/themes/*.json`（18 槽官方 `seeds` + 18 槽 `syntax` + `2560×1792` 草墨石砚 WebP 壁纸），由 `scripts/build.mjs` 在**构建期完成 Blink 哈希分桶预编译、无损压缩及零 `:has()` / 零主题 `:nth-*/:empty` 硬门禁校验**，产出合规官方主题插件 `plugins/chuanban-antigravity-themes/` 与零静态色表 `core/theme.css`；运行期通过 `#ag-theme-bridge-vars` 原子注入并在检测到 `jetski.pluginThemePresetCache.v1` 命中时自动退让至 `yield` 态；通过双层 `WeakMap` 缓存与 `pdfSentinelObs` 实现 O(1) PDF 预览子树隔离（2,000+ 节点滚动零全表扫描、0 次 canvas 遍历、0 次强制布局 #84 / #86），并用作用域属性同步彻底取代全部 5 类 `:has()`；原生联动强对比度、三层 WCV 浏览器开孔、飘雪彩蛋豁免（#64）、`/` 斜杠命令双行折行（#74）与隐藏态三层流光暂停（#65 / #69）。
- **七段式深度调教皮肤、独立「跟随系统」配对与「插件设置」绿框分区**：内置温润耐看的**莫兰迪古典矿物风格**（默认）、现代扁平清爽草木风**「🌱 草墨石砚（`meadow`）」**与**「🌲 幽林深色（`forest-night`）」**、**仿 Claude 书卷暖白（`Absolutely！`）**、**温润书卷夜间（`claude-warm`）**与深海冷碳（`onyx`），并支持一键切回**官方原版风格（`A`）**（补齐 `Google Sans Code` + `PingFang SC` 回退字体栈）；提供独立**「跟随系统 / Follow System」**自由日夜配对开关，以及外观底部独立**「插件设置 / Plugin Settings」绿框分组**，集中管理 Token 统计图标样式（单色线条 `monochrome` / 原色多彩 `color`，兼容别名 `original` #76）、底栏配额按钮显隐（`modules.metricsOfficialBtn`）、默认关闭的侧栏配额卡片开关（`modules.quotaBar`）与默认关闭的「按消耗自动刷新」开关（`quotaBarSmartRefresh`）。
- **输入框底栏融合指标胶囊 + 可选流式官方 CLI 侧栏配额卡片（默认关闭且零载荷注入）**：底栏胶囊精简为 `{tok/s} · {已用}/{上限} [○]`（自动合并重复 `k` 单位、`step_type=23` 压缩附 `已压 / Cmp` 徽标、无干扰渐进绿阶数字 + 上下文三段拆解条），左键点击直接透传唤起 Antigravity 原生官方配额弹窗（可通过外观「插件设置」`modules.metricsOfficialBtn` 独立开关）；左下角**侧栏实时配额卡片**（`modules.quotaBar: false` 默认关闭且守护进程自动裁剪对应 CSS+JS 零注入；开启后零重启即时挂载）纯由守护进程经 macOS 无 Shell 流式 `spawn` + `StringDecoder` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 单实例 drain guard 调用官方公开 CLI `agy usage --json`（收到完整 JSON 即刻返回 #82/#83），支持开启后 `90s` 短冷却会话级冷启动水合（#91）及默认关闭的 `quotaBarSmartRefresh` 用量蓄水池按消耗智能刷新（60k 等效 Token 或 8 次调用 + 8s 停笔防抖 + 180s 冷却 + 跨重置线刷新 + 前台可见挂起，零私有 RPC）。
- **零 CDP 官方原生双入口「Token 统计」Sidecar UI Plugin + 实时主题联动 + 空闲内存回收**：`plugins/chuanban-token-analytics/` 基于官方 `sidecar_sdk` 与 Node `>= 22.13` 原生 `node:sqlite` 只读引擎（默认 100% 离线零网络请求、零后台轮询；面板空闲 `2` 分钟后自动释放内存中的 SQLite 解析缓存，保留 `.cache/` 紧凑磁盘索引实现 ~5 ms 秒开），支持**宿主昼夜与预设切换实时无刷新主题同步（#71，兼容 `oklch()`/`oklab()`/`lab()`/`color()` 与晚挂载握手）**，同时注册 `/pane`（对话右栏 `AUX_PANE`）与 `/global`（主界面全宽 4 列看板 + 左侧扩展栏常驻 `SIDEBAR`，支持外观设置切换单色/原色图标）双入口，并支持通过 **`node install.mjs token-analytics`** 在独立浏览器窗口一键直开；提供 `All / App / Stable / Insiders / CLI` 多端数据源、5 档时间 + **免修饰键多日期并集筛选（#62）**、`step_type=23` 压缩计价、属主独占（`0700`/`0600`）持久化磁盘索引、**2026-12-01 Gemini 4 官方 API 费率**（支持 `tokenPricing` 自定义覆盖）、`/btw` 支线快照去重（#57）及 `[ EN | 中文 ]` 自动联动；仅在用户主动点击「实时配额」时经 macOS 无 Shell 流式 `spawn` 执行官方公开 CLI `agy usage --json`（`60s` 缓存 + `15s` 防抖 + 单实例 drain guard + Loopback CSRF 校验）。
- **母语级全区域汉化（`2.40.0+` + `4,391` 条零冲突精校词典 + Issue #89 权限分段无损汉化 + 原生右键 `REV=3` + Swarm 零闪烁护盾）**：**4,391 条**零冲突词典全面适配 Antigravity `2.40.0+` 与 Insiders（含 Issue #89 全部 9 类 React 分段权限按钮 `#text + <strong> + #text` 零 DOM 改写无损翻译与还原、权限/项目/侧栏状态动态模板、控件作用域短词守卫 `CONTROL_SCOPED_SHORT_WORDS`、遥测隐私文案修正、`/` 斜杠命令 #74 与 Project/SSH #78；保留 Antigravity 原生划词浮窗 `引用 ⌘L | 支线提问 ⌘E` 仅作中文翻译），严格隔离 `Review / Diff` 虚拟化代码行、PDF 预览容器、终端、用户路径/URI/命令、`2.40.0` `sidebar-agent-row-provisioning-status` 及动态文本 `data-testid`；左侧会话栏与 Monaco 原生菜单通过 `Electron Isolated Context` `REV=3` 三级免 GC 钩子实现 100% 汉化闭环；外观面板提供独立 **`[ EN | 中文 ]`** 一键零重刷切换，`doctor` 新增独立 `i18n` 状态诊断段。
- **仿 Claude 紧凑右键浮窗卡片（`2.40.0` 原生菜单无损透传）与 macOS 安全浏览器/外部 IDE 桥接**：接管对话正文、代码块（优先原生 `document.execCommand('copy')` 修复多余换行空格 #65）、网页外链、对话内图片、本地文件胶囊与右侧文件栏、底部输入框右键菜单，完整适配全部浅色与深色预设及中英双语实时切换（`Shift + 右键` 与 13 类编辑区/树形栏直接无损透传给 Antigravity `2.40.0` 原生菜单；`modules.contextMenu: false` 完整剥离）。守护进程自动探测 macOS `/Applications` 与 `~/Applications` 外部编辑器，通过无 Shell `execFile` 安全桥接支持浏览器预览本地 `.html/.pdf/.svg` 或直接跳转外部 IDE 对应行号。
- **极致精简低内存架构、macOS LaunchAgent LWCR 自愈与严格安全边界**：
  - **全链路内存与载荷减负**：移除在线自更新/打包子系统（更新统一通过 `git pull && node install.mjs install`）；构建期预编译 Blink CSS 并压缩 `core/{runtime.js,theme.css,i18n.json}`；守护进程按模块开关动态裁剪载荷（默认关闭 `quotaBar` 零注入且支持外观实时开启热重注；关闭 `metrics` 且未开启 `quotaBarSmartRefresh` 时跳过加载 `node:sqlite`；Swarm `iframe` 裁掉全部组件 CSS 与 5 个非子帧 JS 模块并空闲自动释放）；渲染进程 `<style>` 挂载后立即释放 `boot.cssText` / `boot.customCss` / `boot.i18nDict` 闭包引用并懒构建 i18n 二级索引；
  - **字体、LaunchAgent 自愈与安全红线**：保留 **Cloudflare R2 → GitHub Release → Google Drive** 多源字体下载器与飞书国内高速下载页兜底、**LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈（#79）** 与 M1+M2 自动接管状态机；**严格排除任何私有配额 RPC（侧栏配额卡片仅采用官方公开 `agy usage --json` CLI）与自动发送对话流桥接（持续整块排除 Amark 桥接与引导）**，持续保持 Fail-Closed `core/manifest.json` SHA-256 强校验、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__`、零外部 Python 自动拉起、`--no-service` 无常驻模式及 `0700`/`0600` 属主独占权限收敛。

---

## 🎨 配色体系与实机预览

在「系统设置 → 外观界面」可直接通过七段式胶囊 **`[ A | ✳️ | MO | 🌱 | 🌲 | 📖 | 🌙 ]`** 秒切全局风格，并可开启独立的 **「跟随系统」** 开关自动按 macOS 昼夜自由组合浅色/深色预设，以及通过独立 **`[ EN | 中文 ]`** 按钮一键零重刷切换中英文界面（点击下方缩略图可查看高清原图）：

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <a href="assets/preview-meadow-workbench.png"><img src="assets/preview-meadow-workbench.png" width="100%" alt="草墨石砚主界面与绿色遥测详情卡演示" /></a>
      <p><b><code>🌱</code> 草墨石砚</b> (<code>meadow</code>) — <b>细磨石砚 · 清爽草木现代风</b><br/>极微细磨灰石画布（<code>2560×1792</code> WebP，联动强对比度遮罩与 WCV 浏览器开孔自动退让）配石砚青灰外框、森草绿 <code>1px</code> 扁平输入框与现代无衬线正文（配 macOS 细腻活字润墨与光学字重补偿），胶囊悬停展开全绿色系上下文三段拆解卡。</p>
    </td>
    <td width="50%" valign="top">
      <a href="assets/preview-forest-night-workbench.png"><img src="assets/preview-forest-night-workbench.png" width="100%" alt="幽林深色夜间主界面演示" /></a>
      <p><b><code>🌲</code> 幽林深色</b> (<code>forest-night</code>) — <b>暖松炭黑 · 草木扁平夜间</b><br/>深林松针炭底配苔藓实色浮层、翠草绿点缀与现代无衬线正文，100% 去除毛玻璃与荧光污染，可与任意浅色预设自由日夜配对。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="assets/preview-morandi-workbench.png"><img src="assets/preview-morandi-workbench.png" width="100%" alt="默认莫兰迪古典矿物主界面与遥测详情卡演示" /></a>
      <p><b><code>MO</code> 莫兰迪色</b> (<code>morandi</code> · <em>默认</em>) — <b>暖底冷器 · 耐看静物感</b><br/>暖宣纸浅灰画布搭配亚麻石膏侧栏，对话采用书卷衬线体，输入框与主按钮采用沉稳醒目的烟岚石青单层 <code>2px</code> 合并收口，长时间读写温润不刺眼。</p>
    </td>
    <td width="50%" valign="top">
      <a href="assets/preview-absolutely-workbench.png"><img src="assets/preview-absolutely-workbench.png" width="100%" alt="Absolutely！主题主界面与子 Agent 汉化演示" /></a>
      <p><b><code>✳️</code> Absolutely！</b> (<code>absolutely</code>) — <b>仿 Claude 经典暖白</b><br/>微暖亮白纸面配暖燕麦侧栏，搭配信封火漆暖橙输入框与陶土橙主按钮，明快鲜明，完整覆盖分屏与子 Agent 汉化副栏。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="assets/preview-dark-workbench.png"><img src="assets/preview-dark-workbench.png" width="100%" alt="暖纸深色与深色夜间模式及代码审阅视图" /></a>
      <p><b><code>📖</code> 暖纸深色</b> (<code>claude-warm</code>) / <b><code>🌙</code> 深色</b> (<code>onyx</code>) — <b>经典双夜间模式</b><br/><code>📖</code> 仿 Claude 暖炭纸底配象牙白字色与陶土暖橙点缀，适合夜间沉浸写作；<code>🌙</code> 深海青黛暗底配石青点缀，冷静克制，适合代码 Diff 审阅。</p>
    </td>
    <td width="50%" valign="top">
      <a href="assets/preview-theme-lang-switcher.png"><img src="assets/preview-theme-lang-switcher.png" width="100%" alt="外观皮肤预设与中英语言切换面板" /></a>
      <p><b><code>A</code> 原版配色</b> (<code>native</code>) &amp; <b>外观双切面板</b> — <b>官方直通与插件设置</b><br/><code>A</code> 键 <code>&lt;1ms</code> 旁路补丁配色与自定义字体回归官方原貌（保留汉化与统计可用）；同面板集成「跟随系统」开关、<code>[ EN | 中文 ]</code> 零重刷双切与底部绿框「插件设置」分组（Token 统计图标样式、底栏配额按钮显隐与默认关闭的侧栏官方 CLI 配额卡片）。</p>
    </td>
  </tr>
</table>

---

## 🚀 安装、升级与日常定制

### 一、新用户首次安装
1. **环境准备**：仅支持 **macOS**，需安装 **Node.js `>= 22.0.0`**（推荐 **`>= 22.13.0`** 以启用底栏融合指标胶囊与原生「Token 统计」Sidecar 面板）。必备字体支持脚本**一键自动下载并解压安装**至 `~/Library/Fonts`（默认优先从 **Cloudflare R2** 镜像高速拉取，更纱黑体支持 **Cloudflare R2 → 上游 GitHub Release 镜像 → Google Drive** 多源自动回退与 SHA-256 校验，规避 Google Drive 公开文件配额超限）；**若身处中国大陆境内且终端下载遇阻、速度过慢或需事后补装修复字体**，可直接用浏览器免代理打开 **[飞书国内高速字体下载页](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc)**（图文说明见 **[飞书主题整体落地页](https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd)**）手动下载，缺少更纱黑体亦可使用 `brew install --cask font-sarasa-gothic`。

#### 方式 A：AI Agent 一键安装（推荐）
将以下引导词发给你的 AI Agent（Antigravity / Claude Code / Codex / Cursor 等）：

> **💬 复制发给 Agent（新用户一键安装）**：  
> 请帮我克隆 `https://github.com/henrychou0312/chuanban-antigravity-theme.git`（或读取我已下载解压的补丁目录），先完整阅读仓库内的 `SKILL.md`，再按以下顺序部署并处理边缘情况：  
> 1. 若本机有 `nvm` / `fnm` / `volta`，优先切换至 `Node >= 22.13.0` 执行命令；运行 `node install.mjs doctor` 检查 `fonts.allRequiredInstalled` 与 `launchAgent` 状态。  
> 2. 若缺少字体（需 `Anthropic Serif`、`Anthropic Mono` 与更纱黑体）：
>    - 若我本地已下载好字体目录或 `.zip`，直接执行 `node install.mjs install-fonts --from "<字体目录或.zip路径>"`（支持自动解压目录内多个 `.zip` 并安装至 `~/Library/Fonts`）；
>    - 若本地尚未下载，**直接执行 `node install.mjs install-fonts --auto-download`**，脚本会自动下载缺失的 `Anthropic Serif/Mono` 与 `170 MB` 精简拆分版更纱黑体 `.zip`（多源回退 + SHA-256 校验）并完成安装；
>    - **若我在中国大陆境内导致终端下载遇阻、超时或速度过慢**，请勿反复卡死重试，直接推荐我在浏览器免代理打开 **[飞书国内免代理字体下载页 (`feishu.cn`)](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc)**（海外网络亦可用 [Cloudflare R2 直链](https://img.chuanban.cc/fonts/chuanban-suite/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip)、[GitHub Release 镜像 (`fonts-sarasa-v1.0.43`)](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/releases/tag/fonts-sarasa-v1.0.43) 或 Google Drive）将页面内全部字体与 `.zip` 下载到同一文件夹（无需手动解压），再交由 `install-fonts --from "<下载目录>"` 一键安装（缺少更纱亦可用 `brew install --cask font-sarasa-gothic`）。
> 3. 运行 `node install.mjs install` 完成安装（自动部署内核与 `~/.gemini/config/plugins/` 下两套官方原生插件 `chuanban-antigravity-themes` 与 `chuanban-token-analytics`，安全默认开启官方上下文与配额指示器并自动备份清理 `user/custom.css` 中早期遗留的旧配额试验块；默认启用 `"morandi"` 莫兰迪风格，亦可传 `--preset meadow --dark-preset forest-night`；在外部终端运行且客户端空闲时会自动接管重启挂接 CDP 端口；若不希望注册 LaunchAgent 后台常驻服务，可改用 `node install.mjs install --no-service`）。  
> 4. 检查输出中的 `cdpStatus`：若仍为 `"missing_opt_in_flag"`（如当前在 Antigravity 内部 Agent 会话中自动暂缓了接管），**请勿执行 `--force` 强行重启自断会话**，只需把空闲时执行的命令 `node ~/.gemini/antigravity/theme-patch/install.mjs relaunch`（或提示我直接手动退出重开一次 Antigravity）发给我即可。  
> 5. 在端口就绪后运行 `node install.mjs verify`，确认 `"ok": true`、`"themeStyle": true`（`live.state.hasStyle: true`、`dictCount: 4391`）且 `fonts.allRequiredInstalled: true` 即完成验收。

#### 方式 B：手动终端安装（macOS）
在 macOS 终端（Terminal / iTerm2）中按顺序执行：

```bash
# 1. 克隆本仓库并进入目录
git clone https://github.com/henrychou0312/chuanban-antigravity-theme.git
cd chuanban-antigravity-theme

# 2. 检查 Node 版本（需 >= 22.0.0，推荐 >= 22.13.0）与当前环境/字体/LaunchAgent/i18n 状态
node -v
node install.mjs doctor

# 3. 一键自动下载并安装缺失字体至 ~/Library/Fonts（默认 R2 → GitHub Release → Google Drive 多源回退 + SHA-256 校验）
node install.mjs install-fonts --auto-download
# 如需指定优先镜像源：
# node install.mjs install-fonts --auto-download --mirror github-release
# 若本地已从飞书国内镜像页下载好字体目录或 .zip 压缩包，直接指定路径一键解压安装：
# node install.mjs install-fonts --from ~/Downloads/<字体目录或.zip路径>
# 若仅缺更纱黑体，也可通过 Homebrew 安装：
# brew install --cask font-sarasa-gothic

# 4. 安装内核、官方原生双插件与 LaunchAgent 常驻服务（内置 LWCR 自愈；外部终端运行且客户端空闲时将自动完成 CDP 接管重启；可选 --preset meadow --dark-preset forest-night）
node install.mjs install
# 如不希望注册后台常驻服务，可改用无常驻模式（后续按需手动运行 daemon.mjs）：
# node install.mjs install --no-service

# 5. 若上一步因存在活跃对话而暂缓接管（cdpStatus 为 "missing_opt_in_flag"），在 Antigravity 空闲时补挂调试端口重启：
node ~/.gemini/antigravity/theme-patch/install.mjs relaunch

# 6. 实机注入验收（确认 "ok": true、"themeStyle": true、dictCount: 4391 且 fonts.allRequiredInstalled: true）
node ~/.gemini/antigravity/theme-patch/install.mjs verify

# 可选：随时在独立浏览器窗口直开「Token 统计」看板（无需 Antigravity 打开，亦支持查看 CLI 消耗）
node ~/.gemini/antigravity/theme-patch/install.mjs token-analytics
```

> 如需临时卸载并即时还原原版界面，运行 `node ~/.gemini/antigravity/theme-patch/install.mjs uninstall`（同步移除托管的官方原生插件、精准回滚由补丁开启的 `contextUsageIndicatorEnabled` 默认值与由补丁写入的 `argv.json` 调试端口并清理 `.cache/`，保留 `~/.gemini/antigravity/theme-patch/user/` 配置）；如需退回上一版本内核，运行 `node ~/.gemini/antigravity/theme-patch/install.mjs rollback`。

### 二、老用户升级（精简零联网自更新，直接 `git pull` + `install`）
为降低代码体积、消除后台定时联网检测并减少运行时内存占用，本仓已移除在线自更新模块；老用户只需在本地仓库拉取最新代码并重新执行 `install` 即可无损升级（自动备份旧 `core/`、同步最新 `plugins/*` 原生插件、自愈 LaunchAgent LWCR 签名并 100% 保留 `user/` 配置与原有 `--no-service` 状态）：

```bash
cd chuanban-antigravity-theme
git pull
node install.mjs install
```

> **💬 复制发给 Agent（老用户无缝升级）**：  
> 请帮我拉取最新的 `https://github.com/henrychou0312/chuanban-antigravity-theme.git`（或读取最新解压目录），阅读其中的 `SKILL.md` 后直接运行 `node install.mjs install` 升级至 `v6.3.16` macOS 精简低内存安全版（自动部署最新 `chuanban-antigravity-themes` 与 `chuanban-token-analytics` 原生插件、自愈 LaunchAgent LWCR 签名并保留我原有的 `user/` 配置）。若安装后 `cdpStatus` 为 `"missing_opt_in_flag"` 且你正在 Antigravity 内部会话中运行，请勿直接中断当前对话，告诉我空闲时运行 `node ~/.gemini/antigravity/theme-patch/install.mjs relaunch`（或手动重开一次客户端）即可；端口已就绪则直接运行 `node install.mjs verify` 确认 `"ok": true`、`"themeStyle": true`、`"dictCount": 4391` 且 `fonts.allRequiredInstalled: true` 完成验收。

### 三、日常定制与排障话术
- **🎨 切换风格、跟随系统、语言、插件设置或微调字号**：日常切换 7 套风格、开关「跟随系统」、切换中英文，以及在底部绿框**「插件设置」**切换 Token 统计图标样式（单色线条 / 原色多彩）、开关底栏配额按钮、按需开启左侧栏官方 CLI 实时配额卡片与可选「按消耗自动刷新（`quotaBarSmartRefresh`）」均可直接在「系统设置 → 外观界面」即时操作（点击左侧扩展栏原生图标打开 Token 统计，亦可在终端随时运行 `node ~/.gemini/antigravity/theme-patch/install.mjs token-analytics` 独立浏览器打开）；如需修改扩展预设（`"claude-desktop-purewhite"` / `"vintage-deep"`）、自定义离线 API 估价费率（`tokenPricing`）、跳过自动开启原生配额指示器（`"modules": { "autoEnableContextUsageIndicator": false }`）、关闭底栏指标胶囊进一步节省内存并跳过加载 `node:sqlite`（`"modules": { "metrics": false }`）、关闭渲染轻量护盾（`"modules": { "perfShield": false }`）、关闭主题右键菜单（`"modules": { "contextMenu": false }`）、切换旧版全量指标胶囊（`"metricsMode": "full"`）或调大 `"--ag-chat-font-size"`，可让 Agent 按 `SKILL.md` 修改 `~/.gemini/antigravity/theme-patch/user/config.json`。
- **🇨🇳 自定义词条覆盖**：在 `~/.gemini/antigravity/theme-patch/user/i18n.override.json` 中写入 `"英文原词": "自定义中文"`，保存后 `2.5s` 内热生效（同时对主界面与原生/自绘右键菜单均拥有最高优先级）。
- **🔤 字体缺失或事后重新修复安装**：若首次安装跳过了字体或更换新电脑，可在浏览器免代理打开 **[飞书国内免代理字体下载页](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc)** 将全部字体文件下载到同一目录（无需解压），再让 Agent 运行 `node ~/.gemini/antigravity/theme-patch/install.mjs install-fonts --from "<下载目录>"` 一键补装。
- **🔍 故障定界、LaunchAgent LWCR 自愈、`i18n` 诊断、回滚与卸载**：若 Homebrew 升级 `node` 后后台守护异常，运行 `node ~/.gemini/antigravity/theme-patch/install.mjs doctor` 检查 `launchAgent` 与 `i18n` 段，重新运行 `node ~/.gemini/antigravity/theme-patch/install.mjs install` 即可自动完成 `bootout` + `bootstrap` 签名自愈；可让 Agent 依次运行 `node install.mjs doctor`（源码目录运行会自动校验 `coreIntegrity.sourceSync` 并输出 `launchAgent`、`officialPlugins`、`contextUsageIndicator` 与 `i18n` 实时汉化状态）与 `node install.mjs verify --safe-mode` 排查配置冲突；退回上一版本运行 `node install.mjs rollback`，彻底卸载还原运行 `node install.mjs uninstall`。
  - *注：若客户端冷启动后偶发未显示 `Remote`（远程）入口，属官方 `language_server` 冷启动兜底包竞态（补丁已内置空输入态自动自愈；若启动瞬间正在输入触发了草稿保护，按 `Cmd + Shift + R` 刷新一次即可恢复）。*

---

## 🌱 社区衍生扩展（macOS 原生插件生态索引）

本仓库定位为极简、安全的 **macOS 外观与汉化底座**。对于采用 Antigravity 官方原生 `~/.gemini/config/plugins/` 格式且与 `theme-patch/` 完全解耦的 macOS 社区插件，可按需独立加装：

- **右侧栏双栏文献阅读、编辑与划词引用工作台 — [`guiyulou/guiyulou-antigravity-sidebar`](https://github.com/guiyulou/guiyulou-antigravity-sidebar)**（by [@guiyulou](https://github.com/guiyulou)）：
  - 原生支持 macOS，可在对话右侧副栏浏览文件树、双栏对照阅读 PDF 与编辑 Markdown / LaTeX / 代码、划词插入 `[Ref n]` 引用并自动继承本补丁配色；部署位置为 `~/.gemini/config/plugins/guiyulou-antigravity-sidebar/`，与本主题补丁互不干扰（注意：**切勿在面板内直接预览来源不明的本地 HTML 文件**；主仓仅做生态索引，不对其后续代码变更与本地文件服务安全性承担担保）。
- **关于本仓合规边界与持续排除的高风险能力**：
  - 上游 **`v6.3.6`（#75）已 100% 移除**早先 `v6.3.2` 通过 React Fiber 调用私有 RPC `retrieveUserQuotaSummary` 的实现，将左下角侧栏配额卡片全面重构为由守护进程经无 Shell 流式 `spawn` 调用官方公开 `agy usage --json` CLI 驱动；该合规实现以**默认关闭且零载荷注入（`modules.quotaBar: false`、`quotaBarSmartRefresh: false`）**方式纳入本仓，可在外观界面「插件设置」按需开启；
  - 上游 `v6.1.4 ~ v6.3.16` 中涉及自动操控对话流与宿主文件状态桥接的 **Amark 桥接及引导**，以及依赖 **`user/custom.js`** 动态 JS 注入的第三方脚本，仍依据本安全加固版核心开发红线**持续整块排除**（本内核保留 `[data-ag-plugin-ui]` / `[data-ag-no-i18n]` / `[data-ag-sb-ui]` / `[data-ag-quota-ui]` 隔离属性的原生免误翻与观察器快速旁路支持）。

---

## 🛡️ 开发红线、安全边界与免责声明

- **开发红线与本仓库安全加固约束**：本仓库仅维护 **macOS 专属**纯视觉、排版、汉化与本地只读统计功能，**坚决不加入**任何自动发送消息/操控对话流（持续整块排除上游 Amark 提示词注入、自动点击发送桥接及引导）、绕过配额或模型限制、拦截或篡改网络请求与请求头、读取/导出 OAuth 凭据、调用私有配额接口（`08b-sidebar-quota.js` 与 Token 统计看板均仅经无 Shell 流式 `spawn` 调用官方公开 `agy usage --json` CLI，零 React Fiber 窃取、零私有 RPC，且默认关闭零注入）、屏蔽官方遥测，以及修改/破解客户端 `.asar` 或二进制签名的功能；并在此基础上保持**零后台自动联网更新**（已移除在线自更新子系统，统一通过 `git pull && node install.mjs install` 更新）、**零动态前端 JS 注入**（已移除 `user/custom.js`、`new Function` 与 `window.__AG_PATCH_CTX__`）、**零外部脚本自动拉起**（已移除 `antigravity-zh-title-patch.py`）、**安装/回滚/守护全链路 `core/manifest.json` SHA-256 强校验（Fail-Closed）**、**配置文件损坏安全降级（Fail-Safe）**、**CDP 严格 URL 来源边界与主帧默认执行上下文绑定隔离**、**默认纯离线只读 Sidecar（Loopback CSRF 校验 + `0700`/`0600` 属主独占索引缓存 + 空闲 `2min` 内存回收）**、**无 Shell `execFile` 白名单外部桥接**、**`0700`/`0600` 属主独占权限收敛且严格尊重只读 `user/` 目录**、**升级保留 `--no-service` / 手动禁用状态**及**卸载精准回滚补丁写入的宿主配置（含 `argv.json` 调试端口）**。
- **合规边界与免责声明**：本项目为独立的非官方社区视觉、汉化与本地只读统计辅助补丁，与 Google 没有任何关联、背书或合作关系。鉴于商业客户端软件服务条款（ToS）对运行时前端修改存在字面灰区，且官方客户端策略与调试端口机制可能随时变更，本项目按「现状（AS IS）」提供，不对其长期可用性或合规状态作任何担保；使用者需自行评估并承担相应风险，亦可随时运行 `node install.mjs uninstall` 彻底卸载并还原为官方原版状态。

---

## 🔗 资源入口

| 入口 | 地址 | 说明 |
| :--- | :--- | :--- |
| **1. 飞书国内免代理镜像（中国大陆推荐）** | [**飞书主题图文落地页**](https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd) · [**配套字体国内高速下载页**](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc) | 面向中国大陆用户的免登录、免代理直连通道：落地页提供完整图文预览与部署指引；字体下载页内嵌 `Anthropic Serif/Mono` 与更纱黑体拆分包共 5 张直下卡片，浏览器满速下载至同一目录后交由 `install-fonts --from` 即可自动解压安装至 `~/Library/Fonts`。 |
| **2. 脚本自动多源镜像（防配额超限）** | [**Cloudflare R2 更纱拆分包**](https://img.chuanban.cc/fonts/chuanban-suite/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip) · [**上游 GitHub Release 镜像**](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/releases/tag/fonts-sarasa-v1.0.43) | `install.mjs --auto-download` 默认走 **Cloudflare R2 → 上游 GitHub Release → Google Drive** 多源自动回退并做二进制魔数与 **SHA-256** 双校验，规避 Google Drive 公开大文件 24 小时下载配额超限（macOS 更纱黑体亦可直接 `brew install --cask font-sarasa-gothic`）。 |
| **3. Google Drive 资源包（海外备用源）** | [**Google Drive 共享文件夹**](https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC) | 含必备字体备用文件：`AnthropicSerif-Regular/Bold.ttf`、`AnthropicMono-Regular.ttf`、[`Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`](https://drive.google.com/file/d/1iVVvZXtwUcDiHy42tJ25X6N-JlOf3l7A/view?usp=sharing) 及可选 `Sarasa-SuperTTC.ttc`。 |
| **4. GitHub 代码仓库** | [**本仓 macOS 安全加固版**](https://github.com/henrychou0312/chuanban-antigravity-theme) · [**上游中文主仓**](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) · [**上游 Global 英文轻仓**](https://github.com/Anarcadia/chuanban-antigravity-theme) | 本仓库包含 macOS 专属精简低内存安全加固版同源令牌 `tokens/`、原生双插件 `plugins/`、模块化源码 `src/`、只读内核 `core/`、个人改装层 `user/`、构建验证脚本 `scripts/`、生命周期 CLI `install.mjs`、[`SKILL.md`](https://github.com/henrychou0312/chuanban-antigravity-theme/blob/main/SKILL.md) 与 [`CHANGELOG.md`](CHANGELOG.md)（同步上游至 `v6.3.16`）。 |
| **5. Notion 引导页（上游参考）** | [**chuanban-antigravity-theme-patch**](https://chuanban.notion.site/chuanban-antigravity-theme-patch-db7c5846f37546be9481cd791aed0554) | 上游原作者图文说明与安装引导海外镜像页（实际部署请以本仓库 `README.md` 与 `SKILL.md` 为准）。 |

---

## 🕒 近期版本演进（完整记录见 [`CHANGELOG.md`](CHANGELOG.md)）

- **v6.3.16-macos-slim（2026-12-12 · 同步上游 `v6.3.11 ~ v6.3.16` 与全链路安全加固）**
  - 完整同步上游 `v6.3.11` ~ `v6.3.16` 全部 macOS 适用更新（显式跳过仅服务已移除在线自更新器的 `v6.3.13` 及全部 Windows / Linux / Amark 专属代码，完整保留 PR #13 精简低内存架构）：清零全部 CSS `:has()` 与 `THEME_ONLY_CSS` `:nth-*/:empty`（落地 `scripts/build.mjs` 永久硬门禁）并建立统一 O(1) 分层 PDF 预览隔离（#84 / #86）；升级守护进程与 Sidecar `agy usage --json` 为 macOS 流式 `spawn` + `StringDecoder` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 单实例 drain guard，新增开启卡片后的 `90s` 会话级冷启动水合（#91）与默认关闭的 `quotaBarSmartRefresh` 按消耗智能刷新蓄水池（支持 `modules.metrics: false` 下按需懒加载 `node:sqlite`）；全面适配 **Antigravity `2.40.0+`**（`Shift+右键` 与 13 项 `PASS_THROUGH_SEL` 无损透传原生菜单、`sidebar-agent-row-provisioning-status` 免翻隔离、零冲突词典扩充至 **`4,391` 条**、Issue #89 全部 9 类 React 分段权限按钮无损翻译与控件短词守卫，以及 `install.mjs doctor` 独立 `i18n` 状态诊断段）；完成 9 项安全与生命周期深度加固（安装/回滚四文件 SHA-256 强校验与原子回滚、普通升级保留 `--no-service`/手动关闭的 LaunchAgent、损坏 `user/config.json` 安全关闭降级、全路径尊重只读 `user/` 目录权限、CDP 严格 URL 来源与主帧默认上下文绑定隔离、禁用态免重复全量下发、统一 `tokenIconStyle` 的 `color`/`original` 取值及卸载精准回滚补丁写入的 `argv.json` 调试端口）。
- **v6.3.10-macos-slim（2026-12-09 · 仓库瘦身与运行时低内存深度优化）**
  - 移除在线自更新、24h 联网检测与 `dist/` 打包子系统（`install.mjs upgrade` / `pack`、守护更新检测与外观更新 UI，更新统一走 `git pull && node install.mjs install`）并清理 `08-context-menu.js` 死代码，追踪代码净减 **`-11,348` 行（`-16.1%`）**（`install.mjs` `-31.0%`、`core/runtime.js` `-22.7%`、`core/daemon.mjs` `-17.0%`）；将 Blink CSS 分桶编译前移至构建期（`scripts/lib-css-optimize.mjs`）并叠加无损压缩与紧凑 JSON/JS 编译；落地按模块动态裁剪载荷（默认关闭 `quotaBar` 零注入且支持外观实时开启热重注；Swarm `iframe` 裁掉全部组件 CSS 与 5 个非子帧 JS 模块，单窗注入 **`-31.9%`**、每个 Swarm `iframe` **`-49.7%`**）、渲染进程挂载后立即释放 `boot.cssText`/`boot.i18nDict` 闭包引用并懒构建 i18n 二级索引、守护进程按需懒构建/释放 `iframe` 载荷（稳态缓存堆 **`-64.5%`**）与 `MAX_METRICS_CACHE_SIZE: 30→10` 空闲清空，以及 Token 统计 Sidecar `120s` 空闲内存缓存回收。
- **v6.3.10（2026-12-08 · macOS 安全精简版同步上游 `v6.3.4 ~ v6.3.10`）**
  - 完整同步上游 `v6.3.4` ~ `v6.3.10`（9 个提交）全部 macOS 适用更新（直接忽略全部 Windows / Linux / Amark 专属代码）：全面适配 **Antigravity `2.39.0+` / Insiders**（`button[aria-label*="New tab" i]` 大小写不敏感匹配、新增 4 项动态文本 `data-testid` 免翻隔离、`/` 斜杠命令双行折行 #74 与内凹槽光影、`native` 原版字体栈补齐 `Google Sans Code` + `PingFang SC`，零冲突词典扩充至 **`2,438` 条**）；根治「Token 统计」Sidecar 连续切换主题失效（#71，兼容 `oklch()`/`oklab()`/`lab()`/`color()`、晚挂载握手与 `styles.css` 深色兜底）；外观底部新增绿框**「插件设置」**分组，集中管理 Token 统计侧栏单色/原色图标（#76）、底栏配额按钮显隐（`modules.metricsOfficialBtn`）、侧栏配额卡片开关（`modules.quotaBar`）与热升级入口，并清理设置栏冗余注入按钮；**合规纳入上游 `v6.3.6`（#75）彻底剔除 React Fiber 与私有 RPC 后改由官方公开 `agy usage --json` CLI 驱动的侧栏实时配额卡片**（默认关闭 `modules.quotaBar: false`，兼容 `2.39+` 行容器、Card Fade #80 / F-W6310-2 特异性守卫与 `user/custom.css` 旧试验块 `0700`/`0600` 自动备份清理 #81）；新增 **macOS LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈与 `doctor` 健康诊断（#79）** 及 `relaunch` 停进程前目标 `.app` 预检，并补齐 5 套自动化回归验证脚本。
- **v6.3.3（2026-12-04 · macOS 安全精简版同步上游 `v6.2.2 ~ v6.3.3`）**
  - 完整同步上游 `v6.2.2` ~ `v6.3.3` 全部 macOS 适用更新（直接忽略 Windows / Linux 专属代码，并依据核心安全红线**主动排除上游 `v6.3.2` 调用内部私有 RPC `retrieveUserQuotaSummary` 的左下角侧栏配额卡片 `08b-sidebar-quota.js`** 与 Amark 对话流桥接）：全面适配 **Antigravity `2.38.0+`**（修复飘雪彩蛋层遮挡输入框 #64、用 `body[data-ag-has-chat-wallpaper="1"]` 替换根级 `:has()` 彻底根治侧栏 PDF 卡顿 #61、修复后台三层流光晃动 #65/#69 与右键原生复制换行 #65、优化模型选择器思考强度间距、零冲突词典扩充至 **`2,410` 条**并新增 `[data-testid="context-usage-panel"]` 作用域汉化与 8 项免翻隔离）；底栏升级为紧凑融合胶囊（`{tok/s} · {已用}/{上限} [○]` + 无干扰绿阶数字 + 上下文三段拆解条 + 点击直达原生官方配额弹窗），安装时安全默认开启官方 `contextUsageIndicatorEnabled` 并支持 `uninstall` 精准回滚；「Token 统计」原生 Sidecar 新增多彩图标 `assets/logo.svg`、`All / App / Stable / Insiders / CLI` 多端数据源、`step_type=23` 压缩计价、私有（`0700`/`0600`）持久化磁盘索引、免修饰键多日期并集联动筛选（#62）、2026-12-01 最新 Gemini 4 官方 API 费率（#67）、按需手动调用官方公开 `agy usage --json` CLI 及 `node install.mjs token-analytics` 独立浏览器模式；重构 macOS M1+M2 自动接管状态机（外部终端 `install` 空闲自动接管 + 非拉黑 WAL 增量暂缓 + `35s~120s` 自适应窗口 + 连续未确认失败 3 次才熔断 + 双通道独立接力 + 清理旧 `__/` 标签）并新增 `minInsidersBuild` 区分正式版与 macOS Insiders 构建号分通道更新校验（#60）。
- **v6.2.1（2026-12-02 · macOS 安全精简版同步上游 `v6.1.4 ~ v6.2.1`）**
  - 完整同步上游 `v6.1.4` ~ `v6.2.1` 全部 macOS 适用更新（直接忽略全部 Windows / Linux 专属代码，并依据核心安全红线**整块排除上游 Amark 提示词注入与自动发送对话流桥接**）：全面重构为「同源令牌 SSoT (`tokens/`) + 原生双插件 (`plugins/`) + 零静态色表双态变量注入 (`bridge` ↔ `yield`)」三层架构，8 套皮肤统一为 18 槽 `seeds` + 18 槽 `syntax` + `2560×1792` 草墨石砚 WebP 壁纸，`core/theme.css` 瘦身 `-68%` 至 `~79 KB`，原生联动 Antigravity `2.37.0` 强对比度遮罩与三层 WCV 浏览器开孔透明自适应，零冲突词典扩充至 **`2,392` 条**；「Token 统计」正式升级为零 CDP 官方原生双入口 Sidecar UI Plugin（`/pane` 对话右侧栏 + `/global` 主界面全宽/左栏常驻，内置 100% 离线官方 API 估价与 `tokenPricing` 自定义覆盖、`/btw` 快照双层去重 #57 及 `[ EN | 中文 ]` 自动联动），由 `install.mjs` 全生命周期安全纳管；同步合入主页零迟滞弹出与 CSS 二期减税、最大化副栏展开态悬浮输入框圆角/投影修复以及 M2 更新后按通道双态冷却与窗内暂缓修复。
- **v6.1.3（2026-11-30 · macOS 安全精简版同步上游 `v6.0.7 ~ v6.1.3`）**
  - 完整同步上游 `v6.0.7`、`v6.1.0`、`v6.1.1`、`v6.1.2` 与 `v6.1.3` 全部 macOS 适用更新（直接忽略 Windows / Linux / WSL2 与 `custom.js` 专属代码，热升级源严格锁定本仓库 GitHub Releases 并强校验 `platform: "darwin"` 与保留 `--no-service`）：新增现代扁平草木双皮肤**「🌱 草墨石砚 (`meadow`)」**（无损细磨石灰石微肌理 + 无衬线正文 + 全绿遥测卡）与**「🌲 幽林深色 (`forest-night`)」**，外观面板升级为七段式 **`[ A | ✳️ | MO | 🌱 | 🌲 | 📖 | 🌙 ]`** 自由日夜配对并新增两张实机预览图；适配 Antigravity `2.36.0`（最大化副栏悬浮胶囊圆角、`@layer base` 气泡代码底色、设置搜索与 Token 统计联动、零冲突词典扩充至 **`2,371` 条**）；重构渲染管线落地 Blink 哈希分桶等价解包编译（`optimizeCssForBlinkBuckets`）、6 张样式表冷热分片、border-box 零回流胶囊观测与 `modules.perfShield` 轻量护盾；新增本仓隔离的低频更新检测、外观一键热升级、SemVer 2.0 `-rc.N` 隔离、确定性构建与两阶段验活回滚；在 `v6.1.3` 根治系统设置「对话管理 → 展开明细」偶发误跳「Token 统计」与 Base UI 弹窗关闭态驻留缺陷（同步修复上游 `rollback` 未定义 `compareSemver` 调用）。
- **v6.0.6（2026-11-27 · macOS 安全精简版同步上游 `v6.0.5 ~ v6.0.6`）**
  - 同步上游 `v6.0.5` 与 `v6.0.6` 全部 macOS 适用更新（直接忽略 Windows + WSL2 UNC 退避/暂存 LRU 专属代码，保留零 `custom.js` 与 Fail-Closed SHA-256 安全加固）：修复 `Review / Working Directory / Agent Edits` Diff 视图虚拟化代码行（`.code-line .line-content` / `.code-line .token` / `.view-lines`）被误翻为中文的问题（同步上游 #50、#51，含旧配置自动迁移、升级原位去重热恢复与三处全局 `MutationObserver` 快速短路）；修复深色模式下点击「A 原版配色」残留原生深色及关闭「跟随系统」状态机缺口（同步上游 #48）；补齐 `2.35.2` 模型选择器 `Leaving Soon` 徽标与 `Leaving on <Date>` 动态提示（零冲突词典扩充至 **`2,228` 条**，同步上游 #47）及 5 项动态用户内容免翻排除；完成「Token 统计」整套面板 `[ EN | 中文 ]` 双语化、`Claude & GPT` 配额池标注与并发刷新自等待死锁/前台抢占修复；原生右键菜单钩子升级至 `REV=3`（`reqId` 防串包 + 10 分钟 TTL 自动恢复熔断 + 打通 `i18n.override.json` 至自绘右键浮窗），并修复 Swarm `<select>` 选中值重置与跨仓切回 `installedLocale` 自愈。
- **v6.0.4（2026-11-25 · macOS 安全精简版同步上游 `v6.0.4`）**
  - 同步上游 `v6.0.4` 全部 macOS 适用更新（忽略全部 Windows/Linux 专属代码，保留零 `custom.js` 与 Fail-Closed SHA-256 安全加固）：适配 Antigravity `2.35.2` 运行期模型选择器解锁与尾注解析，零冲突基准词典扩充至 **`2,226` 条**；新增 Electron 原生右键菜单（`showContextMenu`）跨隔离世界三级零 GC 汉化（同步上游 #44，尊重 `i18n.override.json` 并豁免用户分组/项目名）；新增仿 Claude 紧凑右键浮窗卡片、全场景汉化与 macOS 无 Shell `execFile` 安全浏览器/外部 IDE 桥接（同步上游 #46，支持 `Shift + 右键` 透传原生菜单与 `modules.contextMenu: false` 载荷裁剪，外部 IDE 探测缓存以 `0600` 原子落盘至 `.cache/external-editors.json`）；字体自动下载升级为 **Cloudflare R2 → 上游 GitHub Release (`fonts-sarasa-v1.0.43`) → Google Drive** 多源熔断回退 + **SHA-256** 强校验（新增 `--mirror` / `--mirror-order` 参数），并补充中国大陆免代理**飞书字体下载页**与落地页兜底 SOP。
- **v6.0.3（2026-11-24 · macOS 安全精简版同步上游 `v6.0.2 ~ v6.0.3`）**
  - 同步上游 `v6.0.2` 与 `v6.0.3` 全部 macOS 适用更新（忽略全部 Windows/Linux 专属变更，保留零 `custom.js` 与 Fail-Closed SHA-256 安全加固）：适配 Antigravity `2.35.1`（`2,210` 条零冲突汉化 + Swarm `1.5s` 轮询实例级零闪烁护盾）；外观面板新增独立**「跟随系统 / Follow System」**日夜配对开关及 Swarm 原版档双向极性同步；底栏指标胶囊新增 `260ms` 悬浮意图防误触与 Remote SSH 无本地库（`dbFound: false`）自动隐身修复（upstream #38）；升级「Token 统计」为 `@container` `4:3` 响应式等高布局、`subgrid` 对齐、55 模型映射（`TA_CACHE_SCHEMA_REV = 5`）、`Claude` 共享配额池与 Swarm `@worker` 归因；新增 `download-fonts` / `install-fonts --auto-download` 直链下载器与 `.zip` 自动解压（macOS `curl`/`fetch` + `unzip`/`ditto` + `0700` 暂存目录与符号链接隔离）、`doctor` `sourceSync` 同步检查及 macOS `relaunch`/`M2` 启动参数与代理保留。
- **v6.0.1（2026-11-23 · macOS 安全精简版同步上游 `v6.0.1`）**
  - 同步上游 `v6.0.1` 实时指标胶囊自愈加固更新：新增订阅回执自愈重试与守护进程 `syncMetricsForSession` 单飞合并锁，彻底解决新建会话/跨窗切换偶发不显示指标问题；新增零流式开销输入框结构观察器，在 `Swarm` / Artifact 侧栏或权限卡触发 React 重建输入框时单帧自动补挂胶囊；新开会话首轮生成期间展示 `采样中…` / `Measuring…` 低干扰占位并在停笔瞬间（`100ms`）主动拉取 SQLite 指标，同时优先匹配 `conversation-view` 防止内层非 UUID 属性遮蔽。
- **v6.0.0（2026-11-23 · macOS 安全精简版同步上游 `v6.0.0` 及后续修复 `29df839`）**
  - 完整同步上游 `v6.0.0` 全部 macOS 适用更新（直接忽略 Windows 专属变更），保留 macOS-only 精简与运行时安全加固：默认切换至全新**莫兰迪古典矿物风格（`morandi`）**与单层 `2px` 合并输入框（升级时 `"high-contrast"` 自动平滑迁移至 `"morandi"`）；外观面板升级为五段式胶囊 **`[ A | ✳️ | MO | 📖 | 🌙 ]`**（`<1ms` 硬件级原版配色旁路、`#ag-font-faces` 常驻防缺字、`📖 暖纸深色` 保留经典 Claude 暖炭配色）与独立 **`[ EN | 中文 ]`** 零重刷语言切换（`EN` 态观察器零开销休眠）；词典扩充至 **`1,965` 条**（补齐子 Agent / Swarm 副栏并修复 `(12s)` 耗时误伤）；指标胶囊升级为上下文圆环 + 精简 4 行中英双语悬停卡（可选 `"metricsMode": "full"` 切回全量行内显示）；清除 `body:has()` 与全局 `:nth-child():has()` 并加固外部配置变更广播与 `0600` 原子落盘。
- **v5.5.5（2026-11-22 · macOS 安全精简版同步上游 `v5.5.1 ~ v5.5.5`）**
  - 新增「系统设置 → 本地扩展 → Token 统计」增量 SQLite 归因面板与 `.cache/` 私有（`0700`/`0600`）持久化索引；适配 Antigravity `2.34.0` 与 `1,942` 条词典；新增 Browser 级 CDP 事件发现、`SingletonLock` 零子进程空闲预检、`resolveStableNodeExecPath()` 稳定 Homebrew/`fnm` Node 软链、渲染器热路径减负、异常落盘与 MIT `LICENSE`。
- **v5.5.0（2026-11-19 · macOS 安全精简版）**
  - 精简为 macOS 专属安全加固版：落地单图标纯净模式 + `M2` 零侵入 CDP 启动接力与 `--no-service` 无常驻安装；移除 `user/custom.js`（`new Function`）与外部 `antigravity-zh-title-patch.py` 自动执行；新增守护进程运行时 `core/manifest.json` SHA-256 强校验与 `0700`/`0600` 权限收敛；UI 西文切换至 `Google Sans Flex` 可变字体引擎 × `AgSarasaUI` 更纱黑体字重桥接。

---

## 📄 开源协议

本项目基于上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) 精简与安全加固，遵循 **[MIT License](LICENSE)** 开源许可协议。
