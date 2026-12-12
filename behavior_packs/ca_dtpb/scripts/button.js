/**
 * 按钮 —— 游戏中唯一的“道具”：一个明摆着告诉你别按的按钮。
 *
 * 实现方式（查证结论）：
 * - 外观与按下变绿：BP blocks/button.json 里的方块状态 ca_dtpb:pressed +
 *   permutations 切换 material_instances 贴图（红帽 → 绿帽）。
 *   按钮帽的六个面在几何模型里绑定了自定义材质名 cap，
 *   与柱体（* 默认材质）分贴图渲染（原版 shelf_mushroom 同款做法）。
 * - 按下的捕捉：minecraft:custom_components（V1）在方块 JSON 中声明 ca_dtpb:button，
 *   由本文件在 mc.system.beforeEvents.startup 阶段注册的 onPlayerInteract 处理。
 *   （server 2.x 必须用 startup 事件注册，worldInitialize 已移除。）
 * - 只有按钮帽响应：选区箱缩到帽足印（10×16×10），且 face === "Up"
 *   （点中选区顶面 = 帽正下方）才触发；点柱体侧面 / 底座无反应。
 * - 弹回（绿帽复位红帽）：resetButton 定义在本模块（私有），
 *   作为参数注入 triggerRandomConsequence，由各后果函数在事件结束时手动调用。
 */

import * as mc from "@minecraft/server";

import * as conseq from "./consequences.js";

const BLOCK_ID = "ca_dtpb:button"; // 方块 ID（弹回守卫用）
const COMPONENT_ID = "ca_dtpb:button"; // 自定义组件 ID（声明于 blocks/button.json）
const STATE_PRESSED = "ca_dtpb:pressed";

/**
 * 弹回：把按钮从“已按下”（绿帽）复位为“未按下”（红帽）。
 * 自带守卫：事件期间按钮被破坏 / 被替换、或已处于弹起状态时静默跳过。
 * @param {mc.Block} block 按钮方块
 */
function resetButton(block) {
  try {
    if (block.typeId !== BLOCK_ID) return;
    if (block.permutation.getState(STATE_PRESSED) !== true) return;
    block.setPermutation(block.permutation.withState(STATE_PRESSED, false));
  } catch {
    // 所在区块可能已卸载等异常：静默跳过
  }
}

export function setupButton() {
  mc.system.beforeEvents.startup.subscribe((startup) => {
    startup.blockComponentRegistry.registerCustomComponent(COMPONENT_ID, {
      onPlayerInteract(event) {
        const { block, player, dimension, face } = event;
        if (player === undefined) return;

        // 只有点中按钮帽（选区顶面，帽正下方）才触发；
        // 点柱体侧面 / 底座无反应
        if (face !== "Up") return;

        // 已按下（绿帽）：事件进行中，等后果函数结束时弹回
        if (block.permutation.getState(STATE_PRESSED) === true) return;

        // 红 → 绿：切换到 pressed 排列组合（cap 材质换绿色贴图）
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
    });
  });
}
