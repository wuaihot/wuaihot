<template>
  <div class="gta6-panel" :class="{ 'is-dark': isDark }">
    <!-- PC PORT SUBVIEW: Live GitHub Tracker + Changelog + Rockstar Cadence + Teams + Tools -->
    <template v-if="section === 'pc-port'">
      <!-- 1. LIVE GITHUB PC PORT PROGRESS TRACKER -->
      <section class="g6-card" :aria-label="copy.trackerTitle">
        <header class="g6-card__head g6-card__head--between">
          <div>
            <div class="g6-title-row">
              <h2>{{ copy.trackerTitle }}</h2>
              <span
                class="g6-sync-pill"
                :class="portTracker?.sourceMode === 'live' ? 'is-live' : 'is-snap'"
              >
                {{ portTracker?.sourceMode === 'live' ? copy.trackerSourceLive : copy.trackerSourceSnapshot }}
              </span>
            </div>
            <p class="g6-card__sub">{{ copy.trackerSub }}</p>
          </div>

          <div class="g6-tracker-kpis">
            <span class="g6-kpi-pill">
              <em>{{ copy.trackerKpiActive }}</em>
              <strong>{{ trackerStats.active }}</strong>
            </span>
            <span class="g6-kpi-pill">
              <em>{{ copy.trackerKpiRemoved }}</em>
              <strong>{{ trackerStats.removed }}</strong>
            </span>
            <span class="g6-kpi-pill">
              <em>{{ copy.trackerKpiFurthest }}</em>
              <strong>{{ trackerStats.furthest }}/6</strong>
            </span>
            <span class="g6-kpi-pill">
              <em>{{ copy.trackerKpiPlayable }}</em>
              <strong>{{ trackerStats.playable }}</strong>
            </span>
          </div>
        </header>

        <!-- 6-Stage Rubric Strip -->
        <div class="g6-stage-legend" role="list">
          <span
            v-for="s in curated.portStages || []"
            :key="s.stage"
            class="g6-stage-step"
            :class="{ 'is-unreachable': s.stage === 6 }"
            role="listitem"
          >
            <b>{{ s.stage }}</b>
            <span>{{ s.label }}</span>
          </span>
        </div>

        <!-- Family Filters, Sort & Search -->
        <div class="g6-tracker-controls">
          <div class="g6-tag-pills" role="group">
            <button
              v-for="fam in familyTabs"
              :key="fam.key"
              type="button"
              class="g6-filter-pill"
              :class="{ 'is-active': trackerFamily === fam.key }"
              @click="trackerFamily = fam.key"
            >
              {{ fam.label }} <em>{{ fam.count }}</em>
            </button>
          </div>

          <div class="g6-tracker-inputs">
            <select v-model="trackerSort" class="g6-select" aria-label="Sort">
              <option value="stage">{{ copy.trackerSorts.stage }}</option>
              <option value="stars">{{ copy.trackerSorts.stars }}</option>
              <option value="recent">{{ copy.trackerSorts.recent }}</option>
            </select>
            <input
              v-model="trackerQuery"
              type="text"
              class="g6-input"
              :placeholder="copy.trackerSearchPlaceholder"
            />
          </div>
        </div>

        <!-- Browser-Local Watchlist Add Bar -->
        <div class="g6-watch-bar">
          <input
            v-model="watchInput"
            type="text"
            class="g6-input g6-input--watch"
            :placeholder="copy.trackerWatchPlaceholder"
            @keydown.enter.prevent="addCustomWatchRepo"
          />
          <button
            type="button"
            class="g6-btn-watch"
            :disabled="watchLoading"
            @click="addCustomWatchRepo"
          >
            {{ copy.trackerWatchAdd }}
          </button>
          <span v-if="watchMessage" class="g6-watch-msg" :class="{ 'is-err': watchError }">
            {{ watchMessage }}
          </span>
        </div>

        <!-- Ranked Live Rows -->
        <div v-if="filteredPortProjects.length" class="g6-tracker-list">
          <div
            v-for="(proj, idx) in filteredPortProjects"
            :key="proj.repo"
            class="g6-tracker-item"
            :class="{ 'is-removed': proj.removed }"
          >
            <div class="g6-tracker-row">
              <!-- Project & Repo -->
              <div class="g6-tr-proj">
                <span class="g6-tr-rank">#{{ idx + 1 }}</span>
                <div class="g6-tr-names">
                  <div class="g6-tr-titleline">
                    <Gta6BrandMark brand="github" :size="16" />
                    <strong>{{ proj.name }}</strong>
                    <span v-if="proj.isActive24h" class="g6-active-dot" :title="copy.trackerActive24h" />
                  </div>
                  <div class="g6-tr-subline">
                    <a
                      :href="proj.repoUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="g6-repo-anchor"
                    >
                      {{ proj.repo }} ↗
                    </a>
                    <span class="g6-approach-chip">{{ proj.approach }}</span>
                  </div>
                </div>
              </div>

              <!-- 6-Stage Progress Rail -->
              <div class="g6-tr-stage">
                <div class="g6-rail" :aria-label="`${proj.stage}/6`">
                  <span
                    v-for="n in 6"
                    :key="n"
                    class="g6-rail__seg"
                    :class="{ 'is-on': n <= proj.stage, 'is-dead': proj.removed }"
                  />
                </div>
                <div class="g6-tr-stage-meta">
                  <span v-if="proj.removed" class="g6-badge is-warning">{{ copy.trackerRemovedBadge }}</span>
                  <span v-else class="g6-badge is-safe">{{ stageLabelOf(proj.stage) }} ({{ proj.stage }}/6)</span>
                  <span
                    v-if="proj.verification"
                    class="g6-verif-chip"
                    :class="`is-${proj.verification}`"
                  >
                    {{ copy.trackerVerification[proj.verification] }}
                  </span>
                </div>
              </div>

              <!-- Reported FPS & Hardware -->
              <div class="g6-tr-fps">
                <span class="g6-fps-text">{{ proj.fps }}</span>
                <span class="g6-hw-chip">{{ proj.hw }}</span>
              </div>

              <!-- GitHub Activity & Actions -->
              <div class="g6-tr-act">
                <div class="g6-tr-metrics">
                  <span>★ {{ formatStars(proj.stars) }}</span>
                  <span v-if="proj.forks !== null">⑂ {{ proj.forks }}</span>
                  <span v-if="proj.pushedAt" class="g6-age-text">{{ formatRelativeAge(proj.pushedAt, locale) }}</span>
                </div>
                <div class="g6-tr-btns">
                  <button
                    type="button"
                    class="g6-mini-btn"
                    :class="{ 'is-watched': isWatched(proj.repo) }"
                    :title="isWatched(proj.repo) ? copy.trackerWatchToggleRemove : copy.trackerWatchToggleAdd"
                    @click="toggleWatch(proj.repo)"
                  >
                    {{ isWatched(proj.repo) ? '★' : '☆' }}
                  </button>
                  <button
                    type="button"
                    class="g6-mini-btn"
                    :aria-expanded="expandedRepo === proj.repo"
                    @click="toggleExpandRepo(proj.repo)"
                  >
                    {{ expandedRepo === proj.repo ? '▴' : '▾' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Expandable Details & Latest 5 GitHub Commits -->
            <div v-if="expandedRepo === proj.repo" class="g6-tracker-drawer">
              <p class="g6-drawer-note">{{ proj.note }}</p>
              <div class="g6-drawer-meta">
                <span>{{ proj.approach }}</span>
                <span v-if="detailOf(proj.repo)?.openIssues !== null && detailOf(proj.repo)?.openIssues !== undefined">
                  {{ copy.trackerIssuesLabel }}: {{ detailOf(proj.repo).openIssues }}
                </span>
                <a :href="proj.repoUrl" target="_blank" rel="noopener noreferrer" class="g6-ext-link">
                  {{ copy.trackerOpenGithub }} ↗
                </a>
              </div>

              <div class="g6-commits-box">
                <div class="g6-commits-head">{{ copy.trackerCommitsTitle }}</div>
                <p v-if="loadingRepoMap[proj.repo.toLowerCase()]" class="g6-commits-state">
                  {{ copy.trackerCommitsLoading }}
                </p>
                <ul v-else-if="(detailOf(proj.repo)?.commits || []).length" class="g6-commit-list">
                  <li v-for="c in detailOf(proj.repo).commits" :key="c.sha" class="g6-commit-item">
                    <a :href="c.url" target="_blank" rel="noopener noreferrer" class="g6-commit-sha">{{ c.sha }}</a>
                    <span class="g6-commit-msg">{{ c.message }}</span>
                    <span class="g6-commit-age">{{ formatRelativeAge(c.date, locale) }}</span>
                  </li>
                </ul>
                <p v-else class="g6-commits-state">{{ copy.trackerCommitsEmpty }}</p>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="g6-empty-note">
          {{ trackerFamily === 'watchlist' && watchlistRepos.length === 0 ? copy.trackerWatchEmpty : copy.trackerEmptyResults }}
        </p>
      </section>

      <!-- 2. CHANGELOG + ROCKSTAR CONSOLE-TO-PC CADENCE -->
      <div class="g6-two-col">
        <section class="g6-card" :aria-label="copy.changelogTitle">
          <header class="g6-card__head">
            <h2>{{ copy.changelogTitle }}</h2>
          </header>
          <ul class="g6-changelog-list">
            <li v-for="entry in curated.portChangelog || []" :key="`${entry.date}-${entry.title}`" class="g6-changelog-item">
              <div class="g6-changelog-top">
                <time class="g6-date-chip">{{ entry.date }}</time>
                <span class="g6-badge" :class="`is-${entry.badge === 'live' ? 'safe' : entry.badge}`">
                  {{ entry.badge === 'live' ? 'Live' : entry.badge.toUpperCase() }}
                </span>
              </div>
              <strong>{{ entry.title }}</strong>
              <p>{{ entry.detail }}</p>
            </li>
          </ul>
        </section>

        <section class="g6-card" :aria-label="copy.rockstarGapTitle">
          <header class="g6-card__head">
            <h2>{{ copy.rockstarGapTitle }}</h2>
          </header>
          <div class="g6-table-wrap">
            <table class="g6-table">
              <thead>
                <tr>
                  <th v-for="col in copy.rockstarGapCols || []" :key="col">{{ col }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in curated.rockstarPcHistory || []" :key="row.title">
                  <td><strong>{{ row.title }}</strong></td>
                  <td>{{ row.consoleDate }}</td>
                  <td>{{ row.pcDate }}</td>
                  <td><span class="g6-stage-chip">{{ row.gap }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- 3. EXISTING PC ECOSYSTEM ENTITIES (CYBERLEEK, RUTOR, CGBJ, PORTWATCH...) -->
      <section class="g6-card" :aria-label="copy.pcEcosystemTitle">
        <header class="g6-card__head g6-card__head--between">
          <div>
            <h2>{{ copy.pcEcosystemTitle }}</h2>
            <p class="g6-card__sub">{{ copy.pcEcosystemSub }}</p>
          </div>
          <div class="g6-tag-pills" role="group">
            <button
              v-for="cat in ecosystemCategories"
              :key="cat.key"
              type="button"
              class="g6-filter-pill"
              :class="{ 'is-active': selectedCategory === cat.key }"
              @click="selectedCategory = cat.key"
            >
              {{ cat.label }} <em>{{ cat.count }}</em>
            </button>
          </div>
        </header>

        <div class="g6-ecosystem-grid">
          <article v-for="entity in filteredEcosystem" :key="entity.id" class="g6-entity-card">
            <div class="g6-entity-card__top">
              <div class="g6-entity-id">
                <Gta6BrandMark :brand="entity.brand" :size="28" />
                <div>
                  <strong>{{ entity.name }}</strong>
                  <span class="g6-entity-role">{{ entity.role }}</span>
                </div>
              </div>
              <span class="g6-badge" :class="`is-${entity.badge}`">{{ copy.riskBadges[entity.badge] }}</span>
            </div>

            <div class="g6-entity-chips">
              <span class="g6-build-chip">{{ entity.buildTag }}</span>
              <span class="g6-stage-chip">{{ entity.progressLabel }}</span>
            </div>

            <div class="g6-stage-track" aria-hidden="true">
              <div class="g6-stage-fill" :class="`is-${entity.badge}`" :style="{ width: `${entity.progressPct}%` }" />
            </div>

            <p class="g6-entity-summary">{{ entity.summary }}</p>
            <p class="g6-entity-hw">{{ entity.hardwareNote }}</p>

            <a
              v-if="entity.url"
              :href="entity.url"
              target="_blank"
              rel="noopener noreferrer"
              class="g6-ext-link"
            >
              {{ entity.linkLabel || copy.openOriginal }}
            </a>
          </article>
        </div>
      </section>

      <div class="g6-two-col">
        <!-- Fake PC Port / ClickFix Self-Checker -->
        <section id="scam-check" class="g6-card" :aria-label="copy.pcScamTitle">
          <header class="g6-card__head g6-card__head--between">
            <div>
              <h2>{{ copy.pcScamTitle }}</h2>
              <p class="g6-card__sub">{{ copy.pcScamDesc }}</p>
            </div>
            <button v-if="selectedScamIds.length" type="button" class="g6-btn-ghost" @click="selectedScamIds = []">
              {{ copy.pcScamClear }}
            </button>
          </header>

          <div class="g6-check-stack">
            <label v-for="sig in curated.scamSignals" :key="sig.id" class="g6-check-item">
              <input v-model="selectedScamIds" type="checkbox" :value="sig.id" />
              <span>{{ sig.label }}</span>
            </label>
          </div>

          <div class="g6-result-box" :class="`is-level-${scamAssessment.level}`">
            <div class="g6-result-box__top">
              <strong>{{ copy.pcScamLevels[scamAssessment.level].label }}</strong>
              <span class="g6-score-pill">{{ copy.pcScamScoreUnit }}: {{ scamAssessment.score }}/100</span>
            </div>
            <p>{{ copy.pcScamLevels[scamAssessment.level].advice }}</p>
          </div>
        </section>

        <!-- Estimated PC Hardware Reference -->
        <section class="g6-card" :aria-label="copy.pcSpecTitle">
          <header class="g6-card__head">
            <h2>{{ copy.pcSpecTitle }}</h2>
            <p class="g6-card__sub">{{ copy.pcSpecDesc }}</p>
          </header>

          <div class="g6-spec-controls">
            <div class="g6-ctrl-group">
              <span class="g6-ctrl-label">{{ copy.pcResLabel }}</span>
              <div class="g6-seg">
                <button
                  v-for="res in ['1080p', '1440p', '4k']"
                  :key="res"
                  type="button"
                  :class="{ 'is-active': specRes === res }"
                  @click="specRes = res"
                >
                  {{ res.toUpperCase() }}
                </button>
              </div>
            </div>
            <div class="g6-ctrl-group">
              <span class="g6-ctrl-label">{{ copy.pcFpsLabel }}</span>
              <div class="g6-seg">
                <button
                  v-for="fps in [30, 60]"
                  :key="fps"
                  type="button"
                  :class="{ 'is-active': specFps === fps }"
                  @click="specFps = fps"
                >
                  {{ fps }} FPS
                </button>
              </div>
            </div>
          </div>

          <dl class="g6-spec-grid">
            <div class="g6-spec-cell">
              <dt>{{ copy.pcCpuLabel }}</dt>
              <dd>{{ pcSpecRecommendation.cpu }}</dd>
            </div>
            <div class="g6-spec-cell">
              <dt>{{ copy.pcGpuLabel }}</dt>
              <dd>{{ pcSpecRecommendation.gpu }}</dd>
            </div>
            <div class="g6-spec-cell">
              <dt>{{ copy.pcVramLabel }}</dt>
              <dd>{{ pcSpecRecommendation.vram }}</dd>
            </div>
          </dl>
          <p class="g6-spec-note">
            <strong>{{ copy.pcPerfNoteLabel }}：</strong>{{ pcSpecRecommendation.note }}
          </p>
        </section>
      </div>

      <!-- 4. UNOFFICIAL PORT PREREQUISITES (CAN I RUN IT?) -->
      <section class="g6-card" :aria-label="copy.portPrereqsTitle">
        <header class="g6-card__head">
          <h2>{{ copy.portPrereqsTitle }}</h2>
          <p class="g6-card__sub">{{ copy.portPrereqsSub }}</p>
        </header>
        <div class="g6-prereq-grid">
          <article v-for="req in curated.portPrereqs || []" :key="req.id" class="g6-prereq-card">
            <span class="g6-prereq-label">{{ req.label }}</span>
            <strong class="g6-prereq-val">{{ req.value }}</strong>
            <p class="g6-prereq-detail">{{ req.detail }}</p>
          </article>
        </div>
      </section>
    </template>

    <!-- FPS UNLOCK SUBVIEW -->
    <template v-else-if="section === 'fps-unlock'">
      <!-- 1. Compact Telemetry Strip -->
      <section class="g6-fps-kpi-grid" :aria-label="copy.pcFpsBottlenecksTitle">
        <article v-for="kpi in copy.fpsKpis || []" :key="kpi.key" class="g6-fps-kpi-card">
          <div class="g6-fps-kpi-bar" :class="`is-${kpi.tone}`" aria-hidden="true" />
          <span class="g6-fps-kpi-label">{{ kpi.label }}</span>
          <strong class="g6-fps-kpi-val">{{ kpi.value }}</strong>
          <p class="g6-fps-kpi-sub">{{ kpi.sub }}</p>
        </article>
      </section>

      <!-- 2. PC PORT 30 FPS CEILING BOTTLENECKS (6 CORE BREAKTHROUGH TARGETS) -->
      <section class="g6-card" :aria-label="copy.pcFpsBottlenecksTitle">
        <header class="g6-card__head g6-card__head--between">
          <div>
            <h2>{{ copy.pcFpsBottlenecksTitle }}</h2>
            <p class="g6-card__sub">{{ copy.pcFpsBottlenecksSub }}</p>
          </div>
          <router-link :to="buildFixedLocalePath(locale, '/gta6/pc-port')" class="g6-ext-link">
            {{ copy.viewAllPcTracker }}
          </router-link>
        </header>

        <div class="g6-bottleneck-grid">
          <article
            v-for="item in curated.pcPortFpsBottlenecks || []"
            :key="item.id"
            class="g6-subcard g6-bottleneck-card"
          >
            <div class="g6-subcard__top">
              <strong>{{ item.title }}</strong>
              <span class="g6-badge" :class="`is-status-${item.status}`">
                {{ copy.bottleneckStatusLabels?.[item.status] || item.status }}
              </span>
            </div>
            <div class="g6-method-detail">
              <p><strong>{{ copy.bottleneckImpactLabel }}：</strong>{{ item.impact }}</p>
              <p><strong>{{ copy.bottleneckBreakthroughLabel }}：</strong>{{ item.breakthrough }}</p>
            </div>
            <div v-if="(item.projects || []).length" class="g6-bottleneck-tags">
              <span v-for="proj in item.projects" :key="proj" class="g6-build-chip">{{ proj }}</span>
            </div>
          </article>
        </div>
      </section>

      <!-- 3. ACTIVE PC PORT FPS BENCHMARKS VS 30 FPS CAP -->
      <section class="g6-card" :aria-label="copy.pcFpsBenchTitle">
        <header class="g6-card__head g6-card__head--between">
          <div>
            <h2>{{ copy.pcFpsBenchTitle }}</h2>
            <p class="g6-card__sub">{{ copy.pcFpsBenchSub }}</p>
          </div>
          <router-link :to="buildFixedLocalePath(locale, '/gta6/pc-port')" class="g6-ext-link">
            {{ copy.viewAllPcTracker }}
          </router-link>
        </header>
        <div class="g6-table-wrap">
          <table class="g6-table">
            <thead>
              <tr>
                <th v-for="col in copy.pcFpsBenchCols || []" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="proj in topPcFpsProjects" :key="proj.repo">
                <td>
                  <div class="g6-proj-cell">
                    <div class="g6-console-cell">
                      <Gta6BrandMark brand="github" :size="16" />
                      <strong>{{ proj.name }}</strong>
                    </div>
                    <a
                      :href="proj.repoUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="g6-repo-anchor"
                    >
                      {{ proj.repo }} ↗
                    </a>
                  </div>
                </td>
                <td>
                  <span class="g6-badge is-safe">{{ stageLabelOf(proj.stage) }} ({{ proj.stage }}/6)</span>
                </td>
                <td>{{ proj.fps }}</td>
                <td>
                  <div>{{ proj.hw }}</div>
                  <div class="g6-hw-chip">{{ proj.approach }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 4. DIGITAL FOUNDRY CONSOLE BENCHMARKS -->
      <section class="g6-card" :aria-label="copy.consoleBenchTitle">
        <header class="g6-card__head">
          <h2>{{ copy.consoleBenchTitle }}</h2>
        </header>
        <div class="g6-table-wrap">
          <table class="g6-table">
            <thead>
              <tr>
                <th v-for="col in copy.consoleCols" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in curated.consoleBenchmarks" :key="row.console">
                <td>
                  <span class="g6-console-cell">
                    <Gta6BrandMark :brand="row.brand || 'playstation'" :size="18" />
                    <strong>{{ row.console }}</strong>
                  </span>
                </td>
                <td><span class="g6-badge" :class="`is-${row.tone}`">{{ row.targetFps }}</span></td>
                <td>{{ row.scaling }}</td>
                <td>{{ row.verdict }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 5. EXPANDED 60/120 FPS UNLOCK & CAPTURE FRAME-GEN ROUTES -->
      <section class="g6-card" :aria-label="copy.fpsRoutesTitle">
        <header class="g6-card__head">
          <h2>{{ copy.fpsRoutesTitle }}</h2>
        </header>
        <div class="g6-method-grid">
          <article v-for="opt in curated.fpsOptions" :key="opt.id" class="g6-subcard">
            <div class="g6-subcard__top">
              <strong>{{ opt.name }}</strong>
              <span class="g6-badge" :class="`is-${opt.badge}`">{{ copy.riskBadges[opt.badge] }}</span>
            </div>
            <div class="g6-method-detail">
              <p><strong>{{ copy.methodPros }}：</strong>{{ opt.pros }}</p>
              <p><strong>{{ copy.methodRisks }}：</strong>{{ opt.risks }}</p>
            </div>
            <a v-if="opt.url" :href="opt.url" target="_blank" rel="noopener noreferrer" class="g6-ext-link">
              {{ copy.openOriginal }} ↗
            </a>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { buildFixedLocalePath } from "@/utils/locale";
import {
  evaluateScamRisk,
  filterAndSortPortProjects,
  filterPcEcosystem,
  formatRelativeAge,
  normalizeGithubRepoSlug,
  recommendPcTarget,
} from "@/utils/gta6RadarTools.mjs";
import Gta6BrandMark from "@/components/Gta6BrandMark.vue";

const STORAGE_WATCHLIST = "wuaihot-gta6-port-watchlist-v1";

const props = defineProps({
  section: { type: String, required: true },
  copy: { type: Object, required: true },
  curated: { type: Object, required: true },
  portTracker: { type: Object, default: null },
  locale: { type: String, default: "zh-CN" },
  isDark: { type: Boolean, default: false },
});

function loadWatchlist() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_WATCHLIST) : null;
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeGithubRepoSlug).filter(Boolean) : [];
  } catch {
    return [];
  }
}

const watchlistRepos = ref(loadWatchlist());
watch(
  watchlistRepos,
  (val) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(STORAGE_WATCHLIST, JSON.stringify(val));
    } catch {
      // ignore quota failure
    }
  },
  { deep: true },
);

