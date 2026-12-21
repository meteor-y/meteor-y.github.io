# Meteor

[打开个人主页](https://meteor-y.github.io/) · [查看最近一次发布](https://github.com/meteor-y/meteor-y.github.io/actions/workflows/pages.yml)

[![请作者喝奶茶](.github/sponsor.svg)](https://meteor-y.github.io/support/)

## 更新内容

登录 GitHub，打开下面的文件，点右上角铅笔。改完后点 **Commit changes**，提交到 `main`。网站会自动重新发布。这个仓库公开可见，请只提交愿意公开的内容和联系方式。

- [个人介绍](profile.json) 中可以改名字、简介和兴趣。邮箱留空会隐藏邮件入口。
- [项目列表](projects.json) 按文件顺序显示。复制一个完整的项目条目可以添加项目，相邻条目之间加英文逗号，最后一个条目后不加。链接要以 `https://` 开头。
- [头像](images/avatar.png) 可以用同名 PNG 文件替换。建议上传正方形图片。
- [How do you measure a year?](essays/how-do-you-measure-a-year.md) 第一行是标题，空一行后直接写正文，段落之间留一个空行。只有标题时，首页仅列出篇名。加入正文后，篇名会自动变成文章链接。

## 新增随笔

在 [essays](essays/) 文件夹里点 **Add file**，选择 **Create new file**。建议用日期和英文短名命名，例如 `2026-12-31-winter.md`。文章按文件名倒序排列。

```markdown
# 冬日

第一段正文。

第二段正文。
```

图片放入 [images](images/) 后，在文章中写 `![照片说明](../images/winter.jpg)` 即可。不要粘贴来自不可信来源的 HTML 或脚本。

## 随笔分页

首页「随笔」下默认每页显示一篇。若想每页显示五篇，在 [build.mjs](build.mjs) 中把 `const essaysPerPage = 1;` 改为 `const essaysPerPage = 5;`，使用正整数即可。总页数会随文章数量自动调整。只有标题的随笔也占一个位置。

点击页码、上一页或下一页切换，也可以在「跳至」中输入页码后按回车。分享当前页时直接复制地址栏中的链接。文章末尾的「返回随笔」会回到这篇文章所在的目录页。交互逻辑在 [essays.js](essays.js)，样式在 [style.css](style.css) 的 `.pager` 部分。

## 首页动效

在 [flow.js](flow.js) 中，`bands` 的 `length` 控制线束密度，`drawUpper()` 绘制穿过介绍背景的流线，`elevation()` 控制下方波纹。手机版把流线集中在头像与介绍之间。桌面鼠标旁的图案来自 [images/onion.svg](images/onion.svg)，跟随和摆动由 `drawOnion()` 控制。头像旁的暂停按钮会同时停止流线、鼠标跟随和猫的自动动作。

## 陪读蓝猫「星团」

首页兴趣栏下方可以摸猫，手机上它位于随笔列表下方。试试按住拖动、点耳朵、挠下巴，或者点毛线球图标再拖动小球。声音默认关闭，喇叭按钮可开启合成短音。星星按钮会展开收藏和提示。浏览器只在本地记录已发现的彩蛋，不保存阅读内容。

随笔有正文时，文章页会显示戴眼镜的星团和阅读进度。电脑端固定在文章左侧，手机端缩到顶部。选中文字和停留在文末都会触发互动。只有标题的随笔仍只显示在首页。

- [cat.html](cat.html) 包含蓝色手绘线稿和互动按钮。笔触的颗粒感由 `blue-pencil` 滤镜控制，线条颜色在 [cat.css](cat.css) 的 `--pencil` 中修改。
- [cat.css](cat.css) 设置大小、布局和动作。在 `.companion` 中调整 `244px` 可改变首页小猫的最大宽度。
- [cat.js](cat.js) 负责追视、互动、休息、玩球和陪读。搜索 `secrets` 查看彩蛋提示，搜索 `interact` 找到各部位的反应，搜索 `readProgress` 查看阅读进度逻辑。

## 本地预览

使用 Node.js 22，在本仓库目录运行 `npm ci --ignore-scripts` 和 `npm run build`，然后打开 `dist/index.html`。修改后重新构建即可。浏览器端不需要第三方脚本。动画在系统开启减少动态效果时默认暂停，也可通过头像旁的按钮控制。
