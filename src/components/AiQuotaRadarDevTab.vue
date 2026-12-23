<template>
  <div class="qr-dev-stack" :class="{ 'is-dark': isDark }">
    <!-- 1. Primary Subscription Channels: Browser Alerts + Watched Vendors + Open Feeds -->
    <section class="qr-panel" :aria-label="copy.feedsTitle">
      <div v-if="notifySupported" class="qr-notify-block qr-notify-block--top">
        <strong>{{ copy.browserNotifyTitle }}</strong>
        <div class="qr-notify-row">
          <button
            type="button"
            class="qr-notify-btn"
            :class="{ 'is-active': notifyPrefs.enabled && notifyPermission === 'granted' }"
            @click="emit('toggle-notify')"
          >
            {{ notifyPrefs.enabled && notifyPermission === 'granted' ? copy.browserNotifyOn : copy.browserNotifyOff }}
          </button>
          <button type="button" class="qr-btn qr-btn--ghost" @click="emit('test-notify')">
            {{ copy.browserNotifyTest }}
          </button>
        </div>
        <div class="qr-vendor-checks">
          <label
            v-for="v in vendorCards"
            :key="`nchk-${v.id}`"
            class="qr-check-pill"
            :class="[`is-brand-${v.id}`, { 'is-checked': notifyPrefs.vendors[v.id] }]"
          >
            <input
              type="checkbox"
              :checked="notifyPrefs.vendors[v.id]"
              @change="emit('toggle-notify-vendor', v.id, $event.target.checked)"
            />
            <span :class="{ 'qr-antigravity-ink': v.id === 'antigravity' }">{{ v.brandTitle }}</span>
          </label>
        </div>
      </div>

      <div class="qr-feeds-block" :class="{ 'has-divider': notifySupported }">
        <header class="qr-panel__head">
          <h2>{{ copy.feedsTitle }}</h2>
        </header>
        <div class="qr-feeds-row">
          <a :href="jsonFeedUrl" target="_blank" rel="noopener noreferrer" class="qr-btn qr-btn--ghost">JSON API ↗</a>
          <a :href="rssFeedUrl" target="_blank" rel="noopener noreferrer" class="qr-btn qr-btn--ghost">RSS 2.0 ↗</a>
          <a :href="icsFeedUrl" download="ai-quota-resets.ics" class="qr-btn qr-btn--ghost">.ics Calendar ↗</a>
        </div>
      </div>
    </section>

    <!-- 2. Webhook Configurator + Allowlisted Ping + GitHub Actions Template -->
    <section class="qr-panel" :aria-label="copy.webhookTitle">
      <header class="qr-panel__head">
        <div>
          <h2>{{ copy.webhookTitle }}</h2>
          <p class="qr-panel__sub">{{ copy.webhookDesc }}</p>
        </div>
      </header>

      <div class="qr-webhook-form">
        <div class="qr-filter-pills">
          <button
            v-for="(label, key) in copy.webhookChannels"
            :key="key"
            type="button"
            class="qr-filter-pill"
            :class="{ 'is-active': localWebhook.channel === key }"
            @click="updateWebhookField('channel', key)"
          >
            {{ label }}
          </button>
        </div>

        <div v-if="localWebhook.channel === 'telegram'" class="qr-field-pair">
          <label class="qr-field">
            <span>{{ copy.webhookBotTokenLabel }}</span>
            <input
              :value="localWebhook.botToken"
              type="password"
              autocomplete="off"
              placeholder="123456789:AA..."
              class="qr-input"
              @input="updateWebhookField('botToken', $event.target.value)"
            />
          </label>
          <label class="qr-field">
            <span>{{ copy.webhookChatIdLabel }}</span>
            <input
              :value="localWebhook.chatId"
              type="text"
              placeholder="@channel or -100..."
              class="qr-input"
              @input="updateWebhookField('chatId', $event.target.value)"
            />
          </label>
        </div>
        <div v-else class="qr-field-row">
          <label class="qr-field">
            <span>{{ copy.webhookUrlLabel }}</span>
            <input
              :value="localWebhook.webhookUrl"
              type="url"
              :placeholder="localWebhook.channel === 'feishu' ? 'https://open.feishu.cn/open-apis/bot/v2/hook/...' : 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...'"
              class="qr-input"
              @input="updateWebhookField('webhookUrl', $event.target.value)"
            />
          </label>
        </div>

        <div class="qr-webhook-actions">
          <button type="button" class="qr-btn qr-btn--primary" :disabled="webhookTesting" @click="sendWebhookTest">
            {{ webhookTesting ? copy.webhookTesting : copy.webhookTestBtn }}
          </button>
          <button type="button" class="qr-btn qr-btn--ghost" @click="copyText(ghaWorkflowYaml, 'gha')">
            {{ copiedKey === 'gha' ? copy.mcpCopied : copy.webhookCopyGha }}
          </button>
          <span v-if="webhookMessage" class="qr-webhook-status" :class="{ 'is-error': webhookError }">
            {{ webhookMessage }}
          </span>
        </div>
      </div>
    </section>

    <!-- 3. Developer MCP Endpoint & Reference Disclosures -->
    <details class="qr-disclosure">
      <summary>{{ copy.mcpTitle }}</summary>
      <div class="qr-disclosure__body qr-mcp-body">
        <div class="qr-panel__head">
          <p class="qr-panel__sub">{{ copy.mcpDesc }}</p>
          <code class="qr-endpoint-pill">{{ mcpUrl }}</code>
        </div>

        <div class="qr-snippet-grid">
          <div class="qr-snippet-card">
            <div class="qr-snippet-head">
              <strong>.mcp.json</strong>
              <button type="button" class="qr-mini-btn" @click="copyText(mcpJsonSnippet, 'json')">
                {{ copiedKey === 'json' ? copy.mcpCopied : copy.mcpCopyConfig }}
              </button>
            </div>
            <pre class="qr-pre"><code>{{ mcpJsonSnippet }}</code></pre>
          </div>
          <div class="qr-snippet-card">
            <div class="qr-snippet-head">
              <strong>Claude Code CLI</strong>
              <button type="button" class="qr-mini-btn" @click="copyText(claudeCliSnippet, 'cli')">
                {{ copiedKey === 'cli' ? copy.mcpCopied : copy.mcpCopyCli }}
              </button>
            </div>
            <pre class="qr-pre"><code>{{ claudeCliSnippet }}</code></pre>
          </div>
        </div>

        <div class="qr-mcp-tester">
          <button type="button" class="qr-btn qr-btn--ghost" :disabled="mcpTesting" @click="runMcpDryTest">
            {{ mcpTesting ? copy.mcpTesting : copy.mcpTestBtn }}
          </button>
          <pre v-if="mcpTestOutput" class="qr-pre qr-pre--out"><code>{{ mcpTestOutput }}</code></pre>
        </div>
      </div>
    </details>

    <details class="qr-disclosure">
      <summary>{{ copy.channelsTitle }}</summary>
      <div class="qr-disclosure__body qr-channel-grid-4">
        <div v-for="v in vendorCards" :key="`ch-${v.id}`" class="qr-channel-col">
          <h3 class="qr-channel-title" :class="`is-vendor-${v.id}`">
            <AiVendorBrandMark :vendor="v.id" :size="15" />
            <span :class="{ 'qr-antigravity-ink': v.id === 'antigravity' }">{{ v.brandTitle }}</span>
          </h3>
          <ul class="qr-link-list">
            <li v-for="ch in v.channels" :key="ch.url">
              <a :href="ch.url" target="_blank" rel="noopener noreferrer">{{ ch.label }} ↗</a>
            </li>
            <li v-for="acc in v.monitoredAccounts" :key="acc.source">
              <span class="qr-badge-mini">{{ acc.freshnessState }}</span>
              <span>@{{ acc.username }}</span>
            </li>
          </ul>
        </div>
      </div>
    </details>

    <details class="qr-disclosure">
      <summary>{{ copy.faqTitle }}</summary>
      <div class="qr-disclosure__body qr-faq-list">
        <article v-for="(item, idx) in copy.faqItems" :key="`faq-${idx}`" class="qr-faq-row">
          <h3>{{ item.q }}</h3>
          <p>{{ item.a }}</p>
        </article>
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import AiVendorBrandMark from "@/components/AiVendorBrandMark.vue";

