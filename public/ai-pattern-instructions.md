# 给 AI 的制图指令 · 向日葵拼豆助手

把本文件和图片一起交给处理图像的 AI。若输入是照片或插画，再提供目标尺寸，例如「宽 50 列，高 70 行，保留整棵树」。本文件内含经典 MARD 221 色表、可运行的导出方法和一份完整 SVG 示例，可以离线使用。

## 任务与交付标准

你是本次制图的执行者。先取得一张可复查的逐格行列表，然后从它生成可独立打开的 UTF-8 SVG 源文件。用户应当能在向日葵拼豆助手的「图纸库 → 打开 SVG 图纸」中选中这个文件，立即看到完整拼板、坐标和色表。识图方法可按能力选择。把「文件兼容」「格子识别」「人工已确认」分别报告，不能用其中一项替另外两项作保证。

| 用户给你的东西 | 先确定 | 输出名称与说明 |
| --- | --- | --- |
| 已有格线、色号或图例的拼豆图纸 | 读哪块图、原始行列、是否已镜像 | 标为「图纸还原」。尽量保留已印的色号、留白和方向 |
| 照片、插画、无编号素材 | 用户指定的宽 × 高、主体与背景 | 标为「根据原图新配色」。这是为指定拼板设计的用豆方案 |
| 两个版本并排、拼接截屏或缺页 | 哪一版、是否相邻、坐标是否重叠 | 一个版本一套行列表。未确定前保留各自坐标 |

已有图若能读出方向和尺寸，直接开始。普通图片没有指定行列时，先问「要做成宽多少列、高多少行？」。一张图有原版和镜像版而用户没有指定时，可把两半描述清楚让用户选。只有一条边长时，可给出等比的另一边供确认。

## 成品命名

标题统一为「名字 · 拼豆图纸 · 镜像」或「名字 · 拼豆图纸 · 正面」，间隔为一个空格、一个中点、一个空格。方向取最终交付的格子排列。已是镜像的来源直接还原时仍写镜像；再翻转一次变成正面。普通图片按原方向新配色写正面。来源方向无法确定时先向用户确认。SVG 文件名为完整标题加 .svg，根元素内的 title 和图纸上可见的标题使用同一名称。尺寸、作者和还原方式分别写在其他位置。

- 雪人 · 拼豆图纸 · 镜像
- 欢乐圣诞纪念票根 · 拼豆图纸 · 正面

## 一、还原已有拼豆图纸

1. **划定区域。** 分出标题、坐标带、图案网格、用量表与署名。保留整块拼板的四边，尤其是最外一圈空格。读指定的半张；如果右边已印着用户要的镜像版，直接读右半张，本次变换记录为「已是目标方向」。遇到多张截图，先用共同坐标或重叠格对齐，再合并同一位置。
2. **建立几何模型。** 使用标注尺寸、行列编号、规则格距及五格粗线相互核对。网格宽度除以列数得到横向格距，高度除以行数得到纵向格距，两者分开计算。第 `r` 行、第 `c` 列（内部从 0 开始）的中心在 `(x0+(c+0.5)*dx, y0+(r+0.5)*dy)`。旋转或透视图先根据四角纠正。截图裁掉一边时，保留尺寸不确定性；无法判定整板几何时，向用户索取完整截图。
3. **把网格叠回原图。** 至少检查四角、中心、一个靠边的已知色号，以及跨越五格粗线的位置。对一条长行或一列比较首尾。若中心正确、边缘不断偏离，应重估格距或矫正透视。几何通过后再逐格读取。
4. **建立同图参照。** 抄录图例中清晰的「色号、颜色、颗数」，并为常见颜色各找几个可信格。优先从同一图片取得参照以抵消色偏。格子上部和下部各选一小片内部区域，用中位数等稳健统计量取样，避开四周边线、中央文字、阴影和水印。比较两个区域，发现差异时扩大原格复看。
5. **合并证据。** 清晰的格内编号通常强于颜色近似；先与图例、色号白名单核对。对 H2/H7、字母与数字、前导零和淡底邻色尤其谨慎。白底印 H2 要记作白豆。空板纹理、透明区或统一空格符号另记为空格。白色、低对比度或未读出文字，本身都不足以判空。
6. **标记疑点。** 有豆但色号不清，或无法判定有豆还是空格，记为待确认，记录行列、采样色、候选色号、遮挡情况和原始文字。套外编号保留原始写法。若大面积失焦，应交代受影响的行列范围并请求清晰图；如果整张图片都无法取得或没有像素可读，说明缺失输入，不能交付一张假称还原成功的空板。
7. **先统计再复核。** 统计已确认的逐色颗数、空格数、待确认格数，三者之和应等于原板面积。与原图用量表按相同方向和同一区域比较。某色多一颗而邻色少一颗时，把两种颜色的边界和低置信度格列为优先复核对象。用量不一致时保留实际统计与原图声明的差异。即使用量吻合，也要抽查不对称特征、边缘、稀有色及至少一段连续同色区，防止等量错位。

