<template>
  <section v-if="country" class="country-page"><h1 class="country-title">{{ country.name }}旅行收藏</h1><p v-if="country.domestic" class="country-guide">先选城市或地区，再打开一段旅程。</p><div v-if="country.domestic && regions.length" class="region-selector" role="group" aria-label="城市与地区"><button type="button" :aria-pressed="!region" @click="region = ''">全部地区</button><button v-for="item in regions" :key="item" type="button" :aria-pressed="region === item" @click="region = item">{{ item }}</button></div><TravelPassport :key="country.id" :country="country" :region="region" />

<details v-if="country.id === 'jp'" class="japan-photo-credits">
  <summary>过场摄影署名</summary>
  <ul>
    <li v-for="photo in japanLandmarks" :key="photo.id">
      <span lang="ja">{{ photo.title }}</span> · {{ photo.author }} ·
      <a :href="photo.source">原图</a> · <a :href="photo.license">{{ photo.licenseName }}</a>
    </li>
  </ul>
  <p>照片经取景、调色和前后景分层处理。</p>
</details>
</section>
  <section v-else class="space-note"><h1>这个国家还没有收进目录。</h1><RouterLink to="/travel">返回地球选择国家</RouterLink></section>
</template>
<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import TravelPassport from '../components/TravelPassport.vue'
import { japanLandmarks } from '../domain/japan-landmarks.js'
import { travelDataKey } from '../composables/travel-context.js'
import { findCountry, countryTrips, regionGroups } from '../domain/countries.js'
const route = useRoute(), { trips } = inject(travelDataKey), region = ref('')
const country = computed(() => findCountry(route.params.country))
const regions = computed(() => regionGroups(countryTrips(trips.value, country.value?.id)))
watch(() => route.params.country, () => { region.value = '' })
</script>
<style scoped>
.japan-photo-credits { margin-top:24px; color:#53655c; font-size:13px; }
.japan-photo-credits summary { width:fit-content; min-height:44px; padding-block:12px; cursor:pointer; }
.japan-photo-credits ul { margin:0 0 10px; padding-left:1.5em; }
.japan-photo-credits a { color:inherit; text-decoration:underline; }
</style>
