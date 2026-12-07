export type Lang = "zh" | "en";

export interface BilingualText {
  zh: string;
  en: string;
}

export const SATS4TOKENS_URLS = {
  mainnet: "https://sats4tokens.bhbtc.xyz/",
  github: "https://github.com/beihaili/sats4tokens",
  ledgerSource: "https://github.com/beihaili/sats4tokens/blob/main/src/ledger.ts",
  v2Branch:
    "https://github.com/beihaili/sats4tokens/tree/feat/v2-open-core-foundation",
} as const;

export interface ProtocolTrackSummary {
  id: "main" | "v2";
  badge: string;
  status: BilingualText;
  title: BilingualText;
  summary: BilingualText;
  capabilities: readonly string[];
}

export const SATS4TOKENS_TRACKS: readonly ProtocolTrackSummary[] = [
  {
    id: "main",
    badge: "main · LIVE",
    status: {
      zh: "主网已上线 (sats4tokens.bhbtc.xyz)",
      en: "Live on sats4tokens.bhbtc.xyz",
    },
    title: {
      zh: "Key Shop 限额密钥商店",
      en: "Key Shop (Capped API Keys)",
    },
    summary: {
      zh: "用闪电网络 (NUT-04/17) 或 Cashu (NUT-03/07/09/13) 支付 sats 换取按额封顶的 API Key，支持 NWC (NIP-47) 自动充值与 BIP-137/322 /claim 验证。",
      en: "Pay sats via Lightning (NUT-04/17) or Cashu (NUT-03/07/09/13) to receive a capped API key, with NWC (NIP-47) auto top-up and BIP-137/322 /claim.",
    },
    capabilities: [
      "Lightning NUT-04/17",
      "Cashu NUT-03/07/09/13",
      "NWC NIP-47",
      "BIP-137/322 /claim",
    ],
  },
  {
    id: "v2",
    badge: "v2 · feat/v2-open-core-foundation",
    status: {
      zh: "开放核心协议分支",
      en: "Open-Core Protocol Branch",
    },
    title: {
      zh: "逐请求 HTTP 402 + Ed25519 收据",
      en: "Per-Request HTTP 402 + Ed25519 Receipts",
    },
    summary: {
      zh: "免预购密钥的逐次付费接口 POST /api/402/v1/*，配套 GET /.well-known/sats4tokens.json 公钥发现、GET /api/order/:id/receipt 与 Ed25519 响应头验签。",
      en: "Accountless per-request POST /api/402/v1/* with GET /.well-known/sats4tokens.json discovery, GET /api/order/:id/receipt, and Ed25519 signed receipt headers.",
    },
    capabilities: [
      "POST /api/402/v1/*",
      "/.well-known/sats4tokens.json",
      "GET /api/order/:id/receipt",
      "X-Sats4Tokens-Receipt-Sig",
    ],
  },
];

export type SetupModeId = "mainnet" | "v2";

export interface SetupSnippet {
  id: SetupModeId;
  pillLabel: BilingualText;
  hint: BilingualText;
  command: string;
  secondaryLabel?: BilingualText;
  secondaryCommand?: string;
}

export const SETUP_SNIPPETS: Record<SetupModeId, SetupSnippet> = {
  mainnet: {
    id: "mainnet",
    pillLabel: {
      zh: "Mainnet (main live)",
      en: "Mainnet (main live)",
    },
    hint: {
      zh: "先在 sats4tokens.bhbtc.xyz 购买按额封顶的 Key，再将 Claude Code 指向网关（注意 ANTHROPIC_BASE_URL 不带 /v1）：",
      en: "Obtain a capped key at sats4tokens.bhbtc.xyz, then point Claude Code to the gateway (no /v1 suffix on ANTHROPIC_BASE_URL):",
    },
    command:
      "ANTHROPIC_BASE_URL=https://sats4tokens.bhbtc.xyz ANTHROPIC_AUTH_TOKEN=<your-capped-key> CLAUDE_CODE_MAX_OUTPUT_TOKENS=4096 claude",
  },
  v2: {
    id: "v2",
    pillLabel: {
      zh: "HTTP 402 (v2 branch)",
      en: "HTTP 402 (v2 branch)",
    },
    hint: {
      zh: "直接向 v2 逐次付费端点发起未付费请求获取 402 X-Cashu / L402 挑战，并拉取 Ed25519 公钥发现文档：",
      en: "Probe the v2 pay-per-request endpoint for a 402 X-Cashu / L402 challenge, and fetch Ed25519 discovery metadata:",
    },
    command:
      'curl -i -X POST https://sats4tokens.bhbtc.xyz/api/402/v1/chat/completions -H "Content-Type: application/json" -d \'{"model":"claude-sonnet-4-5","messages":[{"role":"user","content":"ping"}]}\'',
    secondaryLabel: {
      zh: "Ed25519 公钥与协议发现",
      en: "Ed25519 & Protocol Discovery",
    },
    secondaryCommand:
      "curl -s https://sats4tokens.bhbtc.xyz/.well-known/sats4tokens.json",
  },
};

export interface Http402Step {
  id: "request" | "challenge" | "pay" | "receipt";
  index: string;
  label: BilingualText;
  statusTag: string;
  statusTone: "neutral" | "amber" | "orange" | "emerald";
  summary: BilingualText;
  httpBlock: string;
}

