<template>
  <section ref="stage" class="archer-entry" :data-stage="mode" :data-renderer="realtime ? 'live' : 'still'"
    :data-cloud-seed="seed" :data-trigger-phase="triggerPhase" :data-japan-journey="Boolean(journey)">
    <div class="archer-sky" aria-hidden="true"></div>
    <div v-show="!realtime" class="archer-stills" aria-hidden="true">
      <img class="archer-figure-still" src="/archer/still.webp" alt="">
      <img class="archer-earth-still" src="/archer/earth-still.webp" alt="">
    </div>
    <video ref="video" class="archer-figure-source" :src="motionEnabled && !mediaFailed ? '/archer/idle.webm' : undefined"
      aria-hidden="true" muted loop playsinline preload="auto" @playing="videoPlaying" @error="failMedia"></video>
    <canvas v-show="realtime" ref="canvas" class="archer-live" aria-hidden="true" @webglcontextlost="failMedia"></canvas>
    <div class="archer-vignette" aria-hidden="true"></div>
    <div class="archer-welcome" :inert="mode !== 'idle'" :aria-hidden="mode !== 'idle'" v-show="mode !== 'landed'">
      <p class="archer-journal" lang="en">Travel Journal</p>
      <h1><span>下一次，</span><span>去哪里看看？</span></h1>
      <p class="archer-subtitle">从掌心的地球，走进那些留下回忆的地方。</p>
      <button ref="start" class="archer-explore" type="button" @click="explore">探索 <span class="archer-arrow" aria-hidden="true"></span></button>
      <RouterLink v-if="featured" class="archer-featured" :to="{ name: 'trip', params: { country: tripCountry(featured), tripId: featured.id } }">
        <img v-if="featuredPhoto" :key="featuredPhoto" class="archer-featured-photo" :src="featuredPhoto" alt=""
          width="116" height="81" @error="featuredPhoto = ''">
        <span v-else class="archer-featured-photo archer-featured-placeholder" aria-hidden="true">
          <v-icon size="21">mdi-image-outline</v-icon>
        </span>
        <span class="archer-featured-copy">
          <small>{{ findCountry(tripCountry(featured))?.name }} · {{ featured.month }}</small>
          <strong>{{ featured.title }}</strong>
        </span>
        <span class="archer-featured-arrow archer-arrow" aria-hidden="true"></span>
      </RouterLink>
    </div>
    <section v-if="mode !== 'idle'" class="archer-destinations" :inert="mode !== 'landed' || Boolean(journey)" aria-labelledby="archer-destinations-title">
      <header class="archer-destination-heading">
        <h1 id="archer-destinations-title" ref="destinationTitle" tabindex="-1">选择地点</h1>
        <button type="button" class="archer-return" @click="back">
          <span class="archer-arrow" aria-hidden="true"></span>回到掌心
        </button>
      </header>
      <p v-if="passportLoading" role="status">正在读取旅行记录…</p>
      <p v-else-if="passportError" role="alert">暂时无法读取旅行记录。 <button type="button" class="archer-text-link" @click="loadPassport">重试</button></p>
      <p v-else-if="!places.length" role="status">暂无到访记录。</p>
      <ul v-else class="archer-tickets">
        <li v-for="{ country, city } in places" :key="country.id" class="archer-ticket">
          <RouterLink class="archer-ticket-link" :to="{ name: 'country', params: { country: country.id } }"
            :aria-label="'打开' + country.name + '收藏'" :class="{ 'archer-ticket-peeling': journey && country.id === 'jp' }"
            @click.capture="beginCountry($event, country.id)">
            <span class="archer-ticket-face">
              <span class="archer-flag" :class="'archer-flag-' + country.id" aria-hidden="true"></span>
              <small>{{ country.continent }}</small>
              <strong lang="en">{{ country.label }}</strong>
            </span>
            <span class="archer-ticket-stub">
              <strong :title="country.name">{{ country.name }}</strong>
              <span class="archer-ticket-chevron" aria-hidden="true">›</span>
              <small v-if="city" :title="city">{{ city }}</small>
              <span class="archer-ticket-stamp" aria-hidden="true"><v-icon size="19">mdi-send</v-icon></span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </section>
</template>

