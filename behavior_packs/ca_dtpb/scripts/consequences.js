/**
 * 后果事件池 —— 按钮被按下后，从池中随机挑选一个“后果”施加给玩家。
 *
 * TODO: 定义各种后果（多种、随机）：爆炸、岩浆、生物袭击、掉落物雨……
 */

/** @type {Array<(block: import("@minecraft/server").Block, player: import("@minecraft/server").Player) => void>} */
const consequences = [
  // TODO: 在这里注册各种后果
];

/** 随机触发一个后果（骨架：池为空时什么都不做） */
export function triggerRandomConsequence(block, player) {
  if (consequences.length === 0) return;
  const consequence = consequences[Math.floor(Math.random() * consequences.length)];
  consequence(block, player);
}

export function setupConsequences() {
  // TODO: 初始化后果事件池
}
