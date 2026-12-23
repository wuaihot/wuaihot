<template>
  <main class="quota-radar" :class="{ 'is-dark': isDark }">
    <!-- Hero + Right Signal Carousel + 1+4 Navigation + 4 Top-Level Tabs -->
    <section class="qr-hero" :aria-label="heroTitle">
      <div class="qr-hero__top">
        <div class="qr-hero__particles" aria-hidden="true">
          <div class="qr-particle-layer qr-particle-layer--sm" />
          <div class="qr-particle-layer qr-particle-layer--md" />
          <div class="qr-particle-layer qr-particle-layer--lg" />
        </div>
        <div class="qr-hero__identity">
          <div class="qr-radar-mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="52" height="52">
              <circle cx="32" cy="32" r="28" class="qr-ring" />
              <circle cx="32" cy="32" r="18" class="qr-ring" />
              <circle cx="32" cy="32" r="8" class="qr-ring" />
              <line x1="4" y1="32" x2="60" y2="32" class="qr-axis" />
              <line x1="32" y1="4" x2="32" y2="60" class="qr-axis" />
              <g class="qr-radar-beam">
                <path d="M32 32 L32 4 A28 28 0 0 1 56 18 Z" fill="url(#qrSweepGrad)" />
                <line x1="32" y1="32" x2="32" y2="4" class="qr-beam-line" />
              </g>
              <circle cx="44" cy="18" r="2.7" fill="#10b981" class="qr-blip" />
              <circle cx="20" cy="42" r="2.5" fill="#4285f4" class="qr-blip qr-blip--d1" />
              <circle cx="46" cy="40" r="2.4" fill="#ea580c" class="qr-blip qr-blip--d2" />
              <circle cx="23" cy="21" r="2.4" class="qr-blip qr-blip--neutral" />
              <defs>
                <linearGradient id="qrSweepGrad" x1="32" y1="4" x2="56" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="currentColor" stop-opacity="0.42" />
                  <stop offset="100%" stop-color="currentColor" stop-opacity="0.04" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div class="qr-hero__copy">
            <h1>{{ heroTitle }}</h1>
            <p class="qr-subtitle">{{ heroSubtitle }}</p>
            <div class="qr-hero__meta">
              <span v-if="updatedLabel" class="qr-sync-pill" :class="{ 'is-stale': showCachedSync }">
                {{ showCachedSync ? copy.syncCached : copy.syncLive }} · {{ copy.metaUpdated }} {{ updatedLabel }}
              </span>
              <span class="qr-hq-clock">{{ copy.hqClockLabel }}: <strong>{{ hqClockDisplay }}</strong></span>
              <button type="button" class="qr-mini-btn is-hero-refresh" :disabled="loading" @click="loadRadar(true)">
                {{ copy.refreshNow }}
              </button>
            </div>
          </div>
        </div>

        <aside class="qr-hero__aside">
          <div class="qr-hero__stats">
            <span class="qr-hero__stat-chip">
              <small>{{ copy.heroStats?.monitored }}</small>
              <strong>4</strong>
            </span>
            <span class="qr-hero__stat-chip">
              <small>{{ copy.heroStats?.resets90d }}</small>
              <strong>{{ heroStatsTotals.resets90d }}</strong>
            </span>
            <span class="qr-hero__stat-chip">
              <small>{{ copy.heroStats?.activeOffers }}</small>
              <strong>{{ heroStatsTotals.activeOffers }}</strong>
            </span>
          </div>
        </aside>
      </div>

      <!-- 1 + 4 SEO Route Switcher + Top-Level Tabs -->
      <div class="qr-hero__nav">
        <nav class="qr-route-pills" :aria-label="copy.navAllOverview">
          <router-link
            :to="buildFixedLocalePath(locale, '/ai-quota-radar')"
            class="qr-route-pill"
            :class="{ 'is-active': !focusedVendor }"
          >
            {{ copy.navAllOverview }}
          </router-link>
          <router-link
            v-for="nav in vendorRoutes"
            :key="nav.slug"
            :to="buildFixedLocalePath(locale, `/ai-quota-radar/${nav.slug}`)"
            class="qr-route-pill"
            :class="[`is-vendor-${nav.id}`, { 'is-active': focusedVendor === nav.id }]"
          >
            <AiVendorBrandMark :vendor="nav.id" :size="13" />
            <span class="qr-vendor-ink" :class="[`is-vendor-${nav.id}`, { 'qr-antigravity-ink': nav.id === 'antigravity', 'qr-grok-ink': nav.id === 'grok' }]">{{ nav.name }}</span>
          </router-link>
        </nav>

        <div class="qr-hero__actions">
          <div class="qr-tabs" role="tablist">
            <button
              v-for="t in tabList"
              :key="t.id"
              type="button"
              role="tab"
              :aria-selected="activeTab === t.id"
              class="qr-tab-btn"
              :class="{ 'is-active': activeTab === t.id }"
              @click="switchTab(t.id)"
            >
              {{ t.label }}
            </button>
          </div>

          <button
            type="button"
            class="qr-subscribe-cta"
            :class="{ 'is-subscribed': activeSubscribeVendorCount > 0 }"
            @click="subscribeModalOpen = true"
          >
            <svg class="qr-subscribe-cta__icon" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
              <path
                fill="currentColor"
                d="M10 2a5.5 5.5 0 0 0-5.5 5.5v3.26l-1.15 2.3A1 1 0 0 0 4.25 14.5h11.5a1 1 0 0 0 .9-1.44l-1.15-2.3V7.5A5.5 5.5 0 0 0 10 2Zm0 16a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 10 18Z"
              />
            </svg>
            <span>{{ copy.subscribeBtn }}</span>
            <span v-if="activeSubscribeVendorCount > 0" class="qr-subscribe-cta__badge">
              <i class="qr-subscribe-cta__dot" aria-hidden="true" />
              {{ copy.subscribeActiveCount.replace('{n}', String(activeSubscribeVendorCount)) }}
            </span>
          </button>
        </div>
      </div>
    </section>

    <div v-if="errorMsg && !payload" class="qr-alert qr-alert--error">
      <span>{{ errorMsg }}</span>
      <button type="button" class="qr-mini-btn" @click="loadRadar(true)">{{ copy.refreshNow }}</button>
    </div>

    <!-- TAB 1: LIVE BOARD -->
    <template v-if="activeTab === 'live'">
      <!-- Overview Hub: 4-column balanced cards -->
      <section
        v-if="!focusedVendor"
        class="qr-cards"
        aria-label="Quota Status Dashboard"
      >
        <article
          v-for="(card, cardIdx) in visibleVendorCards"
          :key="card.id"
          class="qr-card"
          :class="[`qr-card--${card.id}`, `is-status-${card.tone}`, { 'is-reset-today': card.didResetToday }]"
        >
          <div class="qr-card__surface" aria-hidden="true">
            <div class="qr-card__hairline" />
          </div>
          <header class="qr-card__head">
            <router-link
              :to="buildFixedLocalePath(locale, `/ai-quota-radar/${card.slug}`)"
              class="qr-brand-id qr-brand-link"
              :title="copy.viewVendorPage.replace('{vendor}', card.brandTitle)"
            >
              <span
                class="qr-brand-mark"
                :class="[`is-vendor-${card.id}`, { 'is-reset-today': card.didResetToday }]"
                aria-hidden="true"
              >
                <AiVendorBrandMark :vendor="card.id" :size="18" />
              </span>
              <div class="qr-brand-meta">
                <h2 class="qr-vendor-ink" :class="[`is-vendor-${card.id}`, { 'qr-antigravity-ink': card.id === 'antigravity', 'qr-grok-ink': card.id === 'grok' }]">{{ card.brandTitle }}</h2>
                <p class="qr-brand-sub">{{ card.subLabel }}</p>
              </div>
            </router-link>
            <div class="qr-head-right">
              <span class="qr-status-pill" :class="`is-${card.tone}`">
                <span class="qr-status-dot" />
                {{ card.statusTag }}
              </span>
              <span v-if="card.hasUpcomingNextPreview" class="qr-status-pill is-next-preview">
                {{ copy.resetPreviewUpcoming }}
              </span>
            </div>
          </header>

          <!-- Compact segmented reset timer -->
          <div class="qr-countdown">
            <div class="qr-countdown__head">
              <span class="qr-countdown__label">
                {{ card.lastClockAt ? copy.globalClockLabel : copy.noGlobalResetYet }}
              </span>
              <span v-if="card.lastClockText" class="qr-countdown__meta">
                <span
                  v-if="card.clockSourceLabel"
                  class="qr-clock-source"
                  :class="[`is-${card.clockSourceKey}`, { 'is-staged': card.clockIsStaged }]"
                  :title="card.clockSourceTitle"
                >{{ card.clockSourceLabel }}</span>
                <time class="qr-countdown__stamp">{{ card.lastClockText }}</time>
              </span>
            </div>
            <div class="qr-countdown__boxes">
              <div class="qr-cd-box">
                <strong>{{ card.clockParts.days }}</strong>
                <span>{{ copy.daysUnit }}</span>
              </div>
              <div class="qr-cd-box">
                <strong>{{ card.clockParts.hours }}</strong>
                <span>{{ copy.hoursUnit }}</span>
              </div>
              <div class="qr-cd-box">
                <strong>{{ card.clockParts.mins }}</strong>
                <span>{{ copy.minsUnit }}</span>
              </div>
              <div class="qr-cd-box">
                <strong>{{ card.clockParts.secs }}</strong>
                <span>{{ copy.secsUnit }}</span>
              </div>
            </div>
          </div>

          <!-- Compact Balanced 1-Line Benefit & Promo Row (deduplicated Tooltip) -->
          <div class="qr-card__benefit-bar">
            <div
              class="qr-tip-trigger is-full"
              :class="{ 'is-open': activeTipKey === `benefit-${card.id}`, 'is-right': cardIdx >= 2 }"
              tabindex="0"
              @click.stop="toggleTip(`benefit-${card.id}`)"
              @keydown.enter.stop="toggleTip(`benefit-${card.id}`)"
            >
              <div class="qr-benefit-pill" :class="{ 'is-card': Boolean(card.activeGrant), 'is-promo': !card.activeGrant && Boolean(card.promoInfo?.hasActivePromo || card.activePromo) }">
                <span class="qr-benefit-pill__label">
                  {{ card.activeGrant
                    ? `🎫 ${copy.bankedActiveBadge.replace('{days}', String(card.activeGrant.remainingDays))}`
                    : card.promoInfo?.badge || copy.promoActiveBadge }}
                </span>
                <span v-if="card.activeGrant && (card.activePromo || card.promoInfo?.hasActivePromo)" class="qr-benefit-mini-plus">+{{ copy.promoShortTag || copy.promoActiveBadge }}</span>
                <span class="qr-benefit-pill__more">ⓘ</span>
              </div>
              <div class="qr-tip-bubble is-wide" role="tooltip">
                <template v-if="card.activeGrant">
                  <strong>{{ card.activeGrant.scope }} · {{ card.grantCountdown }}</strong>
                  <p>{{ copy.claimVia.replace('{path}', card.activeGrant.claimPath) }}</p>
                  <p class="is-muted">{{ copy.doesNotAdvanceClock }}</p>
                </template>
                <template v-if="card.promoInfo">
                  <div v-if="card.activeGrant" class="qr-tip-divider" />
                  <strong>{{ card.promoInfo.title }}</strong>
                  <p>{{ card.promoInfo.detail }}</p>
                  <a
                    v-if="card.promoInfo.url"
                    :href="card.promoInfo.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="qr-tip-link"
                    @click.stop
                  >
                    {{ card.promoInfo.url.replace(/^https?:\/\//, '') }} ↗
                  </a>
                </template>
                <template v-else-if="card.activePromo">
                  <div v-if="card.activeGrant" class="qr-tip-divider" />
                  <strong>{{ card.activePromo.scope }}</strong>
                  <p>{{ card.activePromo.title }}</p>
                </template>
              </div>
            </div>
          </div>

          <!-- Simulated Official X Post Card (clicks open bilingual Proof Modal) -->
          <div class="qr-card__verdict-box" :class="{ 'is-positive': card.didResetToday || card.isRecentReset36h || card.isUpcomingPreview }">
            <AiQuotaOfficialPostCard
              v-if="card.officialPost"
              :post="card.officialPost"
              :copy="copy"
              :vendor-id="card.id"
              :is-dark="isDark"
              :highlight-reset="card.didResetToday || card.isRecentReset36h || card.isUpcomingPreview"
              :compact="true"
              :align-right="cardIdx >= 2"
              :translated-text="autoTranslations[String(card.officialPost?.originalFull || '').trim()] || ''"
              :translating="autoTranslating"
              :format-date="formatShortDate"
              @inspect="openOfficialProof"
            />
            <div v-else class="qr-verdict-empty">
              <small>{{ copy.noRecentOfficial }}</small>
            </div>
          </div>

          <!-- Community & Status Corroboration -->
          <div class="qr-card__signals">
            <a
              v-if="card.latestCommunity"
              :href="card.latestCommunity.url"
              target="_blank"
              rel="noopener noreferrer"
              class="qr-sig-chip is-community"
              @click="openQuotaLink($event, card.latestCommunity.url, card.latestCommunity.title, card.id, communityLabel(card.latestCommunity))"
            >
              {{ communityLabel(card.latestCommunity) }} · {{ card.latestCommunity.title }} ↗
            </a>
            <span v-else class="qr-sig-chip is-muted">{{ copy.noRecentCommunity }}</span>

            <span
              v-if="card.incidents.length"
              class="qr-sig-chip-wrap"
            >
              <a
                :href="card.incidents[0].url || card.officialStatusUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="qr-sig-chip is-status"
                :title="`${copy.statusEventPrefix}${card.incidents[0].name}`"
              >
                {{ copy.statusEventPrefix }}{{ card.incidents[0].name }} ↗
              </a>
            </span>
            <span v-else class="qr-sig-chip is-muted" :title="copy.noStatusIncident">{{ copy.noStatusIncident }}</span>
          </div>

          <footer class="qr-card__foot">
            <span>{{ formatKadenceFoot(card.cadence) }}</span>
          </footer>
        </article>
      </section>

      <!-- Dedicated Single-Vendor Pro Cockpit (/ai-quota-radar/<vendor>) -->
      <section
        v-else-if="focusedCard"
        class="qr-cockpit"
        :aria-label="focusedCard.brandTitle"
      >
        <article
          class="qr-card qr-cockpit__main"
          :class="[`qr-card--${focusedCard.id}`, `is-status-${focusedCard.tone}`, { 'is-reset-today': focusedCard.didResetToday }]"
        >
          <div class="qr-card__surface" aria-hidden="true">
            <div class="qr-card__hairline" />
          </div>
          <header class="qr-card__head">
            <div class="qr-brand-id is-lg">
              <span
                class="qr-brand-mark is-lg"
                :class="[`is-vendor-${focusedCard.id}`, { 'is-reset-today': focusedCard.didResetToday }]"
                aria-hidden="true"
              >
                <AiVendorBrandMark :vendor="focusedCard.id" :size="24" />
              </span>
              <div class="qr-brand-meta">
                <h2 class="qr-vendor-ink is-lg" :class="[`is-vendor-${focusedCard.id}`, { 'qr-antigravity-ink': focusedCard.id === 'antigravity', 'qr-grok-ink': focusedCard.id === 'grok' }]">
                  {{ focusedCard.brandTitle }}
                </h2>
                <p class="qr-brand-sub">{{ focusedCard.subLabel }}</p>
              </div>
            </div>
            <div class="qr-head-right">
              <span class="qr-status-pill" :class="`is-${focusedCard.tone}`">
                <span class="qr-status-dot" />
                {{ focusedCard.statusTag }}
              </span>
              <span v-if="focusedCard.hasUpcomingNextPreview" class="qr-status-pill is-next-preview">
                {{ copy.nextResetPreviewEod }}
              </span>
            </div>
          </header>

          <!-- Subscription Tiers + Settings Redemption Path -->
          <div v-if="focusedCard.modelPools" class="qr-cockpit__tiers">
            <span v-for="tier in focusedCard.modelPools.tiers" :key="tier.id" class="qr-scope-tag">
              {{ tier.label }}
            </span>
            <code class="qr-cockpit__path">{{ focusedCard.modelPools.usagePath }}</code>
          </div>

          <!-- Precision Reset Clock + Statistical Wait Progress -->
          <div class="qr-cockpit__clock-row">
            <div class="qr-countdown is-compact">
              <div class="qr-countdown__head">
                <span class="qr-countdown__label">
                  {{ focusedCard.lastClockAt ? copy.globalClockLabel : copy.noGlobalResetYet }}<small v-if="focusedCard.lastClockText">（{{ focusedCard.lastClockText }}）</small>
                </span>
                <span
                  v-if="focusedCard.clockSourceLabel"
                  class="qr-clock-source"
                  :class="[`is-${focusedCard.clockSourceKey}`, { 'is-staged': focusedCard.clockIsStaged }]"
                  :title="focusedCard.clockSourceTitle"
                >{{ focusedCard.clockSourceLabel }}</span>
              </div>
              <div class="qr-countdown__boxes">
                <div class="qr-cd-box">
                  <strong>{{ focusedCard.clockParts.days }}</strong>
                  <span>{{ copy.daysUnit }}</span>
                </div>
                <div class="qr-cd-box">
                  <strong>{{ focusedCard.clockParts.hours }}</strong>
                  <span>{{ copy.hoursUnit }}</span>
                </div>
                <div class="qr-cd-box">
                  <strong>{{ focusedCard.clockParts.mins }}</strong>
                  <span>{{ copy.minsUnit }}</span>
                </div>
                <div class="qr-cd-box">
                  <strong>{{ focusedCard.clockParts.secs }}</strong>
                  <span>{{ copy.secsUnit }}</span>
                </div>
              </div>
            </div>

            <div class="qr-cockpit__wait-box">
              <div class="qr-cockpit__wait-head">
                <span>{{ copy.cockpitWaitLabel }}</span>
                <strong>{{ focusedCard.cadence?.daysSinceLastReset ?? '-' }}{{ copy.elapsedDaysShort }} / {{ focusedCard.cadence?.avgGapDays ?? '-' }}{{ copy.elapsedDaysShort }}</strong>
              </div>
              <div class="qr-wait-track">
                <div
                  class="qr-wait-fill"
                  :class="`is-${focusedCard.id}`"
                  :style="{ width: `${Math.min(100, Math.round(((focusedCard.cadence?.daysSinceLastReset || 0) / Math.max(1, focusedCard.cadence?.avgGapDays || 10)) * 100))}%` }"
                />
              </div>
              <div class="qr-cockpit__kpi-grid">
                <div class="qr-cockpit__kpi">
                  <small>{{ copy.cockpitMedianLabel }}</small>
                  <strong>{{ focusedCard.cadence?.medianGapDays ?? '-' }}{{ copy.elapsedDaysShort }}</strong>
                </div>
                <div class="qr-cockpit__kpi">
                  <small>{{ copy.cockpitTotalLabel }}</small>
                  <strong>{{ focusedCard.cadence?.totalResets ?? 0 }}</strong>
                </div>
                <div class="qr-cockpit__kpi">
                  <small>30d</small>
                  <strong>{{ focusedCard.cadence?.resetsLast30d ?? 0 }}</strong>
                </div>
                <div class="qr-cockpit__kpi">
                  <small>{{ copy.cockpitMaxGapLabel }}</small>
                  <strong>{{ focusedCard.cadence?.longestDroughtDays ?? '-' }}{{ copy.elapsedDaysShort }}</strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Latest Official Post Card (clicks open bilingual Proof Modal) -->
          <div class="qr-card__verdict-box" :class="{ 'is-positive': focusedCard.didResetToday || focusedCard.isRecentReset36h || focusedCard.isUpcomingPreview }">
            <AiQuotaOfficialPostCard
              v-if="focusedCard.officialPost"
              :post="focusedCard.officialPost"
              :copy="copy"
              :vendor-id="focusedCard.id"
              :is-dark="isDark"
              :highlight-reset="focusedCard.didResetToday || focusedCard.isRecentReset36h || focusedCard.isUpcomingPreview"
              :compact="false"
              :translated-text="autoTranslations[String(focusedCard.officialPost?.originalFull || '').trim()] || ''"
              :translating="autoTranslating"
              :format-date="formatShortDate"
              @inspect="openOfficialProof"
            />
            <div v-else class="qr-verdict-empty">
              <small>{{ copy.noRecentOfficial }}</small>
            </div>
          </div>

          <div class="qr-card__signals">
            <a
              v-if="focusedCard.latestCommunity"
              :href="focusedCard.latestCommunity.url"
              target="_blank"
              rel="noopener noreferrer"
              class="qr-sig-chip is-community"
              @click="openQuotaLink($event, focusedCard.latestCommunity.url, focusedCard.latestCommunity.title, focusedCard.id, communityLabel(focusedCard.latestCommunity))"
            >
              {{ communityLabel(focusedCard.latestCommunity) }} · {{ focusedCard.latestCommunity.title }} ↗
            </a>
            <span v-else class="qr-sig-chip is-muted">{{ copy.noRecentCommunity }}</span>
            <a
              v-if="focusedCard.incidents.length"
              :href="focusedCard.incidents[0].url || focusedCard.officialStatusUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="qr-sig-chip is-status"
            >
              {{ copy.statusEventPrefix }}{{ focusedCard.incidents[0].name }} ↗
            </a>
            <span v-else class="qr-sig-chip is-muted">{{ copy.noStatusIncident }}</span>
          </div>

          <footer class="qr-card__foot">
            <router-link :to="buildFixedLocalePath(locale, '/ai-quota-radar')" class="qr-mini-btn">
              {{ copy.backToHub }}
            </router-link>
            <div class="qr-card__foot-actions">
              <button type="button" class="qr-mini-btn" @click="switchTab('tools')">
                {{ copy.cockpitCalcBtn }}
              </button>
              <button type="button" class="qr-mini-btn is-primary" :class="`is-vendor-${focusedCard.id}`" @click="switchTab('history')">
                {{ copy.jumpModelPools }}
              </button>
            </div>
          </footer>
        </article>

        <!-- Right Column: Odds + Expanded Rights/Promo + Model Pools -->
        <aside class="qr-cockpit__side">
          <!-- Empirical 24h / 48h Forecast Card -->
          <section class="qr-card" :aria-label="copy.forecastTitle">
            <div class="qr-cockpit__side-head">
              <h3>{{ copy.forecastTitle }}</h3>
              <span class="qr-outlook-score" :class="`is-${focusedCard.outlook?.level || 'calm'}`">
                {{ focusedCard.outlook?.score ?? 0 }}/100
              </span>
            </div>
            <div class="qr-prob-pair">
              <div class="qr-prob-box">
                <small>{{ copy.forecastProb24 }}</small>
                <strong class="qr-vendor-ink" :class="[`is-vendor-${focusedCard.id}`, { 'qr-antigravity-ink': focusedCard.id === 'antigravity', 'qr-grok-ink': focusedCard.id === 'grok' }]">
                  {{ focusedCard.outlook?.prob24h ?? 0 }}%
                </strong>
                <span>{{ copy.forecastRangeTpl.replace('{low}', String(focusedCard.outlook?.prob24hRange?.[0] ?? 0)).replace('{high}', String(focusedCard.outlook?.prob24hRange?.[1] ?? 0)) }}</span>
              </div>
              <div class="qr-prob-box">
                <small>{{ copy.forecastProb48 }}</small>
                <strong class="qr-vendor-ink" :class="[`is-vendor-${focusedCard.id}`, { 'qr-antigravity-ink': focusedCard.id === 'antigravity', 'qr-grok-ink': focusedCard.id === 'grok' }]">
                  {{ focusedCard.outlook?.prob48h ?? 0 }}%
                </strong>
                <span>{{ copy.forecastRangeTpl.replace('{low}', String(focusedCard.outlook?.prob48hRange?.[0] ?? 0)).replace('{high}', String(focusedCard.outlook?.prob48hRange?.[1] ?? 0)) }}</span>
              </div>
            </div>
            <div v-if="(focusedCard.outlook?.peakHoursUtc || []).length" class="qr-cockpit__peaks">
              <small>{{ copy.forecastPeakHours }}:</small>
              <strong>{{ formatLocalPeakHours(focusedCard.outlook.peakHoursUtc) }}</strong>
            </div>
          </section>

          <!-- Expanded Benefits / Active Reset Card / Promo Card -->
          <section v-if="focusedCard.activeGrant || focusedCard.promoInfo" class="qr-card qr-cockpit__benefit-card">
            <template v-if="focusedCard.activeGrant">
              <div class="qr-cockpit__side-head">
                <h3>🎫 {{ copy.bankedActiveBadge.replace('{days}', String(focusedCard.activeGrant.remainingDays)) }}</h3>
                <span class="qr-expiry-tag">{{ focusedCard.grantCountdown }}</span>
              </div>
              <p class="qr-cockpit__text">{{ focusedCard.activeGrant.scope }} · {{ copy.claimVia.replace('{path}', focusedCard.activeGrant.claimPath) }}</p>
            </template>
            <template v-if="focusedCard.promoInfo">
              <div v-if="focusedCard.activeGrant" class="qr-tip-divider" />
              <div class="qr-cockpit__side-head">
                <a :href="focusedCard.promoInfo.url" target="_blank" rel="noopener noreferrer" class="qr-cockpit__promo-link" @click="openQuotaLink($event, focusedCard.promoInfo.url, focusedCard.promoInfo.title, focusedCard.id, focusedCard.brandTitle)">
                  {{ focusedCard.promoInfo.title }} ↗
                </a>
                <span class="qr-benefit-mini-plus" :class="{ 'is-live': focusedCard.promoInfo.hasActivePromo }">{{ focusedCard.promoInfo.badge }}</span>
              </div>
              <p class="qr-cockpit__text">{{ focusedCard.promoInfo.detail }}</p>
            </template>
          </section>

          <!-- Model Pool Key Boundaries Inline -->
          <section v-if="focusedCard.modelPools?.pools?.length" class="qr-card">
            <div class="qr-cockpit__side-head">
              <h3>{{ copy.cockpitPoolTitle }}</h3>
              <button type="button" class="qr-mini-btn" @click="switchTab('history')">{{ copy.jumpModelPools }}</button>
            </div>
            <div class="qr-cockpit__pool-list">
              <div v-for="(p, pIdx) in focusedCard.modelPools.pools" :key="pIdx" class="qr-cockpit__pool-item" :class="`is-${p.tone || 'secondary'}`">
                <strong>{{ p.name }}</strong>
                <p>{{ p.detail }}</p>
              </div>
            </div>
          </section>
        </aside>
      </section>

      <!-- Live Signal Stream (with Historical Archive Fallback on Quiet Dedicated Vendor Routes) -->
      <section class="qr-panel" :aria-label="copy.feedSectionTitle">
        <header class="qr-panel__head">
          <h2>{{ copy.feedSectionTitle }}</h2>
          <div class="qr-log__filters">
            <div v-if="!focusedVendor" class="qr-filter-pills">
              <button
                v-for="opt in vendorFilterOptions"
                :key="opt.value"
                type="button"
                class="qr-filter-pill"
                :class="[opt.value !== 'all' ? `is-vendor-${opt.value}` : '', { 'is-active': selectedVendor === opt.value }]"
                @click="selectedVendor = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
            <div class="qr-filter-pills">
              <button
                v-for="k in ['all', 'official-reset', 'community-preview', 'community-reset', 'community-anomaly']"
                :key="k"
                type="button"
                class="qr-filter-pill"
                :class="{ 'is-active': selectedKind === k }"
                @click="selectedKind = k"
              >
                {{ k === 'all' ? copy.allKinds : copy.kindLabels[k] }}
              </button>
            </div>
          </div>
        </header>

        <div v-if="filteredLiveEvents.length" class="qr-log__list">
          <article v-for="(ev, idx) in filteredLiveEvents" :key="ev.id" class="qr-log-row">
            <span class="qr-log-vendor" :class="`is-vendor-${ev.vendor}`">
              <span class="qr-vendor-ink" :class="[`is-vendor-${ev.vendor}`, { 'qr-antigravity-ink': ev.vendor === 'antigravity', 'qr-grok-ink': ev.vendor === 'grok' }]">{{ vendorLabels[ev.vendor] }}</span>
            </span>
            <span class="qr-log-kind" :class="`is-${ev.kind}`">{{ ev.kind === 'official-reset' && isPreview(ev) ? copy.resetPreview : copy.kindLabels[ev.kind] || ev.kind }}</span>
            <div class="qr-log-title-wrap">
              <a
                :href="ev.url"
                target="_blank"
                rel="noopener noreferrer"
                class="qr-log-title"
                :class="!isPreview(ev) && ev.statusKind !== 'partial-rollout' && isTodayTs(ev.publishedAt) ? ['is-reset-title', `is-vendor-${ev.vendor}`] : null"
                @click="openQuotaListItem($event, ev, filteredLiveEvents, idx)"
              >
                {{ ev.title }} ↗
              </a>
              <AiResetStatusBadge
                v-if="!isPreview(ev) && ev.statusKind !== 'partial-rollout' && isTodayTs(ev.publishedAt) && (ev.kind === 'official-reset' || ev.kind === 'community-reset')"
                :status="ev.statusKind || 'declared'"
                :vendor="ev.vendor"
                :locale="locale"
              />
              <span
                v-if="previewSuffixLabel(ev)"
                class="qr-preview-suffix"
                :class="[`is-vendor-${ev.vendor}`, { 'is-upcoming': isUpcomingPreview(ev) }]"
              >
                {{ previewSuffixLabel(ev) }}
              </span>
            </div>
            <span class="qr-log-time">{{ ev.kind.startsWith('community-') && ev.sourceLabel ? `${ev.sourceLabel} · ` : '' }}{{ formatShortDate(ev.publishedAt) }}</span>
          </article>
        </div>
        <div v-else-if="focusedVendor && recentVendorArchive.length" class="qr-cockpit__fallback">
          <p class="qr-panel__sub">{{ copy.cockpitHistoryFallback }}</p>
          <div class="qr-archive-list">
            <article v-for="(ev, idx) in recentVendorArchive" :key="`${ev.vendor}-${ev.id}`" class="qr-archive-row">
              <time class="qr-archive-date">{{ formatShortDate(ev.date) }}</time>
              <span class="qr-kind-badge" :class="`is-${ev.kind}`">{{ copy.kindLabels[ev.kind] || ev.kind }}</span>
              <span v-if="ev.scope" class="qr-scope-tag">{{ ev.scope }}</span>
              <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="qr-log-title" @click="openQuotaListItem($event, ev, recentVendorArchive, idx)">
                {{ ev.title }} ↗
              </a>
              <span v-else class="qr-log-title">{{ ev.title }}</span>
              <span v-if="ev.gapDays !== null && ev.gapDays !== undefined" class="qr-gap-tag">+{{ ev.gapDays }}{{ copy.elapsedDaysShort }}</span>
            </article>
          </div>
        </div>
        <p v-else class="qr-empty">{{ copy.noLiveSignals }}</p>
      </section>
    </template>

    <!-- TAB 2: CALCULATORS & FORECAST -->
    <AiQuotaRadarToolsTab
      v-else-if="activeTab === 'tools'"
      :copy="copy"
      :locale="locale"
      :vendor-cards="vendorCards"
      :focused-vendor="focusedVendor"
      :monthly-charts="monthlyCharts"
      :personal-slots="personalSlots"
      :now-ms="nowTick"
      :is-dark="isDark"
      @pin-window="onPinWindowFromCalc"
      @update-slot="updateSlotValue"
      @set-slot-now="setSlotNow"
      @clear-slot="clearSlot"
    />

    <!-- TAB 3: HISTORY & MODEL POOLS -->
    <AiQuotaRadarHistoryTab
      v-else
      :copy="copy"
      :locale="locale"
      :heatmap="payload?.heatmap || { days: [] }"
      :visible-vendors="visibleVendorCards"
      :heatmap-filter="heatmapFilter"
      :focused-vendor="focusedVendor"
      :vendor-labels="vendorLabels"
      :all-archive-events="allMergedArchive"
      :is-dark="isDark"
      @update:heatmap-filter="heatmapFilter = $event"
    />

    <AiQuotaRadarSubscribeModal
      :open="subscribeModalOpen"
      :copy="copy"
      :locale="locale"
      :vendor-cards="vendorCards"
      :focused-vendor="focusedVendor"
      :notify-supported="notifySupported"
      :notify-prefs="prefs"
      :notify-permission="permission"
      :origin-url="originUrl"
      :is-dark="isDark"
      @close="subscribeModalOpen = false"
      @toggle-notify="toggleNotificationEnabled"
      @toggle-notify-vendor="setVendorNotify"
      @test-notify="sendTestBrowserNotification"
    />

    <AiQuotaRadarProofModal
      :open="proofModalOpen"
      :items="proofModalItems"
      :active-index="proofModalIndex"
      :copy="copy"
      :is-dark="isDark"
      :translations="autoTranslations"
      :format-date="formatShortDate"
      @close="proofModalOpen = false"
      @step="stepProofModal"
    />
  </main>
</template>

<script setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { mainStore } from "@/store";
import { buildFixedLocalePath, getLocaleFromRoute } from "@/utils/locale";
import { DATA_REFRESH_EVENT } from "@/utils/dataRefresh";
import { readSessionSnapshot, writeSessionSnapshot } from "@/utils/sessionSnapshotCache.mjs";
import {
  AI_QUOTA_VENDOR_METADATA,
} from "@/config/site-metadata.mjs";
import {
  AI_QUOTA_MODEL_POOLS,
  HQ_TZ_IANA,
  VENDOR_ID_BY_SLUG,
  getLocalizedPromoGuide,
} from "@/config/ai-quota-models.mjs";
import { getRadarUiCopy } from "@/config/ai-quota-radar-i18n.mjs";
import AiResetStatusBadge from "@/components/AiResetStatusBadge.vue";
import AiVendorBrandMark from "@/components/AiVendorBrandMark.vue";
import AiQuotaOfficialPostCard from "@/components/AiQuotaOfficialPostCard.vue";
import AiQuotaRadarProofModal from "@/components/AiQuotaRadarProofModal.vue";
import AiQuotaRadarToolsTab from "@/components/AiQuotaRadarToolsTab.vue";
import AiQuotaRadarHistoryTab from "@/components/AiQuotaRadarHistoryTab.vue";
import AiQuotaRadarSubscribeModal from "@/components/AiQuotaRadarSubscribeModal.vue";
import { buildOfficialPostViewModel } from "@/utils/aiQuotaOfficialPost.mjs";
import { looksTranslatableSentence, translateReadableTitles } from "@/utils/readableTitles";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";
import {
  detectNewVendorQuotaNotifications,
  dispatchBrowserQuotaNotification,
  loadQuotaNotifyPrefs,
  normalizeQuotaNotifyPrefs,
  saveQuotaNotifyPrefs,
} from "@/utils/aiQuotaNotification.mjs";

const STORAGE_SLOTS = "wuaihot-ai-quota-personal-slots-v1";
const store = mainStore();
const route = useRoute();
const router = useRouter();
const { openItemMockup } = useItemMockupTrigger();

const openQuotaLink = (event, url, title, vendor = "ai", label = "AI Quota Radar") => {
  if (!url) return;
  openItemMockup({
    event,
    item: { title, url },
    items: [{ title, url }],
    activeIndex: 0,
    sourceName: vendor || "ai",
    sourceLabel: label || "AI Quota Radar",
    getFallbackUrl: () => url,
    category: "ai",
    extraMeta: { surface: "ai-quota-radar" },
  });
};

const openQuotaListItem = (event, ev, list, index) => {
  if (!ev?.url) return;
  if (ev?.kind === "official-reset" && !event?.metaKey && !event?.ctrlKey && !event?.shiftKey && !event?.altKey) {
    event?.preventDefault?.();
    const officialRows = (Array.isArray(list) ? list : [ev])
      .filter((entry) => entry?.kind === "official-reset")
      .map((entry) =>
        buildOfficialPostViewModel({
          vendorId: entry.vendor || "ai",
          brandTitle: vendorLabels.value?.[entry.vendor] || entry.vendor || "AI",
          latestOfficial: entry,
        }),
      )
      .filter(Boolean);
    const clickedModel = buildOfficialPostViewModel({
      vendorId: ev.vendor || "ai",
      brandTitle: vendorLabels.value?.[ev.vendor] || ev.vendor || "AI",
      latestOfficial: ev,
    });
    if (clickedModel) {
      openOfficialProof(clickedModel, officialRows);
      return;
    }
  }
  openItemMockup({
    event,
    item: ev,
    items: list,
    activeIndex: index,
    getSourceName: (entry) => entry?.vendor || "ai",
    getSourceLabel: (entry) => entry?.sourceLabel || vendorLabels.value?.[entry?.vendor] || "AI",
    getFallbackUrl: (entry) => entry?.url || "",
    category: "ai",
    extraMeta: { surface: "ai-quota-radar-list" },
  });
};

const isDark = computed(() => store.siteTheme === "dark");
const locale = computed(() => getLocaleFromRoute(route));
const copy = computed(() => getRadarUiCopy(locale.value));

const focusedVendor = computed(() => {
  const slug = String(route.params?.vendorSlug || "").trim().toLowerCase();
  return VENDOR_ID_BY_SLUG[slug] || "";
});

const vendorRoutes = Object.freeze([
  { id: "antigravity", slug: "antigravity", name: "Antigravity" },
  { id: "openai", slug: "chatgpt", name: "ChatGPT" },
  { id: "claude", slug: "claude", name: "Claude" },
  { id: "grok", slug: "grok", name: "Grok" },
]);

const subscribeModalOpen = ref(String(route.query?.tab || "") === "integrations");
const validTabs = ["live", "tools", "history"];
const activeTab = ref(
  validTabs.includes(String(route.query?.tab || "")) ? String(route.query.tab) : "live",
);
watch(
  () => route.query?.tab,
  (val) => {
    const t = String(val || "");
    if (t === "integrations") {
      subscribeModalOpen.value = true;
      router.replace({ query: { ...route.query, tab: undefined } }).catch(() => {});
      return;
    }
    if (validTabs.includes(t) && t !== activeTab.value) activeTab.value = t;
  },
  { immediate: true },
);
function switchTab(next) {
  if (next === "integrations") {
    subscribeModalOpen.value = true;
    return;
  }
  if (!validTabs.includes(next)) return;
  activeTab.value = next;
  router.replace({ query: { ...route.query, tab: next === "live" ? undefined : next } }).catch(() => {});
}

const tabList = computed(() => [
  { id: "live", label: copy.value.tabs.live },
  { id: "tools", label: copy.value.tabs.tools },
  { id: "history", label: copy.value.tabs.history },
]);

const heroTitle = computed(() => {
  if (!focusedVendor.value) return copy.value.radarTitle;
  const slug = vendorRoutes.find((x) => x.id === focusedVendor.value)?.slug || "";
  const vMeta = AI_QUOTA_VENDOR_METADATA[slug]?.[locale.value] || AI_QUOTA_VENDOR_METADATA[slug]?.["zh-CN"];
  return vMeta?.title || copy.value.radarTitle;
});

const heroSubtitle = computed(() => {
  if (!focusedVendor.value) return copy.value.radarSubtitle;
  const brand = AI_QUOTA_MODEL_POOLS[focusedVendor.value]?.brandName || focusedVendor.value;
  return copy.value.vendorSubtitleTpl.replace("{vendor}", brand);
});

const originUrl = computed(() =>
  typeof window !== "undefined" ? window.location.origin : "https://hot.wuaishare.cn",
);

const loading = ref(false);
const errorMsg = ref("");
const payload = ref(null);
const showCachedSync = computed(() => payload.value?.snapshotStale || payload.value?.communityFeedState === "degraded");
const nowTick = ref(Date.now());
const selectedVendor = ref("all");
const selectedKind = ref("all");
const heatmapFilter = ref(focusedVendor.value || "all");
const activeTipKey = ref("");
const heroCarouselIdx = ref(0);
const carouselPaused = ref(false);
const proofModalOpen = ref(false);
const proofModalItems = ref([]);
const proofModalIndex = ref(0);
const autoTranslations = ref({});
const autoTranslating = ref(false);
let pendingTranslationJobs = 0;
const inFlightTranslationKeys = new Set();

function toggleTip(key) {
  activeTipKey.value = activeTipKey.value === key ? "" : key;
}

function closeTips() {
  if (activeTipKey.value) activeTipKey.value = "";
}

watch(focusedVendor, (v) => {
  heatmapFilter.value = v || "all";
  selectedVendor.value = v || "all";
});

const notifySupported = typeof window !== "undefined" && "Notification" in window;
const permission = ref(notifySupported ? Notification.permission : "denied");
const prefs = ref(loadQuotaNotifyPrefs());
const activeSubscribeVendorCount = computed(() => {
  if (!notifySupported || permission.value !== "granted" || !prefs.value?.enabled) return 0;
  return Object.values(prefs.value.vendors || {}).filter(Boolean).length;
});

function persistPrefs(next) {
  prefs.value = saveQuotaNotifyPrefs(normalizeQuotaNotifyPrefs(next));
}

function loadPersonalTimers() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_SLOTS) : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
const personalTimers = ref(loadPersonalTimers());
function persistPersonalTimers() {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_SLOTS, JSON.stringify(personalTimers.value));
  } catch {
    // ignore storage failure
  }
}