export const HTTP_402_STEPS: readonly Http402Step[] = [
  {
    id: "request",
    index: "01",
    label: {
      zh: "POST /api/402/v1/chat/completions",
      en: "POST /api/402/v1/chat/completions",
    },
    statusTag: "NO API KEY",
    statusTone: "neutral",
    summary: {
      zh: "客户端不携带账号或预购密钥，直接向 v2 的 HTTP 402 端点发送未付费请求。",
      en: "Client sends an unpaid call to the v2 HTTP 402 route with no account and no pre-purchased key.",
    },
    httpBlock: [
      "POST /api/402/v1/chat/completions HTTP/1.1",
      "Host: sats4tokens.bhbtc.xyz",
      "Content-Type: application/json",
      "",
      "{",
      '  "model": "claude-sonnet-4-5",',
      '  "stream": true,',
      '  "messages": [{ "role": "user", "content": "Explain Cashu NUT-24 in one line." }]',
      "}",
    ].join("\n"),
  },
  {
    id: "challenge",
    index: "02",
    label: {
      zh: "402 Payment Required",
      en: "402 Payment Required",
    },
    statusTag: "X-Cashu + L402",
    statusTone: "amber",
    summary: {
      zh: "网关返回 HTTP 402，同时提供 Cashu NUT-24 (X-Cashu) 支付请求与 Lightning L402 挑战头。",
      en: "Gateway responds with HTTP 402 carrying both Cashu NUT-24 (X-Cashu) and Lightning L402 headers.",
    },
    httpBlock: [
      "HTTP/1.1 402 Payment Required",
      "X-Cashu: creqA_nut24_42sats_P402-9f81c2a4d301",
      'WWW-Authenticate: L402 macaroon="eyJ2IjoyLCJsb2MiOiJzYXRzNHRva2VucyI...", invoice="lnbc420n1p..."',
      "Cache-Control: no-store",
      "Content-Type: application/json",
      "",
      '{"error":"Payment Required","sats":42,"challengeId":"P402-9f81c2a4d301"}',
    ].join("\n"),
  },
  {
    id: "pay",
    index: "03",
    label: {
      zh: "附带 X-Cashu 或 L402 重试",
      en: "Retry with X-Cashu or L402",
    },
    statusTag: "42 SATS PROOF",
    statusTone: "orange",
    summary: {
      zh: "附带 X-Cashu (cashuB... 走确定性 write-ahead swap) 或 Authorization: L402 <macaroon>:<preimage> 重试。",
      en: "Retry with X-Cashu (cashuB... deterministic write-ahead swap) or Authorization: L402 <macaroon>:<preimage>.",
    },
    httpBlock: [
      "POST /api/402/v1/chat/completions HTTP/1.1",
      "Host: sats4tokens.bhbtc.xyz",
      "X-Cashu: cashuBo2F0gaJhaUg009a1f29a8c32...42sats_proof",
      "# or Lightning L402:",
      "# Authorization: L402 <macaroon_b64url>:<64_hex_preimage>",
      "Content-Type: application/json",
    ].join("\n"),
  },
  {
    id: "receipt",
    index: "04",
    label: {
      zh: "200 OK + Ed25519 签名收据",
      en: "200 OK + Ed25519 Receipt",
    },
    statusTag: "200 OK · SIGNED",
    statusTone: "emerald",
    summary: {
      zh: "核销并转发上游响应，附带 X-Sats4Tokens-Receipt 与 X-Sats4Tokens-Receipt-Sig（可用 /.well-known/sats4tokens.json 离线验签）。",
      en: "Forwards upstream output with X-Sats4Tokens-Receipt and X-Sats4Tokens-Receipt-Sig, offline-verifiable via /.well-known/sats4tokens.json.",
    },
    httpBlock: [
      "HTTP/1.1 200 OK",
      "Content-Type: text/event-stream",
      "X-Sats4Tokens-Receipt: eyJ2ZXJzaW9uIjoxLCJ0eXBlIjoiaHR0cDQwMiIsImtpbmQiOiJwZXItcmVxdWVzdCIsInZpYSI6ImNhc2h1Iiwic2F0cyI6NDJ9",
      "X-Sats4Tokens-Receipt-Sig: 7a9f3e8c41b02d6e9b11c48a...ed25519_b64url",
      "",
      'data: {"delta":"NUT-24 embeds Cashu ecash in X-Cashu headers for stateless per-call settlement."}',
      "data: [DONE]",
    ].join("\n"),
  },
];

export type CrashRailId = "cashu" | "lightning";
export type CrashPointId = "after-writeahead" | "after-mint";
export type CrashMatrixKey = `${CrashRailId}:${CrashPointId}`;

export interface CrashStep {
  id: "quote" | "wal" | "mint" | "commit" | "restore" | "paid";
  stepNumber: number;
  title: BilingualText;
  techTag: string;
  detail: BilingualText;
  crashPoint?: CrashPointId;
}

