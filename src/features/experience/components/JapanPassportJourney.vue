<template>
  <Teleport to="body">
    <section class="japan-journey" :data-beat="beat" :data-time="time.toFixed(3)" role="dialog"
      aria-modal="true" aria-label="日本护照过场" @keydown.esc.prevent="skipJourney" @keydown.tab.prevent="skip?.focus()">
      <div class="japan-journey-picture" aria-hidden="true" :style="{ opacity: 1 - dissolve }">
        <div v-for="(landmark, index) in run.landmarks" v-show="landmarkOpacity(index) > 0" :key="landmark.id"
          class="japan-landmark" :data-landmark="landmark.id" :style="{ opacity: landmarkOpacity(index), '--rider-x': flightX(index) + '%' }">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" :srcset="asset(landmark.id + '-narrow-background.webp')">
            <img :src="asset(landmark.id + '-wide-background.webp')" alt="" @error="skipJourney">
          </picture>
          <img class="japan-exit-gate" :src="asset('exit-gate.webp')" alt="" :style="{ opacity: exitLight(index) }" @error="skipJourney">
          <div class="japan-rider">
            <img class="japan-rider-lamps" :src="asset('headlights.webp')" alt="" @error="skipJourney">
            <img class="japan-rider-body" :src="asset('rider.webp')" alt="" @error="skipJourney">
          </div>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" :srcset="asset(landmark.id + '-narrow-foreground.webp')">
            <img :src="asset(landmark.id + '-wide-foreground.webp')" alt="" @error="skipJourney">
          </picture>
          <span class="japan-landmark-title" lang="ja">{{ landmark.title }}</span>
        </div>
        <div v-show="beat === 'gate'" class="japan-honshu">
          <video :ref="element => register('gate', element)" class="japan-gate-effect" :src="asset('gate.webm')"
            preload="auto" muted playsinline @error="skipJourney"></video>
          <div class="japan-gate-approach">
            <div class="japan-rider" :style="gateRiderStyle">
              <img class="japan-rider-lamps" :src="asset('headlights.webp')" alt="" @error="skipJourney">
              <img class="japan-rider-body" :src="asset('rider.webp')" alt="" @error="skipJourney">
            </div>
          </div>
        </div>
        <div v-for="(_, index) in run.landmarks" :key="'effects-' + index" v-show="effectVisible(index)" class="japan-landmark-effects">
          <video :ref="element => register('trail' + index, element)" class="japan-stage-effect japan-star-trail"
            :src="asset('trail.webm')" preload="auto" muted playsinline @error="skipJourney"></video>
          <video :ref="element => register('rainbow' + index, element)" class="japan-stage-effect japan-rainbow"
            :src="asset('rainbow.webm')" preload="auto" muted playsinline @error="skipJourney"></video>
        </div>
        <div v-show="beat === 'book' || beat === 'landing'" class="japan-book-backdrop" :style="{ '--book-aperture': aperture }">
          <img class="japan-book-background" :src="asset('book-background.webp')" alt="" @error="skipJourney">
          <div ref="bookPlane" class="japan-book-plane">
            <video v-show="!aperture" :ref="element => register('passport', element)" :src="asset('passport.webm')"
              preload="auto" muted playsinline @error="skipJourney"></video>
            <img v-show="time < beats.open" class="japan-book-gate" :src="asset('exit-gate.webp')" alt=""
              :style="{ opacity: bookGate }" @error="skipJourney">
            <div v-show="time < beats.open + .45" class="japan-hook" :style="hookStyle">
              <img class="japan-hook-lamps" :src="asset('headlights.webp')" alt="" @error="skipJourney">
              <img class="japan-hook-body" :src="asset('hook-rider.webp')" alt="" @error="skipJourney">
              <img class="japan-hook-arm" :src="asset('hook-arm.webp')" alt="" @error="skipJourney">
            </div>
          </div>
        </div>
        <div class="japan-flash" :style="{ opacity: flash, '--flash-color': flashColor }"></div>
      </div>
      <button ref="skip" class="japan-skip" type="button" aria-label="跳过" @click="skipJourney">
        <span lang="en">SKIP</span><span class="japan-skip-mark" aria-hidden="true"></span>
      </button>
    </section>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onMounted, onScopeDispose, ref } from 'vue'
