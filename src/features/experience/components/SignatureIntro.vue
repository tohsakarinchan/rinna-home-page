<template>
  <Teleport to="body">
    <section ref="overlay" class="signature-intro" role="dialog" aria-modal="true" aria-label="Rinna 签名开场"
      @keydown.esc.prevent="emit('skip')" @keydown.tab.prevent="skip?.focus({ preventScroll: true })">
      <svg class="signature-intro-canvas" :viewBox="`0 0 ${size.width} ${size.height}`" aria-hidden="true">
        <defs>
          <mask :id="`${id}-page`" maskUnits="userSpaceOnUse" :x="0" :y="0" :width="size.width" :height="size.height" style="mask-type:luminance">
            <rect width="100%" height="100%" fill="white" />
            <path v-if="ruby" :d="frame.contour" fill="black" />
            <circle v-else :cx="frame.cx" :cy="frame.cy" :r="frame.hole" fill="black" />
          </mask>
          <mask v-for="(stroke, index) in strokes" :id="`${id}-stroke-${index}`" :key="index" maskUnits="userSpaceOnUse" x="0" y="0" width="560" height="240" style="mask-type:luminance">
            <path :d="stroke.d" fill="none" stroke="white" stroke-width="18" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" :stroke-dashoffset="1 - strokeProgress(stroke)" :opacity="strokeProgress(stroke) > 0 ? 1 : 0" />
          </mask>
        </defs>
        <g :mask="`url(#${id}-page)`">
          <rect width="100%" height="100%" fill="#faf8f3" />
          <g :transform="`translate(${frame.x} ${frame.y}) scale(${frame.scale})`" :opacity="ruby ? frame.ink : 1" class="signature-ink">
            <g v-for="(stroke, index) in strokes" :key="index" :mask="`url(#${id}-stroke-${index})`">
              <path :d="stroke.d" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
              <path v-if="stroke.pressure" :d="stroke.pressure" fill="currentColor" />
            </g>
          </g>
          <path v-if="ruby && frame.edgeStrength" class="signature-char" :d="frame.contour" :opacity="frame.edgeStrength" />
        </g>
        <template v-if="ruby">
          <svg v-if="frame.sweep && frame.stamp" :x="frame.markX - stampWidth / 2" :y="frame.markY - stampHeight * .65"
            :width="stampWidth" :height="stampHeight" viewBox="0 0 360 293" :opacity="frame.stamp">
            <filter :id="`${id}-pigment`">
              <feComponentTransfer><feFuncA type="gamma" amplitude="1.22" exponent=".62" offset="0" /></feComponentTransfer>
            </filter>
            <mask v-if="frame.sweep < 1" :id="`${id}-ruby`" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="293">
              <path v-for="sweep in visibleSweeps" :key="sweep.start" :d="sweep.d" fill="none" stroke="white"
                stroke-width="13" stroke-linecap="round" stroke-linejoin="round" pathLength="1"
                stroke-dasharray="1 1" :stroke-dashoffset="1 - sweepProgress(sweep)" />
            </mask>
            <image :href="rubyArt" width="360" height="293" :filter="`url(#${id}-pigment)`"
              :mask="frame.sweep < 1 ? `url(#${id}-ruby)` : undefined" />
          </svg>
          <circle v-if="frame.glint" :cx="frame.markX" :cy="frame.markY" r="6.3" fill="none" stroke="#ad364d" stroke-width="2" :opacity="frame.glint" />
          <path v-if="frame.edgeStrength" class="signature-ember" :d="frame.contour" :opacity="frame.edgeStrength" />
          <circle v-for="(spark, index) in frame.sparks" :key="index" :cx="spark.x" :cy="spark.y" r="1.5" fill="#ee975f" :opacity="spark.alpha" />
        </template>
        <circle v-else class="signature-ring" :cx="frame.cx" :cy="frame.cy" :r="frame.radius" fill="none" :stroke-width="frame.ringWidth" pathLength="1" stroke-dasharray="1 1" :stroke-dashoffset="1 - frame.dot" :opacity="frame.dot > 0 ? 1 : 0" :transform="`rotate(-100 ${frame.cx} ${frame.cy})`" />
      </svg>
      <button ref="skip" type="button" class="signature-skip" :class="{ 'signature-skip-revealed': showLightSkip }" @click="emit('skip')">跳过开场 <span aria-hidden="true">↗</span></button>
    </section>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, useId } from 'vue'