const trackerFamily = ref("all");
const trackerSort = ref("stage");
const trackerQuery = ref("");
const watchInput = ref("");
const watchMessage = ref("");
const watchError = ref(false);
const watchLoading = ref(false);
const expandedRepo = ref("");
const repoDetailMap = ref({});
const loadingRepoMap = ref({});

const detailOf = (repo) => repoDetailMap.value[String(repo || "").toLowerCase()] || null;

async function fetchRepoLiveDetail(slug) {
  const clean = normalizeGithubRepoSlug(slug);
  if (!clean) return null;
  const key = clean.toLowerCase();
  loadingRepoMap.value = { ...loadingRepoMap.value, [key]: true };
  try {
    const res = await fetch(`/api/gta6-radar?repo=${encodeURIComponent(clean)}`);
    if (!res.ok) return null;
    const data = await res.json();
    repoDetailMap.value = { ...repoDetailMap.value, [key]: data };
    return data;
  } catch {
    return null;
  } finally {
    const next = { ...loadingRepoMap.value };
    delete next[key];
    loadingRepoMap.value = next;
  }
}

const toggleExpandRepo = (repo) => {
  if (expandedRepo.value === repo) {
    expandedRepo.value = "";
    return;
  }
  expandedRepo.value = repo;
  const key = String(repo || "").toLowerCase();
  if (!repoDetailMap.value[key] && !loadingRepoMap.value[key]) {
    void fetchRepoLiveDetail(repo);
  }
};