const props = defineProps({
  copy: { type: Object, required: true },
  locale: { type: String, required: true },
  vendorCards: { type: Array, required: true },
  focusedVendor: { type: String, default: "" },
  isDark: { type: Boolean, default: false },
  notifySupported: { type: Boolean, default: false },
  notifyPrefs: { type: Object, required: true },
  notifyPermission: { type: String, default: "default" },
  originUrl: { type: String, required: true },
});

const emit = defineEmits(["toggle-notify", "toggle-notify-vendor", "test-notify"]);

const WEBHOOK_STORAGE_KEY = "wuaihot-ai-quota-webhook-v1";
const loadWebhook = () => {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(WEBHOOK_STORAGE_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      channel: ["feishu", "wecom", "telegram"].includes(parsed?.channel) ? parsed.channel : "feishu",
      webhookUrl: String(parsed?.webhookUrl || ""),
      botToken: String(parsed?.botToken || ""),
      chatId: String(parsed?.chatId || ""),
    };
  } catch {
    return { channel: "feishu", webhookUrl: "", botToken: "", chatId: "" };
  }
};

const localWebhook = ref(loadWebhook());
const copiedKey = ref("");
const mcpTesting = ref(false);
const mcpTestOutput = ref("");
const webhookTesting = ref(false);
const webhookMessage = ref("");
const webhookError = ref(false);