import { signatureFrame, signatureTiming } from '../domain/signature-intro.js'
import { signatureStrokes as strokes } from '../domain/signature-art.js'
import { rubyIntroFrame, rubyTiming } from '../domain/ruby-intro.js'
import { rubySweeps } from '../domain/ruby-sweeps.js'
import rubyArt from '../assets/ruby-sweep.png'

const props = defineProps({ ruby: Boolean })
const emit = defineEmits(['skip'])
const id = `signature-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
const overlay = ref(null), skip = ref(null)
const size = ref({ width: 1, height: 1 }), elapsed = ref(0)
const frame = computed(() => (props.ruby ? rubyIntroFrame : signatureFrame)(elapsed.value, size.value.width, size.value.height))
const stampWidth = computed(() => 69 * frame.value.scale * frame.value.stampScale)
const stampHeight = computed(() => stampWidth.value * 293 / 360)
const visibleSweeps = computed(() => rubySweeps.filter(stroke => stroke.start < frame.value.sweep))
const sweepProgress = stroke => Math.min(1, (frame.value.sweep - stroke.start) / (stroke.end - stroke.start))
const showLightSkip = computed(() => props.ruby && frame.value.open &&
  Math.hypot(size.value.width - 72 - frame.value.markX, size.value.height - 49 - frame.value.markY) < frame.value.radius)
const strokeProgress = stroke => Math.max(0, Math.min(1, (elapsed.value - stroke.start) / stroke.duration))
let raf, observer, previousFocus, previousOverflow, previousRootOverflow, blocked = []
onMounted(() => {
  previousFocus = document.activeElement
  previousOverflow = document.body.style.overflow
  previousRootOverflow = document.documentElement.style.overflow
  document.body.style.overflow = 'hidden'
  document.documentElement.style.overflow = 'hidden'
  // Keep the visible page mounted behind the reveal while making only Skip interactive.
  blocked = [...document.body.children].filter(element => element !== overlay.value && !element.inert)
  blocked.forEach(element => { element.inert = true })
  skip.value?.focus({ preventScroll: true })
  const measure = () => {
    const box = overlay.value.getBoundingClientRect()
    size.value = { width: box.width, height: box.height }
  }
  measure()
  observer = new ResizeObserver(measure)
  observer.observe(overlay.value)
  const started = performance.now()
  const duration = props.ruby ? rubyTiming.duration : signatureTiming.duration
  const tick = now => {
    elapsed.value = Math.min(now - started, duration)
    if (elapsed.value < duration) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
  blocked.forEach(element => { element.inert = false })
  document.body.style.overflow = previousOverflow
  document.documentElement.style.overflow = previousRootOverflow
  const target = previousFocus?.isConnected && previousFocus !== document.body ? previousFocus : document.getElementById('experience-main')
  target?.focus({ preventScroll: true })
})
</script>

<style scoped>
.signature-intro { position:fixed; inset:0; z-index:3000; isolation:isolate; overflow:hidden; }
.signature-intro-canvas { display:block; width:100%; height:100%; }
.signature-ink { color:#423b38; }
.signature-ring { stroke:#423b38; stroke-linecap:round; }
.signature-char { fill:none; stroke:#673f33; stroke-width:9px; filter:blur(2.6px); }
.signature-ember { fill:none; stroke:#ef985f; stroke-width:1.65px; stroke-dasharray:2 6 12 4 3 7; stroke-linecap:round; }
.signature-skip { position:absolute; right:max(28px,env(safe-area-inset-right)); bottom:max(26px,env(safe-area-inset-bottom)); display:flex; align-items:center; gap:18px; min-height:44px; padding:8px 4px; color:#6e655d; font-family:inherit; font-size:12px; line-height:1.4; letter-spacing:.12em; background:transparent; border:0; cursor:pointer; }
.signature-skip-revealed { color:#fff3df; text-shadow:0 1px 4px #281b1e; }
.signature-skip span { font-size:18px; }
.signature-skip:focus-visible { outline:2px solid #a6384c; outline-offset:5px; }
@media(max-width:600px) { .signature-skip { right:max(22px,env(safe-area-inset-right)); bottom:max(22px,env(safe-area-inset-bottom)); } }
</style>