const isWatched = (repo) => {
  const key = String(repo || "").toLowerCase();
  return watchlistRepos.value.some((r) => r.toLowerCase() === key);
};

const toggleWatch = (repo) => {
  const clean = normalizeGithubRepoSlug(repo);
  if (!clean) return;
  const key = clean.toLowerCase();
  if (isWatched(clean)) {
    watchlistRepos.value = watchlistRepos.value.filter((r) => r.toLowerCase() !== key);
  } else {
    watchlistRepos.value = [...watchlistRepos.value, clean];
  }
};

async function addCustomWatchRepo() {
  const slug = normalizeGithubRepoSlug(watchInput.value);
  if (!slug) {
    watchError.value = true;
    watchMessage.value = props.copy.trackerWatchInvalid;
    return;
  }
  watchError.value = false;
  if (!isWatched(slug)) {
    watchlistRepos.value = [slug, ...watchlistRepos.value];
  }
  watchInput.value = "";
  watchMessage.value = `${props.copy.trackerWatchAdded}: ${slug}`;
  watchLoading.value = true;
  await fetchRepoLiveDetail(slug);
  watchLoading.value = false;
}

const mergedPortProjects = computed(() => {
  const baseline = props.curated.portTrackerProjects || [];
  const liveRepos = props.portTracker?.repos || {};
  const knownKeys = new Set();

  const mapped = baseline.map((item) => {
    const key = String(item.repo || "").toLowerCase();
    knownKeys.add(key);
    const live = liveRepos[key];
    const detail = repoDetailMap.value[key];
    const stars = detail?.stars ?? live?.stars ?? item.snapStars ?? 0;
    const forks = detail?.forks ?? live?.forks ?? item.snapForks ?? 0;
    const pushedAt = detail?.pushedAt || live?.pushedAt || "";
    const isActive24h = Boolean(detail?.isActive24h ?? live?.isActive24h);
    const removed =
      detail?.status === "removed"
        ? true
        : live?.removed !== undefined
          ? Boolean(live.removed)
          : Boolean(item.removed);
    return {
      ...item,
      stars,
      forks,
      pushedAt,
      isActive24h,
      removed,
      verification: removed ? "removed" : item.verification,
    };
  });

  watchlistRepos.value.forEach((customSlug) => {
    const key = customSlug.toLowerCase();
    if (knownKeys.has(key)) return;
    knownKeys.add(key);
    const detail = repoDetailMap.value[key];
    const removed = detail?.status === "removed";
    mapped.push({
      id: `custom-${key}`,
      name: customSlug.split("/")[1] || customSlug,
      repo: customSlug,
      repoUrl: `https://github.com/${customSlug}`,
      family: "independent",
      stage: 1,
      removed,
      verification: removed ? "removed" : "unverified",
      fps: detail?.description || "Custom watched GitHub repository",
      hw: "GitHub Watchlist",
      approach: "Custom Repo",
      note: detail?.description || `Tracking https://github.com/${customSlug} via live GitHub API.`,
      stars: detail?.stars ?? 0,
      forks: detail?.forks ?? 0,
      pushedAt: detail?.pushedAt || "",
      isActive24h: Boolean(detail?.isActive24h),
    });
  });

  return mapped;
});

