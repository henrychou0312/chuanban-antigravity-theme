  // ============================================================================
  // 5. 安全加固边界：已移除 user/custom.js 动态脚本执行与 window.__AG_PATCH_CTX__ 暴露
  // ============================================================================
  if (!IS_SWARM_PLUGIN_FRAME) {
    return window.__ag_resolved_theme_mode || null;
  }
})(__AG_BOOT_PAYLOAD__);
