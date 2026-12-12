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
 * 显示大标题（顶部居中 + tip 边框）。staySeconds 给大值即为“常驻”。
 * @param {mc.Player} player 目标玩家
 * @param {string | mc.RawMessage} title 标题：字符串按字面显示；
 *   或 RawMessage 对象（如 { rawtext: [{ text: "你好" }, { selector: "@a" }] }），
 *   翻译 / 选择器 / 计分板等占位由引擎解析
 * @param {number} [staySeconds=10] 停留时长（秒，支持小数），默认 10；常驻可传大值（如 3600）
 */
export function showTitle(player, title, staySeconds = 10) {
  player.onScreenDisplay.setTitle(title, {
    fadeInDuration: 10, // 0.5 秒
    stayDuration: Math.max(1, Math.round(staySeconds * TICKS_PER_SECOND)),
    fadeOutDuration: 10, // 0.5 秒
  });
}

/**
 * 显示一条事件副标题（title 下方的消息框），与常驻 title 解耦。
 *
 * 解耦机制：本函数只更新 subtitle 文本，不触发新的 title 显示周期——
 * 引擎会在当前存活的 title 周期内独立触发 subtitle 自己的
 * “淡入 → 停留 → 淡出”链（title 常驻不受影响，subtitle 走完动画自行消失）。
 *
 * 引擎限制（如实说明）：
 * - 需要当前有存活的 title 显示周期（例如已用 showTitle 常驻），
 *   否则 subtitle 不会上屏；
 * - subtitle 的停留时长无法逐次从脚本指定（setSubtitle 没有时长参数）——
 *   固定 5 秒（100 tick），由 RP/ui/hud_screen.json 中
 *   anim_subtitle_text_alpha_stay / anim_subtitle_background_alpha_stay
 *   的写死时长控制，要改常改那里。
 *
 * @param {mc.Player} player 目标玩家
 * @param {string | mc.RawMessage} subtitle 消息文本（字符串或 RawMessage）
 */
export function showSubtitle(player, subtitle) {
  player.onScreenDisplay.setSubtitle(subtitle);
}

/**
 * 提前撤掉当前显示中的 title（连带当前 subtitle 一起清除）。
 *
 * 适用“常驻 title 的事件提前结束”场景：事件开始时 showTitle 常驻，
 * 结束时 clearTitle 收尾——不必预估时长，也不用周期性续期。
 * 底层是官方机制：setTitle 传空字符串即清除当前 title 显示
 * （等价于命令 /title clear；配合 JSON UI 淡出归零，消失是瞬时的）。
 * @param {mc.Player} player 目标玩家
 */
export function clearTitle(player) {
  player.onScreenDisplay.setTitle("");
}
