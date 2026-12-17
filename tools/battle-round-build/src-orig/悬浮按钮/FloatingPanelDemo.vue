<template>
  <div class="orig-drawer-panel-wrap">
    <slot />
  </div>
</template>
<script setup lang="ts">
defineProps<{
  expanded?: boolean;
  collapsed?: boolean;
  iconType?: string;
  colorTheme?: string;
  shape?: string;
  animate?: boolean;
}>();
</script>
<style scoped>
.orig-drawer-panel-wrap {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