export const CRASH_RECOVERY_STEPS: readonly CrashStep[] = [
  {
    id: "quote",
    stepNumber: 1,
    title: {
      zh: "创建订单与锁定报价",
      en: "Order Created (PENDING)",
    },
    techTag: "PENDING",
    detail: {
      zh: "锁定 BTC 汇率与所需 sats，创建订单记录，此时尚未触碰 Mint。",
      en: "Locks BTC spot rate and required sats in ledger.json before contacting the Mint.",
    },
  },
  {
    id: "wal",
    stepNumber: 2,
    title: {
      zh: "预写 Counter 区间 (Write-Ahead)",
      en: "Write-Ahead Save (SETTLING)",
    },
    techTag: "FSYNC RENAME",
    detail: {
      zh: "写入 settle: { via, keysetId, counter, count }，推进 nextCounter，通过 tmp + fsync + rename 原子落盘。",
      en: "Records settle: { via, keysetId, counter, count }, advances nextCounter, and persists via tmp + fsync + atomic rename.",
    },
    crashPoint: "after-writeahead",
  },
  {
    id: "mint",
    stepNumber: 3,
    title: {
      zh: "调用 Mint (NUT-13 确定性输出)",
      en: "Mint Call (NUT-13 Outputs)",
    },
    techTag: "NUT-13",
    detail: {
      zh: "按 (seed, counter) 派生确定性盲化输出，执行 Cashu NUT-03 swap 或 Lightning NUT-04 mint。",
      en: "Derives deterministic blinded outputs from (seed, counter) for Cashu NUT-03 swap or Lightning NUT-04 mint.",
    },
  },
  {
    id: "commit",
    stepNumber: 4,
    title: {
      zh: "Mint 已签发、等待 Proof 落盘",
      en: "Mint Signed, Before Proof Save",
    },
    techTag: "DANGER ZONE",
    detail: {
      zh: "最危险窗口：Mint 已签名返回 outputs，但进程在将 proofs 写入 ledger.json 前被 SIGKILL 强杀。",
      en: "Dangerous window: Mint signed the outputs, but SIGKILL kills the process before proofs are saved to ledger.json.",
    },
    crashPoint: "after-mint",
  },
  {
    id: "restore",
    stepNumber: 5,
    title: {
      zh: "重启 recover() · NUT-09 + decideSettle()",
      en: "Restart recover() · NUT-09 + decideSettle()",
    },
    techTag: "NUT-09 RESTORE",
    detail: {
      zh: "启动时扫描 SETTLING 订单，用原 counter 区间向 Mint 调用 NUT-09 /v1/restore 并查表 decideSettle()。",
      en: "On boot, scans SETTLING orders, queries NUT-09 /v1/restore for settle.counter..+count, and runs decideSettle().",
    },
  },
  {
    id: "paid",
    stepNumber: 6,
    title: {
      zh: "幂等转 PAID 并只入账一次",
      en: "Idempotent PAID · Credited Once",
    },
    techTag: "PAID · 1× CREDIT",
    detail: {
      zh: "按订单 ID 幂等签发限额 Key 或回调入账，重放同一 token 返回确定性拒绝，资金与账本严格一致。",
      en: "Issues the capped key or credit exactly once by order ID. Replaying the same token cannot double-credit.",
    },
  },
];

export interface DecideSettleRow {
  row: number;
  rail: "any" | "lightning" | "cashu";
  facts: BilingualText;
  action: "finish" | "retry" | "conflict" | "wait" | "abort";
  outcome: BilingualText;
}

export const DECIDE_SETTLE_ROWS: readonly DecideSettleRow[] = [
  {
    row: 1,
    rail: "any",
    facts: {
      zh: "NUT-09 restore 找回已签发 outputs (restored > 0)",
      en: "NUT-09 restore finds our signed outputs (restored > 0)",
    },
    action: "finish",
    outcome: {
      zh: "Mint 已签名，仅丢失响应，直接入账转 PAID",
      en: "Mint signed, only the reply was lost -> finalize PAID",
    },
  },
  {
    row: 2,
    rail: "lightning",
    facts: {
      zh: "Lightning，quote 状态 PAID（尚未签发）",
      en: "Lightning, quote state PAID (not yet issued)",
    },
    action: "retry",
    outcome: {
      zh: "复用同一 counter 重试 -> 相同盲化输出，仅能签发一次",
      en: "Retry with same counter -> identical outputs, signable once",
    },
  },
  {
    row: 3,
    rail: "lightning",
    facts: {
      zh: "Lightning，quote 为 ISSUED / UNPAID 且未找回输出",
      en: "Lightning, quote ISSUED / UNPAID with 0 restored",
    },
    action: "conflict",
    outcome: {
      zh: "状态冲突，停止自动结算并转人工核查",
      en: "Halt automatic settle and flag for operator review",
    },
  },
  {
    row: 4,
    rail: "cashu",
    facts: {
      zh: "Cashu，客户输入 proofs 状态为 UNSPENT (NUT-07)",
      en: "Cashu, customer input proofs UNSPENT (NUT-07)",
    },
    action: "retry",
    outcome: {
      zh: "复用同一 counter 重试 NUT-03 swap",
      en: "Retry NUT-03 swap using the exact same counter range",
    },
  },
  {
    row: 5,
    rail: "cashu",
    facts: {
      zh: "Cashu，客户输入 proofs 在 Mint 处于 PENDING",
      en: "Cashu, customer input proofs PENDING at Mint",
    },
    action: "wait",
    outcome: {
      zh: "等待 Mint 完成处理，下一轮 watcher 复查",
      en: "Wait and re-check on the next watcher pass",
    },
  },
  {
    row: 6,
    rail: "cashu",
    facts: {
      zh: "Cashu，输入 proofs 已 SPENT 且未找回任何输出",
      en: "Cashu, input proofs SPENT with 0 restored",
    },
    action: "abort",
    outcome: {
      zh: "Token 已在别处花掉，订单安全回退为 PENDING",
      en: "Token was spent elsewhere -> abort back to PENDING",
    },
  },
];

