<div align="center">
  <img alt="wuaihot logo" height="108" src="./public/ico/wuaihot.svg" width="108" />
  <h1>wuaihot · 吾爱热榜</h1>
  <p><strong>一站看全网 · 现代开源多平台热点与趋势聚合前端</strong></p>
  <p>聚合全网热搜、科技开发者榜单、AI 行业动态、AI 额度重置雷达与跨平台专题榜单，强调来源清晰、扁平低干扰界面、多语言 SEO 与完全可替换的开源独立架构。</p>

  <p>
    <a href="https://github.com/wuaihot/wuaihot/releases"><img alt="Release" src="https://img.shields.io/github/v/release/wuaihot/wuaihot?style=flat-square&color=d93025" /></a>
    <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/License-MIT-2f855a?style=flat-square" /></a>
    <img alt="Vue 3" src="https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vuedotjs&logoColor=white" />
    <img alt="Vite" src="https://img.shields.io/badge/Vite-4-646cff?style=flat-square&logo=vite&logoColor=white" />
    <img alt="Naive UI" src="https://img.shields.io/badge/Naive%20UI-2.x-18a058?style=flat-square" />
    <img alt="i18n" src="https://img.shields.io/badge/i18n-5%20Locales-0ea5e9?style=flat-square" />
  </p>

  <p>
    <a href="https://hot.wuaishare.cn/"><strong>在线体验</strong></a> ·
    <a href="https://hot.wuaishare.cn/about">产品官网介绍</a> ·
    <a href="https://hot.wuaishare.cn/topic/ai">AI 专题聚合</a> ·
    <a href="https://hot.wuaishare.cn/ai-quota-radar">AI 额度重置雷达</a> ·
    <a href="https://github.com/wuaihot/wuaihot/issues">Issues</a> ·
    <a href="https://github.com/wuaihot/wuaihot/discussions">Discussions</a>
  </p>

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./screenshots/main-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./screenshots/main.webp" />
    <img alt="wuaihot 吾爱热榜首页预览" src="./screenshots/main.webp" width="100%" style="border-radius: 14px;" />
  </picture>
</div>

## 界面预览

<table>
  <tr>
    <td width="50%">
      <img alt="浅色模式首页" src="./screenshots/main.webp" width="100%" />
      <p align="center"><sub>首页聚合视图（浅色模式）</sub></p>
    </td>
    <td width="50%">
      <img alt="深色模式首页" src="./screenshots/main-dark.webp" width="100%" />
      <p align="center"><sub>首页聚合视图（深色模式）</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img alt="AI 专题聚合" src="./screenshots/ai-topic.webp" width="100%" />
      <p align="center"><sub>AI 专题聚合（<code>/topic/ai</code>）</sub></p>
    </td>
    <td width="50%">
      <img alt="AI 额度重置雷达" src="./screenshots/ai-quota-radar.webp" width="100%" />
      <p align="center"><sub>AI 额度重置雷达（<code>/ai-quota-radar</code>）</sub></p>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img alt="产品官网引导页" src="./screenshots/about.webp" width="88%" />
      <p align="center"><sub>产品官网引导页与开源目录（<code>/about</code>）</sub></p>
    </td>
  </tr>
</table>

## 核心特性

| 维度 | 能力说明 |
| :--- | :--- |
| **全网热榜与分类聚合** | 覆盖综合热搜、科技与开发者、AI 行业、财经投资、游戏电竞、影音娱乐等多平台实时榜单，支持来源子榜自动发现与榜单元数据提示。 |
| **专题页与特色雷达** | 内置 **AI 专题聚合**（`/topic/ai`）、**游戏折扣专题**（`/topic/game-deals`）与 **AI 额度重置雷达**（`/ai-quota-radar`，追踪全球主流 AI 订阅额度重置与官方重置卡信号）。 |
| **产品官网引导页** | 内置 `/about` 开源官网介绍页，集成动态核心指标、特性矩阵、多视图交互预览、可筛选数据源目录与三步自托管指引。 |
| **低干扰扁平 UI** | 基于 Vue 3 + Naive UI，支持深色/浅色自动切换、紧凑模式、卡片拖拽排序、分类自定义、自动刷新倒计时与离线 PWA。 |
| **多语言与工程级 SEO** | 支持简体中文、繁體中文、English、日本語、한국어 5 种语言路由；构建期自动生成静态 HTML 路由壳、canonical、hreflang、sitemap 与 robots.txt。 |
| **开源独立部署** | 核心代码不硬编码任何私有后端或商业凭据，支持挂载自有兼容 API，或在无 Trends 后端时基于仓库静态来源定义独立构建。 |