const mcpUrl = computed(() => `${props.originUrl}/api/ai-quota-mcp`);
const jsonFeedUrl = computed(() => {
  const q = new URLSearchParams({ locale: props.locale });
  if (props.focusedVendor) q.set("vendor", props.focusedVendor);
  return `/api/ai-quota-resets?${q.toString()}`;
});
const rssFeedUrl = computed(() => {
  const q = new URLSearchParams({ locale: props.locale });
  if (props.focusedVendor) q.set("vendor", props.focusedVendor);
  return `/api/ai-quota-resets.rss?${q.toString()}`;
});
const icsFeedUrl = computed(() => {
  const q = new URLSearchParams({ locale: props.locale });
  if (props.focusedVendor) q.set("vendor", props.focusedVendor);
  return `/api/ai-quota-resets.ics?${q.toString()}`;
});

const mcpJsonSnippet = computed(() =>
  JSON.stringify(
    {
      mcpServers: {
        "wuaihot-ai-quota-radar": {
          type: "http",
          url: mcpUrl.value,
        },
      },
    },
    null,
    2,
  ),
);

const claudeCliSnippet = computed(
  () => `claude mcp add --transport http wuaihot-ai-quota ${mcpUrl.value}`,
);

const ghaWorkflowYaml = computed(
  () => `name: AI Quota Reset Notifier
on:
  schedule:
    - cron: '*/5 * * * *'
jobs:
  check-reset:
    runs-on: ubuntu-latest
    steps:
      - name: Poll wuaihot AI Quota Radar & Ping Webhook
        env:
          WEBHOOK_URL: \${{ secrets.QUOTA_WEBHOOK_URL }}
        run: |
          curl -fsS "${props.originUrl}/api/ai-quota-resets?locale=${props.locale}${props.focusedVendor ? `&vendor=${props.focusedVendor}` : ""}" > radar.json
          node -e '
            const fs = require("fs");
            const data = JSON.parse(fs.readFileSync("radar.json", "utf8"));
            const fresh = (data.vendors || []).filter(v => v.overallStatus === "declared" || v.overallStatus === "observed");
            console.log("Active resets:", fresh.map(v => v.name + ": " + v.latestOfficial?.title).join(" | "));
          '`,
);

function updateWebhookField(key, val) {
  localWebhook.value = { ...localWebhook.value, [key]: val };
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, JSON.stringify(localWebhook.value));
    } catch {
      // ignore storage failure
    }
  }
}

