/**
 * 后果事件池 —— 按钮被按下后，从池中随机挑选一个“后果”施加给玩家。
 *
 * 约定：每个后果函数签名为 (block, player, resetButton) => void，
 * 并在事件真正结束时手动调用 resetButton(block) 弹回按钮（红帽复位绿帽）。
 * 延时结算用 mc.system.runTimeout（一次性调度，非轮询）。
 * 全体播报直接用 mc.world.sendMessage（全维度所有玩家）。
 */

import * as mc from "@minecraft/server";

import * as hud from "./hud.js";

/** @type {Array<(block: mc.Block, player: mc.Player, resetButton: (block: mc.Block) => void) => void>} */
const consequences = [
  consequenceNothingHappens, // №001 无事发生
];


/**
 * 后果 №001：无事发生。
 *
 * 触发后——什么也不做（无爆炸、无岩浆、无生物，纯寂静），
 * 10 秒（200 刻）后宣布事件结束并弹回按钮。
 * 经典反高潮：让所有人屏住呼吸白等十秒。
 *
 * @param {mc.Block} block 按钮帽方块
 * @param {(block: mc.Block) => void} resetButton 弹回函数（由 button.js 注入）
 */
function consequenceNothingHappens(block, _player, resetButton) {
  const dimension = block.dimension;
  
  hud.showTitle(`${_player.name}按下了按钮。。。。。`)

  mc.system.runTimeout(() => {
    hud.showTitle(`咚咚。。。`);
    dimension.playSound("ca_dtpb.thud", block.center());
    hud.showSubtitle("咚咚。。", 3);
    mc.system.runTimeout(() => {
      hud.clearTitle();
    },40);
  },40);

  mc.system.runTimeout(() => {
    // t=10s：事件结束
    mc.world.sendMessage("§a无事发生，事件结束。§r");
    resetButton(block); // 末尾手动弹回：红帽 → 绿帽，按钮可再次按下
  }, 200); // 20 tick/秒 × 10 秒 = 200 刻
}

// ###########

/**
 * 随机触发一个后果。
 * @param {mc.Block} block 按钮帽方块
 * @param {mc.Player} player 按下按钮的玩家
 * @param {(block: mc.Block) => void} resetButton 弹回函数（由 button.js 注入，转发给后果）
 */
export function triggerRandomConsequence(block, player, resetButton) {
  if (consequences.length === 0) return;
  const consequence = consequences[Math.floor(Math.random() * consequences.length)];
  consequence(block, player, resetButton);
}

export function setupConsequences() {
  // TODO: 后果事件池扩充（爆炸、岩浆、生物袭击、掉落物雨……）
}
