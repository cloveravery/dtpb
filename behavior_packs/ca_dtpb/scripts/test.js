/**
 * ca_dtpb:test —— 开发期专用测试命令（本文件为 test 专用，正式发布时
 * 整个删除，并在 main.js 移除挂载；实际功能函数保留在 hud.js 等模块）。
 *
 * 用法：/ca_dtpb:test <action> [参数2] [参数3] ...
 * （聊天栏里 /test 也可用——引擎会自动注册无命名空间别名；
 *   命令方块 / 函数里请始终使用全名 ca_dtpb:test，避免与其他包冲突）
 *
 * 目前支持的 action：
 *   title → /ca_dtpb:test title <标题字符串 | RawMessage JSON> [停留秒数]
 *     例：/ca_dtpb:test title "警告：后果即将到来" 30
 *         /ca_dtpb:test title '{"translate": "dtpb.title.test"}' 60
 *     标题字符串含空格时用引号包裹；RawMessage JSON 建议用单引号包裹。
 */

import * as mc from "@minecraft/server";

import * as hud from "./hud.js";

const DEFAULT_STAY_SECONDS = 10;

export function setupTestCommand() {
  mc.system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
    customCommandRegistry.registerCommand(
      {
        name: "ca_dtpb:test",
        description: "DTPB 开发测试命令（正式发布时移除）",
        permissionLevel: mc.CommandPermissionLevel.Any,
        cheatsRequired: false,
        mandatoryParameters: [
          { name: "action", type: mc.CustomCommandParamType.String },
        ],
        optionalParameters: [
          { name: "title", type: mc.CustomCommandParamType.String },
          { name: "seconds", type: mc.CustomCommandParamType.Float },
        ],
      },
      (origin, action, titleArg, seconds) => {
        // title 要显示在玩家屏幕上，只接受玩家（或 NPC 代理的发起玩家）执行
        const player = origin.initiator ?? origin.sourceEntity;
        if (!(player instanceof mc.Player)) {
          return { status: mc.CustomCommandStatus.Failure, message: "此命令只能由玩家执行" };
        }

        // 按 action 分类分发
        if (action !== "title") {
          return {
            status: mc.CustomCommandStatus.Failure,
            message: `未知 action：${action}（目前仅支持 title）`,
          };
        }

        if (titleArg === undefined) {
          return {
            status: mc.CustomCommandStatus.Failure,
            message: "用法：/ca_dtpb:test title <标题|RawMessage JSON> [停留秒数]",
          };
        }

        const staySeconds = seconds ?? DEFAULT_STAY_SECONDS;

        // 自定义命令回调处于只读模式，跳回主线程执行实际显示
        mc.system.run(() => {
          hud.showTitle(player, parseTitleArg(titleArg), staySeconds);
        });

        return { status: mc.CustomCommandStatus.Success, message: "标题已下发" };
      }
    );
  });
}

/**
 * 标题参数解析：既支持普通字符串，也支持 RawMessage JSON 字典
 * （形如 {"translate": "..."} / {"text": "..."} / {"rawtext": [...]}）。
 * @param {string} raw 命令传入的字符串参数
 * @returns {string | object} 字符串或 RawMessage
 */
function parseTitleArg(raw) {
  try {
    const obj = JSON.parse(raw);
    if (
      obj !== null &&
      typeof obj === "object" &&
      ("translate" in obj || "text" in obj || "rawtext" in obj)
    ) {
      return obj; // RawMessage 字典
    }
  } catch {
    // 不是 JSON：按普通文本处理
  }
  return raw;
}
