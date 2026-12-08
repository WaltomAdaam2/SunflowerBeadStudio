# 向日葵拼豆助手

在手机、平板或电脑上打开经典 **MARD 221 色**拼豆 SVG，按色号拼豆，也可以直接改图。图纸保存在当前浏览器，导出 SVG 即可备份或换设备。

[打开网站](https://waltomadaam2.github.io/SunflowerBeadStudio/) · [English](README.en.md)

## 看图与编辑

- **看图**　拖入结构化 SVG，点色号高亮同色豆子。支持平移、缩放和全屏。一次导入多张时，在图纸库选择先拼哪张。
- **改图**　修改单格或批量替换同色，移动、居中或左右翻转全图。保存当前图纸，也可另存副本。
- **调板**　在编辑器点上、下、左、右，按单行列或按组增删。外沿不足 5 格时，按组添加先补齐，按组删除只去掉余下的部分。只能删除空边，豆子和待确认格都会保留。支持 52 × 52 和 104 × 104 拼板。
- **撤销**　Ctrl+Z 撤销，Ctrl+Y 重做，也可点左上角按钮。

## 准备图纸

把图片和制图说明交给 AI，生成后将 SVG 导入网站。已有网格的图纸可逐格还原，照片或插画按指定尺寸新配色。[Markdown 说明](public/ai-pattern-instructions.md) · [JSON 说明](public/ai-pattern-instructions.json) · [示例 SVG](public/example-5x5.svg)

## 本地运行

使用 Node.js 24，运行 `npm ci` 和 `npm run dev`。用 `npm test` 检查编辑逻辑，`npm run build` 生成静态网站。推送到 main 后，GitHub Actions 会测试并部署到 Pages。

## 许可与署名

网站代码 © 2026 WaltomAdaam2 与贡献者，采用 [GPL-3.0-only](LICENSE)。图纸版权归各自权利人。色值来自 [beadcolors（MIT）](public/beadcolors-LICENSE.txt)，Phosphor 图标经 [Iconify](https://github.com/iconify/icon-sets) 分发，采用 [MIT 许可](public/phosphor-LICENSE.txt)。动效设计参考观默的 [UI Moments](https://github.com/guanmo-ai/ui-moments)。
