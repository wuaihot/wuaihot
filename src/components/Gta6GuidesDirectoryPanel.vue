<template>
  <div class="gta6-panel" :class="{ 'is-dark': isDark }">
    <!-- GUIDES & CHEATS SUBVIEW -->
    <template v-if="section === 'guides'">
      <section class="g6-alert-card is-warning">
        <strong>{{ copy.guidesWarningTitle }}</strong>
        <p>{{ copy.guidesWarningBody }}</p>
      </section>

      <div class="g6-two-col">
        <!-- 100% Interactive Checklist -->
        <section class="g6-card" :aria-label="copy.checklistTitle">
          <header class="g6-card__head g6-card__head--between">
            <div>
              <h2>{{ copy.checklistTitle }}</h2>
              <p class="g6-card__sub">{{ copy.checklistDesc }}</p>
            </div>
            <div class="g6-progress-head">
              <span class="g6-progress-badge">
                {{ progress.completed }}/{{ progress.total }} {{ copy.checklistDone }} ({{ progress.percent }}%)
              </span>
              <button v-if="checkedIds.length" type="button" class="g6-btn-ghost" @click="resetChecklist">
                {{ copy.checklistReset }}
              </button>
            </div>
          </header>

          <div class="g6-progress-bar" aria-hidden="true">
            <div class="g6-progress-fill" :style="{ width: progress.percent + '%' }" />
          </div>

          <div class="g6-check-stack">
            <label v-for="item in curated.checklist" :key="item.id" class="g6-check-item">
              <input v-model="checkedIds" type="checkbox" :value="item.id" />
              <span class="g6-check-label">{{ item.label }}</span>
              <span class="g6-time-chip">{{ item.hours }}</span>
            </label>
          </div>
        </section>

        <!-- Smartphone Cheats & Patch Ledger -->
        <div class="g6-stack">
          <section class="g6-card" :aria-label="copy.cheatsTitle">
            <header class="g6-card__head g6-card__head--between">
              <h2>{{ copy.cheatsTitle }}</h2>
              <input
                v-model="cheatQuery"
                type="text"
                class="g6-filter-input"
                :placeholder="copy.cheatsFilterPlaceholder"
              />
            </header>
            <div class="g6-cheat-warn">{{ copy.cheatsWarning }}</div>
            <div class="g6-cheat-list">
              <article v-for="cheat in filteredCheats" :key="cheat.id" class="g6-subcard">
                <div class="g6-subcard__top">
                  <strong>{{ cheat.title }}</strong>
                  <span class="g6-badge" :class="`is-${cheat.badge}`">{{ copy.riskBadges[cheat.badge] }}</span>
                </div>
                <p class="g6-subcard__body">{{ cheat.detail }}</p>
              </article>
            </div>
          </section>

          <section class="g6-card" :aria-label="copy.patchesTitle">
            <header class="g6-card__head">
              <h2>{{ copy.patchesTitle }}</h2>
            </header>
            <div class="g6-patch-list">
              <article v-for="patch in curated.patches" :key="patch.id" class="g6-subcard">
                <div class="g6-subcard__top">
                  <strong>{{ patch.version }}</strong>
                  <span class="g6-time-chip">{{ patch.date }} · {{ patch.size }}</span>
                </div>
                <p class="g6-patch-title">{{ patch.title }}</p>
                <p class="g6-subcard__body">{{ patch.summary }}</p>
                <a :href="patch.url" target="_blank" rel="noopener noreferrer" class="g6-ext-link">
                  Rockstar Support ↗
                </a>
              </article>
            </div>
          </section>
        </div>
      </div>
    </template>

    <!-- COMPACT 4-COLUMN URL DIRECTORY & INTERACTIVE MAPS WORKSPACE -->
    <template v-else-if="section === 'directory'">
      <section class="g6-card g6-dir-workspace" :aria-label="copy.directoryTitle">
        <header class="g6-card__head g6-card__head--between">
          <div class="g6-dir-title-wrap">
            <h2>{{ copy.directoryTitle }}</h2>
            <span class="g6-dir-count-pill">{{ totalVisibleDirectoryLinks }}</span>
          </div>
          <input
            v-model="dirQuery"
            type="text"
            class="g6-filter-input"
            :placeholder="copy.directoryFilterPlaceholder"
          />
        </header>

        <div class="g6-dir-tabs" role="group" :aria-label="copy.directoryTitle">
          <button
            type="button"
            class="g6-dir-tab"
            :class="{ 'is-active': dirCat === 'all' }"
            @click="dirCat = 'all'"
          >
            {{ copy.allCategories }} ({{ allDirectoryCount }})
          </button>
          <button
            type="button"
            class="g6-dir-tab"
            :class="{ 'is-active': dirCat === 'maps' }"
            @click="dirCat = 'maps'"
          >
            {{ copy.directoryMapsGroup }} ({{ (curated.interactiveMaps || []).length }})
          </button>
          <button
            v-for="group in curated.directoryGroups || []"
            :key="group.id"
            type="button"
            class="g6-dir-tab"
            :class="{ 'is-active': dirCat === group.id }"
            @click="dirCat = group.id"
          >
            {{ group.title }} ({{ (group.links || []).length }})
          </button>
        </div>

        <div v-if="(dirCat === 'all' || dirCat === 'maps') && filteredMaps.length" class="g6-dir-section">
          <div class="g6-dir-section__head">
            <h3>{{ copy.mapComparisonTitle }}</h3>
            <span class="g6-dir-section__num">{{ filteredMaps.length }}</span>
          </div>
          <div class="g6-dir-grid">
            <a
              v-for="m in filteredMaps"
              :key="m.name"
              :href="m.url"
              target="_blank"
              rel="noopener noreferrer"
              class="g6-dir-tile"
              :title="`${m.name} — ${m.scope}：${m.features}`"
            >
              <div class="g6-dir-tile__top">
                <span class="g6-dir-tile__brand">
                  <Gta6BrandMark :brand="m.brand || 'wiki'" :size="20" />
                  <strong class="g6-dir-tile__name">{{ m.name }}</strong>
                </span>
                <span class="g6-time-chip">Map ↗</span>
              </div>
              <p class="g6-dir-tile__desc">{{ m.scope }}</p>
            </a>
          </div>
        </div>

        <div v-for="group in visibleDirGroups" :key="group.id" class="g6-dir-section">
          <div class="g6-dir-section__head">
            <h3>{{ group.title }}</h3>
            <span class="g6-dir-section__num">{{ group.links.length }}</span>
          </div>
          <div class="g6-dir-grid">
            <a
              v-for="link in group.links"
              :key="link.name"
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              class="g6-dir-tile"
              :title="`${link.name} — ${link.desc}`"
            >
              <div class="g6-dir-tile__top">
                <span class="g6-dir-tile__brand">
                  <img
                    v-if="link.sourceLogo"
                    :src="getSourceLogo(link.sourceLogo)"
                    alt=""
                    class="g6-dir-logo"
                    loading="lazy"
                    @error="applySourceLogoFallbackOnce"
                  />
                  <Gta6BrandMark v-else :brand="link.brand || 'wiki'" :size="20" />
                  <strong class="g6-dir-tile__name">{{ link.name }}</strong>
                </span>
                <span class="g6-time-chip">{{ link.tag }} ↗</span>
              </div>
              <p class="g6-dir-tile__desc">{{ link.desc }}</p>
            </a>
          </div>
        </div>

        <p v-if="totalVisibleDirectoryLinks === 0" class="g6-dir-empty">
          {{ copy.noFeedItems }}
        </p>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { filterDirectoryGroups, summarizeChecklistProgress } from "@/utils/gta6RadarTools.mjs";