export interface CrashScenarioConfig {
  key: CrashMatrixKey;
  rail: CrashRailId;
  crashPoint: CrashPointId;
  command: string;
  crashStepIndex: number;
  matchedTruthRow: number; // 1-based row in DECIDE_SETTLE_ROWS
  decisionAction: DecideSettleRow["action"];
  title: BilingualText;
  ledgerCrashedJson: string;
  ledgerRecoveredJson: string;
  crashLogs: {
    zh: readonly string[];
    en: readonly string[];
  };
  recoveryLogs: {
    zh: readonly string[];
    en: readonly string[];
  };
}

export const CRASH_MATRIX: Record<CrashMatrixKey, CrashScenarioConfig> = {
  "cashu:after-writeahead": {
    key: "cashu:after-writeahead",
    rail: "cashu",
    crashPoint: "after-writeahead",
    command: "npm run crash-demo -- cashu after-writeahead",
    crashStepIndex: 1,
    matchedTruthRow: 4,
    decisionAction: "retry",
    title: {
      zh: "Cashu (NUT-03/07) · after-writeahead（WAL 落盘后、swap 前强杀）",
      en: "Cashu (NUT-03/07) · after-writeahead (killed after WAL, before swap)",
    },
    ledgerCrashedJson: [
      "{",
      '  "id": "CK3F9A12E8",',
      '  "state": "SETTLING",',
      '  "settle": { "via": "cashu", "counter": 1042, "count": 4 },',
      '  "proofs": 0,',
      '  "notify": { "done": false }',
      "}",
    ].join("\n"),
    ledgerRecoveredJson: [
      "{",
      '  "id": "CK3F9A12E8",',
      '  "state": "PAID",',
      '  "paid": { "via": "cashu", "sats": 1161 },',
      '  "proofs": 4,',
      '  "notify": { "done": true }',
      "}",
    ].join("\n"),
    crashLogs: {
      zh: [
        "$ npm run crash-demo -- cashu after-writeahead",
        "[01] order CK3F9A12E8 created (PENDING · 1,161 sats due)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:cashu, counter:1042, count:4}",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-writeahead (before NUT-03 swap)",
      ],
      en: [
        "$ npm run crash-demo -- cashu after-writeahead",
        "[01] order CK3F9A12E8 created (PENDING · 1,161 sats due)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:cashu, counter:1042, count:4}",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-writeahead (before NUT-03 swap)",
      ],
    },
    recoveryLogs: {
      zh: [
        "[BOOT] 重启网关，recover() 发现 SETTLING 订单 CK3F9A12E8 (counter 1042..1045)",
        "[05] NUT-09 /v1/restore -> restored=0，NUT-07 检查客户 proofs=UNSPENT",
        "[05] decideSettle('cashu', {restored:0, inputState:'UNSPENT'}) => retry (Row #4)",
        "[06] 复用 counter=1042 完成 swap -> state=PAID · credited 1× · 0 sats lost · 0 double-pay",
      ],
      en: [
        "[BOOT] Gateway restarted; recover() found SETTLING order CK3F9A12E8 (counters 1042..1045)",
        "[05] NUT-09 /v1/restore -> restored=0; NUT-07 checkstate reports inputs UNSPENT",
        "[05] decideSettle('cashu', {restored:0, inputState:'UNSPENT'}) => retry (Row #4)",
        "[06] Retried swap on counter=1042 -> state=PAID · credited 1x · 0 sats lost · 0 double-pay",
      ],
    },
  },
  "cashu:after-mint": {
    key: "cashu:after-mint",
    rail: "cashu",
    crashPoint: "after-mint",
    command: "npm run crash-demo -- cashu after-mint",
    crashStepIndex: 3,
    matchedTruthRow: 1,
    decisionAction: "finish",
    title: {
      zh: "Cashu (NUT-03/07) · after-mint（Mint 已签发、proofs 落盘前强杀）",
      en: "Cashu (NUT-03/07) · after-mint (killed after Mint signed, before saving proofs)",
    },
    ledgerCrashedJson: [
      "{",
      '  "id": "CK3F9A12E8",',
      '  "state": "SETTLING",',
      '  "settle": { "via": "cashu", "counter": 1042, "count": 4 },',
      '  "proofs": 0,',
      '  "notify": { "done": false }',
      "}",
    ].join("\n"),
    ledgerRecoveredJson: [
      "{",
      '  "id": "CK3F9A12E8",',
      '  "state": "PAID",',
      '  "paid": { "via": "cashu", "sats": 1161 },',
      '  "proofs": 4,',
      '  "notify": { "done": true }',
      "}",
    ].join("\n"),
    crashLogs: {
      zh: [
        "$ npm run crash-demo -- cashu after-mint",
        "[01] order CK3F9A12E8 created (PENDING · 1,161 sats due)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:cashu, counter:1042, count:4}",
        "[03] Mint /v1/swap signed NUT-13 outputs for counters 1042..1045",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-mint (before saving proofs)",
      ],
      en: [
        "$ npm run crash-demo -- cashu after-mint",
        "[01] order CK3F9A12E8 created (PENDING · 1,161 sats due)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:cashu, counter:1042, count:4}",
        "[03] Mint /v1/swap signed NUT-13 outputs for counters 1042..1045",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-mint (before saving proofs)",
      ],
    },
    recoveryLogs: {
      zh: [
        "[BOOT] 重启网关，recover() 发现 SETTLING 订单 CK3F9A12E8 (counter 1042..1045)",
        "[05] NUT-13 重算盲化输出并调用 NUT-09 /v1/restore -> 找回 4 个已签发 proofs",
        "[05] decideSettle('cashu', {restored:4}) => finish (Row #1)",
        "[06] 落盘 proofs 并幂等签发 Key -> state=PAID · credited 1× · 0 sats lost · 0 double-pay",
      ],
      en: [
        "[BOOT] Gateway restarted; recover() found SETTLING order CK3F9A12E8 (counters 1042..1045)",
        "[05] Re-derived NUT-13 outputs & called NUT-09 /v1/restore -> recovered 4 signed proofs",
        "[05] decideSettle('cashu', {restored:4}) => finish (Row #1)",
        "[06] Saved proofs & issued key once -> state=PAID · credited 1x · 0 sats lost · 0 double-pay",
      ],
    },
  },
  "lightning:after-writeahead": {
    key: "lightning:after-writeahead",
    rail: "lightning",
    crashPoint: "after-writeahead",
    command: "npm run crash-demo -- lightning after-writeahead",
    crashStepIndex: 1,
    matchedTruthRow: 2,
    decisionAction: "retry",
    title: {
      zh: "Lightning (NUT-04/17) · after-writeahead（WAL 落盘后、mint 前强杀）",
      en: "Lightning (NUT-04/17) · after-writeahead (killed after WAL, before NUT-04 mint)",
    },
    ledgerCrashedJson: [
      "{",
      '  "id": "CK7B20D41F",',
      '  "state": "SETTLING",',
      '  "settle": { "via": "lightning", "counter": 1046, "count": 4 },',
      '  "proofs": 0,',
      '  "notify": { "done": false }',
      "}",
    ].join("\n"),
    ledgerRecoveredJson: [
      "{",
      '  "id": "CK7B20D41F",',
      '  "state": "PAID",',
      '  "paid": { "via": "lightning", "sats": 1161 },',
      '  "proofs": 4,',
      '  "notify": { "done": true }',
      "}",
    ].join("\n"),
    crashLogs: {
      zh: [
        "$ npm run crash-demo -- lightning after-writeahead",
        "[01] NUT-04 bolt11 paid · NUT-17 WebSocket pushed quote=PAID (1,161 sats)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:lightning, counter:1046, count:4}",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-writeahead (before NUT-04 mint)",
      ],
      en: [
        "$ npm run crash-demo -- lightning after-writeahead",
        "[01] NUT-04 bolt11 paid · NUT-17 WebSocket pushed quote=PAID (1,161 sats)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:lightning, counter:1046, count:4}",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-writeahead (before NUT-04 mint)",
      ],
    },
    recoveryLogs: {
      zh: [
        "[BOOT] 重启网关，recover() 发现 SETTLING 订单 CK7B20D41F (counter 1046..1049)",
        "[05] NUT-09 /v1/restore -> restored=0，查询 NUT-04 quote 状态仍为 PAID",
        "[05] decideSettle('lightning', {restored:0, quoteState:'PAID'}) => retry (Row #2)",
        "[06] 复用 counter=1046 完成 mint -> state=PAID · credited 1× · 0 sats lost · 0 double-pay",
      ],
      en: [
        "[BOOT] Gateway restarted; recover() found SETTLING order CK7B20D41F (counters 1046..1049)",
        "[05] NUT-09 /v1/restore -> restored=0; NUT-04 quote check confirms quoteState=PAID",
        "[05] decideSettle('lightning', {restored:0, quoteState:'PAID'}) => retry (Row #2)",
        "[06] Retried mint on counter=1046 -> state=PAID · credited 1x · 0 sats lost · 0 double-pay",
      ],
    },
  },
  "lightning:after-mint": {
    key: "lightning:after-mint",
    rail: "lightning",
    crashPoint: "after-mint",
    command: "npm run crash-demo -- lightning after-mint",
    crashStepIndex: 3,
    matchedTruthRow: 1,
    decisionAction: "finish",
    title: {
      zh: "Lightning (NUT-04/17) · after-mint（Mint 已签发、proofs 落盘前强杀）",
      en: "Lightning (NUT-04/17) · after-mint (killed after Mint signed, before saving proofs)",
    },
    ledgerCrashedJson: [
      "{",
      '  "id": "CK7B20D41F",',
      '  "state": "SETTLING",',
      '  "settle": { "via": "lightning", "counter": 1046, "count": 4 },',
      '  "proofs": 0,',
      '  "notify": { "done": false }',
      "}",
    ].join("\n"),
    ledgerRecoveredJson: [
      "{",
      '  "id": "CK7B20D41F",',
      '  "state": "PAID",',
      '  "paid": { "via": "lightning", "sats": 1161 },',
      '  "proofs": 4,',
      '  "notify": { "done": true }',
      "}",
    ].join("\n"),
    crashLogs: {
      zh: [
        "$ npm run crash-demo -- lightning after-mint",
        "[01] NUT-04 bolt11 paid · NUT-17 WebSocket pushed quote=PAID (1,161 sats)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:lightning, counter:1046, count:4}",
        "[03] Mint /v1/mint/bolt11 signed NUT-13 outputs for counters 1046..1049",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-mint (before saving proofs)",
      ],
      en: [
        "$ npm run crash-demo -- lightning after-mint",
        "[01] NUT-04 bolt11 paid · NUT-17 WebSocket pushed quote=PAID (1,161 sats)",
        "[02] ledger.json fsynced: state=SETTLING settle={via:lightning, counter:1046, count:4}",
        "[03] Mint /v1/mint/bolt11 signed NUT-13 outputs for counters 1046..1049",
        "[FATAL] SIGKILL (exit 137) injected at CRASH_AT=after-mint (before saving proofs)",
      ],
    },
    recoveryLogs: {
      zh: [
        "[BOOT] 重启网关，recover() 发现 SETTLING 订单 CK7B20D41F (counter 1046..1049)",
        "[05] NUT-13 重算盲化输出并调用 NUT-09 /v1/restore -> 找回 4 个已签发 proofs",
        "[05] decideSettle('lightning', {restored:4}) => finish (Row #1)",
        "[06] 落盘 proofs 并幂等签发 Key -> state=PAID · credited 1× · 0 sats lost · 0 double-pay",
      ],
      en: [
        "[BOOT] Gateway restarted; recover() found SETTLING order CK7B20D41F (counters 1046..1049)",
        "[05] Re-derived NUT-13 outputs & called NUT-09 /v1/restore -> recovered 4 signed proofs",
        "[05] decideSettle('lightning', {restored:4}) => finish (Row #1)",
        "[06] Saved proofs & issued key once -> state=PAID · credited 1x · 0 sats lost · 0 double-pay",
      ],
    },
  },
};