const trackerStats = computed(() => {
  const list = mergedPortProjects.value;
  let active = 0;
  let removed = 0;
  let furthest = 0;
  let playable = 0;
  list.forEach((p) => {
    if (p.removed) removed += 1;
    else {
      active += 1;
      if (p.stage > furthest) furthest = p.stage;
      if (p.stage >= 6) playable += 1;
    }
  });
  return { active, removed, furthest, playable };
});

const familyTabs = computed(() => {
  const list = mergedPortProjects.value;
  const labels = props.copy.trackerFamilies || {};
  const watchSet = new Set(watchlistRepos.value.map((r) => r.toLowerCase()));
  return [
    { key: "all", label: labels.all || "All", count: list.length },
    { key: "victory", label: labels.victory || "VIctory", count: list.filter((i) => i.family === "victory").length },
    { key: "leonida", label: labels.leonida || "Leonida", count: list.filter((i) => i.family === "leonida").length },
    { key: "independent", label: labels.independent || "Independent", count: list.filter((i) => i.family === "independent").length },
    { key: "watchlist", label: labels.watchlist || "Watchlist", count: list.filter((i) => watchSet.has(i.repo.toLowerCase())).length },
  ];
});

const filteredPortProjects = computed(() =>
  filterAndSortPortProjects(mergedPortProjects.value, {
    family: trackerFamily.value,
    sort: trackerSort.value,
    query: trackerQuery.value,
    watchlist: watchlistRepos.value,
  }),
);

