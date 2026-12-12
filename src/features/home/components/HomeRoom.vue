<template>
  <div class="home-room" aria-hidden="true">
    <Transition name="home-room-change">
      <img :key="shown.poster" class="home-room-image" :class="{ 'home-room-ambient': !shown.video }"
        :src="shown.poster" alt="" fetchpriority="high" @error="$event.currentTarget.hidden = true" />
    </Transition>
    <video v-if="shouldPlay" :key="shown.video" ref="video" class="home-room-video"
      :class="{ 'home-room-playing': playing }" :src="shown.video" muted loop playsinline />
  </div>
  <div v-show="!ambient" class="home-room-shade" :class="{ 'home-room-shade-night': shown.light === 'night' }"
    aria-hidden="true" />
</template>

<script setup>
import { computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useExperience } from '../../experience/composables/useExperience.js'

const media = {
  day: { light: 'day', poster: '/home-scene/day.webp', video: '/home-scene/day.mp4' },
  night: { light: 'night', poster: '/home-scene/night.webp', video: '/home-scene/night.mp4' },
  'room-day': { light: 'day', poster: '/home-scene/room-day.webp' },
  'room-night': { light: 'night', poster: '/home-scene/room-night.webp' },
}

const { cue, motionEnabled, roomLight, ambient, enteringScene } = useExperience()
const requested = computed(() => media[ambient.value ? `room-${roomLight.value}` : roomLight.value])
const shown = shallowRef(requested.value)
const video = ref(null)
const playing = ref(false)
const failed = ref(false)
const visible = ref(false)
const initialized = ref(false)
const intro = computed(() => cue.value?.kind === 'intro')
const shouldPlay = computed(() => initialized.value && !ambient.value && Boolean(shown.value.video) &&
  motionEnabled.value && enteringScene.value !== 'home' && !intro.value && visible.value && !failed.value)

watch([requested, intro], ([scene, covered], _, onCleanup) => {
  if (covered || scene === shown.value) return
  const poster = new Image()
  poster.onload = () => {
    playing.value = false
    failed.value = false
    shown.value = scene
  }
  poster.onerror = () => {
    if (ambient.value && shown.value.video) ambient.value = false
  }
  onCleanup(() => { poster.onload = poster.onerror = null })
  poster.src = scene.poster
})

watch(video, (element, _, onCleanup) => {
  playing.value = false
  if (!element) return

  let frame
  const current = () => element === video.value && shouldPlay.value
  function showFrame() {
    frame = undefined
    if (current()) playing.value = true
  }
  function onPlaying() {
    if (!current() || playing.value || frame !== undefined) return
    if (element.requestVideoFrameCallback) frame = element.requestVideoFrameCallback(showFrame)
    else showFrame()
  }
  function onError() {
    if (!current()) return
    playing.value = false
    failed.value = true
  }

  element.addEventListener('playing', onPlaying)
  element.addEventListener('error', onError)
  onCleanup(() => {
    if (frame !== undefined) element.cancelVideoFrameCallback(frame)
    element.removeEventListener('playing', onPlaying)
    element.removeEventListener('error', onError)
    element.pause()
    element.removeAttribute('src')
    element.load()
  })
  element.muted = true
  element.play().catch(onError)
}, { flush: 'post' })

function syncVisibility() {
  visible.value = !document.hidden
}

onMounted(async () => {
  syncVisibility()
  document.addEventListener('visibilitychange', syncVisibility)
  // Wait for the layout to establish the session intro and motion preference.
  await nextTick()
  initialized.value = true
})
onScopeDispose(() => document.removeEventListener('visibilitychange', syncVisibility))
</script>

<style scoped src="../styles/home-room.css"></style>