export interface EvidenceItem {
  id: string;
  tag: string;
  text: BilingualText;
}

export const VERIFIABLE_EVIDENCE: readonly EvidenceItem[] = [
  {
    id: "berlin",
    tag: "2026-10-02",
    text: {
      zh: "诞生于 bitcoin++ Berlin 2026，手机钱包支付 1,161 sats 完成首次主网调用。",
      en: "Born at bitcoin++ Berlin 2026. First mainnet call paid 1,161 sats from a mobile wallet.",
    },
  },
  {
    id: "cashubtc",
    tag: "2026-10-06",
    text: {
      zh: "获 @CashuBTC 转发，并收录于 awesome-cashu (LLM Purchase)。",
      en: "Reposted by @CashuBTC and listed in awesome-cashu (LLM Purchase).",
    },
  },
  {
    id: "tests",
    tag: "135+ / 15",
    text: {
      zh: "135+ 单元测试与 15 项 testnut 端到端校验，支持 npm run crash-demo 复现。",
      en: "135+ unit tests and 15 testnut E2E checks, reproducible via npm run crash-demo.",
    },
  },
  {
    id: "backends",
    tag: "BACKENDS",
    text: {
      zh: "兼容 new-api、LiteLLM 或内置零依赖计费代理。",
      en: "Works with new-api, LiteLLM, or the built-in zero-dependency metering proxy.",
    },
  },
  {
    id: "license",
    tag: "MIT",
    text: {
      zh: "MIT 开源协议，代码与协议规范全部公开可审计。",
      en: "MIT open source. Full source code and protocol specs are publicly auditable.",
    },
  },
];