const topPcFpsProjects = computed(() =>
  filterAndSortPortProjects(mergedPortProjects.value, { family: "all", sort: "stage" })
    .filter((p) => !p.removed)
    .slice(0, 5),
);

const stageLabelOf = (stageNum) => {
  const def = (props.curated.portStages || []).find((s) => s.stage === stageNum);
  return def?.label || `Stage ${stageNum}`;
};

const formatStars = (n) => {
  const num = Number(n || 0);
  if (!Number.isFinite(num)) return "0";
  return num >= 1000 ? `${(num / 1000).toFixed(1)}k` : String(num);
};

const selectedCategory = ref("all");
const selectedScamIds = ref([]);
const specRes = ref("1440p");
const specFps = ref(60);

const ecosystemCategories = computed(() => {
  const list = props.curated.pcEcosystem || [];
  const labels = props.copy.pcEcosystemCategories || {};
  return ["all", "repack", "recomp", "figure", "legal"].map((key) => ({
    key,
    label: labels[key] || key,
    count: key === "all" ? list.length : list.filter((i) => i.category === key).length,
  }));
});

const filteredEcosystem = computed(() =>
  filterPcEcosystem(props.curated.pcEcosystem || [], { category: selectedCategory.value }),
);

const scamAssessment = computed(() =>
  evaluateScamRisk(selectedScamIds.value, props.curated.scamSignals || []),
);