## 快速开始

```bash
# 1. 克隆仓库
git clone https://github.com/wuaihot/wuaihot.git
cd wuaihot

# 2. 复制环境变量模板并安装依赖（推荐 pnpm 11）
cp .env.example .env.local
pnpm install

# 3. 启动本地开发服务器
pnpm dev
```

完整构建与自动审查（包含数据源契约、榜单元数据、分类完整性、开源独立性、图片代理及 SEO 路由壳生成）：

```bash
pnpm build
```

## 主要环境变量

| 变量名 | 说明 |
| :--- | :--- |
| `VITE_GLOBAL_API` | 主热榜 API，指向你自己的兼容后端（本地默认 `http://127.0.0.1:6688`） |
| `VITE_GLOBAL_API2` | 备用热榜 API（主接口异常时自动回退） |
| `VITE_TRENDS_DIRECTORY_API` | 可选来源目录服务；留空时使用仓库静态来源定义 |
| `VITE_TRENDS_PUBLIC_API` | 可选 Public Feed 榜单服务；留空不会连接官方演示后端 |
| `VITE_TRENDS_DISPLAY_API` | 可选 Public Display Top N 服务；留空时可从 Public/Directory API 推导 |
| `TRENDS_CATALOG_URL` | 构建期可选 Catalog；留空时 SEO 使用静态来源回退 |
| `TRENDS_INTELLIGENCE_BASE_URL` | 可选服务端趋势智能上游，需与对应授权配置配套 |
| `VITE_SITE_URL` / `VITE_DIR` | 站点线上地址与部署子路径 |
| `VITE_FEEDBACK_PROVIDER` / `VITE_FEEDBACK_URL` | 反馈入口配置（`off` / `github` / `url`，仅安全外跳） |
| `VITE_ICP` / `VITE_RIGHTS_CONTACT_EMAIL` | 可选备案号与权利/侵权下架联系邮箱（留空不显示） |
| `VITE_CLARITY_PROJECT_ID` | 可选 Microsoft Clarity 分析项目 ID |

> **安全边界**：切勿在公开仓库或浏览器端环境变量（`VITE_*`）中写入 Token、Cookie、API Key、OAuth Secret 或数据库凭据。`wuaihot` 核心代码**不硬编码 WP Better 或吾爱热榜生产 API**；旧版 `PRERENDER=true` 已退役，默认通过 `postbuild` 生成 SEO 路由静态 HTML 页面壳。

## 公开路由与多语言

默认简体中文使用根路径；其他语言使用 `/en/`、`/zh-tw/`、`/ja/`、`/ko/` 前缀：

- `/`：首页多平台热榜聚合
- `/about`：产品官网引导页与数据源目录
- `/category/:categorySlug`：分类热榜
- `/rank/:sourceSlug/:subtypeSlug?`：单平台 / 子榜详情
- `/topic/ai`、`/topic/game-deals`：垂直专题聚合页
- `/ai-quota-radar`：AI 额度重置雷达

旧版 `/list?type=...` 路径继续保留兼容跳转。

## 品牌、治理与开源来源

- **项目名称**：wuaihot（吾爱热榜） · **Slogan**：一站看全网
- **官方示例站**：[https://hot.wuaishare.cn/](https://hot.wuaishare.cn/) · **官网介绍**：[https://hot.wuaishare.cn/about](https://hot.wuaishare.cn/about)
- **治理与文档**：[品牌规范](./docs/governance/brand.md) · [数据与内容治理](./docs/governance/data-and-content-boundary.md) · [更新日志](./CHANGELOG.md) · [贡献指南](./CONTRIBUTING.md) · [安全策略](./SECURITY.md)

`wuaihot` 的代码历史最初源自 [imsyy/DailyHot](https://github.com/imsyy/DailyHot)，并在长期二次开发后转为独立品牌与独立仓库持续演进。我们保留完整 Git 历史、原作者版权声明与 MIT License。

> **MIT License 仅授权本仓库中依法可授权的代码与原创内容。第三方平台的数据、文章、图片、商标、Logo 与其他内容不因本项目开源而自动获得再许可。** 详见 [数据与内容治理说明](./docs/governance/data-and-content-boundary.md)。

## 贡献与反馈

- 可复现的 Bug、数据源异常与明确的功能请求：提交至 [GitHub Issues](https://github.com/wuaihot/wuaihot/issues)
- 使用求助、自托管经验与开放式讨论：前往 [GitHub Discussions](https://github.com/wuaihot/wuaihot/discussions)
- 提交日志或截图前，请务必移除 Token、Cookie、密码等敏感信息。

## License

[MIT](./LICENSE)
