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
 *
 * 常驻 title 是全局游戏状态：showTitle 广播给所有在线玩家，并注册
 * 玩家加入监听（后来者延迟补显）；clearTitle 全员清除并注销监听。
 */

import * as mc from "@minecraft/server";


const TICKS_PER_SECOND = 20;

/** 常驻时长：24 小时（tick）。引擎没有“无限”参数，用大数代替 */
const PERSISTENT_STAY_TICKS = 20 * 60 * 60 * 24;

/** 新玩家加入后延迟多少 tick 补显常驻 title（等客户端 HUD 就绪） */
const JOIN_DISPLAY_DELAY_TICKS = 40; // 2 秒

/** 常驻 title 的显示参数（淡入淡出 0；位置与边框样式在 JSON UI） */
const persistentOptions = {
  fadeInDuration: 0,
  stayDuration: PERSISTENT_STAY_TICKS,
  fadeOutDuration: 0,
};

/** 当前的全局常驻 title（null = 无常驻） */
let persistentTitle = null;

/** 玩家加入监听是否已注册 */
let joinListenerActive = false;

/** 各玩家最新一条 subtitle 消息的令牌（用于取消过期的定时收尾） */
const subtitleTokens = new Map();


/**
 * 玩家加入监听：把常驻 title 补显给后来者
 * @param {mc.PlayerJoinAfterEvent} event 加入事件
 */
function onPlayerJoin(event) {
  mc.system.runTimeout(() => {
    if (persistentTitle === null) return;
    // world.getPlayer 不存在；getPlayers 收查询选项（不收 id）。
    // 正解：getEntity(id) 按实体 id 查，再确认是玩家
    const entity = mc.world.getEntity(event.playerId);
    if (entity instanceof mc.Player) {
      entity.onScreenDisplay.setTitle(persistentTitle, persistentOptions);
    }
  }, JOIN_DISPLAY_DELAY_TICKS);
}

// ###########

/**
 * 显示常驻大标题（顶部居中 + tip 边框）——全局广播。
 * 外部只需提供文本：立即显示给所有在线玩家，并注册玩家加入监听，
 * 之后加入的玩家也会自动补显；事件结束时用 clearTitle 撤掉并注销监听。
 * @param {string | mc.RawMessage} title 标题文本（字符串或 RawMessage）
 */
export function showTitle(title) {
  persistentTitle = title;
  for (const player of mc.world.getAllPlayers()) {
    player.onScreenDisplay.setTitle(title, persistentOptions);
  }
  if (!joinListenerActive) {
    mc.world.afterEvents.playerJoin.subscribe(onPlayerJoin);
    joinListenerActive = true;
  }
}

/**
 * 撤掉常驻 title：全员清除显示（连带各人的 subtitle 消息收尾令牌），
 * 并注销玩家加入监听。
 */
export function clearTitle() {
  persistentTitle = null;
  if (joinListenerActive) {
    mc.world.afterEvents.playerJoin.unsubscribe(onPlayerJoin);
    joinListenerActive = false;
  }
  subtitleTokens.clear();
  for (const player of mc.world.getAllPlayers()) {
    player.onScreenDisplay.setTitle("");
  }
}

/**
 * 显示一条事件副标题（title 下方消息框），带停留时长，与常驻 title 解耦。
 *
 * 实现：把常驻 title 原样“重显”并挂上消息 subtitle（淡入淡出 0，
 * 同文本 title 视觉无缝）；到点后重显一次空 subtitle 的 title，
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
  if (persistentTitle === null) {
    player.onScreenDisplay.updateSubtitle(subtitle); // 无已显示的 subtitle 时为无害空操作
    return;
  }

  const title = persistentTitle;

  // 重显常驻 title + 消息 subtitle（保持常驻时长，title 不会自动消失）
  player.onScreenDisplay.setTitle(title, { ...persistentOptions, subtitle: subtitle });

  // 记录令牌：之后的 showSubtitle / clearTitle 会让本次定时收尾失效
  const token = {};
  subtitleTokens.set(player.id, token);

  // 到点后用 updateSubtitle 实时撤掉消息（无需重显 title，更平滑；
  // 官方语义：更新轻 setTitle 显示过的 subtitle）
  mc.system.runTimeout(() => {
    try {
      if (subtitleTokens.get(player.id) !== token) return; // 已被更新的消息取代
      if (persistentTitle !== title) return; // 常驻 title 已更换 / 清除
      player.onScreenDisplay.updateSubtitle("");
    } catch {
      // 玩家可能已离线
    }
  }, Math.max(1, Math.round(staySeconds * TICKS_PER_SECOND)));
}
