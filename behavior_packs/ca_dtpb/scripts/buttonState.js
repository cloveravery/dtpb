/**
 * 按钮状态工具 —— button.js（按下）与 consequences.js（弹回）共用的
 * 状态常量与复位函数；独立成小模块以避免两模块循环依赖。
 */

export const BUTTON_ID = "ca_dtpb:button";
export const STATE_PRESSED = "ca_dtpb:pressed";

/**
 * 弹回：把按钮从“已按下”（绿帽）复位为“未按下”（红帽）。
 * 约定由每个后果函数在事件结束时手动调用。
 * 自带守卫：事件期间按钮被破坏 / 被替换、或已处于弹起状态时静默跳过。
 */
export function resetButton(block) {
  try {
    if (block.typeId !== BUTTON_ID) return;
    if (block.permutation.getState(STATE_PRESSED) !== true) return;
    block.setPermutation(block.permutation.withState(STATE_PRESSED, false));
  } catch {
    // 所在区块可能已卸载等异常：静默跳过
  }
}