import { getSourceLogo, applySourceLogoFallbackOnce } from "@/utils/sourceLogos";
import Gta6BrandMark from "@/components/Gta6BrandMark.vue";

const STORAGE_CHECKLIST = "wuaihot-gta6-checklist-v1";

const props = defineProps({
  section: { type: String, required: true },
  copy: { type: Object, required: true },
  curated: { type: Object, required: true },
  isDark: { type: Boolean, default: false },
});

function loadChecklist() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_CHECKLIST) : null;
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const checkedIds = ref(loadChecklist());
watch(
  checkedIds,
  (val) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(STORAGE_CHECKLIST, JSON.stringify(val));
    } catch {
      // ignore quota failure
    }
  },
  { deep: true },
);

const resetChecklist = () => {
  checkedIds.value = [];
};

const progress = computed(() =>
  summarizeChecklistProgress(checkedIds.value, props.curated.checklist || []),
);

const cheatQuery = ref("");
const filteredCheats = computed(() => {
  const q = cheatQuery.value.trim().toLowerCase();
  const list = props.curated.cheats || [];
  if (!q) return list;
  return list.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(q));
});

const dirQuery = ref("");
const dirCat = ref("all");
const filteredMaps = computed(() => {
  const q = dirQuery.value.trim().toLowerCase();
  const list = props.curated.interactiveMaps || [];
  if (!q) return list;
  return list.filter((m) => `${m.name} ${m.scope} ${m.features}`.toLowerCase().includes(q));
});
const filteredDirGroups = computed(() =>
  filterDirectoryGroups(props.curated.directoryGroups || [], dirQuery.value),
);
const visibleDirGroups = computed(() => {
  const list = filteredDirGroups.value;
  if (dirCat.value === "all") return list;
  if (dirCat.value === "maps") return [];
  return list.filter((g) => g.id === dirCat.value);
});
const allDirectoryCount = computed(
  () =>
    (props.curated.interactiveMaps || []).length +
    (props.curated.directoryGroups || []).reduce((acc, g) => acc + (g.links?.length || 0), 0),
);
const totalVisibleDirectoryLinks = computed(() => {
  const mapCount = dirCat.value === "all" || dirCat.value === "maps" ? filteredMaps.value.length : 0;
  const groupCount = visibleDirGroups.value.reduce((acc, g) => acc + (g.links?.length || 0), 0);
  return mapCount + groupCount;
});
</script>