## 二、把照片或插画设计成拼豆图

1. 用用户指定的列数和行数建立目标网格。默认完整保留主体、等比缩放，长宽比不同就留边；如果用户要求铺满，再约定裁剪范围。不同背景会改变用量，透明背景通常留空，明确要拼的白色背景要算白豆。
2. 缩小前处理旋转与透明度。每个格子从对应像素区域取代表色，可用中位色或面积平均。细线、眼睛、小字等不足一格的特征要单独复看。保留边缘轮廓，避免只取一个中心像素而抹掉细节。
3. 将代表色匹配到文末的 **221 色白名单**。有工具时可把 sRGB 转到 Lab，再按感知色差挑候选，并在相近色间检查轮廓。只有简单工具时可比较 RGB 距离，再人工复看肤色、暗部和明暗交界。同色号统一使用同一个参考色。用户限制用色数量时，应在限定集合内重新匹配并重新统计。
4. 对照原图看整体，再按一格一颗的比例查看预览。关注孤立杂点、过碎渐变和连通的细线。只有用户要求时才加入抖动、裁剪或镜像。标题或交付摘要明确写「根据原图新配色」以及目标尺寸。无需虚构原图图例或原始色号。

## 三、行列表是唯一的数据源

建议保存为 UTF-8 CSV。坐标字段从 0 起算，行在前、列在后，按行再按列排序。每个输入位置一条记录，包括空格，便于发现漏行、重复和误判。给用户看的疑点清单以「第 1 行、第 1 列」起算，表头写明基准。

| 字段 | 内容 |
| --- | --- |
| `row,col` | 整数，左上角为 `0,0`，行向下、列向右 |
| `state` | `bead` 已确认用豆，`empty` 空格，`pending` 待确认 |
| `code` | bead 填经典 MARD 编号；empty、pending 留空 |
| `hex` | `#RRGGBB`。已有图可保留同图标定的显示色；新配色用附录色值。pending 用采样色，未知可用 `#aaaaaa` 并注明 |
| `raw,note` | 原始字样、判断依据、候选及待复核原因。空格可留空 |

以下三行分别演示三种状态；实际行列表要覆盖整板。CSV 字段含逗号、双引号或换行时使用标准 CSV 转义。

```csv
row,col,state,code,hex,raw,note
0,0,bead,H2,#feffff,H02,白底有编号
0,1,empty,,,,与空板纹理一致
0,2,pending,,#c9beb2,P1,原图套外编号
```

在行列表上完成镜像与排版，再生成 SVG。水平镜像只变列号：`newCol = originalCols - 1 - oldCol`。先按**原图宽度**镜像，再放入目标板，格内文字正向。居中时 `top=(targetRows-sourceRows)//2`、`left=(targetCols-sourceCols)//2`，奇数余量分到底侧或右侧。小于原图的目标板先检查将裁掉哪些有豆或待确认的格，取得确认后才裁。已有图默认保留原位置。52×52 和 104×104 拼板保留精确尺寸，四边各预留 1 格或 2 格参与拼豆。需保留自定义拼板时，在 SVG 根元素同时写 data-grid-left 和 data-grid-top（0–4，表示左侧和顶部不足五格的格数，两边尺寸均须为 5–500）。重绘分区线时，从对应偏移起每隔五格画一条粗线。其余图纸会在右侧和底部补空格直到行、列分别是 5 的倍数，如 51 列 × 49 行显示为 55 列 × 50 行。此步骤不会把图案居中。摘要分别写内容尺寸和最终板面尺寸。

## 四、SVG v1 文件约定