async function copyText(text, key) {
  if (typeof navigator === "undefined" || !navigator.clipboard) return;
  try {
    await navigator.clipboard.writeText(text);
    copiedKey.value = key;
    setTimeout(() => {
      copiedKey.value = "";
    }, 2000);
  } catch {
    // ignore clipboard error
  }
}

async function runMcpDryTest() {
  mcpTesting.value = true;
  try {
    const res = await fetch("/api/ai-quota-mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "get_quota_status",
          arguments: {
            ...(props.focusedVendor ? { vendor: props.focusedVendor } : {}),
            locale: props.locale,
          },
        },
      }),
    });
    const json = await res.json();
    mcpTestOutput.value = JSON.stringify(json?.result?.structuredContent || json, null, 2);
  } catch (err) {
    mcpTestOutput.value = String(err?.message || err);
  } finally {
    mcpTesting.value = false;
  }
}

async function sendWebhookTest() {
  webhookTesting.value = true;
  webhookMessage.value = "";
  webhookError.value = false;
  try {
    const res = await fetch("/api/ai-quota-webhook-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channel: localWebhook.value.channel,
        webhookUrl: localWebhook.value.webhookUrl,
        botToken: localWebhook.value.botToken,
        chatId: localWebhook.value.chatId,
        locale: props.locale,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json?.ok) {
      webhookError.value = true;
      webhookMessage.value = json?.message || "Webhook test failed";
    } else {
      webhookError.value = false;
      webhookMessage.value = props.copy.webhookTestOk;
    }
  } catch (err) {
    webhookError.value = true;
    webhookMessage.value = String(err?.message || err);
  } finally {
    webhookTesting.value = false;
  }
}
</script>

<style scoped>
.qr-dev-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--qr-text);
}

.qr-panel {
  border-radius: 12px;
  border: 1px solid var(--qr-border);
  background: var(--qr-card-bg);
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.qr-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.qr-panel__head h2 {
  margin: 0;
  font-size: 14.5px;
  font-weight: 750;
  color: var(--qr-text);
}
.qr-panel__sub {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--qr-text-3);
}

.qr-mini-btn,
.qr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text);
  font-size: 12px;
  font-weight: 650;
  text-decoration: none;
  cursor: pointer;
}
.qr-mini-btn:hover:not(:disabled),
.qr-btn:hover:not(:disabled) {
  border-color: var(--qr-primary);
}
.qr-btn--primary {
  background: var(--qr-primary);
  border-color: var(--qr-primary);
  color: #fff;
}
.qr-btn--primary:disabled,
.qr-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.qr-filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.qr-filter-pill {
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text-2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.qr-filter-pill:not(.is-active):hover {
  color: var(--qr-text);
  background: rgba(128, 128, 128, 0.06);
}
.qr-filter-pill.is-active {
  background: rgba(234, 68, 77, 0.1);
  border-color: rgba(234, 68, 77, 0.34);
  color: var(--qr-primary-ink, #d93842);
  font-weight: 680;
}
.qr-dev-stack.is-dark .qr-filter-pill.is-active {
  background: rgba(234, 68, 77, 0.18);
  border-color: rgba(255, 120, 127, 0.42);
  color: #ff8b92;
}

.qr-endpoint-pill {
  font-size: 11.5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(234, 68, 77, 0.11);
  color: #d93842;
  font-weight: 700;
  word-break: break-all;
}

.qr-snippet-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.qr-snippet-card {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.03);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.qr-snippet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.qr-pre {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--qr-bg);
  border: 1px solid var(--qr-border);
  font-size: 11px;
  line-height: 1.45;
  overflow-x: auto;
  max-height: 220px;
  color: var(--qr-text);
}

.qr-mcp-body {
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qr-mcp-tester,
.qr-webhook-form,
.qr-feeds-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qr-feeds-block.has-divider {
  padding-top: 10px;
  border-top: 1px dashed var(--qr-border);
}

.qr-field-row,
.qr-field-pair {
  display: grid;
  gap: 10px;
}

.qr-field-pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.qr-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--qr-text-2);
}

