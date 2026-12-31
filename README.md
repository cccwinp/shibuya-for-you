<div align="center">

# 涩谷烟火 · Shibuya for You

**如果在涩谷等一次绿灯，抬头看见了自己的名字呢？**

[吮指原味小p · @cccwinp](https://github.com/cccwinp)　 ·　 [作品许可 CC BY-NC-SA 4.0](./LICENSE)　 ·　 署名 · 非商业性使用 · 相同方式共享　 [![Views · 仓库访问次数](https://hits.sh/github.com/cccwinp/shibuya-for-you.svg?style=flat-square&label=views&color=d9b36c&labelColor=11131a)](https://github.com/cccwinp/shibuya-for-you "README 徽章加载次数，含重复访问")

[**走进街头 · Live demo**](https://cccwinp.github.io/shibuya-for-you/)　 ·　 [**换照片，写名字 · Make yours**](https://cccwinp.github.io/shibuya-for-you/#make)　 ·　 [**离线下载 · Download**](https://github.com/cccwinp/shibuya-for-you/releases/latest)

[![涩谷站前，五朵金色烟花下的巨幕写着 YOUR PHOTO，点击进入互动网页](./docs/cover.jpg)](https://cccwinp.github.io/shibuya-for-you/)

[玩法图解](https://cccwinp.github.io/shibuya-for-you/#guide)　 ·　 [制作手记](./docs/making-of.md)　 ·　 [电影级体验](https://cccwinp.github.io/shibuya-for-you/#cinema)

</div>

**一张可以走进去的 2027 跨年贺卡。** 我是吮指原味小p（@cccwinp）。做完[《2027跨年烟火大会》](https://github.com/cccwinp/flight-to-2027)之后，我想让收到祝福的人先在街头逛一会儿，走到路中间才发现，这场烟花是为自己放的。

戴上耳机，点 **走进街头**。你可以站在路沿等绿灯，跟着撑伞的人一起过街，也可以自己走。听到广告声变远时，抬头看看楼下那条灯带。手机请横握。

**YOUR PHOTO 是留给你的位置。** 开场的大屏播放夜樱、东京塔、海边和江之电广告。雨伞经过、音乐响起后，公开演示才用 16 张带编号和相片图标的字卡，分别标示不同朝向、尺寸和曲率的屏幕。你可以选自己的照片，写下名字和一句话，再把整段互动装进一个 HTML 文件，发给想送的人。

*Shibuya for You · New Year 2027. A personal fireworks card and interactive night walk through Shibuya, made with Three.js, WebGL 2 and Web Audio. Wear headphones and follow the crowd at the green light. [Personalize the screens](https://cccwinp.github.io/shibuya-for-you/#make) with 1–16 local photos, a name and a message. Export one self-contained HTML file to share.*

## 九帧实机预览 · Storyboard

[![从第一声钢琴到片尾齐射。带相片图标的示意卡均可替换，最后一格是互动烟花](./docs/frames.jpg)](./docs/frames.jpg)

点图可放大。上面展示的是同一轮演出的八个照片位置和片尾的一次手动齐射。换完照片后，你写的名字会出现在灯带上，照片的颜色也会映进街景。

## 制作一份

| 屏幕上的标记 | 在「换照片」面板里怎么改 |
| --- | --- |
| **YOUR NAME** | 写下想让谁看见。名字会先在过街时亮起。 |
| **YOUR MESSAGE** | 写一句祝福。用「看位置」找招牌，用「预览换屏瞬间」听那一拍。 |
| **YOUR SIGNATURE** | 第三处灯带留给署名、日期或地点，想留白也可以。 |
| **YOUR PHOTO / ADD A PHOTO** | 点「选择整组照片」。选好后，点一张缩略图设为压轴。 |

### 照片怎么放

在[制作夜景](https://shibuya-for-you.pages.dev/#make)里选 1–16 张照片。横图、竖图、方图可以混选。主巨幕接近 **3:4**，推荐用 1080 × 1440 左右的竖图收尾，其他比例也能完整显示。遇到读不出来的照片，可以先转为 JPG 或 PNG。

| 想做什么 | 操作 |
| --- | --- |
| 让网页安排 | 默认「自动适配」会参考每张图的比例、清晰度和街头屏幕的尺寸，比例相合的照片有机会同屏。剩余空间用原图的柔化背景补齐。 |
| 按故事顺序播放 | 点「按原顺序」，或点单张图的「调整」后前移、后移。已指定的压轴会保留在最后一拍，再点一次可解除。 |
| 让某个人物更靠近 | 点「调整」，放大后拖动照片，再点「完成」。点「恢复全图」可撤回取景。 |

排版在浏览器本地完成，无需 AI 或上传照片。**取景只改显示范围**，导出的网页仍含完整画面。需要隐藏的信息，请在选入前自行去除。

[![四步玩法图。填名字和照片、过街、看见属于你的灯带、最后点一下夜空](./docs/how-to.jpg)](https://cccwinp.github.io/shibuya-for-you/#make)

**一张照片就能开始。** 选入照片后，英文示意卡会全部退出。开场先听街头广告，等雨停，两块屏依次亮起。到屋顶转角，街景会跟着你的相册变化。

| 相册里有几张 | 演出中会看到什么 |
| --- | --- |
| 1–13 张 | 空位保留唱片、时装、果品店等街头广告。一两张时，第一拍和水面倒影会呼应。 |
| 14 张 | 14 个主镜头都有照片。从楼顶双屏亮起，到烟花结束，19 块演出屏全都显示照片。 |
| 15–16 张 | 第 15 张让楼顶多换一组，选到 16 张，东侧竖屏也会多换一拍。16 张都各有一个主镜头。 |

**名字留在灯带上，楼顶两块屏一起换照片。** 19 块屏比照片多，我们把需要再用一次的照片分给不同朝向的屏幕。16 张时，楼顶连续三拍能看见六张不同的照片。烟花过后，点一块屏就能翻相册。编辑器会跳过处理后内容完全相同的照片。

**音乐可以换。** 展开「配乐」，选一段本地音频。把起点对准你希望镜头前推的那一拍，建议往后留 45 秒。第一朵主烟花在起点后约 30 秒炸开。镜头按内置音乐编排，换歌后需要自己选起点。

**试一次，再导出。** 点「应用并预览」走完整段。满意后回到编辑面板，点「导出网页」。勾选「导出时精简照片」可以减小副本。收到文件的人下载并用浏览器打开即可。微信等应用内如果只显示文件预览，请保存后在系统浏览器中打开。

> 照片、音乐和文字只在当前浏览器里处理，刷新前请导出。复制本站网址只会分享公开演示。导出的文件包含所选内容，收件人可以提取。请仅分享有权使用的素材，私密照片请留在私下传递的文件中。

## 一把伞经过的九秒

[![绿灯后过街，名字出现，一把雨伞擦过，雨滴停住，第一张相片亮起。网页实机无声动图](./docs/reveal.webp)](https://cccwinp.github.io/shibuya-for-you/)

我最想留下的是伞刚过去、第一声钢琴还没响的那一瞬间。

最早试过把镜头转向写着祝福的大屏。这样确实不会看漏，可是刚刚还在看街边的店，下一秒就失去了选择。后来把接手镜头的时刻放到了伞沿遮住视线的时候。路口有五个可能的开场，抬头看哪一边，第一张照片就从身边的那块屏幕开始。

第一声钢琴前，街头会静下来约 **0.29 秒**。雨滴悬住，伞沿还在轻轻往左滑。焦点先留在水珠上，再落到远处的照片。到了斑马线边，镜头先看积水，然后顺着倒影抬到楼上。这个过程里，大屏会守住同一张照片。烟花齐发的时候，视线也一直留在空中。

[![灯带与弧形屏幕上的 YOUR NAME 和 YOUR MESSAGE](./docs/street.jpg)](./docs/street.jpg)

## 这条街怎么做的

- **街区**　用日本国土交通省 Project PLATEAU 的建筑轮廓和 OpenStreetMap 的道路资料定下比例，再用 Three.js 搭弧形立面、店铺、车流、人群和伞。细节集中在行人看得到的一圈。
- **大屏**　Canvas 和 SVG 负责画稿。GLSL 负责灯珠、屏幕模组和接缝。画面变化时，从屏幕真正显示的部分取色，让衣料、玻璃和路面接到相应方向的光。
- **雨后的路面**　另一个镜像相机画出可见街景。沥青、磨损的白线和浅水区用不同粗糙度。脚步和雨点扰动水纹，只有积水的地方会看清楼上的字。
- **音乐与烟花**　街角有家店在放音乐，走近时低音会透过人声，转头时声源留在原来的街口。用 Web Audio 的时钟安排停顿、换屏和运镜。烟花从我的 [《2027 跨年烟火大会》](https://github.com/cccwinp/flight-to-2027) 改来，在街区里重新安排了升空位置、爆闪、楼沿受光和片尾的互动。

[制作手记与源码导览](./docs/making-of.md) 里有照片排片、反射、音画同步和移动端取舍。街景与演出都由浏览器实时绘制，网页运行时无需读取本页的截图或动图。

![主烟花沿屋顶展开](./docs/finale.jpg)

## 走路、看屏幕和放烟花

| 操作 | 结果 |
| --- | --- |
| 拖动画面 | 环顾。鼠标图标可调方向和灵敏度 |
| WASD、方向键、手机摇杆 | 在街口自由走动 |
| 站在路口等绿灯 | 跟随人流过街。自行走动会接管路线 |
| 点电子屏 | 开场细看广告。片尾回看照片，左右翻看 |
| 空格 | 提前进入演出，片尾可重播 |
| 片尾点天空 | 在点到的方向放一朵烟花 |
| F 或「放烟花」 | 朝你看的方向五发齐射。如果视线还在地面，会轻轻抬头 |
| V 或「巡航 / 自由」 | 切换自动看烟花和自由环顾。拖动也可接管 |
| 双击空处 | 把视线转回路口上空，位置保持不动 |
| M / H | 静音 / 隐藏操作栏。隐藏后仍可点天空，轻点街道恢复 |
| 「保存明信片」 | 保存烟花和照片同框的画面，带日期与寄语 |

片尾自动续放约 40 秒。短暂停顿、单发、双发、三发交替，最后一朵金色垂柳慢慢落下。之后仍可以手动放烟花，或再点一次巡航。重播会清空上一场的粒子和灯光。

手机请横握。竖握会把整个舞台旋转到横向。需要支持 WebGL 2 的浏览器和硬件加速。初次打开使用自动画质，右上角可切换「电影级」「高清」「流畅」。页面包含镜头运动与烟花闪光，观看不适请暂停或退出。

## 本地运行与发布

**直接玩**　从 [Releases](https://github.com/cccwinp/shibuya-for-you/releases/latest) 下载打包好的 HTML，或者用浏览器打开仓库根目录的 `index.html`。无需安装依赖。

**改代码**　使用 Node.js 20 以上版本。本版用 Node.js 24 测试。

```sh
npm ci
npm test
npm run build
npm run check:public
```

构建产物是根目录的 `index.html`。公开构建只使用示意字卡，检查脚本核对相册、图片、声音、作者信息和入口。运行 `npm run build:sample` 可得到空白制作版，`npm run build:street` 可单独查看街景。

**自己托管**　把打包好的 `index.html` 放在静态网站，或按 [GitHub Pages 指南](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 以主分支根目录发布。分享定制结果时应使用自己导出的文件。部署到公开站点，任何能访问它的人都能查看其中的内容。

## 许可与署名

作者 [吮指原味小p](https://v.douyin.com/0xs1NcfouF0/) · [@cccwinp](https://github.com/cccwinp)

原创内容与烟花改编沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)。欢迎非商业学习、分享和改编。请保留原作者署名、作品链接与许可证，标明修改，公开分享改编成果时使用相同许可。发布视频或文案时请注明作者「吮指原味小p」。详见 [LICENSE](./LICENSE) 与 [原烟花许可](./src/fireworks/LICENSE)。

**第三方依赖**　[Three.js 的 MIT 许可](./third-party/three/LICENSE.txt)仅适用于该引擎。地理数据来自日本国土交通省 Project PLATEAU 和 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，路面材质参考 Poly Haven。第三方资料、商标及个人选入的内容保留各自权利与许可，详见 [素材与改动](./SOURCES.md)。
