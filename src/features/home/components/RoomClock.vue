<template>
  <span v-if="showDate" class="room-clock room-clock-with-date">
    <time>{{ formattedTime }}</time>
    <small>{{ formattedDate }}</small>
  </span>
  <time v-else class="room-clock">{{ formattedTime }}</time>
</template>
<script setup>
import { useClock } from '../composables/useClock.js'
defineProps({ showDate: Boolean })
const { formattedTime, formattedDate } = useClock()
</script>
<style scoped>
.room-clock-with-date { text-align:right; }
.room-clock-with-date small { display:block; margin-top:2px; font-size:10px; white-space:nowrap; }
.room-clock { font:clamp(20px,2.3vw,32px) Georgia,serif; color:#fff0e1; }
</style>
