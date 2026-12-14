# 不要按下按钮 · Don't Press The Button

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-blue)](./LICENSE)
[![Assets: CC BY-NC-SA 4.0](https://img.shields.io/badge/Assets-CC%20BY--NC--SA--4.0-lightgrey)](./LICENSE-ASSETS.md)

> 一个按钮，和按下它之后的……后果。

《不要按下按钮》是我的**第一个**使用 **JavaScript 脚本 API** 开发的 Minecraft（基岩版）小游戏，未来可能上架网易。

灵感来源于 Roblox 小游戏《Don't Press The Button 4》。

## 玩法

游戏里只有三样东西：

- **一个按钮**（是的，就是个按钮）
- 按下之后的……**后果**（多种，随机）
- **计分板**：玩家死亡了多少次

按钮就在那里，明摆着告诉你不要按。问题是——你忍得住吗？

## 按钮的实现方式

- **双方块结构**（像原版按钮一样“只有帽能按”）：按钮柱体 `ca_dtpb:button_pillar`（下格，创造栏**建筑**分类：4px 底座 + 16px 灰柱，碰撞/选区 12×16×12，**零自定义组件，右键不挥手**、与普通方块无异）+ 按钮（帽）`ca_dtpb:button`（上格，创造栏**物品**分类：10×4×10，无碰撞，**选区 = 帽本体**）。放置柱体时脚本自动在上格补帽；柱体被破坏时帽直接消失——帽挂空战利品表（minecraft:loot），引擎弹出、破坏掉落等所有路径均不产生掉落物；失去支撑时帽也会像原版按钮一样自动弹出（空表同样不掉落）。
- **只有帽能按**：选区就是帽本体——点到帽的顶面、侧面任意位置都算按下；点柱体 / 底座无任何反应。
- **按钮帽独立材质**：几何模型里帽的六个面绑定自定义材质名 `cap`（原版式 per-face `material_instance`，geometry format 1.21.0），与柱体（`*` 默认材质）分贴图渲染。
- **按下变红**：帽方块的 `ca_dtpb:pressed` 状态 + `permutations` 只切换 `cap` 材质贴图（绿帽 → 红帽：默认绿色表示“可以按”，事件进行中变红警示），柱体纹丝不动。
- **JS 捕捉**：按钮（帽）声明 `ca_dtpb:button` 组件（`onPlayerInteract` 按下、`onNeighborChanged` 支撑检测），在 `system.beforeEvents.startup` 注册；柱体刻意不带任何自定义组件（带 custom_components 的方块会被引擎强制视为可交互、右键挥手，见 Mojang bug MCPE-186594），放帽 / 拆帽改由世界事件 `playerPlaceBlock` / `playerBreakBlock` 实现。

## 为什么做这个

想正式实践一下用 **JavaScript 代替命令** 来写我的世界小游戏：用 JavaScript 写一个小游戏，而不是堆命令方块和记分板命令。

## 项目结构

```text
.
├── behavior_packs/ca_dtpb/          # 行为包（游戏核心）
│   ├── manifest.json             # 包清单（data + script 模块 + 资源包依赖）
│   ├── blocks/
│   │   ├── button_pillar.json    # 按钮柱体（建筑分类，零组件不挥手）
│   │   └── button.json           # 按钮（物品分类，可点击的帽）
│   ├── entities/                 # 实体（后果事件用生物等，待添加）
│   ├── functions/                # mcfunction（待添加）
│   ├── loot_tables/
│   │   └── ca_dtpb/
│   │       └── empty.json        # 空表：按钮与柱体任何形式消失均不掉落物品
│   ├── structures/               # 结构文件（待添加）
│   └── scripts/
│       ├── main.js               # 入口：装配各模块
│       ├── button.js             # 按钮：捕捉按下、弹回函数（注入给后果）
│       ├── consequences.js       # 后果事件池：随机挑选“后果”
│       ├── scoreboard.js         # 计分板：记录玩家死亡次数
│       └── hud.js                # HUD 播报：showTitle / showSubtitle
├── resource_packs/ca_dtpb/          # 资源包（外观 / 音效 / 界面 / 本地化）
│   ├── manifest.json             # 包清单（resources 模块）
│   ├── models/blocks/
│   │   └── button.geo.json       # 按钮几何模型（24px 高）
│   ├── textures/
│   │   ├── terrain_texture.json  # 贴图注册（短名 → 路径）
│   │   └── blocks/
│   │       ├── ca_dtpb_pillar.png          # 柱体 / 底座（拉丝钢）
│   │       ├── ca_dtpb_cap.png             # 按钮帽（绿，未按下）
│   │       └── ca_dtpb_cap_pressed.png     # 按钮帽（红，按下后）
│   ├── texts/                    # 多语言文本（zh_CN / en_US，含方块名）
│   ├── sounds/
│   │   ├── sound_definitions.json  # 音效定义（ID → 文件）
│   │   └── dtpb/
│   │       ├── seb.ogg            # 超级电音炸弹（超低频轰鸣，合成）
│   │       ├── edown.ogg           # 下坠音（freesound CC0）
│   │       └── thud.ogg            # 钝击“咚”（freesound CC0）
│   └── ui/
│       └── hud_screen.json       # HUD 覆盖：actionbar 移至左上（公告栏位）；title/subtitle 顶部居中
├── package.json
├── LICENSE                # 代码许可（PolyForm Noncommercial 1.0.0）
├── LICENSE-ASSETS.md      # 资产许可（CC BY-NC-SA 4.0）
└── README.md
```

> **基本骨架已完成**（dev-v0.1.0）：按钮、音效、HUD 播报与工程体系就位，玩法内容按下方进度逐步实现——尚未达到可发布版本。

## 本地运行（开发）

1. 将 `behavior_packs/ca_dtpb` 与 `resource_packs/ca_dtpb` 分别复制（或符号链接）到基岩版开发目录 `development_behavior_packs` 与 `development_resource_packs`（两个目录都在 `games/com.mojang/` 下：
   - Windows：`%localappdata%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\`；
   - Android：`Android/data/com.mojang.minecraftpe/files/games/com.mojang/`）。
2. 创建（或打开）一个世界，启用行为包 **不要按下按钮 (DTPB)**——行为包已声明对资源包的依赖，资源包会自动一并启用。
3. 骨架已完成：进入世界后内容日志会输出一条 `[DTPB]` 加载信息，玩法内容持续开发中。

## 进度

- [x] 想法
- [x] 基础开发环境构建
- [x] 按钮
- [ ] 计分板
- [ ] 后果事件池
- [ ] 发布

> 里程碑 tag 约定：`dev-v0.x.x` = 开发里程碑（非可发布版本，包版本保持 1.0.0）；
> 可发布版本从 `v1.x.x` 起（届时包版本同步提升）。

## 相关链接

- 项目主页：<https://project.cloveravery.com/dtpb>
- 说明文档（玩法说明与开发笔记）：<https://docs.cloveravery.com/dtpb>
- 主站：<https://cloveravery.com> · 博客：<https://blog.cloveravery.com>

## 许可证

本仓库按内容类型分层授权：

| 内容 | 许可证 |
| --- | --- |
| Add-on 逻辑 / 代码（`behavior_packs/ca_dtpb/`） | [PolyForm Noncommercial License 1.0.0](./LICENSE) |
| 地图、纹理、模型等创作性资产（`resource_packs/ca_dtpb/` 等） | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) · 详见 [LICENSE-ASSETS.md](./LICENSE-ASSETS.md) |

两者均允许任何**非商业目的**的使用、修改与分发（须遵守各许可证的署名、相同方式共享等条款）；**商业使用需另行获得授权**。

**Minecraft 原生资产与商标（native assets / trademarks）**：不在上述任何许可之列，所有权利归 Mojang / Microsoft 所有。

> **注意**：一切使用均须同时遵守 [Minecraft EULA](https://www.minecraft.net/eula)。EULA 禁止对 Minecraft 衍生作品进行商业性利用（commercial exploitation of Minecraft derivative works is prohibited by the EULA）。