import { beats, mix, passportAssets, passportDuration, passportRider, range, smooth } from '../domain/japan-passport.js'

const props = defineProps({ run: { type: Object, required: true } })
const emit = defineEmits(['skip', 'land', 'finish'])
const asset = name => passportAssets + name
const skip = ref(null)
const bookPlane = ref(null)
const time = ref(0)
const aperture = ref('')
const media = new Map()
const playing = new Set()
const waiting = new Map()
let animation, previous, liveBook, landing = false, closing = false

const beat = computed(() => {
  const t = time.value
  if (t < beats.gate) return 'earth'
  if (t < beats.first) return 'gate'
  if (t < beats.second) return 'first'
  if (t < beats.book) return 'second'
  return t < beats.open ? 'book' : 'landing'
})
function landmarkOpacity(index) {
  if (index === 0) return beat.value === 'first' ? 1 : 0
  return time.value < beats.book ? smooth(time.value, 6.77, beats.second) : 0
}
const effectStarts = [beats.first + .02, beats.second - .06]
const flyStarts = [beats.first + .25, beats.second + .10]
const flightX = index => mix(116, -18, range(time.value, flyStarts[index], flyStarts[index] + 1.66))
const exitLight = index => smooth(time.value, flyStarts[index] - .22, flyStarts[index] + .11)
  * (1 - smooth(time.value, flyStarts[index] + .31, flyStarts[index] + .73))
const effectVisible = index => time.value >= effectStarts[index] && time.value < Math.min(beats.book + .03, effectStarts[index] + (index === 0 ? 3.23 : 3.33))
const gateRiderStyle = computed(() => ({
  '--rider-x': mix(145, -48, range(time.value, 2.67, 3.93)) + '%',
  opacity: 1 - smooth(time.value, 3.63, 3.89),
}))
const bookGate = computed(() => smooth(time.value, beats.book, beats.book + .18)
  * (1 - smooth(time.value, beats.book + .36, beats.book + .75)))
const hookStyle = computed(() => {
  const figure = passportRider(Math.max(0, time.value - beats.book))
  return {
    '--hook-x': figure.body[0] / 12.8 + '%', '--hook-y': figure.body[1] / 7.2 + '%',
    '--arm-x': figure.arm[0] / 12.8 + '%', '--arm-y': figure.arm[1] / 7.2 + '%',
    '--arm-angle': figure.angle + 'deg',
  }
})
const flash = computed(() => {
  const t = time.value
  const gatePink = .43 * smooth(t, 3.47, 3.59) * (1 - smooth(t, 3.59, 3.74))
  const gateWhite = smooth(t, 3.70, 3.95) * (1 - smooth(t, 4.13, 4.32))
  const bookWhite = smooth(t, 9.78, 9.91) * (1 - smooth(t, 9.98, 10.20))
  return Math.max(gatePink, gateWhite, bookWhite)
})
const flashColor = computed(() => time.value < 3.70 ? '#ffd9ea' : '#f4fcff')
const dissolve = computed(() => smooth(time.value, 12.77, passportDuration))

function register(name, element) {
  if (element) media.set(name, element)
}

function stop() {
  closing = true
  cancelAnimationFrame(animation)
  for (const element of media.values()) element.pause()
  playing.clear()
}

function skipJourney() {
  if (closing) return
  stop()
  emit('skip')
}

function sample(name, position, enabled) {
  const element = media.get(name)
  if (!element) return
  if (!enabled) {
    if (playing.delete(name)) element.pause()
    waiting.delete(name)
    return
  }
  // A blocked download may never emit an error (or end). Keep the route usable.
  if (element.readyState < 2) {
    if (!waiting.has(name)) waiting.set(name, position)
    if (position - waiting.get(name) > .65) skipJourney()
    return
  }
  waiting.delete(name)
  const desired = Math.min(element.duration - .034, position)
  if (!playing.has(name)) {
    playing.add(name)
    element.currentTime = desired
    element.play().catch(error => { if (error.name !== 'AbortError') skipJourney() })
  } else if (Math.abs(element.currentTime - desired) > .23) {
    element.currentTime = desired
  }
}