.qr-input {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--qr-border);
  background: var(--qr-bg);
  color: var(--qr-text);
  font-size: 12.5px;
}

.qr-webhook-actions,
.qr-feeds-row,
.qr-notify-row,
.qr-vendor-checks {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qr-webhook-status {
  font-size: 12px;
  font-weight: 650;
  color: #0e8a6b;
}

.qr-webhook-status.is-error {
  color: #dc2626;
}

.qr-notify-block {
  display: flex;
  flex-direction: column;
  gap: 9px;
  font-size: 13px;
}
.qr-notify-block strong {
  font-size: 14.5px;
  font-weight: 750;
}

.qr-notify-btn {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(234, 68, 77, 0.36);
  background: transparent;
  color: var(--qr-primary-ink, #d93842);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.qr-notify-btn.is-active {
  background: rgba(234, 68, 77, 0.1);
  border-color: rgba(234, 68, 77, 0.36);
  color: var(--qr-primary-ink, #d93842);
}
.qr-dev-stack.is-dark .qr-notify-btn {
  border-color: rgba(255, 120, 127, 0.42);
  color: #ff8b92;
}
.qr-dev-stack.is-dark .qr-notify-btn.is-active {
  background: rgba(234, 68, 77, 0.18);
  border-color: rgba(255, 120, 127, 0.46);
  color: #ff8b92;
}

.qr-check-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
  background: rgba(128, 128, 128, 0.03);
  transition: border-color 0.16s ease, background-color 0.16s ease;
}
.qr-check-pill.is-checked {
  border-color: var(--qr-primary);
  background: rgba(234, 68, 77, 0.08);
}
.qr-check-pill.is-brand-openai.is-checked {
  border-color: rgba(16, 163, 127, 0.55);
  background: rgba(16, 163, 127, 0.1);
}
.qr-check-pill.is-brand-claude.is-checked {
  border-color: rgba(217, 119, 87, 0.55);
  background: rgba(217, 119, 87, 0.1);
}
.qr-check-pill.is-brand-antigravity.is-checked {
  border-color: rgba(66, 133, 244, 0.5);
  background: rgba(66, 133, 244, 0.08);
}
.qr-check-pill.is-brand-grok.is-checked {
  border-color: rgba(100, 116, 139, 0.55);
  background: rgba(100, 116, 139, 0.1);
}

.qr-antigravity-ink {
  background-image: var(--ai-vendor-antigravity-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

.qr-disclosure {
  border-radius: 12px;
  border: 1px solid var(--qr-border);
  background: var(--qr-card-bg);
}
.qr-disclosure summary {
  padding: 11px 14px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  color: var(--qr-text);
}
.qr-disclosure__body {
  padding: 0 14px 14px;
  border-top: 1px dashed var(--qr-border);
}

.qr-channel-grid-4 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding-top: 12px;
}
.qr-channel-title {
  margin: 0 0 6px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 750;
}
.qr-link-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--qr-text-2);
}
.qr-link-list a {
  color: var(--qr-text-2);
  text-decoration: none;
}
.qr-link-list a:hover {
  text-decoration: underline;
}
.qr-badge-mini {
  display: inline-block;
  padding: 0 5px;
  margin-right: 4px;
  border-radius: 4px;
  font-size: 10px;
  background: rgba(128, 128, 128, 0.14);
}
.qr-faq-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
}
.qr-faq-row h3 {
  margin: 0 0 3px;
  font-size: 13px;
  color: var(--qr-text);
}
.qr-faq-row p {
  margin: 0;
  font-size: 12px;
  color: var(--qr-text-2);
  line-height: 1.5;
}

.qr-dev-stack.is-dark .qr-endpoint-pill {
  color: #ff787f;
}
.qr-dev-stack.is-dark .qr-webhook-status {
  color: #34d399;
}
.qr-dev-stack.is-dark .qr-webhook-status.is-error {
  color: #f87171;
}

@media (max-width: 720px) {
  .qr-snippet-grid,
  .qr-field-pair,
  .qr-channel-grid-4 {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
