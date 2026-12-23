<template>
  <aside
    v-if="adConfig.slotDisplay"
    class="adsense-slot-shell"
    aria-label="Advertisement"
  >
    <div class="adsense-slot-card">
      <span class="adsense-slot-label">Sponsored</span>
      <ins
        ref="insRef"
        class="adsbygoogle adsense-slot-unit"
        style="display: block"
        :data-ad-client="adConfig.client"
        :data-ad-slot="adConfig.slotDisplay"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  </aside>
</template>

<script setup>
import { getAdSenseConfig } from "@/utils/vendorAnalytics";

const adConfig = getAdSenseConfig();
const insRef = ref(null);

onMounted(() => {
  if (!adConfig.slotDisplay || !insRef.value || typeof window === "undefined") return;
  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  } catch {
    // Ignore AdSense runtime push errors (e.g. blocked scripts or duplicate slots).
  }
});
</script>

<style lang="scss" scoped>
.adsense-slot-shell {
  width: min(calc(100% - var(--site-gutter-total, 32px)), var(--site-container-width, 1440px));
  margin: 20px auto 0;
  box-sizing: border-box;
}

.adsense-slot-card {
  border-radius: 12px;
  border: 1px solid var(--n-border-color);
  background: var(--n-card-color);
  padding: 10px 14px 12px;
  overflow: hidden;
}

.adsense-slot-label {
  display: block;
  margin-bottom: 6px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--n-text-color-3);
}

.adsense-slot-unit {
  width: 100%;
  min-height: 0;
}
</style>