function clearBookPlacement() {
  liveBook?.style.removeProperty('translate')
  liveBook?.style.removeProperty('scale')
  liveBook?.style.removeProperty('transform-origin')
  liveBook = undefined
}

function placeBook(t) {
  const plane = bookPlane.value
  const book = document.getElementById('passport-current-spread')?.parentElement
  if (!plane || !book || !book.offsetWidth || !book.offsetHeight) return
  if (book !== liveBook) {
    clearBookPlacement()
    liveBook = book
    liveBook.style.transformOrigin = 'top left'
  }

  const bounds = plane.getBoundingClientRect()
  // Alpha bounds of the final open frame in the 1280 × 720 source composition.
  const initialLeft = bounds.left + bounds.width * (192 / 1280)
  const initialTop = bounds.top + bounds.height * (138 / 720)
  const initialWidth = bounds.width * (604 / 1280)
  const initialHeight = bounds.height * (444 / 720)
  // The volume stays in normal flow as the real book is transformed over it.
  const volume = book.parentElement.getBoundingClientRect()
  const progress = smooth(t, beats.open, 12.77)
  const baseWidth = volume.width
  const baseHeight = book.offsetHeight
  const scale = mix(initialWidth / baseWidth, 1, progress)
  const x = mix(initialLeft - volume.left, 0, progress)
  const initialVisualHeight = baseHeight * initialWidth / baseWidth
  const initialCenter = initialTop + initialHeight / 2
  const initialY = Math.max(0, initialCenter - initialVisualHeight / 2)
  const y = mix(initialY - volume.top, 0, progress)
  book.style.translate = `${x}px ${y}px`
  book.style.scale = String(scale)

  const left = volume.left + x
  const top = volume.top + y
  const right = left + baseWidth * scale
  const bottom = top + baseHeight * scale
  aperture.value = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
    ${left}px ${top}px, ${left}px ${bottom}px, ${right}px ${bottom}px, ${right}px ${top}px, ${left}px ${top}px)`
}

function frame(now) {
  if (closing) return
  // A long render or decoded seek should not skip over a whole shot or the book handoff.
  const delta = previous === undefined || document.hidden ? 0 : Math.min(.12, (now - previous) / 1000)
  const elapsed = time.value + delta
  previous = now
  time.value = props.run.elapsed = Math.min(passportDuration, elapsed)
  if (elapsed >= passportDuration) {
    stop()
    emit('finish')
    return
  }
  sample('gate', Math.max(0, elapsed - beats.gate), beat.value === 'gate')
  for (const [index, start] of effectStarts.entries()) {
    sample('trail' + index, Math.max(0, elapsed - start), effectVisible(index))
    sample('rainbow' + index, Math.max(0, elapsed - start), effectVisible(index))
  }
  sample('passport', Math.max(0, elapsed - beats.book), elapsed >= beats.book && !aperture.value)
  if (elapsed >= beats.open) placeBook(elapsed)
  if (elapsed >= beats.bookRoute && !landing) {
    landing = true
    emit('land')
  }
  if (!closing) animation = requestAnimationFrame(frame)
}

function visibility() {
  previous = undefined
  if (closing) return
  if (document.hidden) {
    for (const element of media.values()) element.pause()
    playing.clear()
  }
}

onMounted(() => {
  nextTick(() => skip.value?.focus({ preventScroll: true }))
  animation = requestAnimationFrame(frame)
  document.addEventListener('visibilitychange', visibility)
})
onScopeDispose(() => {
  stop()
  clearBookPlacement()
  document.removeEventListener('visibilitychange', visibility)
})
</script>

<style src="../styles/japan-passport-journey.css"></style>
