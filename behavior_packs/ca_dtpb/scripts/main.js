/**
 * 《不要按下按钮》(DTPB) — 脚本入口
 *
 * Minecraft 基岩版 · JavaScript 脚本 API（@minecraft/server）
 */

import * as mc from "@minecraft/server";

import * as but from "./button.js";
import * as conseq from "./consequences.js";
import * as score from "./scoreboard.js";
import * as test from "./test.js";

// 自定义方块组件 / 自定义命令必须在 startup 阶段注册（早于世界初始化）
but.setupButton();
test.setupTestCommand(); // 开发期专用，正式发布时连同 test.js 一起移除

mc.system.run(() => {
  score.setupScoreboard(); // 计分板：玩家死亡次数
  conseq.setupConsequences(); // 后果事件池

  console.warn("[DTPB] 《不要按下按钮》已加载：按钮方块已就绪（后果事件池开发中）");
});