const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

const hqClockDisplay = computed(() => {
  try {
    return new Intl.DateTimeFormat(locale.value === "en" ? "en-US" : "zh-CN", {
      timeZone: HQ_TZ_IANA,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(nowTick.value));
  } catch {
    return "--:-- PT";
  }
});

const updatedLabel = computed(() => {
  const ts = Date.parse(String(payload.value?.generatedAt || ""));
  if (!Number.isFinite(ts)) return "";
  return new Intl.DateTimeFormat(locale.value === "en" ? "en-US" : "zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(ts));
});

const vendorLabels = Object.freeze({
  antigravity: "Antigravity",
  openai: "ChatGPT",
  claude: "Claude",
  grok: "Grok",
});

const vendorFilterOptions = computed(() => [
  { value: "all", label: copy.value.allVendors },
  { value: "antigravity", label: "Antigravity" },
  { value: "openai", label: "ChatGPT" },
  { value: "claude", label: "Claude" },
  { value: "grok", label: "Grok" },
]);

const isTodayTs = (iso) => {
  const ts = Date.parse(String(iso || ""));
  if (!Number.isFinite(ts)) return false;
  const a = new Date(ts);
  const b = new Date(nowTick.value);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

const formatShortDate = (iso) => {
  const ts = Date.parse(String(iso || ""));
  if (!Number.isFinite(ts)) return "";
  const d = new Date(ts);
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const isPreview = (item) => item?.statusKind === "preview" || item?.statusKind === "expected";
const isUpcomingPreview = (ev) => {
  const nextTs = Date.parse(String(ev?.nextExpectedResetAt || ""));
  if (Number.isFinite(nextTs) && nextTs > nowTick.value) return true;
  const expTs = Date.parse(String(ev?.expectedResetAt || ""));
  if (Number.isFinite(expTs) && expTs > nowTick.value) return true;
  return Boolean((ev?.hasResetPreview || ev?.kind === "community-preview") && isTodayTs(ev?.publishedAt));
};
const previewSuffixLabel = (ev) => {
  if (!ev) return "";
  if (!isPreview(ev) && ev.hasResetPreview) {
    return isUpcomingPreview(ev) ? copy.value.dualPreviewSuffix : copy.value.previewSuffixPast;
  }
  if (isPreview(ev) || ev.kind === "community-preview" || ev.hasResetPreview) {
    return isUpcomingPreview(ev) ? copy.value.previewSuffixUpcoming : copy.value.previewSuffixPast;
  }
  return "";
};
const communityLabel = (clue) => {
  const kind = clue.signalKind === "reset-preview" ? copy.value.kindLabels["community-preview"] : copy.value.communityCluePrefix;
  return [kind, clue.feedLabel].filter(Boolean).join(" · ");
};

const toClockParts = (targetIso, countUp = true) => {
  const ts = Date.parse(String(targetIso || ""));
  if (!Number.isFinite(ts)) return { days: "--", hours: "--", mins: "--", secs: "--" };
  const diff = countUp ? Math.max(0, nowTick.value - ts) : Math.max(0, ts - nowTick.value);
  const s = Math.floor(diff / 1000);
  return {
    days: String(Math.floor(s / 86400)),
    hours: pad2((s % 86400) / 3600),
    mins: pad2((s % 3600) / 60),
    secs: pad2(s % 60),
  };
};

const vendorCards = computed(() => {
  const order = { antigravity: 0, openai: 1, claude: 2, grok: 3 };
  const rawVendors = Array.isArray(payload.value?.vendors) ? payload.value.vendors : [];
  const promoList = getLocalizedPromoGuide(locale.value);
  const promoMap = Object.fromEntries(promoList.map((p) => [p.vendor, p]));
  const metaMap = {
    antigravity: { brandTitle: "Antigravity", slug: "antigravity", subLabel: "Gemini · Pro / Ultra / Plus" },
    openai: { brandTitle: "ChatGPT", slug: "chatgpt", subLabel: "Codex · Plus / Pro / Business" },
    claude: { brandTitle: "Claude", slug: "claude", subLabel: "Claude Code · Pro / Max / Team" },
    grok: { brandTitle: "Grok", slug: "grok", subLabel: "SuperGrok / Grok Bot / Cursor" },
  };
  return [...rawVendors]
    .sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9))
    .map((v) => {
      const m = metaMap[v.id] || { brandTitle: v.name || v.id, slug: v.id, subLabel: "" };
      const cadence = v.cadence || {};
      const activeGrant = cadence.activeBankedGrant || null;
      const activePromo = (cadence.activePromoCredits || [])[0] || null;
      const promoInfo = promoMap[v.id] || null;
      const preview = isPreview(v.latestOfficial);
      const previewAt = v.latestOfficial?.expectedResetAt;
      const previewTimestamp = Date.parse(previewAt);
      const previewTime = Number.isFinite(previewTimestamp) ? copy.value.resetPreviewTime.replace("{time}", formatShortDate(previewAt)) : "";
      const lastClockAt = cadence.lastResetAt || "";
      const officialPublishedTs = Date.parse(v.latestOfficial?.publishedAt || "");
      const lastClockTs = Date.parse(lastClockAt);
      const supersededByNewerClock = Boolean(
        Number.isFinite(officialPublishedTs) &&
          Number.isFinite(lastClockTs) &&
          lastClockTs - officialPublishedTs >= 4 * 3600_000,
      );
      const previewSuperseded = Boolean(
        preview &&
          (supersededByNewerClock ||
            (Number.isFinite(previewTimestamp) &&
              Number.isFinite(lastClockTs) &&
              lastClockTs >= previewTimestamp - 30 * 60_000)),
      );
      const activePreview = Boolean(preview && !previewSuperseded);
      const nextPreviewTs = Date.parse(v.latestOfficial?.nextExpectedResetAt || "");
      const hasUpcomingNextPreview = Boolean(
        !preview &&
          !supersededByNewerClock &&
          v.latestOfficial?.hasResetPreview &&
          Number.isFinite(nextPreviewTs) &&
          nextPreviewTs > nowTick.value,
      );
      const nextPreviewNote = hasUpcomingNextPreview
        ? `${formatShortDate(v.latestOfficial.publishedAt)} · ${copy.value.nextResetPreviewEod}`
        : "";
      const isPartialRollout = v.overallStatus === "partial-rollout";
      const isPartialOfficialPost = v.latestOfficial?.statusKind === "partial-rollout";
      const didResetToday = Boolean(
        (!preview && !isPartialOfficialPost && v.latestOfficial && isTodayTs(v.latestOfficial.publishedAt)) ||
          (v.overallStatus === "observed" && (isTodayTs(lastClockAt) || isTodayTs(v.latestSignalAt))),
      );
      const didBankedToday = Boolean(
        didResetToday && cadence.lastResetIncludesCard && cadence.lastResetType === "banked_reset",
      );
      const isRecentReset36h = Boolean(
        !didResetToday &&
          Number.isFinite(lastClockTs) &&
          nowTick.value - lastClockTs >= 0 &&
          nowTick.value - lastClockTs <= 36 * 3600_000,
      );
      const lastClockText = lastClockAt ? formatShortDate(lastClockAt) : "";
      const clockParts = toClockParts(lastClockAt, true);
      const clockSourceKey = lastClockAt ? v.cadence?.lastResetSource || "" : "";
      const clockIsStaged = Boolean(lastClockAt && v.cadence?.lastResetStaged);
      const clockSourceLabel = clockSourceKey
        ? copy.value.clockSourceLabels?.[clockSourceKey] || ""
        : "";
      const clockSourceTitle = clockIsStaged
        ? copy.value.clockStagedNote || clockSourceLabel
        : clockSourceLabel;
      const latestCommunity = (v.community?.recentClues || []).find(
        (c) => ["reset-confirmed", "post-reset-anomaly", "reset-preview"].includes(c.signalKind),
      ) || null;
      const grantCountdown = activeGrant
        ? copy.value.expiresInDays.replace("{days}", String(activeGrant.remainingDays))
        : "";
      const lastHistoricalOfficial =
        (v.archiveEvents || []).find(
          (e) =>
            e.kind !== "policy" &&
            e.kind !== "promo_credits" &&
            e.kind !== "community_reset" &&
            e.sourceType !== "community",
        ) || null;
      const officialPost = buildOfficialPostViewModel({
        vendorId: v.id,
        brandTitle: m.brandTitle,
        latestOfficial: v.latestOfficial,
        lastHistoricalOfficial,
        isPreview: activePreview,
        noteTime: v.latestOfficial ? nextPreviewNote || (activePreview ? previewTime : "") || "" : "",
      });
      const isUpcomingPreview = Boolean(
        activePreview && !didResetToday && (!Number.isFinite(previewTimestamp) || previewTimestamp > nowTick.value),
      );
      const isAwaitingPreview = Boolean(
        activePreview && !didResetToday && Number.isFinite(previewTimestamp) && previewTimestamp <= nowTick.value,
      );
      const tone = didResetToday
        ? "positive"
        : isPartialRollout
          ? "partial"
          : isUpcomingPreview
            ? "next-preview"
            : isAwaitingPreview || v.overallStatus === "anomaly-alert" || v.overallStatus === "incident-active"
              ? "warn"
              : isRecentReset36h
                ? "positive"
                : "muted";
      const statusTag = didResetToday
        ? (didBankedToday ? copy.value.statusTags.resetTodayCard : copy.value.statusTags.resetToday)
        : isPartialRollout
          ? (copy.value.statusTags["partial-rollout"] || copy.value.statusTags.quiet)
        : activePreview && Number.isFinite(previewTimestamp)
          ? (previewTimestamp > nowTick.value ? copy.value.resetPreviewUpcoming : copy.value.resetPreviewAwaiting)
        : activePreview ? copy.value.resetPreview
        : v.overallStatus === "incident-active" || v.overallStatus === "anomaly-alert"
          ? copy.value.statusTags[v.overallStatus]
          : isRecentReset36h
            ? (copy.value.nearResetWindow || copy.value.statusTags.quiet)
            : copy.value.statusTags.quiet;
      return {
        ...v,
        ...m,
        tone,
        isPartialRollout,
        didResetToday,
        isRecentReset36h,
        isUpcomingPreview,
        hasUpcomingNextPreview,
        nextPreviewNote,
        activeGrant,
        activePromo,
        promoInfo,
        grantCountdown,
        lastClockAt,
        lastClockText,
        clockParts,
        clockSourceKey,
        clockIsStaged,
        clockSourceLabel,
        clockSourceTitle,
        statusTag,
        previewTime,
        latestCommunity,
        lastHistoricalOfficial,
        officialPost,
      };
    });
});

const heroStatsTotals = computed(() => {
  let resets90d = 0;
  let activeOffers = 0;
  for (const c of vendorCards.value) {
    resets90d += Number(c.cadence?.resetsLast90d || 0);
    if (c.activeGrant) activeOffers += 1;
    if (c.promoInfo?.hasActivePromo) activeOffers += 1;
  }
  return { resets90d, activeOffers };
});

const heroCarouselPosts = computed(() =>
  vendorCards.value
    .map((c) => c.officialPost)
    .filter(Boolean)
    .sort((a, b) => (Date.parse(b.publishedAt || "") || 0) - (Date.parse(a.publishedAt || "") || 0)),
);

const activeHeroSignal = computed(() => {
  const list = heroCarouselPosts.value;
  if (!list.length) return null;
  return list[Math.abs(heroCarouselIdx.value) % list.length];
});

function stepHeroCarousel(delta = 1) {
  const len = heroCarouselPosts.value.length;
  if (len <= 1) return;
  heroCarouselIdx.value = (heroCarouselIdx.value + delta + len) % len;
}

function openOfficialProof(post, customList = null) {
  const list = Array.isArray(customList) && customList.length ? customList : heroCarouselPosts.value;
  const fallbackList = list.length ? list : post ? [post] : [];
  if (!fallbackList.length) return;
  const idx = post ? fallbackList.findIndex((item) => item.id === post.id) : 0;
  proofModalItems.value = fallbackList;
  proofModalIndex.value = idx >= 0 ? idx : 0;
  proofModalOpen.value = true;
}

function stepProofModal(delta = 1) {
  const len = proofModalItems.value.length;
  if (len <= 1) return;
  proofModalIndex.value = (proofModalIndex.value + delta + len) % len;
}

const visibleVendorCards = computed(() =>
  focusedVendor.value
    ? vendorCards.value.filter((c) => c.id === focusedVendor.value)
    : vendorCards.value,
);

const focusedCard = computed(() => (focusedVendor.value ? visibleVendorCards.value[0] || null : null));

const officialPostTextsToTranslate = computed(() => {
  const seen = new Set();
  for (const c of vendorCards.value) {
    const t = String(c?.officialPost?.originalFull || "").trim();
    if (t) seen.add(t);
  }
  for (const item of proofModalItems.value) {
    const t = String(item?.originalFull || "").trim();
    if (t) seen.add(t);
  }
  return Array.from(seen);
});

async function syncOfficialPostTranslations(texts = officialPostTextsToTranslate.value, targetLocale = locale.value) {
  if (typeof window === "undefined") return;
  const pending = (Array.isArray(texts) ? texts : []).filter((t) => {
    if (!t || !looksTranslatableSentence(t, targetLocale)) return false;
    if (Object.prototype.hasOwnProperty.call(autoTranslations.value, t)) return false;
    return !inFlightTranslationKeys.has(`${targetLocale}::${t}`);
  });
  if (!pending.length) return;
  pending.forEach((t) => inFlightTranslationKeys.add(`${targetLocale}::${t}`));
  pendingTranslationJobs += 1;
  autoTranslating.value = true;
  try {
    const mapped = await translateReadableTitles(pending, targetLocale, {
      priority: 1,
      allowClientFallback: true,
      allowRawFallback: true,
    });
    if (locale.value !== targetLocale) return;
    if (mapped && typeof mapped === "object") {
      const next = { ...autoTranslations.value };
      for (const [k, v] of Object.entries(mapped)) {
        const clean = String(v || "").trim();
        if (clean) next[k] = clean;
      }
      autoTranslations.value = next;
    }
  } catch {
    // Graceful fallback: curated Chinese brief remains visible when auto-translate is temporarily unreachable.
  } finally {
    pending.forEach((t) => inFlightTranslationKeys.delete(`${targetLocale}::${t}`));
    pendingTranslationJobs = Math.max(0, pendingTranslationJobs - 1);
    autoTranslating.value = pendingTranslationJobs > 0;
  }
}

watch(
  [officialPostTextsToTranslate, locale],
  ([texts, targetLocale]) => {
    syncOfficialPostTranslations(texts, targetLocale);
  },
  { immediate: true },
);

const recentVendorArchive = computed(() => {
  if (!focusedCard.value) return [];
  return (focusedCard.value.archiveEvents || []).slice(0, 8);
});

const formatLocalPeakHours = (hoursUtc = []) => {
  const offsetHours = -new Date(nowTick.value).getTimezoneOffset() / 60;
  return hoursUtc
    .map((item) => {
      const h = typeof item === "object" ? Number(item?.hour) : Number(item);
      if (!Number.isFinite(h)) return null;
      const localHour = ((h + offsetHours) % 24 + 24) % 24;
      return `${pad2(localHour)}:00`;
    })
    .filter(Boolean)
    .join(" / ");
};

const allMergedArchive = computed(() => {
  const rows = [];
  for (const v of vendorCards.value) {
    for (const ev of v.archiveEvents || []) rows.push({ ...ev, vendor: v.id });
  }
  return rows.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
});

const filteredLiveEvents = computed(() => {
  const list = Array.isArray(payload.value?.events) ? payload.value.events : [];
  return list.filter((ev) => {
    const scopeVendor = focusedVendor.value || (selectedVendor.value !== "all" ? selectedVendor.value : "");
    if (scopeVendor && ev.vendor !== scopeVendor) return false;
    if (selectedKind.value !== "all" && ev.kind !== selectedKind.value) return false;
    return true;
  });
});

const monthlyCharts = computed(() => {
  const cards = vendorCards.value;
  const monthsMap = new Map();
  let max = 1;
  for (const c of cards) {
    for (const b of c.cadence?.monthlyCounts || []) {
      if (!monthsMap.has(b.month)) {
        monthsMap.set(b.month, { month: b.month, label: b.label, antigravity: 0, openai: 0, claude: 0, grok: 0 });
      }
      const row = monthsMap.get(b.month);
      row[c.id] = Number(b.resets || 0);
      max = Math.max(max, row[c.id]);
    }
  }
  return { months: [...monthsMap.values()], max };
});

const PERSONAL_SLOT_DEFS = computed(() => [
  { key: "claude_5h", vendor: "claude", label: "Claude 5h" },
  { key: "claude_7d", vendor: "claude", label: "Claude Weekly" },
  { key: "codex_window", vendor: "openai", label: "ChatGPT / Codex" },
  { key: "antigravity_window", vendor: "antigravity", label: "Antigravity" },
  { key: "grok_window", vendor: "grok", label: "Grok / Grok Bot" },
]);

const personalSlots = computed(() =>
  PERSONAL_SLOT_DEFS.value.map((def) => {
    const rawIso = String(personalTimers.value?.[def.key] || "");
    const targetMs = Date.parse(rawIso);
    const valid = Number.isFinite(targetMs);
    const expired = valid && nowTick.value >= targetMs;
    let countdownText = "";
    if (valid) {
      if (expired) {
        countdownText = "00:00:00";
      } else {
        const s = Math.floor((targetMs - nowTick.value) / 1000);
        const d = Math.floor(s / 86400);
        countdownText = d > 0
          ? `${d}${copy.value.daysUnit} ${pad2((s % 86400) / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}`
          : `${pad2(s / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}`;
      }
    }
    return {
      ...def,
      value: valid ? toLocalInput(targetMs) : "",
      expired,
      countdownText,
    };
  }),
);

const toLocalInput = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

function updateSlotValue(key, val) {
  const ts = Date.parse(String(val || ""));
  if (Number.isFinite(ts)) {
    personalTimers.value = { ...personalTimers.value, [key]: new Date(ts).toISOString() };
  }
  persistPersonalTimers();
}
function setSlotNow(key) {
  personalTimers.value = { ...personalTimers.value, [key]: new Date().toISOString() };
  persistPersonalTimers();
}
function clearSlot(key) {
  const copyObj = { ...personalTimers.value };
  delete copyObj[key];
  personalTimers.value = copyObj;
  persistPersonalTimers();
}
function onPinWindowFromCalc({ slotKeyPrefix, startAtLocal }) {
  const targetSlot =
    slotKeyPrefix === "claude"
      ? "claude_5h"
      : slotKeyPrefix === "codex"
        ? "codex_window"
        : slotKeyPrefix === "ag"
          ? "antigravity_window"
          : "grok_window";
  const startMs = Date.parse(startAtLocal);
  if (!Number.isFinite(startMs)) return;
  personalTimers.value = {
    ...personalTimers.value,
    [targetSlot]: new Date(startMs + 5 * 3600_000).toISOString(),
  };
  persistPersonalTimers();
}

const formatKadenceFoot = (c) =>
  copy.value.kadenceFoot
    .replace("{total}", String(c?.totalResets ?? 0))
    .replace("{avg}", String(c?.avgGapDays ?? "-"))
    .replace("{m30}", String(c?.resetsLast30d ?? 0))
    .replace("{max}", String(c?.longestDroughtDays ?? "-"));

async function toggleNotificationEnabled() {
  if (!notifySupported) return;
  if (permission.value !== "granted") {
    const res = await Notification.requestPermission();
    permission.value = res;
    if (res !== "granted") return;
  }
  persistPrefs({ ...prefs.value, enabled: !prefs.value.enabled });
}
function setVendorNotify(vId, checked) {
  persistPrefs({ ...prefs.value, vendors: { ...prefs.value.vendors, [vId]: Boolean(checked) } });
}
async function sendTestBrowserNotification() {
  if (!notifySupported) return;
  if (permission.value !== "granted") {
    const res = await Notification.requestPermission();
    permission.value = res;
    if (res !== "granted") return;
  }
  dispatchBrowserQuotaNotification({
    vendor: focusedVendor.value || "antigravity",
    vendorName: "wuaihot AI Quota Radar",
    title: copy.value.browserNotifyTest,
    body: copy.value.radarSubtitle,
    url: window.location.href,
  });
}

const RADAR_SNAPSHOT_KEY_PREFIX = "wuaihot-ai-quota-radar-snapshot-v2:";
const RADAR_SNAPSHOT_TTL_MS = 10 * 60_000;
const RADAR_SNAPSHOT_MAX_BYTES = 512 * 1024;

let activeRadarAbort = null;

async function loadRadar(force = false, targetLocale = locale.value) {
  if (activeRadarAbort) {
    activeRadarAbort.abort();
    activeRadarAbort = null;
  }
  if (!force && !payload.value) {
    const cached = readSessionSnapshot(`${RADAR_SNAPSHOT_KEY_PREFIX}${targetLocale}`, {
      maxAgeMs: RADAR_SNAPSHOT_TTL_MS,
      maxBytes: RADAR_SNAPSHOT_MAX_BYTES,
      validate: (d) => Array.isArray(d?.vendors),
    });
    if (cached) payload.value = { ...cached, snapshotStale: true };
  }
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  activeRadarAbort = controller;
  loading.value = true;
  errorMsg.value = "";
  try {
    const qs = new URLSearchParams({ locale: targetLocale });
    if (force) qs.set("cache", "false");
    const response = await fetch(`/api/ai-quota-resets?${qs.toString()}`, {
      signal: controller ? controller.signal : undefined,
    });
    if (!response.ok) throw Error(`http_${response.status}`);
    const data = await response.json();
    if (controller && controller.signal.aborted) return;
    payload.value = data;
    writeSessionSnapshot(`${RADAR_SNAPSHOT_KEY_PREFIX}${targetLocale}`, data, {
      maxBytes: RADAR_SNAPSHOT_MAX_BYTES,
    });
    if (data.snapshotStale) return;
    const { notifications, nextLastSeenIds } = detectNewVendorQuotaNotifications(data, prefs.value);
    if (notifications.length > 0 && permission.value === "granted") {
      notifications.forEach((n) => dispatchBrowserQuotaNotification(n));
    }
    if (prefs.value.enabled) {
      persistPrefs({ ...prefs.value, lastSeenIds: nextLastSeenIds });
    }
  } catch (err) {
    if (err?.name === "AbortError") return;
    errorMsg.value = "Failed to sync quota telemetry";
  } finally {
    if (activeRadarAbort === controller) {
      activeRadarAbort = null;
      loading.value = false;
    }
  }
}

function handleGlobalDataRefresh(event) {
  loadRadar(event?.detail?.force !== false, locale.value);
}

watch(locale, (nextLocale, prevLocale) => {
  if (nextLocale && nextLocale !== prevLocale) {
    autoTranslations.value = {};
    loadRadar(false, nextLocale);
  }
});

let timerId = 0;
let pollId = 0;
let carouselTick = 0;

onMounted(() => {
  loadRadar(false);
  window.addEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.addEventListener("click", closeTips);
  timerId = window.setInterval(() => {
    nowTick.value = Date.now();
  }, 1000);
  pollId = window.setInterval(() => {
    if (!document.hidden) loadRadar(false);
  }, 180_000);
});
onActivated(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.addEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.removeEventListener("click", closeTips);
  window.addEventListener("click", closeTips);
});
onDeactivated(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.removeEventListener("click", closeTips);
});
onBeforeUnmount(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.removeEventListener("click", closeTips);
  if (timerId) window.clearInterval(timerId);
  if (pollId) window.clearInterval(pollId);
});
</script>