export interface BoundaryItem {
  id: string;
  index: string;
  title: BilingualText;
  detail: BilingualText;
}

export const HONEST_BOUNDARIES: readonly BoundaryItem[] = [
  {
    id: "proxy",
    index: "01",
    title: {
      zh: "代理网关 / list price 计费",
      en: "Proxy / list price billing model",
    },
    detail: {
      zh: "属于按标价计费的代理层，不宣称官方直连厂商 API。",
      en: "Operates as a proxy at list price. Does not claim official direct vendor API.",
    },
  },
  {
    id: "privacy",
    index: "02",
    title: {
      zh: "仅支付层假名 (pseudonymous)",
      en: "Payment-layer pseudonymous only",
    },
    detail: {
      zh: "非 AWS Nitro Enclave 机密计算，不承诺服务端看不到提示词。",
      en: "Not AWS Nitro Enclave confidential compute. Does not promise the server cannot see prompts.",
    },
  },
  {
    id: "custody",
    index: "03",
    title: {
      zh: "提现前为单 Mint 托管",
      en: "Single-Mint custodial before withdrawal",
    },
    detail: {
      zh: "电子现金在兑付前受单 Mint 信任模型约束，按需小额充值使用。",
      en: "Balances remain single-Mint custodial until withdrawn. Top up on demand as you use it.",
    },
  },
];

export interface ChronicleEra {
  id: string;
  year: string;
  title: BilingualText;
  milestone: BilingualText;
  anchor: BilingualText;
  chapterHint: BilingualText;
}

export const STORIES_URLS = {
  zh: "https://beihaili.github.io/Stories-about-Bitcoin/zh/",
  en: "https://beihaili.github.io/Stories-about-Bitcoin/en/",
  github: "https://github.com/beihaili/Stories-about-Bitcoin",
} as const;