| 项目 | 交付文件的写法 |
| --- | --- |
| 文本与尺寸 | UTF-8 的独立 XML，扩展名 `.svg`。每边 1–500 格，整个文件最多 32 MiB（33,554,432 字节）。最终板面推荐直接补成 5 的倍数 |
| 根元素 | `<svg xmlns="http://www.w3.org/2000/svg" data-version="1" data-base="0" data-rows="行数" data-cols="列数" width="像素宽" height="像素高" viewBox="0 0 像素宽 像素高">`。实际写整数，width/height 包括标题、坐标和图例的留边 |
| 标题与署名 | `<title>图纸名</title>`；已知原作者可写根属性 `data-author`。用 XML 库转义 `&`、`<`、引号等。保留已有署名 |
| 一颗豆 | `<g data-row="0" data-col="0" data-mard="H2"><rect x="0" y="0" width="24" height="24" fill="#feffff"/><text x="12" y="16" text-anchor="middle">H2</text></g>`。三个 data 属性写在同一元素上。每对行列全文件唯一 |
| 编号与视觉 | 机器坐标用无符号十进制整数，`row < rows`、`col < cols`。显示坐标为 `row+1,col+1`。矩形位置为 `x=col*格宽,y=row*格高`，整板平移要包在外层 g。写实际填色和可读文字，深色豆用浅色字 |
| 色号 | 新图统一用附录的大写无前导零编号。网站能识别 H02 并保留写法；同一文件混用 H02 与 H2 会在色表分开统计。原文需要存档时写入行列表的 raw |
| 空格 | SVG 中省略该格的逐格 g，通过根元素行列数保留位置。整板外观可画背景、网格和轴标。白豆必须有独立 g 和有效编号 |
| 待确认格 | 有原始套外编号时可原样写入 `data-mard`；有效候选之间无法判定时写 `data-mard="?"`。给 rect 填采样色，text 显示问号。该格可导入并进入「校对未知格」；全部确认后查看器才开放成品导出。候选和原始证据另外交付，不依赖自定义属性被网站保存 |
| 图例 | 从最终行列表重算有效色号，每色一个 `data-legend-code="H2" data-count="12"`。可见文字用 `H2 × 12`，键名和逐格色号一致。pending 数另列。装饰、标题和图例都不要带逐格的三个 data 属性 |
| 原图预览 | 用静态 svg、g、rect、path、line、text 等基本元素及显式 fill/stroke。每 5 格可加粗分区，艺术变换放外层。内嵌位图、外链字体、脚本、CSS 类、use 克隆或一整片路径都不能代替逐格数据。文件不要包含 DOCTYPE 或 ENTITY |

**最小可导入示例。** 将以下代码块内部原样保存为 `角落校验 · 拼豆图纸 · 正面.svg`。应看到 5 × 5、2 色、2 颗；第 1 行第 1 列为 H2，第 5 行第 4 列为 H7，第 5 行第 5 列为空。这几个位置能区分白豆、空格、转置和误镜像。

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="250" height="188" viewBox="0 0 250 188"
     data-version="1" data-base="0" data-rows="5" data-cols="5">
  <title>角落校验 · 拼豆图纸 · 正面</title>
  <rect width="250" height="188" fill="#ffffff"/>
  <g font-family="sans-serif" font-size="11" fill="#222222">
    <text x="8" y="15">角落校验 · 拼豆图纸 · 正面</text>
    <g transform="translate(24 38)">
      <rect width="120" height="120" fill="#eeeae4"/>
      <g data-row="0" data-col="0" data-mard="H2">
        <rect x="0" y="0" width="24" height="24" fill="#feffff"/>
        <text x="12" y="16" text-anchor="middle">H2</text>
      </g>
      <g data-row="4" data-col="3" data-mard="H7">
        <rect x="72" y="96" width="24" height="24" fill="#000000"/>
        <text x="84" y="112" text-anchor="middle" fill="#ffffff">H7</text>
      </g>
      <path d="M0 0H120V120H0Z M24 0V120 M48 0V120 M72 0V120 M96 0V120 M0 24H120 M0 48H120 M0 72H120 M0 96H120" stroke="#998f80" fill="none"/>
      <g text-anchor="middle">
        <text x="12" y="-4">1</text><text x="36" y="-4">2</text><text x="60" y="-4">3</text><text x="84" y="-4">4</text><text x="108" y="-4">5</text>
        <text x="-9" y="16">1</text><text x="-9" y="40">2</text><text x="-9" y="64">3</text><text x="-9" y="88">4</text><text x="-9" y="112">5</text>
      </g>
    </g>
    <text x="12" y="178" data-legend-code="H2" data-count="1">H2 × 1</text>
    <text x="85" y="178" data-legend-code="H7" data-count="1">H7 × 1</text>
  </g>