<style>
.quota-radar {
  --qr-bg: var(--n-body-color, #f6f7f9);
  --qr-card-bg: var(--n-card-color, #ffffff);
  --qr-border: color-mix(in srgb, var(--n-border-color, #e5e7eb) 88%, transparent);
  --qr-text: var(--n-text-color-1, #18181b);
  --qr-text-2: var(--n-text-color-2, #4b5563);
  --qr-text-3: var(--n-text-color-3, #6b7280);
  --qr-primary: var(--primary-color, #ea444d);
  --qr-primary-ink: #d93842;
  --qr-hero-bg:
    radial-gradient(640px 260px at 94% -18%, rgba(234, 68, 77, 0.14), rgba(234, 68, 77, 0) 68%),
    radial-gradient(460px 220px at 6% 112%, rgba(15, 23, 42, 0.045), rgba(15, 23, 42, 0) 70%),
    linear-gradient(128deg, #ffffff 0%, #fff8f9 56%, #fff1f3 100%);
  --qr-hero-text: #111827;
  --qr-hero-sub: #475569;
  --qr-hero-meta: #475569;
  --qr-hero-mark: #e11d48;
  --qr-hero-ring: rgba(225, 29, 72, 0.22);
  --qr-hero-axis: rgba(15, 23, 42, 0.12);
  --qr-hero-blip-neutral: #334155;
  --qr-hero-pill-bg: rgba(234, 68, 77, 0.11);
  --qr-hero-pill-border: rgba(225, 29, 72, 0.24);
  --qr-hero-pill-text: #be123c;
  --qr-hero-stale-bg: rgba(245, 158, 11, 0.14);
  --qr-hero-stale-border: rgba(217, 119, 6, 0.34);
  --qr-hero-stale-text: #b45309;
  --qr-hero-btn-bg: rgba(255, 255, 255, 0.88);
  --qr-hero-btn-border: rgba(15, 23, 42, 0.14);
  --qr-hero-btn-text: #1e293b;
  --qr-hero-btn-hover-bg: rgba(234, 68, 77, 0.1);
  --qr-hero-btn-hover-border: rgba(225, 29, 72, 0.42);
  --qr-hero-chip-bg: rgba(255, 255, 255, 0.86);
  --qr-hero-chip-border: rgba(15, 23, 42, 0.09);
  --qr-hero-chip-label: #475569;
  --qr-hero-chip-value: #0f172a;
  --qr-hero-signal-bg: rgba(255, 255, 255, 0.9);
  --qr-hero-signal-border: rgba(225, 29, 72, 0.18);
  --qr-hero-signal-hover-bg: #ffffff;
  --qr-hero-signal-hover-border: rgba(225, 29, 72, 0.38);
  --qr-hero-signal-badge: #be123c;
  --qr-hero-signal-title: #111827;
  --qr-hero-signal-cta: #be123c;
  --qr-hero-nav-btn-bg: rgba(255, 255, 255, 0.92);
  --qr-hero-nav-btn-border: rgba(15, 23, 42, 0.14);
  --qr-hero-nav-btn-text: #334155;
  --qr-hero-p1: rgba(225, 29, 72, 0.28);
  --qr-hero-p2: rgba(100, 116, 139, 0.22);
  --qr-hero-p3: rgba(234, 68, 77, 0.18);
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  color: var(--qr-text);
}

.quota-radar.is-dark,
html[data-dailyhot-theme="dark"] .quota-radar {
  --qr-bg: #101014;
  --qr-card-bg: #18181c;
  --qr-border: rgba(255, 255, 255, 0.12);
  --qr-text: rgba(255, 255, 255, 0.92);
  --qr-text-2: rgba(255, 255, 255, 0.74);
  --qr-text-3: rgba(255, 255, 255, 0.58);
  --qr-primary-ink: #ff787f;
  --qr-hero-bg:
    radial-gradient(620px 220px at 96% -20%, rgba(234, 68, 77, 0.3), rgba(234, 68, 77, 0) 68%),
    linear-gradient(128deg, #0f172a 0%, #171a26 56%, #28141e 100%);
  --qr-hero-text: #f8fafc;
  --qr-hero-sub: rgba(226, 232, 240, 0.86);
  --qr-hero-meta: rgba(203, 213, 225, 0.88);
  --qr-hero-mark: #ff6b73;
  --qr-hero-ring: rgba(255, 107, 115, 0.34);
  --qr-hero-axis: rgba(255, 255, 255, 0.14);
  --qr-hero-blip-neutral: #f4f4f5;
  --qr-hero-pill-bg: rgba(234, 68, 77, 0.24);
  --qr-hero-pill-border: rgba(255, 120, 127, 0.35);
  --qr-hero-pill-text: #ffc2c6;
  --qr-hero-stale-bg: rgba(245, 158, 11, 0.22);
  --qr-hero-stale-border: rgba(251, 191, 36, 0.4);
  --qr-hero-stale-text: #fde68a;
  --qr-hero-btn-bg: rgba(255, 255, 255, 0.08);
  --qr-hero-btn-border: rgba(255, 255, 255, 0.28);
  --qr-hero-btn-text: #f8fafc;
  --qr-hero-btn-hover-bg: rgba(234, 68, 77, 0.34);
  --qr-hero-btn-hover-border: rgba(255, 120, 127, 0.6);
  --qr-hero-chip-bg: rgba(255, 255, 255, 0.08);
  --qr-hero-chip-border: rgba(255, 255, 255, 0.14);
  --qr-hero-chip-label: rgba(203, 213, 225, 0.85);
  --qr-hero-chip-value: #ffffff;
  --qr-hero-signal-bg: rgba(255, 255, 255, 0.1);
  --qr-hero-signal-border: rgba(255, 255, 255, 0.16);
  --qr-hero-signal-hover-bg: rgba(255, 255, 255, 0.15);
  --qr-hero-signal-hover-border: rgba(255, 139, 146, 0.48);
  --qr-hero-signal-badge: #ffc2c6;
  --qr-hero-signal-title: #ffffff;
  --qr-hero-signal-cta: #ffd1d5;
  --qr-hero-nav-btn-bg: rgba(15, 23, 42, 0.35);
  --qr-hero-nav-btn-border: rgba(255, 255, 255, 0.24);
  --qr-hero-nav-btn-text: #ffffff;
  --qr-hero-p1: rgba(255, 255, 255, 0.56);
  --qr-hero-p2: rgba(255, 255, 255, 0.34);
  --qr-hero-p3: rgba(255, 139, 146, 0.48);
}
.quota-radar.is-dark .qr-status-pill.is-positive,
.quota-radar.is-dark .qr-kind-badge.is-full_reset,
.quota-radar.is-dark .qr-outlook-score.is-active {
  color: #34d399;
}
.quota-radar.is-dark .qr-log-kind,
.quota-radar.is-dark .qr-tooltip-today,
.quota-radar.is-dark .qr-tip-link {
  color: #ff787f;
}
.quota-radar.is-dark .qr-status-pill.is-warn,
.quota-radar.is-dark .qr-log-kind.is-community-anomaly,
.quota-radar.is-dark .qr-outlook-score.is-elevated,
.quota-radar.is-dark .qr-expiry-tag {
  color: #fbbf24;
}
.quota-radar.is-dark .qr-status-pill.is-banked,
.quota-radar.is-dark .qr-kind-badge.is-banked_reset {
  color: #bef264;
}
.quota-radar.is-dark .qr-status-pill.is-muted {
  color: #cbd5e1;
  background: rgba(148, 163, 184, 0.16);
}
.quota-radar.is-dark .qr-benefit-mini-plus { color: #fcd34d; }
.quota-radar.is-dark .qr-kind-badge.is-community_reset,
.quota-radar.is-dark .qr-outlook-score.is-warming {
  color: #7cacf8;
}
.quota-radar.is-dark .qr-kind-badge.is-policy { color: #f29b7f; }
.quota-radar.is-dark .qr-heatmap-cell.is-none {
  border-color: rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.055);
}
.quota-radar.is-dark .qr-tip-bubble { box-shadow: 0 14px 36px rgba(0, 0, 0, 0.56); }
.quota-radar.is-dark .qr-notify-btn { border-color: rgba(255, 120, 127, 0.45); color: #ff8b92; }
.quota-radar.is-dark .qr-notify-btn.is-active { background: rgba(234, 68, 77, 0.18); border-color: rgba(255, 120, 127, 0.48); color: #ff8b92; }

.quota-radar .qr-antigravity-ink {
  background-image: var(--ai-vendor-antigravity-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
.quota-radar .qr-grok-ink {
  background-image: var(--ai-vendor-grok-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

.quota-radar .qr-hero,
.quota-radar .qr-panel,
.quota-radar .qr-card {
  border-radius: 14px;
  border: 1px solid var(--qr-border);
  background: var(--qr-card-bg);
  padding: 15px 17px;
  min-width: 0;
}
.quota-radar .qr-hero {
  padding: 0;
  gap: 0;
  overflow: hidden;
}
.quota-radar .qr-card {
  padding: 12px 13px;
}

.quota-radar .qr-hero,
.quota-radar .qr-panel {
  display: flex;
  flex-direction: column;
}
.quota-radar .qr-panel {
  gap: 12px;
}

.quota-radar .qr-hero__top {
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(300px, 1fr);
  gap: 14px;
  align-items: center;
  padding: 13px 16px;
  position: relative;
  overflow: hidden;
  color: var(--qr-hero-text);
  background: var(--qr-hero-bg);
}

.quota-radar .qr-hero__particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.quota-radar .qr-particle-layer {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 50%;
  background: transparent;
  will-change: transform;
}
.quota-radar .qr-particle-layer::after {
  content: "";
  position: absolute;
  left: 0;
  top: 720px;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: transparent;
  box-shadow: inherit;
}
.quota-radar .qr-particle-layer--sm {
  width: 1.5px;
  height: 1.5px;
  color: var(--qr-hero-p1);
  box-shadow:
    38px 34px 0 0, 118px 192px 0 0, 196px 86px 0 0, 274px 264px 0 0,
    352px 48px 0 0, 428px 318px 0 0, 510px 148px 0 0, 588px 408px 0 0,
    668px 66px 0 0, 746px 244px 0 0, 824px 486px 0 0, 902px 118px 0 0,
    980px 352px 0 0, 1058px 72px 0 0, 1136px 564px 0 0, 1214px 212px 0 0,
    1292px 436px 0 0, 1368px 134px 0 0, 1442px 622px 0 0, 72px 496px 0 0,
    154px 612px 0 0, 238px 394px 0 0, 316px 536px 0 0, 394px 668px 0 0,
    476px 468px 0 0, 554px 594px 0 0, 632px 326px 0 0, 712px 646px 0 0,
    792px 392px 0 0, 868px 588px 0 0, 948px 282px 0 0, 1024px 512px 0 0,
    1104px 398px 0 0, 1182px 676px 0 0, 1260px 164px 0 0, 1336px 548px 0 0;
  animation: qrParticleDrift 36s linear infinite;
}
.quota-radar .qr-particle-layer--md {
  width: 2px;
  height: 2px;
  color: var(--qr-hero-p2);
  box-shadow:
    64px 124px 0 0, 168px 312px 0 0, 294px 176px 0 0, 412px 442px 0 0,
    538px 92px 0 0, 646px 524px 0 0, 774px 168px 0 0, 886px 396px 0 0,
    1012px 216px 0 0, 1126px 474px 0 0, 1244px 104px 0 0, 1358px 362px 0 0,
    112px 582px 0 0, 248px 642px 0 0, 366px 268px 0 0, 492px 618px 0 0,
    604px 238px 0 0, 728px 468px 0 0, 844px 658px 0 0, 964px 548px 0 0,
    1078px 688px 0 0, 1196px 318px 0 0, 1308px 614px 0 0, 1418px 274px 0 0;
  animation: qrParticleDrift 56s linear infinite;
}
.quota-radar .qr-particle-layer--lg {
  width: 3px;
  height: 3px;
  color: var(--qr-hero-p3);
  box-shadow:
    96px 76px 0 0, 262px 468px 0 0, 444px 214px 0 0, 618px 576px 0 0,
    788px 98px 0 0, 954px 432px 0 0, 1142px 172px 0 0, 1296px 512px 0 0,
    182px 634px 0 0, 524px 374px 0 0, 858px 618px 0 0, 1384px 82px 0 0;
  animation: qrParticleDrift 82s linear infinite;
}
@keyframes qrParticleDrift {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(0, -720px, 0); }
}

.quota-radar .qr-hero__identity,
.quota-radar .qr-hero__aside {
  position: relative;
  z-index: 1;
}

.quota-radar .qr-hero__identity {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.quota-radar .qr-radar-mark {
  flex: 0 0 52px;
  color: var(--qr-hero-mark);
}

.quota-radar .qr-ring { fill: none; stroke: var(--qr-hero-ring); stroke-width: 1; }
.quota-radar .qr-axis { stroke: var(--qr-hero-axis); stroke-width: 1; }
.quota-radar .qr-beam-line { stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
.quota-radar .qr-radar-beam { transform-origin: 32px 32px; animation: qrSweep 4.6s linear infinite; }
.quota-radar .qr-blip { animation: qrBlipPulse 2.4s ease-in-out infinite; }
.quota-radar .qr-blip--neutral { fill: var(--qr-hero-blip-neutral); }
.quota-radar .qr-blip--d1 { animation-delay: 0.7s; }
.quota-radar .qr-blip--d2 { animation-delay: 1.4s; }
@keyframes qrSweep { to { transform: rotate(360deg); } }
@keyframes qrBlipPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }

.quota-radar .qr-hero__copy { min-width: 0; }
.quota-radar .qr-hero__copy h1 { margin: 0 0 3px; font-size: 18.5px; font-weight: 800; color: var(--qr-hero-text); letter-spacing: -0.01em; }
.quota-radar .qr-subtitle { margin: 0 0 6px; font-size: 12px; color: var(--qr-hero-sub); line-height: 1.42; }
.quota-radar .qr-hero__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; font-size: 11px; color: var(--qr-hero-meta); }

.quota-radar .qr-sync-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--qr-hero-pill-bg);
  border: 1px solid var(--qr-hero-pill-border);
  color: var(--qr-hero-pill-text);
  font-weight: 700;
}
.quota-radar .qr-sync-pill.is-stale { background: var(--qr-hero-stale-bg); border-color: var(--qr-hero-stale-border); color: var(--qr-hero-stale-text); }
.quota-radar .qr-mini-btn.is-hero-refresh {
  border-color: var(--qr-hero-btn-border);
  color: var(--qr-hero-btn-text);
  background: var(--qr-hero-btn-bg);
  padding: 2px 9px;
}
.quota-radar .qr-mini-btn.is-hero-refresh:hover:not(:disabled) {
  background: var(--qr-hero-btn-hover-bg);
  border-color: var(--qr-hero-btn-hover-border);
}

.quota-radar .qr-hero__aside {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.quota-radar .qr-hero__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.quota-radar .qr-hero__stat-chip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--qr-hero-chip-bg);
  border: 1px solid var(--qr-hero-chip-border);
}
.quota-radar .qr-hero__stat-chip small { font-size: 11px; color: var(--qr-hero-chip-label); white-space: nowrap; }
.quota-radar .qr-hero__stat-chip strong { font-size: 20px; line-height: 1.15; font-weight: 800; color: var(--qr-hero-chip-value); font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  .quota-radar .qr-particle-layer,
  .quota-radar .qr-radar-beam,
  .quota-radar .qr-blip {
    animation: none;
  }
}

.quota-radar .qr-hero__nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 15px;
  border-top: 1px solid var(--qr-border);
  background: var(--qr-card-bg);
}

.quota-radar .qr-route-pills,
.quota-radar .qr-hero__actions,
.quota-radar .qr-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.quota-radar .qr-hero__actions {
  gap: 8px;
}

.quota-radar .qr-tabs {
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: rgba(15, 23, 42, 0.04);
  gap: 3px;
}
.quota-radar.is-dark .qr-tabs {
  background: rgba(255, 255, 255, 0.055);
}

.quota-radar .qr-route-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  text-decoration: none;
  font-size: 12px;
  font-weight: 650;
  color: var(--qr-text-2);
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}
.quota-radar .qr-route-pill:not(.is-active):hover {
  color: var(--qr-text);
  background: rgba(128, 128, 128, 0.06);
}
.quota-radar .qr-route-pill.is-active {
  border-color: rgba(234, 68, 77, 0.34);
  background: rgba(234, 68, 77, 0.1);
  color: var(--qr-primary-ink);
}
.quota-radar.is-dark .qr-route-pill.is-active {
  border-color: rgba(255, 120, 127, 0.42);
  background: rgba(234, 68, 77, 0.18);
  color: #ff8b92;
}
.quota-radar .qr-route-pill.is-vendor-antigravity.is-active {
  border-color: rgba(66, 133, 244, 0.44);
  background: linear-gradient(90deg, rgba(66, 133, 244, 0.13), rgba(234, 67, 53, 0.07), rgba(52, 168, 83, 0.13));
  color: #1a73e8;
}
.quota-radar.is-dark .qr-route-pill.is-vendor-antigravity.is-active {
  border-color: rgba(138, 180, 248, 0.44);
  background: linear-gradient(90deg, rgba(66, 133, 244, 0.22), rgba(234, 67, 53, 0.12), rgba(52, 168, 83, 0.2));
  color: #8ab4f8;
}
.quota-radar .qr-route-pill.is-vendor-openai.is-active {
  border-color: rgba(16, 163, 127, 0.44);
  background: rgba(16, 163, 127, 0.11);
  color: var(--ai-vendor-openai-ink, #0d8a6b);
}
.quota-radar.is-dark .qr-route-pill.is-vendor-openai.is-active {
  border-color: rgba(52, 211, 153, 0.42);
  background: rgba(16, 163, 127, 0.18);
  color: #34d399;
}
.quota-radar .qr-route-pill.is-vendor-claude.is-active {
  border-color: rgba(217, 119, 87, 0.44);
  background: rgba(217, 119, 87, 0.11);
  color: var(--ai-vendor-claude-ink, #c25e3e);
}
.quota-radar.is-dark .qr-route-pill.is-vendor-claude.is-active {
  border-color: rgba(242, 155, 127, 0.44);
  background: rgba(217, 119, 87, 0.18);
  color: #f29b7f;
}
.quota-radar .qr-route-pill.is-vendor-grok.is-active {
  border-color: rgba(24, 24, 27, 0.3);
  background: rgba(24, 24, 27, 0.08);
  color: #18181b;
}
.quota-radar.is-dark .qr-route-pill.is-vendor-grok.is-active {
  border-color: rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.12);
  color: #f4f4f5;
}

.quota-radar .qr-tab-btn {
  padding: 5px 13px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: var(--qr-text-2);
  font-size: 12.5px;
  font-weight: 650;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.quota-radar .qr-tab-btn:hover:not(.is-active) {
  color: var(--qr-text);
}
.quota-radar .qr-tab-btn.is-active {
  background: var(--qr-card-bg);
  color: var(--qr-text);
  font-weight: 750;
}
.quota-radar.is-dark .qr-tab-btn.is-active {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  box-shadow: none;
}

.quota-radar .qr-subscribe-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: linear-gradient(135deg, #ea444d 0%, #d93842 100%);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 750;
  line-height: 1.25;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.quota-radar .qr-subscribe-cta:hover {
  transform: translateY(-1px);
  box-shadow: 0 5px 14px rgba(234, 68, 77, 0.36);
}
.quota-radar .qr-subscribe-cta.is-subscribed {
  border-color: rgba(234, 68, 77, 0.34);
  background: rgba(234, 68, 77, 0.1);
  color: var(--qr-primary-ink);
  font-weight: 700;
}
.quota-radar .qr-subscribe-cta.is-subscribed:hover {
  background: rgba(234, 68, 77, 0.15);
  border-color: rgba(234, 68, 77, 0.48);
  box-shadow:
    0 4px 14px rgba(234, 68, 77, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.78);
}
.quota-radar.is-dark .qr-subscribe-cta.is-subscribed {
  border-color: rgba(255, 120, 127, 0.42);
  background: rgba(234, 68, 77, 0.18);
  color: #ff8b92;
}
.quota-radar.is-dark .qr-subscribe-cta.is-subscribed:hover {
  background: rgba(234, 68, 77, 0.26);
  border-color: rgba(255, 120, 127, 0.56);
  box-shadow:
    0 4px 16px rgba(234, 68, 77, 0.3),
    inset 0 1px 0 rgba(255, 180, 184, 0.16);
}
.quota-radar .qr-subscribe-cta:focus-visible {
  outline: 2px solid var(--qr-primary);
  outline-offset: 2px;
}
.quota-radar .qr-subscribe-cta__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 10.5px;
  font-weight: 700;
}
.quota-radar .qr-subscribe-cta.is-subscribed .qr-subscribe-cta__badge {
  background: rgba(234, 68, 77, 0.12);
  color: var(--qr-primary-ink);
}
.quota-radar.is-dark .qr-subscribe-cta.is-subscribed .qr-subscribe-cta__badge {
  background: rgba(255, 255, 255, 0.1);
  color: #ffc2c6;
}
.quota-radar .qr-subscribe-cta__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #34d399;
}

.quota-radar .qr-cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  align-items: stretch;
}

.quota-radar .qr-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  position: relative;
  padding-top: 16px;
}

.quota-radar .qr-card__surface {
  position: absolute;
  inset: 0;
  border-radius: 13px;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.quota-radar .qr-card > :not(.qr-card__surface) {
  position: relative;
}
.quota-radar .qr-card__benefit-bar {
  z-index: 20;
}
.quota-radar .qr-card:has(.qr-tip-trigger.is-open),
.quota-radar .qr-card:has(.qr-tip-trigger:hover),
.quota-radar .qr-card:has(.qr-tip-trigger:focus-within) {
  z-index: 30;
}
.quota-radar .qr-card:has(.qr-xcard-wrap:hover),
.quota-radar .qr-card:has(.qr-xcard-wrap:focus-within) {
  z-index: 35;
}
.quota-radar .qr-card__verdict-box:has(.qr-xcard-wrap:hover),
.quota-radar .qr-card__verdict-box:has(.qr-xcard-wrap:focus-within) {
  z-index: 25;
}

.quota-radar .qr-card__hairline {
  position: absolute;
  top: 0;
  left: 14px;
  right: 14px;
  height: 3px;
  border-radius: 0 0 3px 3px;
  background: transparent;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease;
}
.quota-radar .qr-card.is-reset-today {
  border-width: 1.5px;
  box-shadow: none;
}
.quota-radar .qr-card--antigravity.is-reset-today { border-color: rgba(66, 133, 244, 0.76); }
.quota-radar .qr-card--openai.is-reset-today { border-color: rgba(16, 163, 127, 0.76); }
.quota-radar .qr-card--claude.is-reset-today { border-color: rgba(217, 119, 87, 0.78); }
.quota-radar .qr-card--grok.is-reset-today { border-color: rgba(24, 24, 27, 0.68); }
.quota-radar.is-dark .qr-card--antigravity.is-reset-today { border-color: rgba(138, 180, 248, 0.7); }
.quota-radar.is-dark .qr-card--openai.is-reset-today { border-color: rgba(52, 211, 153, 0.7); }
.quota-radar.is-dark .qr-card--claude.is-reset-today { border-color: rgba(242, 155, 127, 0.72); }
.quota-radar.is-dark .qr-card--grok.is-reset-today { border-color: rgba(244, 244, 245, 0.58); }

.quota-radar .qr-card.is-reset-today .qr-card__hairline { opacity: 1; height: 4px; }
.quota-radar .qr-card--antigravity.is-reset-today .qr-card__hairline { background: var(--ai-vendor-antigravity-gradient); }
.quota-radar .qr-card--openai.is-reset-today .qr-card__hairline { background: linear-gradient(90deg, #10a37f 0%, #34d399 100%); }
.quota-radar .qr-card--claude.is-reset-today .qr-card__hairline { background: #d97757; }
.quota-radar .qr-card--grok.is-reset-today .qr-card__hairline { background: var(--ai-vendor-grok-gradient); }

.quota-radar .qr-card--antigravity .qr-card__surface {
  background: linear-gradient(180deg, rgba(66, 133, 244, 0.04) 0%, transparent 32%);
}
.quota-radar .qr-card--openai .qr-card__surface {
  background: linear-gradient(180deg, rgba(16, 163, 127, 0.04) 0%, transparent 32%);
}
.quota-radar .qr-card--claude .qr-card__surface {
  background: linear-gradient(180deg, rgba(217, 119, 87, 0.045) 0%, transparent 32%);
}
.quota-radar .qr-card--grok .qr-card__surface {
  background: linear-gradient(180deg, rgba(24, 24, 27, 0.035) 0%, transparent 32%);
}
.quota-radar.is-dark .qr-card--antigravity .qr-card__surface,
.quota-radar.is-dark .qr-card--openai .qr-card__surface,
.quota-radar.is-dark .qr-card--claude .qr-card__surface,
.quota-radar.is-dark .qr-card--grok .qr-card__surface {
  background: transparent;
}
.quota-radar .qr-card--antigravity.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(66, 133, 244, 0.085) 0%, transparent 46%);
}
.quota-radar .qr-card--openai.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(16, 163, 127, 0.09) 0%, transparent 46%);
}
.quota-radar .qr-card--claude.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(217, 119, 87, 0.095) 0%, transparent 46%);
}
.quota-radar .qr-card--grok.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(24, 24, 27, 0.065) 0%, transparent 46%);
}
.quota-radar.is-dark .qr-card--antigravity.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(66, 133, 244, 0.13) 0%, transparent 46%);
}
.quota-radar.is-dark .qr-card--openai.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(16, 163, 127, 0.14) 0%, transparent 46%);
}
.quota-radar.is-dark .qr-card--claude.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(217, 119, 87, 0.14) 0%, transparent 46%);
}
.quota-radar.is-dark .qr-card--grok.is-reset-today .qr-card__surface {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.085) 0%, transparent 46%);
}