<script setup>
import { computed, inject, nextTick, onMounted, onScopeDispose, ref, watch } from 'vue'
import { useExperience } from '../composables/useExperience.js'
import { archerFrame, pushDuration, returnDuration } from '../domain/archer-camera.js'
import { beats, japanGlobeFrame, smooth } from '../domain/japan-passport.js'
import { japanPassportKey } from '../composables/useJapanPassportJourney.js'
import { usePassportData } from '../../travel/composables/usePassportData.js'
import { fetchTripDetail } from '../../travel/api/passport.js'
import { countries, countryTrips, findCountry, tripCountry } from '../../travel/domain/countries.js'

const { motionEnabled, enteringScene } = useExperience()
const { journey, startJapan, finishJapan } = inject(japanPassportKey)
const { trips, passportLoading, passportError, loadPassport } = usePassportData()
const places = computed(() => countries.flatMap(country => {
  const visits = countryTrips(trips.value, country.id)
  if (!visits.length) return []
  const withCity = visits.find(trip => trip.city || trip.places)
  const city = withCity?.city || withCity?.places?.split(' · ').slice(0, 2).join(' · ')
  return [{ country, city }]
}))
function tripMonth(trip) {
  const match = String(trip.month ?? '').trim().match(/^(\d{4})[.\-/年](\d{1,2})(?:月|$|[.\-/])/)
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) return 0
  return Number(match[1]) * 12 + Number(match[2])
}
// The June 2024 journal is the only one ready to feature. Clear this ID to restore latest-by-month.
const juneJapanJournalId = '3e455315-8fba-8162-ba83-f7d9b061b8bd'
const pinnedJournalId = juneJapanJournalId
const featured = computed(() => {
  const available = trips.value.filter(trip => findCountry(tripCountry(trip)))
  if (pinnedJournalId) return available.find(trip => trip.id === pinnedJournalId)
  return available.sort((first, second) => tripMonth(second) - tripMonth(first))[0]
})
const featuredPhoto = ref('')
watch(() => featured.value?.id, async (id, _, onCleanup) => {
  featuredPhoto.value = ''
  if (!id) return
  if (id === juneJapanJournalId) {
    featuredPhoto.value = '/archer/japan-june.webp'
    return
  }
  const request = new AbortController()
  onCleanup(() => request.abort())
  try {
    const detail = await fetchTripDetail(id, { signal: request.signal })
    if (request.signal.aborted) return
    const photo = detail.days?.flatMap(day => day.stops ?? []).find(stop => !stop.provisional && stop.photo?.url)?.photo
    featuredPhoto.value = photo?.url ?? ''
  } catch { /* The trip link remains available without a photo. */ }
})
const mode = ref('idle')
const stage = ref(null), video = ref(null), canvas = ref(null)
const destinationTitle = ref(null), start = ref(null)
const mediaFailed = ref(false), figureReady = ref(false), texturesReady = ref(false)
const realtime = computed(() => motionEnabled.value && enteringScene.value !== 'archer' && !mediaFailed.value && texturesReady.value &&
  (figureReady.value || mode.value === 'landed' || mode.value === 'returning'))
const triggerPhase = ref(null)
const seed = Math.random()
let renderer, observer, animation, previous, width = 1, height = 1
let earthSeconds = 0, pushSeconds = 0, disposed = false, preparing = false
let lastLayoutTime, currentFrame, clickedClock

