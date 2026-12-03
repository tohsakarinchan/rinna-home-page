<template><time class="room-clock">{{ formattedTime }}</time></template>
<script setup>
import { useClock } from '../composables/useClock.js'
const { formattedTime } = useClock()
</script>
<style scoped>
.room-clock { font:clamp(20px,2.3vw,32px) Georgia,serif; color:#fff0e1; }
</style>