const pcSpecRecommendation = computed(() =>
  recommendPcTarget({ resolution: specRes.value, targetFps: specFps.value }, props.locale),
);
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
  --g6-accent-soft: rgba(124, 58, 237, 0.1);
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
  --g6-accent-soft: rgba(167, 139, 250, 0.16);
  --g6-accent-gradient: linear-gradient(90deg, #8b5cf6, #ec4899);
  --g6-mono-filter: invert(1);
}

.g6-card {
  min-width: 0;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 14px;
  padding: 18px 20px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  align-content: start;
  color: var(--g6-text);
}

.g6-card__head {
  display: grid;
  gap: 4px;
}

.g6-card__head--between {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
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

.g6-tag-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-filter-pill {
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-muted);
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.g6-filter-pill em {
  font-style: normal;
  font-size: 11px;
  opacity: 0.75;
}

.g6-filter-pill.is-active {
  background: var(--g6-accent-fill);
  border-color: var(--g6-accent-fill);
  color: #fff;
}

.g6-ecosystem-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.g6-entity-card {
  min-width: 0;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.g6-entity-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.g6-entity-id {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}

.g6-entity-id strong {
  display: block;
  font-size: 14px;
  line-height: 1.3;
}

.g6-entity-role {
  display: block;
  font-size: 11.5px;
  color: var(--g6-muted);
  margin-top: 2px;
}

.g6-entity-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-build-chip,
.g6-stage-chip {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--g6-border);
  background: var(--g6-surface);
  color: var(--g6-text);
  font-weight: 600;
}

.g6-stage-chip {
  color: var(--g6-accent);
}

.g6-stage-track {
  height: 5px;
  border-radius: 999px;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  overflow: hidden;
}

.g6-stage-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--g6-accent);
}

