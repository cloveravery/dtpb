/**
 * 按钮 —— 游戏中唯一的“道具”：一个明摆着告诉你别按的按钮。
 *
 * 双方块结构（像原版按钮一样“只有帽能按”）：
 * - ca_dtpb:button_pillar（按钮柱体，下格）：底座 4px + 柱体 16px，碰撞/选区 12×16×12。
 *   放置时自动在上格补一个按钮帽；被破坏时连同上方的帽一起移除。
 * - ca_dtpb:button（按钮帽，上格）：10×4×10 小方块，无碰撞，
 *   选区 = 帽本体——点到帽的任意一面（顶面或侧面）都算“按下”。
 *   支撑（柱体）消失时像原版按钮一样自动弹出。
 *
 * 按下变红：ca_dtpb:pressed 状态 + permutations 只换 cap 材质（绿 → 红）。
 * 默认绿帽（安全），事件进行中红帽（危险）。
 * 事件捕捉：minecraft:custom_components（V1）在方块 JSON 中声明，
 * 由本文件在 mc.system.beforeEvents.startup 阶段注册
 * （server 2.x 必须用 startup 事件注册，worldInitialize 已移除）。
 * 弹回：resetButton（本模块私有）注入 triggerRandomConsequence，
 * 由各后果函数在事件结束时手动调用。
 */

import * as mc from "@minecraft/server";

import * as conseq from "./consequences.js";

const PILLAR_ID = "ca_dtpb:button_pillar"; // 按钮柱体方块（下格）
const CAP_ID = "ca_dtpb:button"; // 按钮帽方块（上格，可点击）
const PILLAR_COMPONENT_ID = "ca_dtpb:button_pillar";
const CAP_COMPONENT_ID = "ca_dtpb:button";
const STATE_PRESSED = "ca_dtpb:pressed";

/** 取方块正上/正下方的相邻方块（未加载等异常返回 undefined） */
function neighborBlock(dimension, block, dy) {
  const { x, y, z } = block.location;
  return dimension.getBlock({ x: x, y: y + dy, z: z });
}

/**
 * 弹回：把按钮帽从“已按下”（绿）复位为“未按下”（红）。
 * 守卫：事件期间帽被破坏 / 被替换、或已处于弹起状态时静默跳过。
 * @param {mc.Block} capBlock 按钮帽方块
 */
function resetButton(capBlock) {
  try {
    if (capBlock.typeId !== CAP_ID) return;
    if (capBlock.permutation.getState(STATE_PRESSED) !== true) return;
    capBlock.setPermutation(capBlock.permutation.withState(STATE_PRESSED, false));
  } catch {
    // 所在区块可能已卸载等异常：静默跳过
  }
}

export function setupButton() {
  mc.system.beforeEvents.startup.subscribe((startup) => {
    const registry = startup.blockComponentRegistry;

    // ── 柱体：自动放帽 / 拆帽 ──────────────────────────
    registry.registerCustomComponent(PILLAR_COMPONENT_ID, {
      onPlace(event) {
        const { block, dimension } = event;
        const above = neighborBlock(dimension, block, 1);
        if (above !== undefined && above.typeId === "minecraft:air") {
          above.setType(CAP_ID); // 放柱子时自动补一个按钮帽
        }
      },
      onBreak(event) {
        const { block, dimension } = event;
        const above = neighborBlock(dimension, block, 1);
        if (above !== undefined && above.typeId === CAP_ID) {
          above.setType("minecraft:air"); // 柱子没了，帽一起走
        }
      },
    });

    // ── 按钮帽：点击 / 支撑检测 ────────────────────────
    registry.registerCustomComponent(CAP_COMPONENT_ID, {
      onPlayerInteract(event) {
        const { block, player, dimension } = event;
        if (player === undefined) return;

        // 已按下（红帽）：事件进行中，等后果函数结束时弹回
        if (block.permutation.getState(STATE_PRESSED) === true) return;

        // 绿 → 红：切换到 pressed 排列组合（cap 材质换红色贴图）
        block.setPermutation(block.permutation.withState(STATE_PRESSED, true));

        const name = player.name;
        player.sendMessage(`§a[DTPB]§r ${name} 按下了按钮……后果即将到来！`);
        console.warn(
          `[DTPB] 按钮被 ${name} 按下 @ ${dimension.id} ` +
            `${block.location.x}, ${block.location.y}, ${block.location.z}`
        );

        // 触发后果事件池（注入弹回函数，供各后果在事件结束时调用）
        conseq.triggerRandomConsequence(block, player, resetButton);
      },
      onNeighborChanged(event) {
        const { block, dimension } = event;
        const below = neighborBlock(dimension, block, -1);
        if (below === undefined || below.typeId !== PILLAR_ID) {
          block.setType("minecraft:air"); // 柱体没了：像原版按钮一样弹出
        }
      },
    });
  });
}
