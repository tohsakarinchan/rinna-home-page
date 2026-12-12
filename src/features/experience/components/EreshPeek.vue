<template>
  <div class="eresh-peek" :class="{ 'is-open': open, 'is-pulling': pull > 0 }" :style="{ '--peek-rise': `${rise}px` }">
    <div id="eresh-peek-content" class="eresh-peek-window" :aria-hidden="!open">
      <div class="eresh-peek-head" aria-hidden="true">
        <i class="eresh-peek-hair"></i><i class="eresh-peek-face"></i>
        <i class="eresh-peek-fringe"></i><i class="eresh-peek-eyes"></i><i class="eresh-peek-mouth"></i>
      </div>
      <p>今天也辛苦了。</p>
    </div>
    <button
      type="button"
      class="eresh-peek-handle"
      :aria-label="open ? '收起安和昴彩蛋' : '打开安和昴彩蛋'"
      :aria-expanded="open"
      aria-controls="eresh-peek-content"
      @click="toggle"
      @keydown.esc="open = false"
      @pointerdown="startPull"
      @pointermove="pullHandle"
      @pointerup="releasePull"
      @pointercancel="resetPull"
      @lostpointercapture="resetPull"
    ><span></span></button>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ motionEnabled: Boolean })
const open = ref(false)
const pull = ref(0)
const rise = computed(() => open.value ? 79 : pull.value)
let pointer = null
let consumedGesture = false

function startPull(event) {
  consumedGesture = false
  if (!event.isPrimary || event.button !== 0 || open.value) return
  pointer = { id: event.pointerId, y: event.clientY }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function pullHandle(event) {
  if (event.pointerId !== pointer?.id) return
  if (props.motionEnabled) pull.value = Math.min(79, Math.max(0, pointer.y - event.clientY))
}

function releasePull(event) {
  if (event.pointerId !== pointer?.id) return
  const distance = pointer.y - event.clientY
  consumedGesture = Math.abs(distance) > 8
  if (distance > 24) open.value = true
  resetPull()
}

function resetPull() {
  pointer = null
  pull.value = 0
}

function toggle(event) {
  if (!consumedGesture || event.detail === 0) open.value = !open.value
  consumedGesture = false
}
</script>
