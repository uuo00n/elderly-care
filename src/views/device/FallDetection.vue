<script setup>
import DeviceResourcePage from './DeviceResourcePage.vue'
</script>

<template>
  <DeviceResourcePage
    type="fall-detection"
    title="跌倒雷达管理"
    device-label="跌倒雷达"
    default-model="RD - 301"
    default-metric="跌倒 / 离床 / 久坐"
  />
</template>