.g6-stage-fill.is-safe { background: #10b981; }
.g6-stage-fill.is-caution { background: #f59e0b; }
.g6-stage-fill.is-warning,
.g6-stage-fill.is-dmca { background: #e11d48; }

.g6-entity-summary {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--g6-text);
}

.g6-entity-hw {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--g6-muted);
}

.g6-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

.g6-method-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.g6-subcard {
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.g6-subcard__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  font-size: 14px;
}

.g6-method-detail {
  display: grid;
  gap: 6px;
}

.g6-method-detail p {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--g6-muted);
}

.g6-method-detail strong {
  color: var(--g6-text);
}

.g6-ext-link {
  margin-top: auto;
  width: fit-content;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--g6-accent);
  text-decoration: none;
}

.g6-ext-link:hover {
  color: var(--g6-accent-strong);
  text-decoration: underline;
}

.g6-proj-cell {
  display: grid;
  gap: 3px;
  justify-items: start;
}

.g6-console-cell {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.g6-badge {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  white-space: nowrap;
}

.g6-badge.is-safe {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.28);
}

.gta6-panel.is-dark .g6-badge.is-safe {
  color: #34d399;
}

.g6-badge.is-caution {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.28);
}

.gta6-panel.is-dark .g6-badge.is-caution {
  color: #fbbf24;
}

.g6-badge.is-patched {
  color: var(--g6-accent);
  background: var(--g6-accent-soft);
  border-color: rgba(124, 58, 237, 0.28);
}

.g6-badge.is-dmca,
.g6-badge.is-warning {
  color: #be123c;
  background: rgba(244, 63, 94, 0.12);
  border-color: rgba(244, 63, 94, 0.28);
}

.gta6-panel.is-dark .g6-badge.is-dmca,
.gta6-panel.is-dark .g6-badge.is-warning {
  color: #fb7185;
}

.g6-check-stack {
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
  accent-color: var(--g6-accent-fill);
}

.g6-result-box {
  border-radius: 10px;
  padding: 12px 14px;
  border: 1px solid var(--g6-border);
  display: grid;
  gap: 6px;
}

.g6-result-box p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
}

.g6-result-box__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.g6-result-box.is-level-safe {
  background: rgba(16, 185, 129, 0.08);
  border-color: rgba(16, 185, 129, 0.28);
}

.g6-result-box.is-level-watch {
  background: rgba(245, 158, 11, 0.08);
  border-color: rgba(245, 158, 11, 0.28);
}

.g6-result-box.is-level-critical {
  background: rgba(244, 63, 94, 0.1);
  border-color: rgba(244, 63, 94, 0.35);
}

.g6-score-pill {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.g6-btn-ghost {
  background: transparent;
  color: var(--g6-muted);
  border: 1px solid var(--g6-border);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
}

.g6-spec-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.g6-ctrl-group {
  display: grid;
  gap: 6px;
}

.g6-ctrl-label {
  font-size: 12px;
  color: var(--g6-muted);
}

.g6-seg {
  display: inline-flex;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 9px;
  padding: 3px;
  gap: 3px;
}

.g6-seg button {
  border: 0;
  background: transparent;
  color: var(--g6-muted);
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.g6-seg button.is-active {
  background: var(--g6-surface);
  color: var(--g6-accent);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.g6-spec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.g6-spec-cell {
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  padding: 10px 12px;
}

.g6-spec-cell dt {
  font-size: 11.5px;
  color: var(--g6-muted);
  margin-bottom: 4px;
}

.g6-spec-cell dd {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
}

.g6-spec-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--g6-muted);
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
  font-weight: 600;
}

.g6-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.g6-sync-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
}

.g6-sync-pill.is-live {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
}

.g6-sync-pill.is-snap {
  color: var(--g6-muted);
  background: var(--g6-well);
}

.gta6-panel.is-dark .g6-sync-pill.is-live {
  color: #34d399;
}

.g6-tracker-kpis {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-kpi-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  font-size: 11.5px;
}

.g6-kpi-pill em {
  font-style: normal;
  color: var(--g6-muted);
}

.g6-kpi-pill strong {
  font-variant-numeric: tabular-nums;
}

.g6-stage-legend {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}

.g6-stage-step {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 8px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  font-size: 11.5px;
  min-width: 0;
}

.g6-stage-step b {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 999px;
  background: var(--g6-accent-fill);
  color: #ffffff;
  font-size: 10.5px;
  flex: 0 0 auto;
}

.g6-stage-step.is-unreachable b {
  background: var(--g6-border);
  color: var(--g6-muted);
}

.g6-stage-step span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-tracker-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.g6-tracker-inputs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.g6-select,
.g6-input {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-text);
  font: inherit;
  font-size: 12.5px;
}

.g6-input {
  width: min(240px, 100%);
}

.g6-input--watch {
  width: min(360px, 100%);
  flex: 1 1 220px;
}

.g6-watch-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.g6-btn-watch {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--g6-accent-fill);
  background: var(--g6-accent-fill);
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.g6-btn-watch:disabled {
  opacity: 0.6;
  cursor: wait;
}

.g6-watch-msg {
  font-size: 12px;
  color: #047857;
}

.gta6-panel.is-dark .g6-watch-msg {
  color: #34d399;
}

.g6-watch-msg.is-err {
  color: #be123c;
}

.g6-tracker-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}

.g6-tracker-item {
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  background: var(--g6-well);
  overflow: hidden;
}

.g6-tracker-item.is-removed {
  opacity: 0.85;
}

.g6-tracker-row {
  display: grid;
  grid-template-columns: minmax(220px, 1.45fr) minmax(170px, 1fr) minmax(220px, 1.35fr) auto;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
}

