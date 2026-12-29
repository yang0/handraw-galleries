# Handraw Official Gallery Market（手绘风官方扩展图库市场）

这是 [手绘风客户端（handraw-client）](https://github.com/yang0/handraw-client) 的**官方扩展图库插件市场仓库**。
市场采用通用、可扩展的 **Format 1 标准接口**，欢迎社区开发者和创作者提交 PR，任何符合标准接口规范的图库（单图、多视角、在线多镜像清单或离线 ZIP 整包）均可被收录，用户在桌面端按需选装、仅缓存在本机。

## 市场订阅地址（AtomGit + GitHub 双镜像同步）

| 镜像 | 仓库主页 | 市场订阅索引 (`index.json`) |
| --- | --- | --- |
| **AtomGit 国内镜像（默认优先）** | https://atomgit.com/yang0/handraw-galleries | `https://api.atomgit.com/api/v5/repos/yang0/handraw-galleries/raw/index.json?ref=main` |
| **GitHub 官方原仓（自动回退）** | https://github.com/yang0/handraw-galleries | `https://raw.githubusercontent.com/yang0/handraw-galleries/main/index.json` |

手绘风桌面端默认内置上述双镜像订阅源，自动优先从国内 AtomGit 镜像拉取，失败时自动回退至 GitHub（部分历史图库条目保留 Gitee 作为备用回退源）。

## 当前收录图库

| ID | 名称 | 分类 | 类型 | 版本 | 协议 | 标准图库仓库 |
| --- | --- | --- | --- | --- | --- | --- |
| `ruic-poses` | 姿态图鉴（288组 × 5视角） | `pose` | `json`（标准多变体） | `1.0.0` | MIT | [GitHub](https://github.com/yang0/handraw-gallery-ruic-poseatlas) / [AtomGit](https://atomgit.com/yang0/handraw-gallery-ruic-poseatlas) |
| `ruic-costumes` | 衣装图鉴（1,407 套服饰） | `costume` | `json`（标准清单） | `1.0.0` | MIT | [GitHub](https://github.com/yang0/handraw-gallery-ruic-poseatlas) / [AtomGit](https://atomgit.com/yang0/handraw-gallery-ruic-poseatlas) |
| `ruic-faces` | 人像图鉴（1,499 张人像） | `portrait` | `json`（标准清单） | `1.0.0` | MIT | [GitHub](https://github.com/yang0/handraw-gallery-ruic-poseatlas) / [AtomGit](https://atomgit.com/yang0/handraw-gallery-ruic-poseatlas) |
| `hanfu-poses` | 汉服姿态图鉴（163组 × 5视角+拟拍） | `pose` | `json`（标准多变体） | `1.0.1` | CC-BY-4.0 | [GitHub 上游](https://github.com/ban-ge/hanfu-pose) / [AtomGit 镜像](https://atomgit.com/yang0/handraw-galleries) |
| `hanfu-costumes` | 汉服衣装图鉴（309 套服饰） | `costume` | `json`（标准清单） | `1.0.1` | CC-BY-4.0 | [GitHub 上游](https://github.com/ban-ge/hanfu-pose) / [AtomGit 镜像](https://atomgit.com/yang0/handraw-galleries) |
| `hanfu-heads` | 汉服发饰图鉴（182 组发饰） | `portrait` | `json`（标准清单） | `1.0.1` | CC-BY-4.0 | [GitHub 上游](https://github.com/ban-ge/hanfu-pose) / [AtomGit 镜像](https://atomgit.com/yang0/handraw-galleries) |
| `pose-lineart` | 光影有招 · 姿势线稿（608 张九宫格线稿） | `pose` | `json`（标准清单） | `1.0.0` | [Custom Attribution 1.0 (pigthree)](galleries/pose-lineart/LICENSE)（非标准 MIT） | [GitHub 上游](https://github.com/pig3three/pose-lineart-gallery) / [AtomGit 镜像](https://atomgit.com/yang0/handraw-galleries) |

> **署名与许可说明**：`pose-lineart`（姿势线稿来源：pigthree · https://github.com/pig3three/pose-lineart-gallery）采用自定义宽松署名许可 [`Custom Attribution 1.0 (pigthree)`](galleries/pose-lineart/LICENSE)（参考 MIT 授权形式并附带署名要求，**并非未经修改的标准 MIT 许可证**）；允许包括商业使用在内的免费使用、修改与分发，但须保留版权声明、作者与原仓库链接及许可全文，且不得暗示作者背书，亦不授予原参考图片相关的第三方版权、肖像权、隐私权或商标权。

## 如何提交新图库（PR 投稿）

1. 阅读 [标准图库接口规范（Format 1）](docs/spec.md) 与 [投稿指南](CONTRIBUTING.md)。
2. 按 [`examples/sample-gallery.json`](examples/sample-gallery.json) 或 [`examples/sample-multivariant-gallery.json`](examples/sample-multivariant-gallery.json) 制作你的图库清单或离线 ZIP 包。
3. 在 `index.json` 中添加你的图库条目，运行本地与远程合规性校验：
   ```bash
   node scripts/validate.mjs --check-remote
   ```
4. 向 `main` 分支提交 Pull Request，CI 自动校验通过并合入后即可在所有手绘风客户端的 **扩展图库市场** 中展示。
