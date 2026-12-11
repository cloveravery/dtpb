/**
 * 按钮 —— 游戏中唯一的“道具”：一个明摆着告诉你别按的按钮。
 *
 * 实现方式（查证结论）：
 * - 外观与按下变绿：BP blocks/button.json 里的方块状态 ca_dtpb:pressed +
 *   permutations 切换 material_instances 贴图（红帽 → 绿帽）。
 *   （方块变色用 permutations/material_instances；animations、animation_controllers
 *   是实体侧机制，方块不适用；aim_assist 是 1.21.50+ 的手柄瞄准辅助，与此无关。）
 * - 按下的捕捉：minecraft:custom_components（V1）在方块 JSON 中声明 ca_dtpb:button，
 *   由本文件在 system.beforeEvents.startup 阶段注册的 onPlayerInteract 处理。
 *   （server 2.x 必须用 startup 事件注册，worldInitialize 已移除。）
 * - 弹回（绿帽复位红帽）：不在本模块定时自动复位，而是由各后果函数在
 *   事件结束时手动调用 buttonState 模块的 resetButton(block)。
 */

import * as mc from "@minecraft/server";

import * as conseq from "./consequences.js";
import * as butState from "./buttonState.js";

const COMPONENT_ID = "ca_dtpb:button";

export function setupButton() {
  mc.system.beforeEvents.startup.subscribe((startup) => {
    startup.blockComponentRegistry.registerCustomComponent(COMPONENT_ID, {
      onPlayerInteract(event) {
        const { block, player, dimension } = event;
        if (player === undefined) return;

        // 已按下（绿帽）：事件进行中，等后果函数结束时弹回
        if (block.permutation.getState(butState.STATE_PRESSED) === true) return;

        // 红 → 绿：切换到 pressed 排列组合（材质换绿色贴图）
        block.setPermutation(block.permutation.withState(butState.STATE_PRESSED, true));

        const name = player.name;
        player.sendMessage(`§a[DTPB]§r ${name} 按下了按钮……后果即将到来！`);
        console.warn(
          `[DTPB] 按钮被 ${name} 按下 @ ${dimension.id} ` +
            `${block.location.x}, ${block.location.y}, ${block.location.z}`
        );

        // 触发后果事件池
        conseq.triggerRandomConsequence(block, player);
      },
    });
  });
}
