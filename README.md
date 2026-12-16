# 提瓦特每日委托 · 冒险家协会 (Genshin Daily Quests PWA)

仿《原神》风格的纯前端效率与抽卡激励 Web 应用，集**每日委托打卡**、**凯瑟琳全清奖励**、**探索派遣番茄钟**、**流星祈愿抽卡**、**角色写真图鉴**与**零依赖 Web Audio API 合成音效引擎**于一体。

## 核心特性

- **零后端 & 本地隐私**：所有写真图片以二进制 `Blob` 存入浏览器本地 **IndexedDB**，仓库仅包含纯矢量 SVG 占位示例卡。
- **Web Audio API 零依赖合成音效**：8 套原生实时合成音效，均配置平滑 ADSR 指数包络，无外部音频文件依赖。
- **移动端优先 & PWA 支持**：适配刘海屏与底部手势安全区，支持 iOS Safari / Android Chrome「添加到主屏幕」全屏独立运行与离线缓存。
- **GitHub Pages 开箱即用**：`vite.config.ts` 配置 `base: './'`，纯 React 状态导航无 404 风险，自带自动部署工作流。

## 本地运行

```bash
npm install
npm run dev
```

## 部署到 GitHub Pages

1. 将代码推送至 GitHub 仓库的 `main` 分支。
2. 在 GitHub 仓库进入 **Settings → Pages → Build and deployment**，将 **Source** 设为 **GitHub Actions**。
3. 推送触发 `.github/workflows/deploy.yml` 后，等待构建完成即可获得手机可直接访问的 HTTPS 链接，在手机浏览器中点击「添加到主屏幕」即可像原生 App 一样离线使用。
