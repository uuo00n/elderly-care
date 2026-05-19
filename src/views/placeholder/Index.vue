<script setup>
import { useRoute } from 'vue-router'
import PagePlaceholder from '@/components/common/PagePlaceholder.vue'

const route = useRoute()
</script>

<template>
  <PagePlaceholder :title="route.meta?.title || '占位页面'" />
</template>
