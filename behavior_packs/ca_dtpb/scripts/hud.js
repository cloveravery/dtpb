/**
 * HUD 播报工具 —— title / subtitle / actionbar 的统一输出口（长期保留）。
 *
 * 显示位置与样式由 RP 的 ui/hud_screen.json 定制：
 * - title / subtitle：屏幕顶部居中，带 tip 半透明描边边框
 * - actionbar：左缘垂直居中（内容增多时上下对称扩展、向右延伸），定位为公告栏
 */

import * as mc from "@minecraft/server";

const TICKS_PER_SECOND = 20;

/**
 * 在玩家屏幕顶部显示大标题（样式：顶部居中 + tip 边框）。
 * @param {mc.Player} player 目标玩家
 * @param {string | mc.RawMessage} title 标题：字符串按字面显示；
 *   或 RawMessage 对象（如 { rawtext: [{ text: "你好" }, { selector: "@a" }] }），
 *   翻译 / 选择器 / 计分板等占位由引擎解析
 * @param {number} [staySeconds=10] 停留时长（秒，支持小数），默认 10
 */
export function showTitle(player, title, staySeconds = 10) {
  player.onScreenDisplay.setTitle(title, {
    fadeInDuration: 10, // 0.5 秒
    stayDuration: Math.max(1, Math.round(staySeconds * TICKS_PER_SECOND)),
    fadeOutDuration: 10, // 0.5 秒
  });
}