.quota-radar .qr-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.quota-radar .qr-brand-id { display: flex; align-items: center; gap: 9px; min-width: 0; }
.quota-radar .qr-brand-link { text-decoration: none; color: inherit; }
.quota-radar .qr-brand-link:hover h2 { text-decoration: underline; text-underline-offset: 2px; }
.quota-radar .qr-brand-id.is-lg { gap: 12px; }
.quota-radar .qr-brand-meta { min-width: 0; }
.quota-radar .qr-brand-mark {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 8px;
  border: 1px solid var(--qr-border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  position: relative;
}
.quota-radar .qr-brand-mark.is-lg {
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  border-radius: 12px;
}
.quota-radar .qr-brand-mark.is-reset-today::after {
  content: "";
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 2px dashed var(--qr-brand-ring, var(--ai-vendor-openai-ink, #10a37f));
  animation: qrSweep 7.2s linear infinite;
  pointer-events: none;
}
.quota-radar .qr-brand-mark.is-vendor-antigravity.is-reset-today::after {
  border-top-color: #4285f4;
  border-right-color: #ea4335;
  border-bottom-color: #fbbc05;
  border-left-color: #34a853;
}
.quota-radar .qr-brand-mark.is-vendor-openai { --qr-brand-ring: var(--ai-vendor-openai-ink, #10a37f); }
.quota-radar .qr-brand-mark.is-vendor-claude { --qr-brand-ring: var(--ai-vendor-claude-ink, #d97757); }
.quota-radar .qr-brand-mark.is-vendor-grok { --qr-brand-ring: var(--ai-vendor-grok-ink, #18181b); }
.quota-radar .qr-card--antigravity .qr-brand-mark {
  background: #ffffff;
  border-color: rgba(66, 133, 244, 0.24);
  color: #4285f4;
}
.quota-radar .qr-card--openai .qr-brand-mark {
  background: rgba(16, 163, 127, 0.12);
  border-color: rgba(16, 163, 127, 0.28);
  color: var(--ai-vendor-openai, #10a37f);
}
.quota-radar .qr-card--claude .qr-brand-mark {
  background: rgba(217, 119, 87, 0.12);
  border-color: rgba(217, 119, 87, 0.28);
  color: var(--ai-vendor-claude, #d97757);
}
.quota-radar .qr-card--grok .qr-brand-mark {
  background: linear-gradient(135deg, rgba(24, 24, 27, 0.08), rgba(113, 113, 122, 0.04));
  border-color: rgba(24, 24, 27, 0.18);
  color: #18181b;
}
.quota-radar.is-dark .qr-card--grok .qr-brand-mark {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(161, 161, 170, 0.06));
  border-color: rgba(255, 255, 255, 0.22);
  color: #f4f4f5;
}
.quota-radar .qr-brand-id h2 { margin: 0; font-size: 14.5px; font-weight: 800; line-height: 1.25; }
.quota-radar .qr-brand-id.is-lg h2 { font-size: 20px; }
.quota-radar .qr-brand-sub {
  margin: 1px 0 0;
  font-size: 11px;
  color: var(--qr-text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.quota-radar .qr-head-right { display: inline-flex; align-items: center; gap: 4px; flex: none; flex-wrap: wrap; justify-content: flex-end; }

.quota-radar .qr-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.quota-radar .qr-status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.quota-radar .qr-status-pill.is-positive {
  background: rgba(16, 163, 127, 0.14);
  border: 1px solid rgba(16, 163, 127, 0.34);
  color: #0e8a6b;
}
.quota-radar.is-dark .qr-status-pill.is-positive {
  background: rgba(16, 163, 127, 0.22);
  border-color: rgba(52, 211, 153, 0.42);
  color: #34d399;
}
.quota-radar .qr-status-pill.is-banked { background: rgba(101, 163, 13, 0.14); color: #4d7c0f; }
.quota-radar .qr-status-pill.is-partial { background: rgba(59, 130, 246, 0.14); border: 1px solid rgba(59, 130, 246, 0.3); color: #1d4ed8; }
.quota-radar.is-dark .qr-status-pill.is-partial { background: rgba(59, 130, 246, 0.22); border-color: rgba(96, 165, 250, 0.4); color: #93c5fd; }
.quota-radar .qr-status-pill.is-warn { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.quota-radar .qr-status-pill.is-muted { background: rgba(100, 116, 139, 0.12); color: #64748b; }
.quota-radar .qr-status-pill.is-next-preview { background: rgba(234, 68, 77, 0.12); color: var(--qr-primary-ink, #d93842); }
.quota-radar.is-dark .qr-status-pill.is-next-preview { background: rgba(234, 68, 77, 0.22); color: #ff8b92; }

.quota-radar .qr-card__benefit-bar { min-height: 26px; display: flex; align-items: center; }
.quota-radar .qr-tip-trigger { position: relative; display: inline-flex; align-items: center; outline: none; }
.quota-radar .qr-tip-trigger.is-full { width: 100%; }
.quota-radar .qr-clock-card-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(16, 163, 127, 0.1);
  color: var(--ai-vendor-openai-ink, #0d8a6b);
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}
.quota-radar .qr-benefit-pill {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 8px;
  border: 1px dashed var(--qr-border);
  background: rgba(128, 128, 128, 0.04);
  font-size: 11px;
  font-weight: 650;
  color: var(--qr-text-2);
  cursor: pointer;
  min-width: 0;
}
.quota-radar .qr-benefit-pill.is-card {
  background: rgba(101, 163, 13, 0.1);
  border-color: rgba(101, 163, 13, 0.34);
  color: #4d7c0f;
}
.quota-radar .qr-benefit-pill.is-promo {
  background: rgba(217, 119, 6, 0.1);
  border-color: rgba(217, 119, 6, 0.34);
  color: #b45309;
}
.quota-radar.is-dark .qr-benefit-pill.is-card { color: #bef264; }
.quota-radar.is-dark .qr-benefit-pill.is-promo { color: #fcd34d; }
.quota-radar .qr-benefit-pill__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.quota-radar .qr-benefit-mini-plus {
  flex: none;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.16);
  color: #b45309;
  font-size: 10px;
}
.quota-radar .qr-benefit-pill__more { flex: none; opacity: 0.72; font-size: 11px; }

.quota-radar .qr-tip-bubble {
  display: none;
  position: absolute;
  left: 0;
  top: calc(100% + 6px);
  z-index: 60;
  width: max-content;
  min-width: 220px;
  max-width: min(290px, calc(100vw - 32px));
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid rgba(128, 128, 128, 0.28);
  background: var(--qr-card-bg);
  color: var(--qr-text);
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
  font-size: 11.5px;
  line-height: 1.48;
  flex-direction: column;
  gap: 4px;
  text-align: left;
}
.quota-radar .qr-tip-trigger.is-right .qr-tip-bubble {
  left: auto;
  right: 0;
}
.quota-radar .qr-tip-trigger:hover .qr-tip-bubble,
.quota-radar .qr-tip-trigger:focus-within .qr-tip-bubble,
.quota-radar .qr-tip-trigger.is-open .qr-tip-bubble {
  display: flex;
}
.quota-radar .qr-tip-bubble p { margin: 0; color: var(--qr-text-2); }
.quota-radar .qr-tip-bubble p.is-muted { font-size: 10.5px; color: var(--qr-text-3); }
.quota-radar .qr-tip-divider { border-top: 1px dashed var(--qr-border); margin: 2px 0; }
.quota-radar .qr-tip-link { color: var(--qr-primary); font-weight: 700; text-decoration: none; }
.quota-radar .qr-tip-link:hover { text-decoration: underline; }

.quota-radar .qr-countdown { display: flex; flex-direction: column; gap: 3px; }
.quota-radar .qr-countdown__head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 15px; }
.quota-radar .qr-countdown__label { font-size: 10.5px; color: var(--qr-text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.quota-radar .qr-countdown__meta { display: inline-flex; align-items: center; gap: 5px; flex: none; min-width: 0; }
.quota-radar .qr-clock-source {
  flex: none;
  font-size: 9.5px;
  line-height: 1;
  font-weight: 500;
  padding: 2px 5px;
  border-radius: 4px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.06);
  color: var(--qr-text-3);
  white-space: nowrap;
}
.quota-radar .qr-clock-source.is-probe {
  border-color: rgba(16, 185, 129, 0.28);
  background: rgba(16, 185, 129, 0.08);
  color: #059669;
}
.quota-radar .qr-clock-source.is-official {
  border-color: rgba(59, 130, 246, 0.28);
  background: rgba(59, 130, 246, 0.08);
  color: #2563eb;
}
.quota-radar .qr-clock-source.is-staged { cursor: help; }
.quota-radar .qr-countdown__stamp { flex: none; font-size: 10.5px; color: var(--qr-text-3); font-variant-numeric: tabular-nums; }
.quota-radar .qr-countdown__boxes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-radius: 9px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.035);
  overflow: hidden;
}
.quota-radar .qr-cd-box {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  padding: 4px 2px;
  border-right: 1px dashed var(--qr-border);
  text-align: center;
}
.quota-radar .qr-cd-box:last-child { border-right: 0; }
.quota-radar .qr-cd-box strong { font-size: 14px; font-weight: 800; color: var(--qr-text); font-variant-numeric: tabular-nums; line-height: 1.25; }
.quota-radar .qr-cd-box span { font-size: 10px; color: var(--qr-text-3); }
.quota-radar.is-dark .qr-countdown__boxes { background: rgba(255, 255, 255, 0.035); }
.quota-radar .qr-card--antigravity.is-reset-today .qr-countdown__boxes {
  border-color: rgba(66, 133, 244, 0.34);
  background: rgba(66, 133, 244, 0.055);
}
.quota-radar .qr-card--openai.is-reset-today .qr-countdown__boxes {
  border-color: rgba(16, 163, 127, 0.36);
  background: rgba(16, 163, 127, 0.06);
}
.quota-radar .qr-card--claude.is-reset-today .qr-countdown__boxes {
  border-color: rgba(217, 119, 87, 0.36);
  background: rgba(217, 119, 87, 0.06);
}
.quota-radar .qr-card--grok.is-reset-today .qr-countdown__boxes {
  border-color: rgba(24, 24, 27, 0.28);
  background: rgba(24, 24, 27, 0.045);
}
.quota-radar.is-dark .qr-card--antigravity.is-reset-today .qr-countdown__boxes {
  border-color: rgba(138, 180, 248, 0.36);
  background: rgba(66, 133, 244, 0.11);
}
.quota-radar.is-dark .qr-card--openai.is-reset-today .qr-countdown__boxes {
  border-color: rgba(52, 211, 153, 0.36);
  background: rgba(16, 163, 127, 0.11);
}
.quota-radar.is-dark .qr-card--claude.is-reset-today .qr-countdown__boxes {
  border-color: rgba(242, 155, 127, 0.36);
  background: rgba(217, 119, 87, 0.11);
}
.quota-radar.is-dark .qr-card--grok.is-reset-today .qr-countdown__boxes {
  border-color: rgba(244, 244, 245, 0.28);
  background: rgba(255, 255, 255, 0.07);
}
.quota-radar .qr-card--antigravity.is-reset-today .qr-cd-box strong { color: #1a73e8; }
.quota-radar .qr-card--openai.is-reset-today .qr-cd-box strong { color: var(--ai-vendor-openai-ink, #0d8a6b); }
.quota-radar .qr-card--claude.is-reset-today .qr-cd-box strong { color: var(--ai-vendor-claude-ink, #c25e3e); }
.quota-radar.is-dark .qr-card--antigravity.is-reset-today .qr-cd-box strong { color: #8ab4f8; }
.quota-radar.is-dark .qr-card--openai.is-reset-today .qr-cd-box strong { color: #34d399; }
.quota-radar.is-dark .qr-card--claude.is-reset-today .qr-cd-box strong { color: #f29b7f; }

.quota-radar .qr-card__verdict-box {
  padding: 0;
  border: 0;
  background: transparent;
}
.quota-radar .qr-verdict-empty { display: flex; flex-direction: column; gap: 4px; padding: 9px 10px; border-radius: 10px; border: 1px solid var(--qr-border); }
.quota-radar .qr-verdict-empty small { font-size: 10.5px; color: var(--qr-text-3); line-height: 1.3; }
.quota-radar .qr-proof-title {
  font-size: 12.5px;
  font-weight: 650;
  color: var(--qr-text);
  text-decoration: none;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.8em;
}
.quota-radar .qr-proof-title.is-reset-title.is-vendor-antigravity { background-image: var(--ai-vendor-antigravity-text-gradient); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
.quota-radar .qr-proof-title.is-reset-title.is-vendor-openai { color: var(--ai-vendor-openai-ink); }
.quota-radar .qr-proof-title.is-reset-title.is-vendor-claude { color: var(--ai-vendor-claude-ink); }
.quota-radar .qr-proof-title.is-reset-title.is-vendor-grok { background-image: var(--ai-vendor-grok-text-gradient); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
.quota-radar .qr-proof-meta { display: flex; justify-content: space-between; gap: 6px; font-size: 10.5px; color: var(--qr-text-3); margin-top: 4px; }

.quota-radar .qr-card__signals { display: flex; flex-wrap: nowrap; gap: 5px; min-width: 0; }
.quota-radar .qr-sig-chip-wrap { display: inline-flex; flex: 1 1 0; min-width: 0; }
.quota-radar .qr-sig-chip {
  flex: 1 1 0;
  min-width: 0;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  font-size: 10.5px;
  text-decoration: none;
  color: var(--qr-text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.quota-radar .qr-sig-chip.is-muted { color: var(--qr-text-3); }

.quota-radar .qr-card__foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px dashed var(--qr-border);
  font-size: 10.5px;
  color: var(--qr-text-3);
}
.quota-radar .qr-card__foot-actions { display: flex; gap: 5px; flex-wrap: wrap; }

.quota-radar .qr-mini-btn,
.quota-radar .qr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.quota-radar .qr-btn--primary { background: var(--qr-primary); border-color: var(--qr-primary); color: #fff; }
.quota-radar .qr-mini-btn.is-primary { border-color: var(--qr-primary); color: var(--qr-primary); font-weight: 700; }
.quota-radar .qr-mini-btn.is-primary.is-vendor-antigravity { border-color: var(--ai-vendor-antigravity-ink); color: var(--ai-vendor-antigravity-ink); }
.quota-radar .qr-mini-btn.is-primary.is-vendor-openai { border-color: var(--ai-vendor-openai-ink); color: var(--ai-vendor-openai-ink); }
.quota-radar .qr-mini-btn.is-primary.is-vendor-claude { border-color: var(--ai-vendor-claude-ink); color: var(--ai-vendor-claude-ink); }
.quota-radar .qr-mini-btn.is-primary.is-vendor-grok { border-color: var(--ai-vendor-grok); color: var(--ai-vendor-grok-ink); }

.quota-radar .qr-panel__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.quota-radar .qr-panel__head h2 { margin: 0; font-size: 15px; font-weight: 750; }
.quota-radar .qr-panel__sub { margin: 3px 0 0; font-size: 12px; color: var(--qr-text-3); }
.quota-radar .qr-log__filters,
.quota-radar .qr-filter-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.quota-radar .qr-filter-pill {
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text-2);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.quota-radar .qr-filter-pill:not(.is-active):hover {
  color: var(--qr-text);
  background: rgba(128, 128, 128, 0.06);
}
.quota-radar .qr-filter-pill.is-active {
  background: rgba(234, 68, 77, 0.1);
  border-color: rgba(234, 68, 77, 0.34);
  color: var(--qr-primary-ink);
  font-weight: 680;
}
.quota-radar.is-dark .qr-filter-pill.is-active {
  background: rgba(234, 68, 77, 0.18);
  border-color: rgba(255, 120, 127, 0.42);
  color: #ff8b92;
}
.quota-radar .qr-filter-pill.is-vendor-antigravity.is-active {
  background: linear-gradient(90deg, rgba(66, 133, 244, 0.13), rgba(234, 67, 53, 0.07), rgba(52, 168, 83, 0.13));
  border-color: rgba(66, 133, 244, 0.44);
  color: #1a73e8;
}
.quota-radar.is-dark .qr-filter-pill.is-vendor-antigravity.is-active {
  background: linear-gradient(90deg, rgba(66, 133, 244, 0.22), rgba(234, 67, 53, 0.12), rgba(52, 168, 83, 0.2));
  border-color: rgba(138, 180, 248, 0.44);
  color: #8ab4f8;
}
.quota-radar .qr-filter-pill.is-vendor-openai.is-active {
  background: rgba(16, 163, 127, 0.12);
  border-color: rgba(16, 163, 127, 0.42);
  color: var(--ai-vendor-openai-ink, #0d8a6b);
}
.quota-radar.is-dark .qr-filter-pill.is-vendor-openai.is-active {
  background: rgba(16, 163, 127, 0.18);
  border-color: rgba(52, 211, 153, 0.42);
  color: #34d399;
}
.quota-radar .qr-filter-pill.is-vendor-claude.is-active {
  background: rgba(217, 119, 87, 0.12);
  border-color: rgba(217, 119, 87, 0.42);
  color: var(--ai-vendor-claude-ink, #c25e3e);
}
.quota-radar.is-dark .qr-filter-pill.is-vendor-claude.is-active {
  background: rgba(217, 119, 87, 0.18);
  border-color: rgba(242, 155, 127, 0.44);
  color: #f29b7f;
}
.quota-radar .qr-filter-pill.is-vendor-grok.is-active {
  background: rgba(24, 24, 27, 0.08);
  border-color: rgba(24, 24, 27, 0.3);
  color: #18181b;
}
.quota-radar.is-dark .qr-filter-pill.is-vendor-grok.is-active {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.3);
  color: #f4f4f5;
}

.quota-radar .qr-log__list,
.quota-radar .qr-archive-list { display: flex; flex-direction: column; }
.quota-radar .qr-log-row,
.quota-radar .qr-archive-row { display: flex; align-items: center; gap: 8px; padding: 8px 2px; border-bottom: 1px dashed var(--qr-border); font-size: 12.5px; min-width: 0; }
.quota-radar .qr-log-row:last-child,
.quota-radar .qr-archive-row:last-child { border-bottom: 0; }

.quota-radar .qr-log-vendor { flex: 0 0 auto; padding: 1px 6px; border-radius: 5px; font-weight: 700; font-size: 11px; background: rgba(128, 128, 128, 0.1); }
.quota-radar .qr-log-vendor.is-vendor-openai { color: var(--ai-vendor-openai-ink); background: rgba(16, 163, 127, 0.12); }
.quota-radar .qr-log-vendor.is-vendor-claude { color: var(--ai-vendor-claude-ink); background: rgba(217, 119, 87, 0.12); }
.quota-radar .qr-log-vendor.is-vendor-grok { color: var(--ai-vendor-grok-ink); background: rgba(24, 24, 27, 0.08); }
.quota-radar.is-dark .qr-log-vendor.is-vendor-grok { background: rgba(255, 255, 255, 0.12); }

.quota-radar .qr-log-kind,
.quota-radar .qr-kind-badge { flex: 0 0 auto; padding: 1px 7px; border-radius: 5px; font-size: 10.5px; font-weight: 700; }
.quota-radar .qr-log-kind { background: rgba(234, 68, 77, 0.11); color: var(--qr-primary-ink); }
.quota-radar .qr-log-kind.is-community-anomaly { background: rgba(245, 158, 11, 0.15); color: #b45309; }
.quota-radar .qr-log-title-wrap {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}
.quota-radar .qr-log-title {
  flex: 0 1 auto;
  min-width: 0;
  color: var(--qr-text);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.quota-radar .qr-archive-row .qr-log-title { flex: 1 1 auto; }
.quota-radar .qr-log-title-wrap .ai-reset-status-badge { margin-left: 0; flex: 0 0 auto; }
.quota-radar .qr-preview-suffix {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.45;
  white-space: nowrap;
  background: rgba(100, 116, 139, 0.1);
  color: var(--qr-text-2);
  border: 1px solid rgba(100, 116, 139, 0.24);
}
.quota-radar .qr-preview-suffix.is-upcoming {
  background: rgba(234, 68, 77, 0.1);
  color: var(--qr-primary-ink, #d93842);
  border-color: rgba(234, 68, 77, 0.28);
}
.quota-radar .qr-preview-suffix.is-upcoming.is-vendor-openai {
  background: rgba(16, 163, 127, 0.12);
  color: var(--ai-vendor-openai-ink, #0d8a6b);
  border-color: rgba(16, 163, 127, 0.3);
}
.quota-radar.is-dark .qr-preview-suffix {
  background: rgba(255, 255, 255, 0.08);
  color: var(--qr-text-2);
  border-color: rgba(255, 255, 255, 0.18);
}
.quota-radar.is-dark .qr-preview-suffix.is-upcoming {
  background: rgba(234, 68, 77, 0.22);
  color: #ff8b92;
  border-color: rgba(255, 139, 146, 0.35);
}
.quota-radar.is-dark .qr-preview-suffix.is-upcoming.is-vendor-openai {
  background: rgba(16, 163, 127, 0.22);
  color: #34d399;
  border-color: rgba(52, 211, 153, 0.35);
}
.quota-radar .qr-log-title.is-reset-title.is-vendor-antigravity { background-image: var(--ai-vendor-antigravity-text-gradient); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; font-weight: 650; }
.quota-radar .qr-log-title.is-reset-title.is-vendor-openai { color: var(--ai-vendor-openai-ink); font-weight: 650; }
.quota-radar .qr-log-title.is-reset-title.is-vendor-claude { color: var(--ai-vendor-claude-ink); font-weight: 650; }
.quota-radar .qr-log-title.is-reset-title.is-vendor-grok { background-image: var(--ai-vendor-grok-text-gradient); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; font-weight: 650; }
.quota-radar .qr-log-time,
.quota-radar .qr-archive-date,
.quota-radar .qr-gap-tag { flex: 0 0 auto; font-size: 11px; color: var(--qr-text-3); font-variant-numeric: tabular-nums; }
.quota-radar .qr-scope-tag { flex: 0 0 auto; padding: 1px 7px; border-radius: 999px; background: rgba(128, 128, 128, 0.1); color: var(--qr-text-2); font-size: 11px; }

/* Shared heatmap & wait chart tokens preserved for Tools & History Tabs */
.quota-radar .qr-heatmap-scroll { overflow-x: auto; padding-bottom: 4px; }
.quota-radar .qr-heatmap-frame { min-width: 720px; display: flex; flex-direction: column; gap: 4px; }
.quota-radar .qr-heatmap-months { display: grid; grid-template-columns: 20px repeat(32, minmax(0, 1fr)); gap: 3px; font-size: 10.5px; color: var(--qr-text-3); }
.quota-radar .qr-heatmap-body { display: grid; grid-template-columns: 20px minmax(0, 1fr); gap: 4px; }
.quota-radar .qr-heatmap-weekdays { display: grid; grid-template-rows: repeat(7, 1fr); gap: 3px; font-size: 10px; color: var(--qr-text-3); text-align: center; }
.quota-radar .qr-heatmap-weekdays span { display: flex; align-items: center; justify-content: center; }
.quota-radar .qr-heatmap-grid { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, minmax(0, 1fr)); grid-template-columns: repeat(32, minmax(0, 1fr)); gap: 3px; }
.quota-radar .qr-heatmap-cell {
  aspect-ratio: 1 / 1;
  min-width: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid rgba(128, 128, 128, 0.16);
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.075);
  cursor: pointer;
}
.quota-radar .qr-heatmap-day { font-size: clamp(8.5px, 0.72vw, 10.5px); font-weight: 600; color: var(--qr-text-3); pointer-events: none; }
.quota-radar .qr-heatmap-cell:not(.is-none):not(.is-future) .qr-heatmap-day { color: #fff; font-weight: 750; }
.quota-radar .qr-heatmap-cell.is-future { opacity: 0; pointer-events: none; }
.quota-radar .qr-heatmap-cell.is-today { outline: 2px solid var(--qr-primary); outline-offset: 1px; }
.quota-radar .qr-heatmap__legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 11px; color: var(--qr-text-3); }
.quota-radar .qr-heatmap__legend span { display: inline-flex; align-items: center; gap: 4px; }
.quota-radar .qr-dot { width: 9px; height: 9px; border-radius: 3px; display: inline-block; }

.qr-dot.is-full_reset, .qr-heatmap-cell.is-full_reset { background: #047857; }
.qr-dot.is-banked_reset, .qr-heatmap-cell.is-banked_reset { background: #65a30d; }
.qr-dot.is-community_reset, .qr-heatmap-cell.is-community_reset { background: #4285f4; }
.qr-dot.is-policy, .qr-heatmap-cell.is-policy { background: rgba(217, 119, 87, 0.72); }
.qr-dot.is-multi, .qr-heatmap-cell.is-multi { background: linear-gradient(135deg, #4285f4 0%, #047857 55%, #d97757 100%); }
.qr-dot.is-ag { background: linear-gradient(135deg, #4285f4 0%, #ea4335 40%, #34a853 100%); }
.qr-dot.is-oai { background: #10a37f; }
.qr-dot.is-cld { background: #d97757; }
.qr-dot.is-grok { background: var(--ai-vendor-grok-gradient); }

.qr-kind-badge.is-full_reset { background: rgba(4, 120, 87, 0.14); color: #047857; }
.qr-kind-badge.is-banked_reset { background: rgba(101, 163, 13, 0.16); color: #4d7c0f; }
.qr-kind-badge.is-community_reset { background: rgba(66, 133, 244, 0.14); color: #1a73e8; }
.qr-kind-badge.is-policy { background: rgba(217, 119, 87, 0.14); color: #b85637; }

.qr-heatmap-tooltip {
  position: fixed;
  z-index: 1200;
  width: max-content;
  max-width: min(370px, calc(100vw - 24px));
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(128, 128, 128, 0.25);
  background: #ffffff;
  color: #18181b;
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: none;
}
.qr-heatmap-tooltip.is-dark { background: #18181c; color: #f4f4f5; border-color: rgba(255, 255, 255, 0.12); }
.qr-heatmap-tooltip.is-pinned { pointer-events: auto; }
.qr-heatmap-tooltip__head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; }
.qr-heatmap-tooltip__badges { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.qr-heatmap-tooltip__badges small { font-size: 11px; opacity: 0.72; }
.qr-heatmap-tooltip__row { padding-top: 5px; border-top: 1px dashed rgba(128, 128, 128, 0.25); display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
.qr-heatmap-tooltip__tags { display: flex; gap: 5px; flex-wrap: wrap; }
.qr-heatmap-tooltip__link { color: inherit; font-weight: 600; text-decoration: none; }
.qr-heatmap-tooltip__empty { margin: 0; font-size: 12px; opacity: 0.7; }
.qr-tooltip-today { padding: 1px 6px; border-radius: 999px; background: rgba(234, 68, 77, 0.14); color: var(--qr-primary-ink, #d93842); font-size: 10.5px; font-weight: 700; }
.qr-tooltip-close { width: 20px; height: 20px; border-radius: 999px; border: 1px solid rgba(128, 128, 128, 0.3); background: transparent; cursor: pointer; color: inherit; }

/* Shared chart/slot styles preserved for ToolsTab */
.quota-radar .qr-wait-list { display: flex; flex-direction: column; gap: 8px; }
.quota-radar .qr-wait-row__head { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin-bottom: 4px; }
.quota-radar .qr-wait-vendor.is-vendor-openai,
.quota-radar .qr-vendor-ink.is-vendor-openai { color: var(--ai-vendor-openai-ink); }
.quota-radar .qr-wait-vendor.is-vendor-claude,
.quota-radar .qr-vendor-ink.is-vendor-claude { color: var(--ai-vendor-claude-ink); }
.quota-radar .qr-wait-vendor.is-vendor-grok,
.quota-radar .qr-vendor-ink.is-vendor-grok {
  background-image: var(--ai-vendor-grok-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
.quota-radar .qr-wait-nums { font-size: 11px; color: var(--qr-text-3); }
.quota-radar .qr-wait-track { height: 7px; border-radius: 999px; background: rgba(128, 128, 128, 0.14); overflow: hidden; }
.quota-radar .qr-wait-fill { height: 100%; border-radius: inherit; }
.quota-radar .qr-wait-fill.is-antigravity { background: var(--ai-vendor-antigravity-gradient); }
.quota-radar .qr-wait-fill.is-openai { background: #10a37f; }
.quota-radar .qr-wait-fill.is-claude { background: #d97757; }
.quota-radar .qr-wait-fill.is-grok { background: var(--ai-vendor-grok-gradient); }
.quota-radar .qr-monthly-bars { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; align-items: end; height: 78px; }
.quota-radar .qr-month-col { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.quota-radar .qr-month-stacks { display: flex; align-items: flex-end; gap: 2px; height: 58px; }
.quota-radar .qr-bar { width: 7px; border-radius: 3px 3px 0 0; }
.quota-radar .qr-bar.is-ag { background: linear-gradient(180deg, #4285f4 0%, #34a853 100%); }
.quota-radar .qr-bar.is-oai { background: #10a37f; }
.quota-radar .qr-bar.is-cld { background: #d97757; }
.quota-radar .qr-bar.is-grok { background: var(--ai-vendor-grok-gradient); }
.quota-radar .qr-month-label { font-size: 10.5px; color: var(--qr-text-3); }
.quota-radar .qr-monthly-legend { display: flex; gap: 10px; flex-wrap: wrap; font-size: 11px; margin-top: 6px; }
.quota-radar .qr-outlook-score { font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 999px; }
.quota-radar .qr-outlook-score.is-active { background: rgba(16, 163, 127, 0.16); color: #0e8a6b; }
.quota-radar .qr-outlook-score.is-elevated { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.quota-radar .qr-outlook-score.is-warming { background: rgba(59, 130, 246, 0.14); color: #2563eb; }
.quota-radar .qr-outlook-score.is-calm { background: rgba(128, 128, 128, 0.14); color: var(--qr-text-3); }
.quota-radar .qr-outlook-factors { margin: 0; padding-left: 16px; font-size: 11.5px; color: var(--qr-text-2); display: flex; flex-direction: column; gap: 3px; }
.quota-radar .qr-personal-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.quota-radar .qr-personal-slot { padding: 10px; border-radius: 10px; border: 1px solid var(--qr-border); display: flex; flex-direction: column; gap: 6px; }
.quota-radar .qr-personal-slot__top { display: flex; justify-content: space-between; font-size: 12px; font-weight: 650; }
.quota-radar .qr-personal-slot__inputs { display: flex; gap: 6px; flex-wrap: wrap; }
.quota-radar .qr-personal-slot__inputs input { flex: 1 1 160px; padding: 4px 8px; border-radius: 7px; border: 1px solid var(--qr-border); background: var(--qr-bg); color: var(--qr-text); font-size: 12px; }
.quota-radar .qr-check-pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--qr-border); font-size: 12px; cursor: pointer; }
.quota-radar .qr-notify-btn { padding: 5px 12px; border-radius: 999px; border: 1px solid rgba(234, 68, 77, 0.36); background: transparent; color: var(--qr-primary-ink); font-size: 12px; font-weight: 700; cursor: pointer; transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease; }
.quota-radar .qr-notify-btn.is-active { background: rgba(234, 68, 77, 0.1); border-color: rgba(234, 68, 77, 0.36); color: var(--qr-primary-ink); }
.quota-radar .qr-disclosure { border-radius: 12px; border: 1px solid var(--qr-border); background: var(--qr-card-bg); }
.quota-radar .qr-disclosure summary { padding: 11px 14px; font-size: 13px; font-weight: 700; cursor: pointer; }
.quota-radar .qr-disclosure__body { padding: 0 14px 14px; border-top: 1px dashed var(--qr-border); }
.quota-radar .qr-link-list { margin: 0; padding-left: 16px; display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
.quota-radar .qr-link-list a { color: var(--qr-text-2); text-decoration: none; }
.quota-radar .qr-faq-list { display: flex; flex-direction: column; gap: 10px; padding-top: 10px; }
.quota-radar .qr-faq-row h3 { margin: 0 0 3px; font-size: 13px; }
.quota-radar .qr-faq-row p { margin: 0; font-size: 12px; color: var(--qr-text-2); line-height: 1.5; }
.quota-radar .qr-empty { margin: 6px 0; font-size: 12.5px; color: var(--qr-text-3); }

/* Dedicated single-vendor 2-column pro cockpit */
.quota-radar .qr-cockpit {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.quota-radar .qr-cockpit__main {
  padding: 20px 20px 16px;
  gap: 13px;
}
.quota-radar .qr-cockpit__side {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.quota-radar .qr-cockpit__side .qr-card {
  padding: 13px 15px;
  gap: 9px;
}
.quota-radar .qr-cockpit__tiers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.quota-radar .qr-cockpit__path {
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.06);
  font-size: 11px;
  color: var(--qr-text-2);
}
.quota-radar .qr-cockpit__clock-row {
  display: grid;
  grid-template-columns: minmax(230px, 0.95fr) minmax(0, 1.15fr);
  gap: 12px;
  align-items: stretch;
}
.quota-radar .qr-countdown.is-compact {
  justify-content: center;
  padding: 10px 11px;
  border-radius: 10px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.025);
}
.quota-radar .qr-countdown.is-compact .qr-cd-box {
  padding: 7px 3px;
}
.quota-radar .qr-countdown.is-compact .qr-cd-box strong {
  font-size: 16px;
}
.quota-radar .qr-cockpit__wait-box {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.025);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 7px;
}
.quota-radar .qr-cockpit__wait-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--qr-text-2);
}
.quota-radar .qr-cockpit__kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.quota-radar .qr-cockpit__kpi {
  padding: 4px 5px;
  border-radius: 7px;
  border: 1px solid var(--qr-border);
  text-align: center;
}
.quota-radar .qr-cockpit__kpi small {
  display: block;
  font-size: 10px;
  color: var(--qr-text-3);
}
.quota-radar .qr-cockpit__kpi strong {
  font-size: 12.5px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.quota-radar .qr-cockpit__side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.quota-radar .qr-cockpit__side-head h3 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 750;
}
.quota-radar .qr-prob-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.quota-radar .qr-prob-box {
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.03);
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.quota-radar .qr-prob-box small { font-size: 10.5px; color: var(--qr-text-3); }
.quota-radar .qr-prob-box strong { font-size: 18px; font-weight: 800; font-variant-numeric: tabular-nums; }
.quota-radar .qr-prob-box span { font-size: 10.5px; color: var(--qr-text-3); }
.quota-radar .qr-cockpit__peaks {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--qr-text-2);
}
.quota-radar .qr-cockpit__promo-link {
  font-size: 13px;
  font-weight: 750;
  color: var(--qr-text);
  text-decoration: none;
}
.quota-radar .qr-cockpit__promo-link:hover {
  color: var(--qr-primary-ink);
  text-decoration: underline;
}
.quota-radar .qr-cockpit__text {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--qr-text-2);
}
.quota-radar .qr-cockpit__pool-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.quota-radar .qr-cockpit__pool-item {
  padding: 7px 9px;
  border-radius: 8px;
  border-left: 3px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.035);
}
.quota-radar .qr-cockpit__pool-item.is-primary { border-left-color: var(--qr-primary); }
.quota-radar .qr-cockpit__pool-item.is-secondary { border-left-color: var(--ai-vendor-grok, #18181b); }
.quota-radar .qr-cockpit__pool-item.is-note { border-left-color: #d97706; }
.quota-radar .qr-cockpit__pool-item strong { display: block; font-size: 12px; margin-bottom: 2px; }
.quota-radar .qr-cockpit__pool-item p { margin: 0; font-size: 11.5px; line-height: 1.45; color: var(--qr-text-2); }
.quota-radar .qr-expiry-tag {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.14);
  color: #b45309;
  font-size: 10.5px;
  font-weight: 700;
}
.quota-radar .qr-cockpit__fallback {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (max-width: 1199px) {
  .quota-radar .qr-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 1040px) {
  .quota-radar .qr-cockpit { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 960px) {
  .quota-radar .qr-hero__top { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .quota-radar .qr-personal-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 720px) {
  .quota-radar .qr-hero__top { padding: 12px 13px; }
  .quota-radar .qr-hero__actions { width: 100%; justify-content: space-between; }
  .quota-radar .qr-subscribe-cta { padding: 6px 12px; }
  .quota-radar .qr-hero__stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .quota-radar .qr-hero__stat-chip { padding: 4px 7px; flex-direction: column; align-items: flex-start; gap: 1px; }
  .quota-radar .qr-cards,
  .quota-radar .qr-cockpit__clock-row { grid-template-columns: minmax(0, 1fr); }
  .quota-radar .qr-cockpit__kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .quota-radar .qr-log-row,
  .quota-radar .qr-archive-row { flex-wrap: wrap; }
  .quota-radar .qr-log-title-wrap { flex-basis: 100%; flex-wrap: wrap; }
  .quota-radar .qr-log-title { white-space: normal; }
  .quota-radar .qr-archive-row .qr-log-title { flex-basis: 100%; }
}
</style>