function paint() {
  if (!stage.value) return
  const time = mode.value === 'landed' ? pushDuration : pushSeconds
  if (time !== lastLayoutTime) {
    lastLayoutTime = time
    currentFrame = archerFrame(width, height, time, mode.value === 'returning')
    const [left, top, artWidth] = currentFrame.art
    const [x, y, radius] = currentFrame.earth
    // The static art follows the same projection as the live renderer.
    const values = {
      'art-left': left + 'px', 'art-top': top + 'px', 'art-width': artWidth + 'px',
      'earth-x': x + 'px', 'earth-y': y + 'px', 'earth-size': radius * 2 * 1024 / 896 + 'px',
      'portrait': currentFrame.portrait, 'welcome': currentFrame.welcome, 'tickets': currentFrame.tickets,
      'arrival-shade': currentFrame.arrivalShade,
    }
    for (const [key, value] of Object.entries(values)) stage.value.style.setProperty('--' + key, value)
  }
  const run = journey.value
  if (run) {
    stage.value.style.setProperty('--passport-earth-clear', smooth(run.elapsed, .18, 1.05))
    stage.value.style.setProperty('--passport-peel', smooth(run.elapsed, 0, .67))
  }
  if (realtime.value && (!run || run.elapsed < beats.first + .2)) {
    const frame = run ? japanGlobeFrame(currentFrame, width, height, run.elapsed, clickedClock, earthSeconds) : currentFrame
    renderer?.render(frame, earthSeconds)
  }
}
function resize() {
  width = stage.value.clientWidth
  height = stage.value.clientHeight
  if (!width || !height) return
  lastLayoutTime = undefined
  renderer?.resize(width, height)
  paint()
}
function stop() {
  if (animation !== undefined) cancelAnimationFrame(animation)
  animation = previous = undefined
}
function animate(now) {
  const seconds = (now - (previous ?? now)) / 1000
  previous = now
  earthSeconds += seconds
  if (mode.value === 'push') {
    pushSeconds += seconds
    if (pushSeconds >= pushDuration) { land(); return }
  }
  if (mode.value === 'returning') {
    pushSeconds -= seconds * pushDuration / returnDuration
    if (pushSeconds <= 0) { finishReturn(); return }
  }
  paint()
  animation = requestAnimationFrame(animate)
}
function syncAnimation() {
  stop()
  paint()
  const active = motionEnabled.value && !mediaFailed.value && !document.hidden
  if (active && mode.value !== 'landed') {
    video.value?.play().catch(error => {
      if (error.name !== 'AbortError' && motionEnabled.value && mode.value !== 'landed') failMedia()
    })
  } else video.value?.pause()
  if (active && realtime.value) animation = requestAnimationFrame(animate)
}
async function prepare() {
  if (renderer || preparing || mediaFailed.value || !motionEnabled.value || enteringScene.value === 'archer') return
  preparing = true
  try {
    const { createArcherRenderer } = await import('../domain/archer-renderer.js')
    if (disposed || !motionEnabled.value) return
    renderer = createArcherRenderer(canvas.value, video.value, seed, () => { texturesReady.value = true }, failMedia)
    resize()
  } catch { failMedia() }
  finally { preparing = false }
}
function videoPlaying() { figureReady.value = true }
function failMedia() {
  if (disposed) return
  mediaFailed.value = true
  if (journey.value) finishJapan()
}
function beginCountry(event, country) {
  if (country !== 'jp' || !realtime.value || event.defaultPrevented || event.button !== 0
    || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  if (journey.value || mode.value !== 'landed') return
  renderer?.loadJapanDetail()
  clickedClock = earthSeconds
  startJapan(event.currentTarget, trips.value)
}
function land() {
  mode.value = 'landed'
  syncAnimation()
  nextTick(() => destinationTitle.value?.focus({ preventScroll: true }))
}
function explore() {
  if (mode.value !== 'idle') return
  triggerPhase.value = video.value.currentTime.toFixed(3)
  if (!realtime.value) { land(); return }
  renderer?.loadJapanDetail()
  mode.value = 'push'
  pushSeconds = 0
}
function back() {
  if (mode.value !== 'landed') return
  if (!realtime.value) { finishReturn(); return }
  pushSeconds = pushDuration
  mode.value = 'returning'
  syncAnimation()
}
function finishReturn() {
  mode.value = 'idle'
  pushSeconds = 0
  syncAnimation()
  nextTick(() => start.value?.focus({ preventScroll: true }))
}
watch(realtime, live => {
  if (!live && mode.value === 'push') land()
  else if (!live && mode.value === 'returning') finishReturn()
  else syncAnimation()
})
watch(motionEnabled, enabled => {
  if (!enabled) figureReady.value = false
  else prepare()
  nextTick(syncAnimation)
})
watch(enteringScene, (current, previous) => {
  if (previous === 'archer' && current !== 'archer') prepare()
})
onMounted(() => {
  loadPassport()
  observer = new ResizeObserver(resize)
  observer.observe(stage.value)
  resize()
  prepare()
  syncAnimation()
  document.addEventListener('visibilitychange', syncAnimation)
})
onScopeDispose(() => {
  disposed = true
  stop()
  observer?.disconnect()
  renderer?.dispose()
  document.removeEventListener('visibilitychange', syncAnimation)
})
</script>

<style src="../styles/archer.css"></style>
