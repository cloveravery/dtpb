/**
 * 《不要按下按钮》(DTPB) — 脚本入口
 *
 * Minecraft 基岩版 · JavaScript 脚本 API（@minecraft/server）
 */

import { system } from "@minecraft/server";

import { setupButton } from "./button.js";
import { setupConsequences } from "./consequences.js";
import { setupScoreboard } from "./scoreboard.js";

// 自定义方块组件必须在 startup 阶段注册（早于世界初始化）
setupButton();

system.run(() => {
  setupScoreboard(); // 计分板：玩家死亡次数
  setupConsequences(); // 后果事件池

  console.warn("[DTPB] 《不要按下按钮》已加载：按钮方块已就绪（后果事件池开发中）");
});