<style scoped>
.gta6-panel {
  --g6-surface: #ffffff;
  --g6-well: #f8fafc;
  --g6-border: rgba(15, 23, 42, 0.1);
  --g6-text: #0f172a;
  --g6-muted: #64748b;
  --g6-accent: #7c3aed;
  --g6-accent-strong: #6d28d9;
  --g6-accent-fill: #7c3aed;
  --g6-accent-gradient: linear-gradient(90deg, #7c3aed, #db2777);
  --g6-mono-filter: none;
  display: grid;
  gap: 16px;
  align-content: start;
}

.gta6-panel.is-dark {
  --g6-surface: #18181c;
  --g6-well: #222228;
  --g6-border: rgba(255, 255, 255, 0.12);
  --g6-text: #f3f4f6;
  --g6-muted: #a1a1aa;
  --g6-accent: #a78bfa;
  --g6-accent-strong: #c4b5fd;
  --g6-accent-fill: #7c3aed;
  --g6-accent-gradient: linear-gradient(90deg, #8b5cf6, #ec4899);
  --g6-mono-filter: invert(1);
}

.g6-alert-card {
  border-radius: 12px;
  padding: 14px 16px;
  border: 1px solid rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.08);
  color: var(--g6-text);
  display: grid;
  gap: 4px;
}

.g6-alert-card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--g6-muted);
}

.g6-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

.g6-stack {
  display: grid;
  gap: 16px;
}

.g6-card {
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 14px;
  padding: 18px 20px;
  display: grid;
  gap: 12px;
  color: var(--g6-text);
}

.g6-card__head {
  display: grid;
  gap: 4px;
}

.g6-card__head--between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.g6-card__head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.g6-card__sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--g6-muted);
}

.g6-progress-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.g6-progress-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--g6-accent);
}

