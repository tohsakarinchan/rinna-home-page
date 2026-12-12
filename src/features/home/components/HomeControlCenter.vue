<template>
  <div class="home-controls" :class="{ 'home-controls--archer': archer }">
    <button v-if="ambient" ref="exitButton" type="button" class="home-ambient-exit" @click="exitAmbient">退出纯场景</button>
    <template v-else>
      <div v-if="open" class="home-control-backdrop" aria-hidden="true" @click="dismiss" />
      <div class="home-control-dock" :class="{ 'is-open': open, 'is-dragging': dragging, 'is-mode-open': modeOpen }"
        :style="{ '--control-pull': distance + 'px' }" :role="archer && open ? 'dialog' : undefined"
        :aria-modal="archer && open ? true : undefined" :aria-labelledby="archer && open ? 'control-dock-title' : undefined"
        @click.self="modeOpen && closeMode()" @keydown.tab="keepFocus">
        <div class="home-control-fold">
          <section id="home-control-panel" class="home-control-window" aria-label="控制中心" :inert="!open">
            <div class="home-control-primary" :inert="modeOpen">
              <div class="home-control-heading">
                <h2 id="control-dock-title">控制中心</h2>
                <RouterLink v-if="lastReading" :to="lastReading" class="home-control-reading" @click="close(false)">继续阅读</RouterLink>
                <RoomClock v-if="open" :show-date="archer" />
              </div>
              <nav v-if="archer" class="home-control-lens archer-dock-nav" aria-label="应用导航">
                <span>空间导航</span>
                <RouterLink ref="navigationStart" to="/eresh" @click="close()">关于我</RouterLink>
                <RouterLink to="/" lang="en" @click="close()">HOME</RouterLink>
                <RouterLink to="/archer" @click="close()">游记文章</RouterLink>
              </nav>
              <button v-else ref="modeTrigger" type="button" class="home-control-lens home-mode-trigger" :aria-expanded="modeOpen"
                aria-controls="home-mode-panel" @click="openMode">
                <span class="home-control-icon home-mode-icon" aria-hidden="true"><v-icon size="18">mdi-layers-outline</v-icon></span>
                <span><strong>场景模式</strong><small>2D 动态首页</small></span>
                <v-icon size="16" aria-hidden="true">mdi-unfold-more-horizontal</v-icon>
              </button>
              <div class="home-control-actions">
                <button type="button" class="home-control-lens home-control-tile" :disabled="reducedMotion"
                  :aria-pressed="motionEnabled" @click="toggleMotion">
                  <span class="home-control-icon home-motion-icon" aria-hidden="true">
                    <v-icon size="18">{{ motionEnabled ? 'mdi-waveform' : 'mdi-pause' }}</v-icon>
                  </span>
                  <span class="home-control-tile-copy"><strong>动态效果</strong>
                    <small>{{ reducedMotion ? '跟随系统减少动态' : motionEnabled ? '已开启' : '已关闭' }}</small></span>
                </button>
                <button type="button" class="home-control-lens home-control-tile" :disabled="!archer && !motionEnabled" @click="replay">
                  <span class="home-control-icon home-replay-icon" aria-hidden="true"><v-icon size="18">mdi-replay</v-icon></span>
                  <span class="home-control-tile-copy"><strong>重播开场</strong><small>签名动画</small></span>
                </button>
                <template v-if="!archer">
                  <button type="button" class="home-control-lens home-control-tile" @click="enterAmbient">
                    <span class="home-control-icon home-ambient-icon" aria-hidden="true"><v-icon size="19">mdi-fullscreen</v-icon></span>
                    <span class="home-control-tile-copy"><strong>纯场景</strong><small>只看客厅</small></span>
                  </button>
                  <button ref="cardTrigger" type="button" class="home-control-lens home-control-tile" aria-controls="home-draw-card"
                    :aria-expanded="cardOpen" @click="toggleCard">
                    <span class="home-control-icon home-draw-icon" aria-hidden="true"><v-icon size="17">mdi-shimmer</v-icon></span>
                    <span class="home-control-tile-copy"><strong>桌上抽签</strong><small>抽个主意</small></span>
                  </button>
                </template>
              </div>
              <div v-if="!archer" class="home-control-lens home-light-options" role="group" aria-labelledby="home-scene-time">
                <span id="home-scene-time">场景时间</span>
                <div class="home-time-options" :style="{ '--time-slot': lightOptions.findIndex(option => option.value === preference) }">
                  <span class="home-time-indicator" aria-hidden="true"></span>
                  <button v-for="option in lightOptions" :key="option.value" type="button"
                    :aria-pressed="preference === option.value" @click="setRoomLight(option.value)">{{ option.label }}</button>
                </div>
              </div>
            </div>
            <div v-if="!archer" id="home-mode-panel" class="home-mode-panel" role="group" aria-labelledby="home-mode-heading"
              :inert="!modeOpen" @click="closeMode">
              <div class="home-mode-choices">
                <h2 id="home-mode-heading">场景模式</h2>
                <button ref="currentMode" type="button" class="home-control-lens home-mode-choice" aria-pressed="true" @click.stop="closeMode">
                  <span class="home-control-icon home-mode-icon" aria-hidden="true"><v-icon size="18">mdi-filmstrip</v-icon></span>
                  <span><strong>2D 动态首页</strong><small>客厅与凛</small></span>
                  <v-icon size="17" aria-hidden="true">mdi-check</v-icon>
                </button>
                <button type="button" class="home-control-lens home-mode-choice" aria-pressed="false" disabled>
                  <span class="home-control-icon home-depth-icon" aria-hidden="true"><v-icon size="18">mdi-cube-outline</v-icon></span>
                  <span><strong>3D 客厅</strong><small>实时查看暂未开放</small></span>
                </button>
              </div>
            </div>
          </section>
        </div>
        <button ref="handle" type="button" class="home-control-tab" :aria-expanded="open" aria-controls="home-control-panel"
          :inert="modeOpen" :aria-label="open ? '收起控制中心' : '打开控制中心'" @click="toggle"
          @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="cancel" @lostpointercapture="cancel">
          <span v-if="open" class="home-control-grip" aria-hidden="true"></span>
          <v-icon v-else size="16" aria-hidden="true">mdi-chevron-down</v-icon>
        </button>
      </div>
      <aside v-if="!archer" v-show="cardOpen" id="home-draw-card" class="home-draw-card" aria-labelledby="home-draw-title">
        <header><h2 id="home-draw-title">桌上抽签</h2>
          <button ref="cardClose" type="button" aria-label="收起卡片" @click="closeCard"><v-icon size="18" aria-hidden="true">mdi-close</v-icon></button>
        </header>
        <p role="status">{{ prompts[drawIndex] }}</p>
        <button type="button" class="home-card-redraw" @click="drawCard">再抽一张</button>
      </aside>
    </template>
  </div>
