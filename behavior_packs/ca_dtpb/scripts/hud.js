/**
 * HUD 播报工具 —— title / subtitle / actionbar 的统一输出口（长期保留）。
 *
 * 显示位置与样式由 RP 的 ui/hud_screen.json 定制：
 * - title / subtitle：屏幕顶部居中，带 tip 半透明描边边框
 * - actionbar：左缘垂直居中（内容增多时上下对称扩展、向右延伸），定位为公告栏
 *
 * 常驻说明：Script API 的 TitleDisplayOptions 没有任何“无限”取值
 * （三个时长字段都是有限数字，也没有 0=无限 的语义），常驻 = 内部
 * 写死超大 stay（24 小时）+ 事件结束时 clearTitle 收尾。
 */

import * as mc from "@minecraft/server";

const TICKS_PER_SECOND = 20;

/** 常驻时长：24 小时（tick）。引擎没有“无限”参数，用大数代替 */
const PERSISTENT_STAY_TICKS = 20 * 60 * 60 * 24;

/** 各玩家的常驻 title 文本（player.id → title） */
const persistentTitles = new Map();

/** 各玩家最新一条 subtitle 消息的令牌（用于取消过期的定时收尾） */
const subtitleTokens = new Map();

/** 常驻 title 的显示参数（淡入淡出 0；位置与边框样式在 JSON UI） */
const persistentOptions = {
  fadeInDuration: 0,
  stayDuration: PERSISTENT_STAY_TICKS,
  fadeOutDuration: 0,
};

/**
 * 显示常驻大标题（顶部居中 + tip 边框）。
 * 外部只需提供文本；停留时长内部写死 24 小时，结束时用 clearTitle 撤掉。
 * @param {mc.Player} player 目标玩家
 * @param {string | mc.RawMessage} title 标题文本（字符串或 RawMessage）
 */
export function showTitle(player, title) {
  persistentTitles.set(player.id, title);
  player.onScreenDisplay.setTitle(title, persistentOptions);
}

/**
 * 提前撤掉常驻 title（连带当前 subtitle 消息一起清除）。
 * @param {mc.Player} player 目标玩家
 */
export function clearTitle(player) {
  persistentTitles.delete(player.id);
  subtitleTokens.delete(player.id);
  player.onScreenDisplay.setTitle(""); // 空字符串 = 清除当前 title 显示
}

/**
 * 显示一条事件副标题（title 下方消息框），带停留时长，与常驻 title 解耦。
 *
 * 实现：把常驻 title 原样“重显”并挂上消息 subtitle（淡入淡出 0，
 * 同文本 title 视觉无缝）；到点后重显一次空 subtitle 的常驻 title，
 * 消息随之消失——引擎对空 subtitle 不渲染消息框（无副标题的 title
 * 本就不显示空盒），title 全程常驻不受影响。
 *
 * 注意：需先 showTitle 建立常驻 title；否则退化为仅 setSubtitle
 * （没有存活的 title 显示周期时不会上屏）。
 *
 * @param {mc.Player} player 目标玩家
 * @param {string | mc.RawMessage} subtitle 消息文本
 * @param {number} [staySeconds=5] 停留时长（秒，支持小数），默认 5
 */
export function showSubtitle(player, subtitle, staySeconds = 5) {
  const title = persistentTitles.get(player.id);
  if (title === undefined) {
    player.onScreenDisplay.setSubtitle(subtitle); // 无常驻 title：退化处理
    return;
  }

  // 重显常驻 title + 消息 subtitle
  player.onScreenDisplay.setTitle(title, { ...persistentOptions, subtitle: subtitle });

  // 记录令牌：之后的 showSubtitle / clearTitle 会让本次定时收尾失效
  const token = {};
  subtitleTokens.set(player.id, token);

  // 到点后重显空 subtitle 的常驻 title → 消息消失
  mc.system.runTimeout(() => {
    try {
      if (subtitleTokens.get(player.id) !== token) return; // 已被更新的消息取代
      if (persistentTitles.get(player.id) !== title) return; // 常驻 title 已更换 / 清除
      player.onScreenDisplay.setTitle(title, { ...persistentOptions, subtitle: "" });
    } catch {
      // 玩家可能已离线
    }
  }, Math.max(1, Math.round(staySeconds * TICKS_PER_SECOND)));
}