.g6-tr-proj {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.g6-tr-rank {
  font-size: 11px;
  font-weight: 700;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
  padding-top: 2px;
}

.g6-tr-names {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.g6-tr-titleline {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  min-width: 0;
}

.g6-tr-titleline strong {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-active-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #10b981;
  flex: 0 0 auto;
}

.g6-tr-subline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-repo-anchor {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  color: var(--g6-accent);
  text-decoration: none;
}

.g6-repo-anchor:hover {
  color: var(--g6-accent-strong);
  text-decoration: underline;
}

.g6-approach-chip {
  font-size: 11px;
  color: var(--g6-muted);
}

.g6-tr-stage {
  display: grid;
  gap: 5px;
  min-width: 0;
}

.g6-rail {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 4px;
}

.g6-rail__seg {
  height: 5px;
  border-radius: 999px;
  background: var(--g6-border);
}

.g6-rail__seg.is-on {
  background: var(--g6-accent-gradient);
}

.g6-rail__seg.is-on.is-dead {
  background: #f43f5e;
  opacity: 0.7;
}

.g6-tr-stage-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.g6-verif-chip {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  color: var(--g6-muted);
}

.g6-verif-chip.is-unverified {
  color: #b45309;
  border-color: rgba(245, 158, 11, 0.4);
}

.gta6-panel.is-dark .g6-verif-chip.is-unverified {
  color: #fbbf24;
}

.g6-tr-fps {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.g6-fps-text {
  font-size: 12px;
  line-height: 1.4;
}

.g6-hw-chip {
  font-size: 11px;
  color: var(--g6-muted);
}

.g6-tr-act {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.g6-tr-metrics {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: var(--g6-muted);
  white-space: nowrap;
}

.g6-tr-btns {
  display: flex;
  align-items: center;
  gap: 5px;
}

.g6-mini-btn {
  width: 26px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--g6-border);
  background: var(--g6-surface);
  color: var(--g6-muted);
  cursor: pointer;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.g6-mini-btn.is-watched,
.g6-mini-btn:hover {
  border-color: var(--g6-accent);
  color: var(--g6-accent);
}

.g6-tracker-drawer {
  padding: 10px 14px 12px;
  border-top: 1px solid var(--g6-border);
  background: var(--g6-surface);
  display: grid;
  gap: 8px;
}

.g6-drawer-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--g6-muted);
}

.g6-drawer-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: var(--g6-muted);
}

.g6-commits-box {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  display: grid;
  gap: 6px;
}

.g6-commits-head {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--g6-accent);
}

.g6-commits-state,
.g6-empty-note {
  margin: 0;
  font-size: 12px;
  color: var(--g6-muted);
}

.g6-commit-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 4px;
}

.g6-commit-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  min-width: 0;
}

.g6-commit-sha {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--g6-accent);
  text-decoration: none;
  flex: 0 0 auto;
}

.g6-commit-msg {
  flex: 1 1 0%;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-commit-age {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
}

.g6-changelog-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.g6-changelog-item {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  display: grid;
  gap: 4px;
  font-size: 12.5px;
}

.g6-changelog-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.g6-date-chip {
  font-size: 11px;
  font-weight: 700;
  color: var(--g6-accent);
  font-variant-numeric: tabular-nums;
}

.g6-changelog-item p {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--g6-muted);
}

.g6-prereq-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.g6-prereq-card {
  min-width: 0;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  padding: 11px 12px;
  display: grid;
  gap: 5px;
  align-content: start;
}

.g6-prereq-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--g6-accent);
}

.g6-prereq-val {
  font-size: 13px;
  font-weight: 700;
  color: var(--g6-text);
}

.g6-prereq-detail {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--g6-muted);
}

.g6-fps-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.g6-fps-kpi-card {
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 12px;
  padding: 13px 14px;
  display: grid;
  gap: 3px;
  align-content: start;
}

.g6-fps-kpi-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
}

.g6-fps-kpi-bar.is-cyan { background: #7c3aed; }
.g6-fps-kpi-bar.is-amber { background: #f59e0b; }
.g6-fps-kpi-bar.is-rose { background: #db2777; }
.g6-fps-kpi-bar.is-emerald { background: #10b981; }

.g6-fps-kpi-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--g6-muted);
}

.g6-fps-kpi-val {
  font-size: 16px;
  font-weight: 800;
  color: var(--g6-text);
}

.g6-fps-kpi-sub {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--g6-muted);
}

.g6-bottleneck-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.g6-bottleneck-card {
  min-width: 0;
  align-content: start;
}

.g6-bottleneck-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.g6-badge.is-status-blocked {
  color: #be123c;
  background: rgba(244, 63, 94, 0.12);
}

.g6-badge.is-status-active {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.g6-badge.is-status-partial {
  color: #6d28d9;
  background: rgba(124, 58, 237, 0.12);
  border-color: rgba(124, 58, 237, 0.26);
}

.gta6-panel.is-dark .g6-badge.is-status-blocked { color: #fb7185; }
.gta6-panel.is-dark .g6-badge.is-status-active { color: #fbbf24; }
.gta6-panel.is-dark .g6-badge.is-status-partial { color: #c4b5fd; }

@media (max-width: 1100px) {
  .g6-prereq-grid,
  .g6-fps-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 980px) {
  .g6-ecosystem-grid,
  .g6-two-col,
  .g6-method-grid,
  .g6-bottleneck-grid,
  .g6-spec-grid,
  .g6-tracker-row {
    grid-template-columns: 1fr;
  }
  .g6-stage-legend {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .g6-tr-act {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
}

@media (max-width: 560px) {
  .g6-stage-legend,
  .g6-prereq-grid,
  .g6-fps-kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