</template>

<script setup>
import { nextTick, onScopeDispose, ref, watch } from 'vue'
import { useExperience } from '../../experience/composables/useExperience.js'
import { lightOptions } from '../domain/room.js'
import RoomClock from './RoomClock.vue'

const { archer } = defineProps({ archer: Boolean })
const navigationStart = ref(null)

const { preference, setRoomLight, reducedMotion, motionEnabled, toggleMotion, replayIntro, lastReading, ambient } = useExperience()
const open = ref(false), dragging = ref(false), distance = ref(0)
const modeOpen = ref(false), cardOpen = ref(false)
const handle = ref(null), modeTrigger = ref(null), currentMode = ref(null), exitButton = ref(null)
const cardTrigger = ref(null), cardClose = ref(null)
const prompts = [
  '找一件眼前物件，给它起一个电影片名。',
  '打开一张旧照片，想一想拍摄前一分钟发生了什么。',
  '下次经过拐角时，留意一处以前没见过的颜色。',
  '写下今天最想留住的一句话，哪怕只有五个字。',
]
const drawIndex = ref(-1)
let gesture = null, ignoreClick = false, modeAnimation

function focus(element) {
  element.value?.focus({ preventScroll: true })
}

function close(restore = true) {
  open.value = modeOpen.value = cardOpen.value = false
  modeAnimation?.cancel()
  if (restore) nextTick(() => focus(handle))
}