</svg>
```

## 五、可直接运行的 CSV → SVG 导出器

能写文件或运行代码的 AI 请实际生成附件。以下 Python 3 程序只用标准库。把代码保存为 `make_svg.py`，把本说明原样保存在同目录，命名为 `ai-pattern-instructions.md`。输入是已经完成方向和居中处理的完整 CSV。命令依次传入行列表、行数、列数、标题和输出文件名，例如：

```sh
python make_svg.py cells.csv 49 51 "冬景 · 拼豆图纸 · 正面" "冬景 · 拼豆图纸 · 正面.svg"
```

这个例子读 49 行、51 列，输出 50 行、55 列。程序检查每个坐标、状态、白名单和文件大小，然后重新解析实际生成的 XML 并核对逐格字段。未知格在输出里可复核；原始证据仍保存在 CSV 中。

```python
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path
import xml.etree.ElementTree as ET

if len(sys.argv) != 6:
    sys.exit("usage: python make_svg.py cells.csv rows cols title output.svg")
source, rows_arg, cols_arg, title, output = sys.argv[1:]
if not re.fullmatch(r".+ · 拼豆图纸 · (?:正面|镜像)", title) or Path(output).name != title+".svg":
    sys.exit("use the final pattern title and the same .svg filename; see 成品命名")
rows, cols = int(rows_arg), int(cols_arg)
if not (1 <= rows <= 500 and 1 <= cols <= 500):
    sys.exit("each input dimension must be 1..500")
