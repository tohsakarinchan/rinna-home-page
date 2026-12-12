<template>
  <section class="space-page journal-index" aria-labelledby="journal-title">
    <header>
      <h1 id="journal-title">游记文章</h1>
      <RouterLink to="/travel">旅行地球</RouterLink>
    </header>
    <p v-if="passportLoading" role="status">正在读取游记…</p>
    <p v-else-if="passportError" role="alert">
      暂时无法读取游记。<button type="button" @click="loadPassport">重试</button>
    </p>
    <ul v-else-if="entries.length">
      <li v-for="{ trip, country } in entries" :key="trip.id">
        <RouterLink :to="`/travel/${country.id}/trips/${encodeURIComponent(trip.id)}`">
          <span class="journal-date">{{ trip.month }} · {{ country.name }}</span>
          <strong>{{ trip.title }}</strong>
          <span v-if="trip.places">{{ trip.places }}</span>
        </RouterLink>
      </li>
    </ul>
    <p v-else>暂无游记。</p>
  </section>
</template>
<script setup>
import { computed, onMounted } from 'vue'
import { usePassportData } from '../../travel/composables/usePassportData.js'
import { findCountry, tripCountry } from '../../travel/domain/countries.js'
const { trips, passportLoading, passportError, loadPassport } = usePassportData()
const entries = computed(() => trips.value.map(trip => ({ trip, country: findCountry(tripCountry(trip)) }))
  .filter(entry => entry.country))
onMounted(loadPassport)
</script>

<style scoped>
.journal-index { max-width:880px; padding:40px 0 70px; }
.journal-index header { display:flex; justify-content:space-between; align-items:center; gap:20px; margin-bottom:32px; }
.journal-index h1 { font-size:clamp(28px,3vw,42px); font-weight:500; }
.journal-index header a,.journal-index button { text-decoration:underline; text-underline-offset:.3em; }
.journal-index ul { list-style:none; padding:0; border-top:1px solid #56695b40; }
.journal-index li { border-bottom:1px solid #56695b40; }
.journal-index li a { display:grid; gap:6px; padding:23px 12px; }
.journal-index li a:hover { background:#fff6; }
.journal-index strong { font-size:1.2rem; font-weight:600; }
.journal-date { color:#56695b; font-size:.9rem; }
</style>