export const CHRONICLE_ERAS: readonly ChronicleEra[] = [
  {
    id: "1976",
    year: "1976",
    title: {
      zh: "哈耶克《货币非国有化》",
      en: "Hayek's Denationalisation of Money",
    },
    milestone: {
      zh: "货币竞争思想源头",
      en: "Monetary Competition Roots",
    },
    anchor: {
      zh: "1976 年哈耶克提出废除国家货币垄断，为去中心化竞争性货币埋下理论伏笔。",
      en: "In 1976 Hayek proposed ending state monopoly on money, planting the intellectual seed for non-sovereign currency.",
    },
    chapterHint: {
      zh: "第 1 时期 · 思想前史",
      en: "Era 01 · Prehistory",
    },
  },
  {
    id: "cypherpunks",
    year: "1980s–1990s",
    title: {
      zh: "密码朋克",
      en: "Cypherpunks",
    },
    milestone: {
      zh: "eCash / Hashcash / B-money / Bit Gold",
      en: "eCash / Hashcash / B-money / Bit Gold",
    },
    anchor: {
      zh: "密码学邮件列表围绕盲签名、工作量证明与隐私通信持续实验，拼齐比特币所需的关键组件。",
      en: "Cryptography mailing lists built blind signatures, proof-of-work, and digital cash prototypes that preceded Bitcoin.",
    },
    chapterHint: {
      zh: "第 2 时期 · 密码朋克",
      en: "Era 02 · Cypherpunks",
    },
  },
  {
    id: "2008",
    year: "2008",
    title: {
      zh: "比特币白皮书",
      en: "Bitcoin Whitepaper",
    },
    milestone: {
      zh: "2008-10-31 邮件列表发布",
      en: "Published Oct 31, 2008",
    },
    anchor: {
      zh: "金融危机爆发之际，中本聪发布 9 页白皮书，用点对点时间戳链解决双花问题。",
      en: "Amid the 2008 financial crisis, Satoshi Nakamoto published the 9-page whitepaper solving double-spending without a trusted third party.",
    },
    chapterHint: {
      zh: "第 3 时期 · 白皮书诞生",
      en: "Era 03 · Whitepaper",
    },
  },
  {
    id: "2009",
    year: "2009",
    title: {
      zh: "创世区块",
      en: "Genesis Block",
    },
    milestone: {
      zh: "2009-01-03 区块高度 #0",
      en: "Jan 3, 2009 · Block #0",
    },
    anchor: {
      zh: "创世区块刻下《泰晤士报》银行救助头版标题，随后哈尔·芬尼运行节点并接收首笔点对点转账。",
      en: "Block #0 embedded The Times bank-bailout headline, followed by Hal Finney running the software and receiving the first P2P transaction.",
    },
    chapterHint: {
      zh: "第 4 时期 · 网络启动",
      en: "Era 04 · Genesis",
    },
  },
  {
    id: "2010",
    year: "2010",
    title: {
      zh: "早期论坛与披萨",
      en: "Early Forum & Pizza",
    },
    milestone: {
      zh: "10,000 BTC 换两张披萨",
      en: "10,000 BTC for Two Pizzas",
    },
    anchor: {
      zh: "Bitcointalk 成为核心协作阵地，Laszlo 用 1 万枚 BTC 完成首次实物交易，中本聪于年末隐退。",
      en: "Bitcointalk anchored early engineering debate, Laszlo traded 10,000 BTC for two pizzas, and Satoshi stepped back by year end.",
    },
    chapterHint: {
      zh: "第 5 时期 · 早期社区",
      en: "Era 05 · Early Forum",
    },
  },
  {
    id: "mtgox",
    year: "2011–2014",
    title: {
      zh: "门头沟风波",
      en: "Mt. Gox Era",
    },
    milestone: {
      zh: "中心化托管风险警示",
      en: "Custodial Risk Lesson",
    },
    anchor: {
      zh: "一度承接超七成交易量的 Mt. Gox 因管理与安全漏洞破产，促成 Not your keys, not your coins 共识。",
      en: "Mt. Gox handled over 70% of volume before collapsing from security failures, cementing Not your keys, not your coins.",
    },
    chapterHint: {
      zh: "第 6 时期 · 交易所阵痛",
      en: "Era 06 · Mt. Gox",
    },
  },
  {
    id: "blocksize",
    year: "2015–2017",
    title: {
      zh: "区块大小战争",
      en: "Blocksize War",
    },
    milestone: {
      zh: "SegWit 激活与全节点主权",
      en: "SegWit & User-Validated Rules",
    },
    anchor: {
      zh: "围绕扩容路线的长期博弈最终通过 UASF 与 SegWit 落地，确立普通全节点对共识规则的守护边界。",
      en: "A multi-year scaling standoff resolved with SegWit activation, proving full-node users enforce Bitcoin's consensus rules.",
    },
    chapterHint: {
      zh: "第 7 时期 · 共识之战",
      en: "Era 07 · Blocksize War",
    },
  },
  {
    id: "312",
    year: "2020",
    title: {
      zh: "312 流动性冲击",
      en: "Mar 12, 2020 Crash",
    },
    milestone: {
      zh: "单日腰斩与杠杆出清",
      en: "Global Liquidity Shock",
    },
    anchor: {
      zh: "2020 年 3 月 12 日全球市场流动性枯竭引发连环清算，比特币单日重挫近半，却在链上继续稳定出块。",
      en: "On March 12, 2020 global liquidity dried up and leveraged positions cascaded, yet Bitcoin kept producing blocks on schedule.",
    },
    chapterHint: {
      zh: "第 8 时期 · 极端压力测试",
      en: "Era 08 · Mar 12 Shock",
    },
  },
  {
    id: "100k",
    year: "2024–2025",
    title: {
      zh: "十万美元时代",
      en: "$100K Era",
    },
    milestone: {
      zh: "现货 ETF、第四次减半与新周期",
      en: "Spot ETFs, 4th Halving & $100K",
    },
    anchor: {
      zh: "现货 ETF 上市与第四次减半推动比特币迈入十万美元关口，从密码朋克实验成长为全球结算网络。",
      en: "Spot ETFs and the fourth halving carried Bitcoin past $100K, marking its shift from cypherpunk code to global settlement asset.",
    },
    chapterHint: {
      zh: "第 9 时期 · 全球化阶段",
      en: "Era 09 · $100K Era",
    },
  },
];

