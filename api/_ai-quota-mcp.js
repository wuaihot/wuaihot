// Authless Streamable HTTP MCP endpoint for AI Quota Reset Radar (JSON-RPC 2.0).

import { loadLiveQuotaRadarSnapshot } from "./_ai-quota-resets.js";
import { AI_QUOTA_VENDOR_ORDER, getLocalizedModelPools } from "../src/config/ai-quota-models.mjs";
import { normalizeRadarLocale } from "../src/config/ai-quota-history-i18n.mjs";

const MCP_PROTOCOL_VERSION = "2025-03-26";
const SERVER_INFO = Object.freeze({
  name: "wuaihot-ai-quota-radar",
  version: "2.0.0",
});

const MCP_TOOLS = Object.freeze([
  {
    name: "get_quota_status",
    description:
      "Get current live quota reset status across Google Antigravity, ChatGPT Codex, Anthropic Claude, and xAI Grok, including elapsed global reset wait days, active banked reset cards (with claim path & expiry), active promo credits, and linux.do community corroboration.",
    inputSchema: {
      type: "object",
      properties: {
        vendor: { type: "string", enum: ["antigravity", "openai", "claude", "grok"] },
        locale: { type: "string", enum: ["zh-CN", "zh-TW", "en", "ja", "ko"], default: "zh-CN" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_reset_forecast",
    description:
      "Get calibrated empirical 24h and 48h quota reset probability estimates and ranges, historical peak UTC hours, average/median intervals, and empirical risk factors (not an official schedule).",
    inputSchema: {
      type: "object",
      properties: {
        vendor: { type: "string", enum: ["antigravity", "openai", "claude", "grok"] },
        locale: { type: "string", enum: ["zh-CN", "zh-TW", "en", "ja", "ko"], default: "zh-CN" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_reset_archive",
    description:
      "Query verified official historical quota resets, banked reset cards, promo credits, and quota policy updates across monitored vendors.",
    inputSchema: {
      type: "object",
      properties: {
        vendor: { type: "string", enum: ["antigravity", "openai", "claude", "grok"] },
        kind: {
          type: "string",
          enum: ["full_reset", "banked_reset", "promo_credits", "policy", "community_reset"],
        },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 12 },
        locale: { type: "string", enum: ["zh-CN", "zh-TW", "en", "ja", "ko"], default: "zh-CN" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_quota_pool_rules",
    description:
      "Return subscription tier quota mechanics and model-pool isolation breakdown (e.g. Antigravity shared Gemini vs third-party pool, ChatGPT Pro no-5h limit vs API Credits, Claude 5h rolling vs fixed weekly anchor, Grok vs Grok Bot isolation).",
    inputSchema: {
      type: "object",
      properties: {
        vendor: { type: "string", enum: ["antigravity", "openai", "claude", "grok"] },
        locale: { type: "string", enum: ["zh-CN", "zh-TW", "en", "ja", "ko"], default: "zh-CN" },
      },
      additionalProperties: false,
    },
  },
]);

const CORS_HEADERS = Object.freeze({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
});

function setCors(res) {
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    res.setHeader(k, v);
  }
}

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function executeMcpTool(name, args = {}, { env, fetchImpl }) {
  const loc = normalizeRadarLocale(args?.locale);
  const rawVendor = String(args?.vendor || "").trim().toLowerCase();
  const vendor = rawVendor === "chatgpt" || rawVendor === "codex" ? "openai" : rawVendor;
  if (vendor && !AI_QUOTA_VENDOR_ORDER.includes(vendor)) {
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify({ error: `Unsupported vendor: ${vendor}` }) }],
    };
  }

  if (name === "get_quota_pool_rules") {
    const pools = getLocalizedModelPools(loc, vendor);
    return {
      content: [{ type: "text", text: JSON.stringify({ locale: loc, vendors: pools }, null, 2) }],
      structuredContent: { locale: loc, vendors: pools },
    };
  }

  const snapshot = await loadLiveQuotaRadarSnapshot({ readerLocale: loc, env, fetchImpl });
  const vendors = vendor ? snapshot.vendors.filter((v) => v.id === vendor) : snapshot.vendors;

  if (name === "get_quota_status") {
    const summary = vendors.map((v) => ({
      id: v.id,
      slug: v.slug,
      name: v.name,
      overallStatus: v.overallStatus,
      latestSignalAt: v.latestSignalAt,
      latestOfficial: v.latestOfficial
        ? {
            title: v.latestOfficial.title,
            url: v.latestOfficial.url,
            publishedAt: v.latestOfficial.publishedAt,
            statusKind: v.latestOfficial.statusKind,
            ...(v.latestOfficial.expectedResetAt ? {
              expectedResetAt: v.latestOfficial.expectedResetAt,
              expectedTimePrecision: v.latestOfficial.expectedTimePrecision,
            } : {}),
          }
        : null,
      lastGlobalResetAt: v.cadence?.lastResetAt || "",
      daysSinceLastGlobalReset: v.cadence?.daysSinceLastReset ?? null,
      activeBankedGrants: v.cadence?.activeBankedGrants || [],
      activePromoCredits: v.cadence?.activePromoCredits || [],
      community: {
        state: v.community?.state || "quiet",
        resetCount12h: v.community?.resetCount12h || 0,
        anomalyCount12h: v.community?.anomalyCount12h || 0,
      },
      activeIncidentsCount: Array.isArray(v.incidents) ? v.incidents.length : 0,
    }));
    const payload = { generatedAt: snapshot.generatedAt, locale: loc, vendors: summary };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  }

  if (name === "get_reset_forecast") {
    const forecast = vendors.map((v) => ({
      vendor: v.id,
      name: v.name,
      overallStatus: v.overallStatus,
      daysSinceLastGlobalReset: v.cadence?.daysSinceLastReset ?? null,
      avgGapDays: v.cadence?.avgGapDays ?? null,
      medianGapDays: v.cadence?.medianGapDays ?? null,
      longestDroughtDays: v.cadence?.longestDroughtDays ?? null,
      prob24h: v.outlook?.prob24h ?? null,
      prob24hRange: v.outlook?.prob24hRange || [],
      prob48h: v.outlook?.prob48h ?? null,
      prob48hRange: v.outlook?.prob48hRange || [],
      peakHoursUtc: v.outlook?.peakHoursUtc || [],
      level: v.outlook?.level || "calm",
      score: v.outlook?.score || 0,
      factors: v.outlook?.factors || [],
      methodology: v.outlook?.methodology || "",
    }));
    const payload = { generatedAt: snapshot.generatedAt, locale: loc, forecast };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  }

  if (name === "get_reset_archive") {
    const kindFilter = String(args?.kind || "").trim();
    const limit = Math.max(1, Math.min(50, Number.parseInt(args?.limit ?? 12, 10) || 12));
    const records = vendors
      .flatMap((v) =>
        (v.archiveEvents || []).map((ev) => ({
          vendor: v.id,
          vendorName: v.name,
          ...ev,
        })),
      )
      .filter((ev) => !kindFilter || ev.kind === kindFilter)
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, limit);
    const payload = { generatedAt: snapshot.generatedAt, locale: loc, count: records.length, records };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  }

  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
  };
}

export async function handleAiQuotaMcp({
  req,
  res,
  pathValue,
  readBodyFn = null,
  env = process.env,
  fetchImpl = fetch,
}) {
  if (pathValue !== "ai-quota-mcp") return false;
  setCors(res);
  res.setHeader("cache-control", "no-store");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return true;
  }

  if (req.method === "GET") {
    res.status(200).json({
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocolVersion: MCP_PROTOCOL_VERSION,
      transport: "streamable-http",
      endpoint: "/api/ai-quota-mcp",
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    });
    return true;
  }

  if (req.method !== "POST") {
    res.setHeader("allow", "GET, POST, OPTIONS");
    res.status(405).json({ code: 405, message: "Method not allowed" });
    return true;
  }

  let body = req.body;
  if (!body || typeof body !== "object") {
    const raw = typeof readBodyFn === "function" ? await readBodyFn(req) : "";
    if (!raw || raw.length > 64 * 1024) {
      res.status(400).json(jsonRpcError(null, -32700, "Parse error: empty or oversized body"));
      return true;
    }
    try {
      body = JSON.parse(raw);
    } catch {
      res.status(400).json(jsonRpcError(null, -32700, "Parse error: invalid JSON"));
      return true;
    }
  }

  const rpcId = Object.prototype.hasOwnProperty.call(body, "id") ? body.id : undefined;
  const method = String(body?.method || "");

  if (method === "notifications/initialized" || (rpcId === undefined && method.startsWith("notifications/"))) {
    res.status(202).send("");
    return true;
  }

  if (method === "initialize") {
    res.status(200).json(
      jsonRpcResult(rpcId, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      }),
    );
    return true;
  }

  if (method === "ping") {
    res.status(200).json(jsonRpcResult(rpcId, {}));
    return true;
  }

  if (method === "tools/list") {
    res.status(200).json(jsonRpcResult(rpcId, { tools: MCP_TOOLS }));
    return true;
  }

  if (method === "tools/call") {
    const toolName = String(body?.params?.name || "");
    const toolArgs = body?.params?.arguments || {};
    if (!MCP_TOOLS.some((t) => t.name === toolName)) {
      res.status(200).json(jsonRpcError(rpcId, -32602, `Unknown tool: ${toolName}`));
      return true;
    }
    try {
      const result = await executeMcpTool(toolName, toolArgs, { env, fetchImpl });
      res.status(200).json(jsonRpcResult(rpcId, result));
      return true;
    } catch {
      res.status(200).json(jsonRpcError(rpcId, -32603, "Internal tool execution error"));
      return true;
    }
  }

  res.status(200).json(jsonRpcError(rpcId, -32601, `Method not found: ${method}`));
  return true;
}
