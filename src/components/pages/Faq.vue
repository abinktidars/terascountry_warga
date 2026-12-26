<script setup>
import { usePortal } from '../../composables/usePortal'

const { content } = usePortal()
const GROUPS = content.faqGroups
</script>

<template>
  <section v-for="(g, gi) in GROUPS" :key="gi" class="group">
    <div class="group-head">
      <span class="group-icon icon" :style="{ background: g.tint, color: g.color }">{{ g.icon }}</span>
      <span class="group-title">{{ g.title }}</span>
    </div>
    <div class="list">
      <details v-for="(q, qi) in g.items" :key="qi" class="item">
        <summary class="q">
          <span>{{ q[0] }}</span>
          <span class="icon chev">expand_more</span>
        </summary>
        <p class="a">{{ q[1] }}</p>
      </details>
    </div>
  </section>
</template>

<style scoped>
.group { display: flex; flex-direction: column; gap: 10px; }
.group-head { display: flex; align-items: center; gap: 10px; }
.group-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.group-title { font-size: 16px; font-weight: 700; }
.list { display: flex; flex-direction: column; gap: 8px; }
.item { background: var(--bg-ffffff); border: 1px solid var(--bd-efe6da); border-radius: 14px; }
.q {
  list-style: none;
  cursor: pointer;
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 600;
}
.q::-webkit-details-marker { display: none; }
.chev { color: var(--fg-8a7563); transition: transform 0.15s; }
.item[open] .chev { transform: rotate(180deg); }
.a { margin: 0; padding: 0 16px 16px; font-size: 14px; line-height: 1.6; color: var(--fg-5e4b3c); }
</style>