export const STORIES_STATS = {
  chapters: "39",
  eras: "9",
  charsZh: "约 27 万汉字",
  charsEn: "~270k Chinese Chars",
  editionZh: "v3.0 中英双语 PDF & EPUB",
  editionEn: "v3.0 Bilingual PDF & EPUB",
  gardenZh: "社区短篇集「The Garden」",
  gardenEn: 'Community Anthology "The Garden"',
  license: "CC BY-SA 4.0 / MIT",
} as const;

export const EDUCATION_URLS = {
  web3Demo: "https://beihaili.github.io/Get-Started-with-Web3/",
  web3Github: "https://github.com/beihaili/Get-Started-with-Web3",
  questsGithub: "https://github.com/beihaili/Bitcoin-Study-Quests",
} as const;

export const EDUCATION_METRICS = [
  {
    value: "585+",
    label: { zh: "GitHub Stars", en: "GitHub Stars" },
  },
  {
    value: "11 / 62",
    label: { zh: "模块 / 讲课程", en: "Modules / Lessons" },
  },
  {
    value: "63",
    label: { zh: "核心术语表", en: "Glossary Terms" },
  },
  {
    value: "124",
    label: { zh: "双语 AI 索引条目", en: "Bilingual AI Index" },
  },
  {
    value: "6 Tools",
    label: { zh: "本地只读 MCP Server", en: "Local Read-Only MCP" },
  },
  {
    value: "14 Days",
    label: { zh: "Signet / Testnet 任务轨", en: "Signet / Testnet Track" },
  },
] as const;

export const AI_NATIVE_ARTIFACTS = [
  {
    path: "llms.txt",
    desc: {
      zh: "面向 LLM 与编码代理的课程总目录",
      en: "Course directory structured for LLMs and coding agents",
    },
  },
  {
    path: "ai/manifest.json",
    desc: {
      zh: "模块元数据、章节路由与许可声明",
      en: "Module metadata, route map, and license manifest",
    },
  },
  {
    path: "ai/content-index.json",
    desc: {
      zh: "124 条中英双语检索索引与术语映射",
      en: "124 bilingual retrieval entries and glossary mappings",
    },
  },
  {
    path: "MCP Server (6 tools)",
    desc: {
      zh: "本地只读查询课程、术语与学习路径",
      en: "Local read-only query tools for lessons, terms, and paths",
    },
  },
] as const;

export interface ProofLedgerEntry {
  id: string;
  badge: BilingualText;
  badgeTone: "emerald" | "orange" | "amber";
  title: BilingualText;
  metric: string;
  summary: BilingualText;
  tags: readonly string[];
}

export const VERIFY_LEDGER_ENTRIES: readonly ProofLedgerEntry[] = [
  {
    id: "boss-challenge",
    badge: {
      zh: "全程通关",
      en: "COMPLETED",
    },
    badgeTone: "emerald",
    title: {
      zh: "Chaincode Labs BOSS Challenge",
      en: "Chaincode Labs BOSS Challenge",
    },
    metric: "Signet · Taproot · LND",
    summary: {
      zh: "已完成全部工程挑战：Signet 钱包、Taproot 2-of-2 多签 (OP_CHECKSIGADD)、6 策略 Coin Selection 与 LND 多跳路由/洋葱包解析。",
      en: "Completed end-to-end engineering track: Signet wallet, Taproot 2-of-2 multisig (OP_CHECKSIGADD), 6-strategy Coin Selection, and LND multi-hop routing & onion packet.",
    },
    tags: [
      "Signet Wallet",
      "OP_CHECKSIGADD",
      "6-Strategy Coin Selection",
      "LND Onion Routing",
    ],
  },
  {
    id: "full-node",
    badge: {
      zh: "主网验证",
      en: "MAINNET NODE",
    },
    badgeTone: "orange",
    title: {
      zh: "独立主网比特币全节点",
      en: "Independent Mainnet Bitcoin Full Node",
    },
    metric: "761GB+ · #902,873+",
    summary: {
      zh: "自建独立验证的 Bitcoin Core 主网全节点，数据量 761GB+，已验证区块高度 902,873+，不依赖第三方区块浏览器背书。",
      en: "Self-hosted validating Bitcoin Core mainnet node with 761GB+ chain data at block height 902,873+, verifying consensus rules locally.",
    },
    tags: ["Bitcoin Core", "761GB+ Data", "Height 902,873+", "Self-Validated"],
  },
  {
    id: "podcast-97",
    badge: {
      zh: "2026-04-25 · 50 MIN",
      en: "2026-04-25 · 50 MIN",
    },
    badgeTone: "amber",
    title: {
      zh: "播客《发现比特币》#97 期",
      en: "Podcast: Discovering Bitcoin #97",
    },
    metric: "YouTube / Spotify",
    summary: {
      zh: "50 分钟深度对谈（YouTube / Spotify 可检索），复盘从 312 清算走向阅读源码、运行节点与开源写作的完整路径。",
      en: "50-minute interview (searchable on YouTube / Spotify) covering the path from the Mar 12 liquidation to source code study and open-source writing.",
    },
    tags: ["Episode #97", "2026-04-25", "50 min", "YouTube / Spotify"],
  },
];

export const PUBLIC_ENTRY_LINKS = {
  xPinnedDirectory: "https://x.com/bhbtc1337/status/2129814759268917479",
  xProfile: "https://x.com/bhbtc1337",
  githubProfile: "https://github.com/beihaili",
} as const;
