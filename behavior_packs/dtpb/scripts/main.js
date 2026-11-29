/**
 * 《不要按下按钮》(DTPB) — 脚本入口
 *
 * Minecraft 基岩版 · JavaScript 脚本 API（@minecraft/server）
 * 当前为项目骨架：模块结构已就位，玩法逻辑待实现。
 */

import { system } from "@minecraft/server";

import { setupButton } from "./button.js";
import { setupConsequences } from "./consequences.js";
import { setupScoreboard } from "./scoreboard.js";

system.run(() => {
  setupScoreboard(); // 计分板：玩家死亡次数
  setupConsequences(); // 后果事件池
  setupButton(); // 按钮：那个不该按的按钮

  console.warn("[DTPB] 《不要按下按钮》已加载（骨架，玩法开发中）");
});
