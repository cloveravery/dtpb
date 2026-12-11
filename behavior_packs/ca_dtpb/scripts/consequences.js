/**
 * 后果事件池 —— 按钮被按下后，从池中随机挑选一个“后果”施加给玩家。
 *
 * 约定：每个后果函数签名为 (block, player) => void，
 * 并在事件真正结束时手动调用 resetButton(block) 弹回按钮（红帽复位）。
 * 延时结算用 system.runTimeout（一次性调度，非轮询）。
 */

import { system } from "@minecraft/server";

import { resetButton } from "./buttonState.js";

/** 向按钮所在维度的所有玩家播报 */
function broadcast(dimension, message) {
  for (const player of dimension.getPlayers()) {
    player.sendMessage(message);
  }
}

/**
 * 后果 №001：无事发生。
 *
 * 触发后——什么也不做（无爆炸、无岩浆、无生物，纯寂静），
 * 10 秒（200 刻）后宣布事件结束并弹回按钮。
 * 经典反高潮：让所有人屏住呼吸白等十秒。
 */
function consequenceNothingHappens(block, _player) {
  const dimension = block.dimension;

  // t=0：无事发生（按钮播报“后果即将到来！”即事件起点）

  system.runTimeout(() => {
    // t=10s：事件结束
    broadcast(dimension, "§a无事发生，事件结束。§r");
    resetButton(block); // 末尾手动弹回：绿帽 → 红帽，按钮可再次按下
  }, 200); // 20 tick/秒 × 10 秒 = 200 刻
}

/** @type {Array<(block: import("@minecraft/server").Block, player: import("@minecraft/server").Player) => void>} */
const consequences = [
  consequenceNothingHappens, // №001 无事发生
];

/** 随机触发一个后果 */
export function triggerRandomConsequence(block, player) {
  if (consequences.length === 0) return;
  const consequence = consequences[Math.floor(Math.random() * consequences.length)];
  consequence(block, player);
}

export function setupConsequences() {
  // TODO: 后果事件池扩充（爆炸、岩浆、生物袭击、掉落物雨……）
}
