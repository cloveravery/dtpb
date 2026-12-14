# 开发规范（DEVELOPMENT）

本文件记录本项目的开发约定。多端协作（Windows 端 / 服务器端助手），双方都遵守。

## 工作流（分支模型）

- 日常开发在 **developing** 分支；main 只收里程碑合并（不设分支保护）。
- **每次开工前先在 developing 上 `git pull --ff-only`** 同步远程最新提交，
  再开始修改——避免基于过期状态操作导致历史分叉。
- Windows 端长期 checkout 在 developing（VS Code 左下角可随时确认当前分支）。
- 测试也发生在 developing——main 不是测试线，是里程碑存档线。
- 合并由项目所有者拍板，两种仪式（**每次合并必打 tag**）：
  - 开发里程碑：`git merge --no-ff developing` →
    `git tag dev-v0.x.x`（非可发布版本，包版本保持不动）
  - 可发布版本：先在 developing 上全仓库版本字段 +1（两包 manifest 各模块、
    BP→RP 依赖、两个 world json、package.json）→ merge --no-ff →
    `git tag v1.x.x` → 推送 main 与 tag，切回 developing。
- tag 命名：dev-v0.x.x = 开发里程碑；v1.x.x 起 = 可发布版本。
- developing → main 单向流动，不反向合并。
- 提交信息用中文，格式：`类型(范围): 摘要` + 详述（可选）。

## lang 文件（.lang）

- 注释统一使用**两个井号**开头：`## 注释内容`。

## JSON format_version（版本政策）

- 优先选用 **`1.21.0` ~ `1.21.130`** 区间内的版本；个别特殊文件另行说明
  （如 pack manifest 固定 `format_version: 2`，属独立体系）。
- **选用版本前必须查证该版本支持的功能**（Bedrock Wiki / Microsoft Learn
  官方文档），不得凭记忆决定。
- 当前在用（均已查证）：
  | 文件 | 版本 | 依据 |
  | --- | --- | --- |
  | `behavior_packs/.../blocks/*.json` | `1.21.10` | custom_components（V1）/ states / permutations |
  | `resource_packs/.../models/blocks/*.geo.json` | `1.21.0` | per-face `material_instance`（对齐原版 shelf_mushroom） |
  | `resource_packs/.../sounds/sound_definitions.json` | `1.14.0` | 音效定义体系独立，原版沿用 |
  | 各 `manifest.json` | `2` | pack manifest 专用体系 |

## 脚本（JavaScript）文件结构

自上而下依次为：

```text
文件头 JSDoc 注释
import（官方模块，如 @minecraft/server）
（空一行）
import（本项目模块 ./xxx.js）
（空两行）
常量（const 字面量：ID、tick 数、配置对象等）
（空一行）
全局变量初始化（let 状态、Map 等可变全局）
（空两行）
私有函数（无 export 的函数等）
// ###########
导出函数（带 export 的，依次排列）
```

- import 统一命名空间风格：`import * as mc from "@minecraft/server"`，
  本地模块别名：`but` / `conseq` / `score` / `hud`。
- 私有函数与导出函数均带 JSDoc（参数、返回值、约定说明）。
- 延时一律用 `mc.system.runTimeout`（一次性调度，非轮询）。