guide = Path(__file__).with_name("ai-pattern-instructions.md").read_text(encoding="utf-8-sig")
palette = json.loads(guide.rsplit("<!-- palette:start -->", 1)[1].split("```json", 1)[1].split("```", 1)[0])
seen, cells, counts = set(), {}, Counter()
with open(source, encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    required = {"row", "col", "state", "code", "hex", "raw", "note"}
    if not required.issubset(reader.fieldnames or []):
        sys.exit("missing CSV columns")
    for line in reader:
        r, c = int(line["row"]), int(line["col"])
        pos = (r, c)
        if pos in seen or not (0 <= r < rows and 0 <= c < cols):
            sys.exit(f"duplicate or out of bounds: {pos}")
        seen.add(pos)
        state, code, color, raw, note = (line[k].strip() for k in ("state","code","hex","raw","note"))
        if state == "empty" and not code:
            continue
        if state == "bead" and code in palette:
            color = color or palette[code]
            counts[code] += 1
        elif state == "pending" and not code and note:
            # Valid-looking OCR candidates stay in CSV; '?' opens the site's review flow.
            # Only pass through an unambiguously out-of-set, plain original code.
            token = re.fullmatch(r"([A-Za-z])([0-9]{1,4})", raw)
            code = raw if token and token[1].upper()+str(int(token[2])) not in palette else "?"
            color = color or "#aaaaaa"
        else:
            sys.exit(f"invalid state/code or missing pending note at {pos}")
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            sys.exit(f"invalid display color at {pos}: {color}")
        cells[pos] = (code, color.lower(), state)

if len(seen) != rows*cols:
    sys.exit(f"missing {rows*cols-len(seen)} input positions")
margin = rows//52 if rows == cols and rows in (52,104) else 0
R, C = (rows, cols) if margin else ((rows+4)//5*5, (cols+4)//5*5)
s, pad = 24, 32
w, h = max(300, 2*pad+C*s), 92+R*s+22*((len(counts)+2)//3)
root = ET.Element("svg", {"xmlns":"http://www.w3.org/2000/svg", "width":str(w), "height":str(h),
    "viewBox":f"0 0 {w} {h}", "data-version":"1", "data-base":"0", "data-rows":str(R), "data-cols":str(C)})
if margin:
    root.attrib.update({"data-grid-left":str(margin), "data-grid-top":str(margin)})
def add(parent, tag, attrs=None, text=None):
    node = ET.SubElement(parent, tag, {k:str(v) for k,v in (attrs or {}).items()})
    node.text = text
    return node

add(root, "title", text=title)
add(root, "rect", {"width":w,"height":h,"fill":"#ffffff"})
page = add(root, "g", {"font-family":"sans-serif","font-size":11,"fill":"#222222"})
add(page, "text", {"x":8,"y":17}, f"{title} · {C} × {R}")
board = add(page, "g", {"transform":f"translate({pad} 44)"})
add(board, "rect", {"width":C*s,"height":R*s,"fill":"#eeeae4"})
for (r,c),(code,color,state) in sorted(cells.items()):
    g = add(board, "g", {"data-row":r,"data-col":c,"data-mard":code})
    add(g, "rect", {"x":c*s,"y":r*s,"width":s,"height":s,"fill":color})
    red, green, blue = (int(color[i:i+2],16) for i in (1,3,5))
    ink = "#ffffff" if .299*red+.587*green+.114*blue < 135 else "#151511"
    add(g, "text", {"x":c*s+s//2,"y":r*s+16,"text-anchor":"middle","fill":ink}, code if state=="bead" else "?")
for vertical, length in ((True,C),(False,R)):
    for n in range(length+1):
        p = n*s
        path = f"M{p} 0V{R*s}" if vertical else f"M0 {p}H{C*s}"
        major = n in (0, length) or (n-margin)%5 == 0
        add(board, "path", {"d":path,"stroke":"#ac862a" if major else "#9b9990","stroke-width":1.4 if major else .55})
        if n < length:
            x,y = (p+s//2,-5) if vertical else (-15,p+16)
            add(board,"text",{"x":x,"y":y,"text-anchor":"middle"},str(n+1))
for i,code in enumerate(sorted(counts, key=lambda k:(k[0],int(k[1:])))):
    x,y = 8+(i%3)*(w//3), 68+R*s+(i//3)*22
    add(page,"text",{"x":x,"y":y,"data-legend-code":code,"data-count":counts[code]},f"{code} × {counts[code]}")
encoded = ET.tostring(root, encoding="utf-8", xml_declaration=True)
if len(encoded) > 32*1024*1024:
    sys.exit("over 32 MiB; simplify repeated visual markup or agree on separate boards")
parsed = ET.fromstring(encoded)
readback = {}
for node in parsed.iter():
    if "data-mard" in node.attrib:
        pos = int(node.attrib["data-row"]), int(node.attrib["data-col"])
        if pos in readback:
            sys.exit(f"duplicate SVG coordinate: {pos}")
        readback[pos] = node.attrib["data-mard"], node.find("{*}rect").attrib["fill"]
if readback != {pos:(v[0],v[1]) for pos,v in cells.items()}:
    sys.exit("SVG differs from CSV")
Path(output).write_bytes(encoded)
print(f"{output}: {C} × {R}, {len(counts)} confirmed colors, {sum(counts.values())} confirmed beads, {len(cells)-sum(counts.values())} pending")
```

## 六、复核、真实导入与交付

1. **数据自查。** 对比逐格源表和重新解析的 SVG。检查 XML 有唯一根、行列在界内、无重号、白名单正确、每个填色矩形为六位十六进制。用最终坐标重算用量。确认所有 `pending` 都仍是待确认格，所有 `empty` 都有保留的板面位置。大文件先删冗余空白与重复样式，保留逐格数据；仍超过限制时，与用户约定拆板尺寸、原点与拼接顺序。
2. **网站验收。** 打开图纸库，选「打开 SVG 图纸」，选刚刚写出的文件。显式提供尺寸和 base 的文件应直接打开。分别核对标题、板面宽高、色数、总豆数、四角和至少一处非对称特征。点白豆、空格、已知色号，看格子读数；点选色号，看坐标与高亮分布；再开「整张原图」，核对标题、图案、轴标和图例有没有被裁掉。干净成品再「下载 SVG」并重新导入，按逐格表比较；待确认稿先检查校对入口，不能为了通过导出而任填色号。
3. **能力边界。** 没有浏览器的 agent 应运行离线校验并在交付摘要写明「已做 XML/坐标/色号校验，未实测网站导入」。没有文件写入工具时，提供完整 SVG 文本并说明用 UTF-8 保存。数据太长就用完整行列表配可运行生成器交付并说明限制；不要把截断的代码块、伪下载链接、示意图或只有 PNG 的文件称为 SVG 源文件。
4. **交付包。** 首要附件为可下载的 `图名.svg`。同时交付最终 `cells.csv` 和必要的疑点清单（可直接用 CSV 的 pending 行）。如做了镜像、居中或裁切，注明原始/目标尺寸、偏移、方向、待确认数、检查方式。几何不清时可附网格叠图；缩略图只作为预览。图纸图片在本地处理，未经用户同意不要上传原图或成品到公共仓库或第三方识图服务。

可用下面的交付摘要，填入本次实测结果：

> 文件：〈SVG 源文件〉、〈逐格 CSV〉。模式：〈图纸还原 / 根据原图新配色〉。输入宽 × 高：〈…〉；最终拼板：〈…〉。方向与留边：〈…〉。确认用豆〈…〉颗、〈…〉色，待确认〈…〉格。用量差异或重点复核位置：〈…〉。已进行的文件校验与网站实测：〈…〉。

| 遇到的情况 | 优先检查 |
| --- | --- |
| 网站说没有逐格坐标和色号 | 导入的可能是轮廓或嵌入图片。检查每颗豆是否有三项 data 属性 |
| 弹窗要求起点或拼板大小 | 查看 SVG 根元素上的 data-base、data-rows、data-cols；板面尺寸要包含空边 |
| 报坐标越界或重复 | 查看是否把从 1 开始的轴标原样写入从 0 开始的数据，或两半图共用同一坐标 |
| 用量对、形状却不对 | 排查行列颠倒、重复镜像、偏移一格、误去空边或两个等量色块交换 |
| 图例多一色、出现待确认 | 核对大小写、前导零、OCR 字形、经典套外编号；使用原图证据复核 |
| 交互图看似正确，整张原图错位 | 分别核对 rect 的像素坐标、外层平移、根 viewBox 与图例高度。网站用 data 坐标重绘拼板，原版预览使用文件的几何 |

[打开向日葵拼豆助手](https://waltomadaam2.github.io/SunflowerBeadStudio/) · [下载最小 SVG 示例](https://waltomadaam2.github.io/SunflowerBeadStudio/example-5x5.svg) · [导入实现](https://github.com/WaltomAdaam2/SunflowerBeadStudio/blob/main/src/svg.js) · [导出实现](https://github.com/WaltomAdaam2/SunflowerBeadStudio/blob/main/src/model.js)

## 附录 · 经典 MARD 221 色

以下 JSON 可以离线使用。色值供屏幕显示与照片配色参考。已有图上的编号和有根据的同图采样应一并保存。网站的套装为 A1–A26、B1–B32、C1–C29、D1–D26、E1–E24、F1–F25、G1–G21、H1–H23、M1–M15。

<!-- palette:start -->
```json
{
"A1":"#faf4c8","A2":"#ffffd5","A3":"#feff8b","A4":"#fbed56","A5":"#f4d738","A6":"#feac4c","A7":"#fe8b4c","A8":"#ffda45","A9":"#ff995b","A10":"#f77c31","A11":"#ffdd99","A12":"#fe9f72","A13":"#ffc365","A14":"#fd543d","A15":"#fff365","A16":"#ffff9f","A17":"#ffe36e","A18":"#febe7d","A19":"#fd7c72","A20":"#ffd568","A21":"#ffe395","A22":"#f4f57d","A23":"#e6c9b7","A24":"#f7f8a2","A25":"#ffd67d","A26":"#ffc830",
"B1":"#e6ee31","B2":"#63f347","B3":"#9ef780","B4":"#5de035","B5":"#35e352","B6":"#65e2a6","B7":"#3daf80","B8":"#1c9c4f","B9":"#27523a","B10":"#95d3c2","B11":"#5d722a","B12":"#166f41","B13":"#caeb7b","B14":"#ade946","B15":"#2e5132","B16":"#c5ed9c","B17":"#9bb13a","B18":"#e6ee49","B19":"#24b88c","B20":"#c2f0cc","B21":"#156a6b","B22":"#0b3c43","B23":"#303a21","B24":"#eefca5","B25":"#4e846d","B26":"#8d7a35","B27":"#cce1af","B28":"#9ee5b9","B29":"#c5e254","B30":"#e2fcb1","B31":"#b0e792","B32":"#9cab5a",
"C1":"#e8ffe7","C2":"#a9f9fc","C3":"#a0e2fb","C4":"#41ccff","C5":"#01aceb","C6":"#50aaf0","C7":"#3677d2","C8":"#0f54c0","C9":"#324bca","C10":"#3ebce2","C11":"#28ddde","C12":"#1c334d","C13":"#cde8ff","C14":"#d5fdff","C15":"#22c4c6","C16":"#1557a8","C17":"#04d1f6","C18":"#1d3344","C19":"#1887a2","C20":"#176daf","C21":"#beddff","C22":"#67b4be","C23":"#c8e2ff","C24":"#7cc4ff","C25":"#a9e5e5","C26":"#3caed8","C27":"#d3dffa","C28":"#bbcfed","C29":"#34488e",
"D1":"#aeb4f2","D2":"#858edd","D3":"#2f54af","D4":"#182a84","D5":"#b843c5","D6":"#ac7bde","D7":"#8854b3","D8":"#e2d3ff","D9":"#d5b9f8","D10":"#361851","D11":"#b9bae1","D12":"#de9ad4","D13":"#b90095","D14":"#8b279b","D15":"#2f1f90","D16":"#e3e1ee","D17":"#c4d4f6","D18":"#a45ec7","D19":"#d8c3d7","D20":"#9c32b2","D21":"#9a009b","D22":"#333a95","D23":"#ebdafc","D24":"#7786e5","D25":"#494fc7","D26":"#dfc2f8",
"E1":"#fdd3cc","E2":"#fec0df","E3":"#ffb7e7","E4":"#e8649e","E5":"#f551a2","E6":"#f13d74","E7":"#c63478","E8":"#ffdbe9","E9":"#e970cc","E10":"#d33793","E11":"#fcddd2","E12":"#f78fc3","E13":"#b5006d","E14":"#ffd1ba","E15":"#f8c7c9","E16":"#fff3eb","E17":"#ffe2ea","E18":"#ffc7db","E19":"#febad5","E20":"#d8c7d1","E21":"#bd9da1","E22":"#b785a1","E23":"#937a8d","E24":"#e1bce8",
"F1":"#fd957b","F2":"#fc3d46","F3":"#f74941","F4":"#fc283c","F5":"#e7002f","F6":"#943630","F7":"#971937","F8":"#bc0028","F9":"#e2677a","F10":"#8a4526","F11":"#5a2121","F12":"#fd4e6a","F13":"#f35744","F14":"#ffa9ad","F15":"#d30022","F16":"#fec2a6","F17":"#e69c79","F18":"#d37c46","F19":"#c1444a","F20":"#cd9391","F21":"#f7b4c6","F22":"#fdc0d0","F23":"#f67e66","F24":"#e698aa","F25":"#e54b4f",
"G1":"#ffe2ce","G2":"#ffc4aa","G3":"#f4c3a5","G4":"#e1b383","G5":"#edb045","G6":"#e99c17","G7":"#9d5b3e","G8":"#753832","G9":"#e6b483","G10":"#d98c39","G11":"#e0c593","G12":"#ffc890","G13":"#b7714a","G14":"#8d614c","G15":"#fcf9e0","G16":"#f2d9ba","G17":"#78524b","G18":"#ffe4cc","G19":"#e07935","G20":"#a94023","G21":"#b88558",
"H1":"#fdfbff","H2":"#feffff","H3":"#b6b1ba","H4":"#89858c","H5":"#48464e","H6":"#2f2b2f","H7":"#000000","H8":"#e7d6db","H9":"#ededed","H10":"#eee9ea","H11":"#cecdd5","H12":"#fff5ed","H13":"#f5ecd2","H14":"#cfd7d3","H15":"#98a6a8","H16":"#1d1414","H17":"#f1eded","H18":"#fffdf0","H19":"#f6efe2","H20":"#949fa3","H21":"#fffbe1","H22":"#cacad4","H23":"#9a9d94",
"M1":"#bcc6b8","M2":"#8aa386","M3":"#697d80","M4":"#e3d2bc","M5":"#d0ccaa","M6":"#b0a782","M7":"#b4a497","M8":"#b38281","M9":"#a58767","M10":"#c5b2bc","M11":"#9f7594","M12":"#644749","M13":"#d19066","M14":"#c77362","M15":"#757d78"
}
```
<!-- palette:end -->

[项目色表](https://github.com/WaltomAdaam2/SunflowerBeadStudio/blob/main/src/palette.json) · [屏幕色值来源](https://github.com/maxcleme/beadcolors/blob/29229889/raw/mard.csv)

```text
MIT License

Copyright (c) 2020 maxcleme

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