function dismiss() {
  if (modeOpen.value) closeMode()
  else close()
}

function dismissWithEscape(event) {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  event.preventDefault()
  if (ambient.value) exitAmbient()
  else if (cardOpen.value) closeCard()
  else dismiss()
}

function toggle(event) {
  if (ignoreClick && event.detail) { ignoreClick = false; return }
  if (open.value) close()
  else openDrawer()
}

function openDrawer() {
  open.value = true
  nextTick(() => {
    if (archer) navigationStart.value?.$el.focus({ preventScroll: true })
    else focus(modeTrigger)
  })
}

function keepFocus(event) {
  if (!archer || !open.value) return
  const elements = event.currentTarget.querySelectorAll('a[href], button:not([disabled])')
  const first = elements[0], last = handle.value
  const active = document.activeElement
  if (event.shiftKey ? active !== first : active !== last) return
  event.preventDefault()
  const next = event.shiftKey ? last : first
  next?.focus({ preventScroll: true })
}

async function openMode() {
  const from = modeTrigger.value.getBoundingClientRect()
  cardOpen.value = false
  modeOpen.value = true
  await nextTick()
  const choice = currentMode.value
  if (!modeOpen.value || !choice) return
  focus(currentMode)
  if (!motionEnabled.value || !choice.animate) return
  const to = choice.getBoundingClientRect()
  modeAnimation?.cancel()
  modeAnimation = choice.animate([
    { transform: 'translateY(' + (from.top + (from.height - to.height) / 2 - to.top) + 'px) scaleY(' + from.height / to.height + ')' },
    { transform: 'none' },
  ], { duration: 310, easing: 'cubic-bezier(.22,.8,.28,1)' })
}

function closeMode() {
  modeAnimation?.cancel()
  modeOpen.value = false
  nextTick(() => focus(modeTrigger))
}

function drawCard() {
  const steps = drawIndex.value < 0 ? prompts.length : prompts.length - 1
  const advance = 1 + Math.floor(Math.random() * steps)
  drawIndex.value = (drawIndex.value + advance) % prompts.length
}

function toggleCard() {
  if (cardOpen.value) { closeCard(); return }
  drawCard()
  cardOpen.value = true
  nextTick(() => focus(cardClose))
}

function closeCard() {
  cardOpen.value = false
  nextTick(() => focus(cardTrigger))
}

function start(event) {
  if (!event.isPrimary || event.button !== 0) return
  ignoreClick = false
  gesture = { pointer: event.pointerId, start: event.clientY }
  event.currentTarget.setPointerCapture(event.pointerId)
}
function move(event) {
  if (gesture?.pointer !== event.pointerId) return
  const delta = event.clientY - gesture.start
  if (!dragging.value && Math.abs(delta) < 6) return
  dragging.value = true
  distance.value = open.value ? Math.max(-120, Math.min(0, delta)) : Math.min(120, Math.max(0, delta))
}
function end(event) {
  if (gesture?.pointer !== event.pointerId) return
  ignoreClick = dragging.value
  if (distance.value > 48) openDrawer()
  if (distance.value < -48) close()
  cancel(event)
}
function cancel(event) {
  if (gesture?.pointer !== event.pointerId) return
  gesture = null
  dragging.value = false
  distance.value = 0
}

async function replay() {
  close(false)
  await nextTick()
  focus(handle)
  replayIntro()
}
function enterAmbient() {
  close(false)
  ambient.value = true
}
function exitAmbient() {
  ambient.value = false
}

watch(ambient, enabled => focus(enabled ? exitButton : handle), { flush: 'post' })
watch([open, ambient], ([drawerOpen, ambientOpen], _, onCleanup) => {
  if (!drawerOpen && !ambientOpen) return
  document.addEventListener('keydown', dismissWithEscape)
  onCleanup(() => document.removeEventListener('keydown', dismissWithEscape))
})
watch(motionEnabled, enabled => { if (!enabled) modeAnimation?.cancel() })
onScopeDispose(() => modeAnimation?.cancel())
</script>

<style scoped src="../styles/home-controls.css"></style>
