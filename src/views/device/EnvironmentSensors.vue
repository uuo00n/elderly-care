<script setup>
import DeviceResourcePage from './DeviceResourcePage.vue'
</script>

<template>
  <DeviceResourcePage
    type="environment-sensors"
    title="环境检测管理"
    device-label="环境检测设备"
    default-model="EM - 204"
    default-metric="温湿度 / CO₂ / PM2.5"
  />
</template>