.g6-btn-ghost {
  background: transparent;
  color: var(--g6-muted);
  border: 1px solid var(--g6-border);
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}

.g6-progress-bar {
  height: 6px;
  border-radius: 999px;
  background: var(--g6-well);
  overflow: hidden;
  border: 1px solid var(--g6-border);
}

.g6-progress-fill {
  height: 100%;
  background: var(--g6-accent-gradient);
  transition: width 0.2s ease;
}

.g6-check-stack,
.g6-cheat-list,
.g6-patch-list {
  display: grid;
  gap: 8px;
}

.g6-check-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  font-size: 13px;
  line-height: 1.45;
  cursor: pointer;
}

.g6-check-item input {
  margin-top: 2px;
  accent-color: #7c3aed;
}

.g6-check-label {
  flex: 1;
}

.g6-time-chip {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
}

.g6-cheat-warn {
  padding: 9px 12px;
  border-radius: 8px;
  background: rgba(244, 63, 94, 0.08);
  border: 1px solid rgba(244, 63, 94, 0.25);
  color: #be123c;
  font-size: 12.5px;
  line-height: 1.5;
}

.gta6-panel.is-dark .g6-cheat-warn {
  color: #fb7185;
}

.g6-subcard {
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  padding: 12px;
  display: grid;
  gap: 6px;
}

.g6-subcard__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  font-size: 13.5px;
}

.g6-patch-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}

.g6-subcard__body {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--g6-muted);
}

.g6-badge {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
}

.g6-badge.is-safe {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
}

.g6-badge.is-caution {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.g6-badge.is-warning {
  color: #be123c;
  background: rgba(244, 63, 94, 0.12);
}

.gta6-panel.is-dark .g6-badge.is-safe { color: #34d399; }
.gta6-panel.is-dark .g6-badge.is-caution { color: #fbbf24; }
.gta6-panel.is-dark .g6-badge.is-warning { color: #fb7185; }

.g6-filter-input {
  width: min(260px, 100%);
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-text);
  font: inherit;
  font-size: 12.5px;
}

.g6-table-wrap {
  overflow-x: auto;
}

.g6-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.g6-table th,
.g6-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--g6-border);
  text-align: left;
  vertical-align: top;
}

.g6-table th {
  font-size: 12px;
  color: var(--g6-muted);
}

.g6-ext-link {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--g6-accent);
  text-decoration: none;
  white-space: nowrap;
}

.g6-ext-link:hover {
  color: var(--g6-accent-strong);
  text-decoration: underline;
}

.g6-dir-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.g6-dir-count-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  color: var(--g6-muted);
}

.g6-dir-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-dir-tab {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
}

.g6-dir-tab:hover {
  border-color: var(--g6-accent);
  color: var(--g6-text);
}

.g6-dir-tab.is-active {
  background: var(--g6-accent-fill);
  border-color: var(--g6-accent-fill);
  color: #ffffff;
}

.g6-dir-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--g6-border);
}

.g6-dir-section__head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.g6-dir-section__head h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--g6-accent);
}

.g6-dir-section__num {
  font-size: 11px;
  font-weight: 600;
  color: var(--g6-muted);
}

.g6-dir-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.g6-dir-tile {
  min-width: 0;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 9px;
  padding: 9px 11px;
  text-decoration: none;
  color: inherit;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  transition: border-color 0.14s ease;
}

.g6-dir-tile:hover {
  border-color: var(--g6-accent);
}

.g6-dir-tile__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  font-size: 12.5px;
}

.g6-dir-tile__brand {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.g6-dir-tile__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-dir-logo {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  object-fit: contain;
  flex: 0 0 auto;
}

.g6-dir-tile__desc {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--g6-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-dir-empty {
  margin: 0;
  font-size: 12.5px;
  color: var(--g6-muted);
}

@media (max-width: 1120px) {
  .g6-dir-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .g6-two-col {
    grid-template-columns: 1fr;
  }
  .g6-dir-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .g6-dir-grid {
    grid-template-columns: 1fr;
  }
}
</style>
