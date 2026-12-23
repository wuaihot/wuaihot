# Changelog

## v1.7.0 — 产品官网引导页、视觉资产升级与文档重构

- 新增产品官网引导页 `/about`（支持简体中文、繁體中文、English、日本語、한국어 5 语言路由与构建期 SEO 静态 HTML 路由壳、canonical、hreflang 与 sitemap 自动收录）。
- 官网引导页严格遵循 `wuaihot` 扁平低干扰设计规范（静止态零投影/零发光），内置核心指标条、特色能力矩阵、交互式多视图截图切换、实时分类数据源目录与三步自托管指引。
- 页脚新增「关于项目 / About」入口，强化开源项目定位、公开仓库与在线体验的闭环引导。
- 全面更新 2x Retina WebP 网页效果截图（浅色首页、深色首页、AI 专题、AI 额度重置雷达与产品官网引导页），同步托管于 `screenshots/` 与 `public/screenshots/`。
- 重写并升级 `README.md`，支持 GitHub 深浅色自适应 `<picture>` 主图、多视图界面画廊、核心路由矩阵、环境变量表格与开源独立部署说明。

## v1.6.3 — 旧构建链安全债治理

- 移除仅在旧 `PRERENDER=true` 支路使用的 `vite-plugin-prerender`、Puppeteer 等失效依赖链；常规构建继续由 SEO route-shell postbuild 生成可抓取 HTML 页面。
- 旧 `PRERENDER=true` 选项显式失败，不再假装执行废弃的预渲染流程；新增构建期退役检查防止回归。
- 将 `source-map-js` 传递依赖统一升级到已修复的 1.2.2，严格使用 PNPM 11 锁文件，保持 Vite/PWA 大版本兼容。
- 依赖审计维持 Critical 0，High 从上一发行的 10 项降至 4 项；剩余 Vite、serialize-javascript、braces 等问题继续独立治理，不错误宣称已全部修复。
- 独立公开快照冻结安装、SEO/PWA、首页元数据及完整构建继续验收，不包含私有工程历史与治理资料。

## v1.6.2 — 反馈系统退役收口

- 移除已退役 Quackback 的前端 SDK 动态加载与弹窗/队列/元数据路径，统一使用 GitHub Issues 或自定义安全外部反馈 URL。
- 对历史 `quackback` Provider 配置实行 fail-closed，避免误连接已下线服务；无反馈 URL 时关闭浮动入口。
- 把反馈配置审计接入正式 prebuild，覆盖旧配置回退、URL 协议校验与外链行为。
- 保留热榜数据链路、专题页面、PWA 与 SEO 路由功能，修复不需要额外依赖。

## v1.6.1 — 第二批安全依赖维护

- 更新 Vue 3.5 与 Naive UI 2.x 至安全修复版本，并按 PNPM 11 工作区规则修补高风险传递依赖。
- 经过依赖兼容性检查取消会造成 Rollup Peer Dependencies 冲突的强制覆盖。
- 本地依赖安全审计从 43 项 High 降至 10 项，Critical 维持 0；其余未修复问题继续跟踪。
- 保持 Vite 4 与现有 PWA 兼容基线，完整构建、移动端布局相关逻辑与 SEO/PWA 工程验收保持正常。

## v1.6.0 — GitHub 社区反馈与依赖安全维护

- 正式建立 GitHub Issues / Discussions 分工：可复现的问题及明确功能请求进入 Issues，使用求助与开放讨论进入 Discussions。
- 为公开稳定源码快照补齐 GitHub Issue Forms、贡献文档及社区导航；继续保持私有开发与公共发行的单向净化边界。
- 官方站点生产反馈 Provider 切至公开 GitHub Issues，移除新反馈继续依赖 Quackback 的配置；旧服务待数据核对后分阶段退役。
- 更新 Axios、form-data、Vite 4 安全补丁及受控传递依赖；按 PNPM 11 工作区规则生成锁文件，内部审计 Critical=0。
- 持续优化 AI/电竞专题展示及 SEO 路由；公开发行保留可替换后端与独立部署能力。

## v1.5.1 — 开源独立部署修正

- 移除运行时代码、构建脚本中对 `api.wpbetter.cn` 的硬编码默认值。
- 官方示例站通过 Vercel 环境变量注入 Trends Directory、Public Feed、Catalog 与 Intelligence 上游。
- 第三方部署不配置 Trends 后端时仍可使用静态来源定义独立构建，不会自动连接吾爱热榜或 WP Better 服务。
- 新增 `audit:open-source-independence`，阻止官方/私有热榜域名重新进入开源运行时配置。
- `.env.example` 补齐可替换后端配置，并将反馈默认身份统一为 `吾爱热榜 / wuaihot`。

## v1.5.0 — wuaihot 独立品牌基线

- 项目从 DailyHot 长期二次开发版迁移为独立开源品牌 `wuaihot · 吾爱热榜`。
- Slogan 统一为「一站看全网」，更新中英文品牌、SEO、PWA 与 favicon。
- 保留完整 Git 历史、原上游版权声明与 MIT License。
- 新增数据与内容治理边界，明确代码许可不等于第三方数据再许可。
- 新增贡献指南、安全策略、社区准则、Roadmap、数据源 Issue 模板与 PR 检查单。
- 包管理统一为 pnpm，并建立可复现安装与显式依赖构建策略。
- Vercel 生产项目继续使用 hot.wuaishare.cn，并将 Git 发布源切换到 wuaishare/wuaihot。
- 现有 `dailyhot:*` 浏览器兼容键暂时保留，后续通过迁移层逐步切换，避免用户设置失效。
