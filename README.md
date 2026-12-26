# World Model Atlas · 世界模型学习地图

**[打开在线地图](https://chenyl-cloud.github.io/world-model-atlas/) · [从共同基础开始](https://chenyl-cloud.github.io/world-model-atlas/#foundation) · [比较四条路线](https://chenyl-cloud.github.io/world-model-atlas/model-comparison.html)**

机械臂要把杯子移到托盘。只给一张照片，模型能学到什么？再给一串动作，它能预测什么？最后由谁选出下一步动作？

这个中文静态网站面向第一次接触世界模型的读者，也为需要核对论文和实现的开发者提供入口。11 个专题和 11 个术语围绕四条路线组织。流程图用示意数据解释方法，网页不会下载权重、训练模型或测量抓取成功率。

[![World Model Atlas 首页。机械臂旁的虚线展示杯子从桌面移向托盘的一种可能轨迹。](docs/home.png)](https://chenyl-cloud.github.io/world-model-atlas/)

> 在线站点由 `main` 分支发布。要保留当前版本，可下载 [v0.1.1 源码](https://github.com/chenyl-cloud/world-model-atlas/releases/tag/v0.1.1) 并按[本地预览](#本地预览)说明运行。

## 选一条阅读路径

**第一次学习**可以用三个问题串起整站。

1. 在[共同基础](https://chenyl-cloud.github.io/world-model-atlas/#foundation)中找到观测、编码、状态、预测、推演和决策。哪些步骤读到了真实相机画面？
2. 打开 [I-JEPA](https://chenyl-cloud.github.io/world-model-atlas/i-jepa-flow.html) 和 [V-JEPA 2](https://chenyl-cloud.github.io/world-model-atlas/v-jepa2-flow.html)，逐步播放。候选动作从哪一步开始进入预测？
3. 在[四路线比较](https://chenyl-cloud.github.io/world-model-atlas/model-comparison.html)里固定移杯任务，切换到“决策”一栏。试着说出每条路线还需要哪些部件才能驱动机械臂。

**核对论文和代码**可以先打开比较页，选定模型和版本，再从专题页的“复习与进度”跳到原作。代码链接中的短编号对应一份固定提交。浏览器里的移杯示意不能用来比较论文的实验成绩。

| 专题入口 | 阅读问题 | 一手资料 |
| --- | --- | --- |
| [JEPA](https://chenyl-cloud.github.io/world-model-atlas/jepa-route.html) | 如何从预测图像特征走到动作条件预测？ | [I-JEPA](https://arxiv.org/abs/2301.08243) · [V-JEPA 2](https://arxiv.org/abs/2506.09985) · [代码 204698b](https://github.com/facebookresearch/vjepa2/tree/204698b45b3712590f06245fbfba32d3be539812) |
| [Dreamer](https://chenyl-cloud.github.io/world-model-atlas/dreamer-route.html) | 如何用模型想象的轨迹来训练策略？ | [DreamerV3](https://www.nature.com/articles/s41586-025-08744-2) · [代码 e3f0224](https://github.com/danijar/dreamerv3/tree/e3f02248693a79dc8b0ebd62c93683888ddaccfe) · [Dreamer 4](https://arxiv.org/abs/2509.24527v1) |
| [Kairos／开悟](https://chenyl-cloud.github.io/world-model-atlas/kairos-route.html) | 哪些权重提供动作预测？如何区分产品版本和技术报告版本？ | [技术报告 v3](https://arxiv.org/abs/2606.16533v3) · [代码 661f933](https://github.com/kairos-agi/kairos/tree/661f93337e85e9a30470b109ca645744a1947a65) |
| [Boundless](https://chenyl-cloud.github.io/world-model-atlas/boundless-flow.html) | 给出一段动作，如何生成可能出现的后续画面？ | [项目说明与代码 44acfd1](https://github.com/boundless-large-model/boundless-world-model/tree/44acfd1b06f35f365f02f7bb2fc5da6beafcd6bc) |

## 搜索与进度

- 在首页按 **Ctrl + K** 或 **⌘ K** 搜索，方向键选择，回车打开，Esc 关闭。试试 `vjepa2`、`Dreamer 4`、`开悟` 和 `MPC`。
- 每篇末尾先自己回答问题，再展开参考答案。点击“标记已学”后可进入下一篇。首页“继续学习”指向按目录顺序找到的第一篇未学专题。
- 进度由自己标记，保存在当前浏览器、当前站点的 `localStorage` 中。在线站点与本地预览各自保存，换设备、浏览器或端口不会同步。清空后可在本页点“撤销清空”，刷新后无法撤销。

## 本地预览

站点无需构建。直接打开 [index.html](index.html) 即可离线阅读，论文与代码外链需要联网。直接打开文件时，浏览器可能为每页分配独立存储。要跨页记录进度，建议使用固定地址预览。

装有 Node.js 20 或更新版本的 Windows 电脑可以双击 [start_atlas.bat](start_atlas.bat)。也可以在项目根目录运行以下命令。

```sh
node tools/preview.cjs
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。预览只监听本机，并且只提供地图使用的静态文件。按 **Ctrl + C** 停止。端口被占用时可通过环境变量 `ATLAS_PORT` 指定其他端口。

## 维护与检查

- [atlas-data.js](atlas-data.js) 保存阅读顺序、模型别名、术语、页末问题、来源和核对日期。保留既有 `id` 可兼容已保存的进度。
- [index.html](index.html) 提供无需脚本也能打开的目录。[index.js](index.js) 管理搜索框，[reading.js](reading.js) 负责跨页进度和复习区。各专题保留原有交互图。
- 更新资料时区分论文结论、特定代码版本和教学解释。新增页面需同步目录与清单，新静态资源需加入 [预览清单](tools/preview.cjs)。

以下检查只用 Node.js 内置模块。

```sh
node tools/preview.cjs --check
node --test tests/atlas.test.cjs
```

浏览器回归另外需要 Playwright 和 Chromium。已有 Playwright 的环境可直接运行最后一行，用 `ATLAS_BROWSER` 指向本机 Chrome 或 Edge 的可执行文件可以复用已有浏览器。

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/browser.cjs
```

浏览器测试在临时端口启动预览，覆盖 12 页的 7 种宽度、搜索、术语跳转、流程切换、专题标记和多标签同步。测试拦截站外请求，不访问模型服务。

[版本记录](RELEASE_NOTES.md)
