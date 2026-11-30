# 向日葵拼豆助手

[English](README.en.md) · [打开网站](https://waltomadaam2.github.io/SunflowerBeadStudio/)

在手机、iPad 或电脑上打开拼豆 SVG，在图纸旁选色、数格并接着拼。支持经典 **MARD 221 色**。图纸读取和保存都在当前浏览器完成。图片转换暂时关闭。

## 看图

1. 点「打开 SVG 图纸」，或把 SVG 拖入图纸库。单张会直接打开；多张会按选择顺序排在图纸库最前面，点一张即可开始拼。之后每次打开或导入的图纸都会排到最前，刷新后保留顺序。
2. 坐标从 1 开始。行列分别向上补齐到 5 的倍数：51 列会显示 55 列，新增的空格位于右侧或底部。每 5 格有一条分区线。每颗豆子的色号随画布同比例缩放。
3. 点色栏里的编号高亮同色格。新图默认将其他颜色及其文字淡化至 **10%**；滑条可调至 0%–100%。再次点选该编号即可显示全部。
4. 点格子查看行、列和色号，再点同一格或图纸外的空白处即可取消选格。拖动或在触控板上双指滑动可向任意方向平移。捏合、Ctrl＋滚轮或加减按钮可以缩放。「全图」恢复整块拼板。键盘方向键选格，加减键缩放，Home 适应画布。
5. 收起色表，画布会占满空出的位置。点「全屏」只看拼板和色栏。全屏色栏默认在顶部，可改到其他三边，也可收起，只留「展开色表」。展开后点「退出」或直接按 Esc 返回。
6. 「整张原图」显示导入文件的静态版面，包括标题、四周编号、留白、署名和用量表。可在适应页面和原始大小之间切换。旧版已保存的图纸仍可看图；重新导入文件可获得原版预览。

## 本地保存

在读图页点「编辑图纸」。选中格子后，点「目标色号」从经典 MARD 221 色中选择，可以修改一格、填入空格或替换全部同色。选择色表首项「空格」后，点「应用到此格」可清空一格，点「替换全部同色」可清空图中该色号的所有豆子。用鼠标或单指拖动画布可平移视图，双指可缩放。

全图移动每次 1 格。四边均可增加 5 格，也可以用「删除空边」从指定一侧去掉 5 行或 5 列。边缘含豆子或待确认格时，先移走或删除才能缩板。每边保留 5 至 500 格。每次缩板可一步撤销。左上角的「撤销」（Ctrl+Z）和「重做」（Ctrl+Y）可以回退和恢复最近 32 步操作。保存会更新当前图纸，也可另存副本，取消会放弃本轮修改。

「全图」旁的「左右翻转」按整个拼板宽度翻转并保存当前方向，格内文字保持正向。下载的 SVG 使用当前排列，符合命名规范的标题在「正面」与「镜像」间切换。再翻一次即可恢复。「整张原图」保留导入时的版面，供编辑后对照。

刷新或重新进入网站都会先到图纸库。点「上次打开」旁的图纸名称即可接着拼。IndexedDB 保存每张图纸及其选色、可见度、排序与视图位置。语言、主题、默认排序和全屏色栏位置保存在当前浏览器。导出 SVG 可以备份或换设备。清理网站数据会删除本地图纸；隐私浏览和空间不足可能限制保存。

## SVG 与色表

把制图指令和图片一起交给 agent，可选 [Markdown 版](public/ai-pattern-instructions.md)或[结构化 JSON 版](public/ai-pattern-instructions.json)。已有拼豆图按原格还原，照片或插画按指定宽高新配色。两份说明都包含逐格 CSV、经典色表、离线 SVG 导出器及验收步骤。图纸库提供说明与[最小 SVG 示例](public/example-5x5.svg)的下载入口。

支持带 `data-row`、`data-col`、`data-mard` 及填色矩形的结构化 SVG。程序提取数据并自行绘制。导出包含版本、拼板尺寸、坐标基准、留白、正向文字、分区线和实际用量。旧文件可从尺寸标注或等距网格读取板面；信息不足时会询问坐标起点和完整行列数。纯路径 SVG 缺少逐格色号，当前无法作为交互图纸打开。

`H02` 按 H2 校验并保留原写法。套外色号保留位置、原色号和颜色供人工映射。图纸原色在两种主题中一致。导入上限为每边 500 格、SVG 32 MiB。

经典套装收录 A1–A26、B1–B32、C1–C29、D1–D26、E1–E24、F1–F25、G1–G21、H1–H23、M1–M15。色值为屏幕参考，实际拼豆请以包装上的编号为准。[套装编号](https://mardbeads.com/mard-beads-color-chart?colors=221) · [色值来源](https://github.com/maxcleme/beadcolors/blob/29229889/raw/mard.csv) · [MIT 许可](public/beadcolors-LICENSE.txt)

## 许可证

网站代码版权归 WaltomAdaam2 与贡献者所有，按 [GPL-3.0-only](LICENSE) 发布。图纸版权归各自权利人。色表保留上列 MIT 许可及原作者署名。

界面图标采用 Iconify 收录的 Phosphor Icons 2.1.1（`ph`），版权归 Phosphor Icons 所有，使用 MIT 许可。按钮图标和重新配色的 `flower-duotone` 站点标识随网站本地发布。[Iconify 图标源文件](https://github.com/iconify/icon-sets/blob/91cddda5881a81d7bb535b0a6b24f72ce966d486/json/ph.json) · [Phosphor Icons](https://github.com/phosphor-icons/core) · [完整图标许可](public/phosphor-LICENSE.txt)

## 本地运行与验证

使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev
```

打开终端打印的本地地址。生产构建和浏览器测试使用以下命令。

```sh
npm test
npm run build
node tests/check-dist.js
npx playwright install chromium
npm run test:browser
npm run preview
```

浏览器测试使用自制图纸，覆盖旧格式解析、全屏四向色栏、缩放时文字绘制、按图恢复、SVG 导出重导入与响应式布局。可用 PW_CHANNEL 或 PW_ENGINE 指定浏览器。私人图纸只在本地验证。

## 部署 GitHub Pages

在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。推送到 `main` 或手动运行 **Verify and deploy Pages**。工作流执行逻辑测试、生产构建、发布目录检查和 Chromium 端到端测试，成功后只发布 `dist/`。页面、Worker 和后加载模块使用相对资源路径。

私有图纸可放入本地忽略的 `private/` 目录。每位访客只能在自己的浏览器中看到其已导入的图纸。
