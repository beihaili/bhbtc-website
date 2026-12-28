import type { AtlasCoreTopicId } from "@/data/topicAtlas";

export type MythVerdict = "false" | "mostly-false" | "nuanced";

export interface MythCitation {
  archiveId: string;
  timestampUtc: string;
  /** Exact verbatim substring matched against whitespace-normalized entry.text in satoshi-archive.json */
  exactQuote: string;
  contextNote: { zh: string; en: string };
}

export interface BitcoinMythItem {
  id: string;
  number: string;
  topic: AtlasCoreTopicId;
  verdict: MythVerdict;
  myth: { zh: string; en: string };
  reality: { zh: string; en: string };
  technicalEvidence: { zh: string; en: string };
  citations: MythCitation[];
}

export const MYTH_VERDICT_META: Record<
  MythVerdict,
  {
    label: { zh: string; en: string };
    shortLabel: { zh: string; en: string };
    badgeClass: string;
  }
> = {
  false: {
    label: { zh: "原档证伪", en: "Refuted" },
    shortLabel: { zh: "不实", en: "False" },
    badgeClass:
      "border-[#EF4444]/40 bg-[#EF4444]/12 text-[#FCA5A5]",
  },
  "mostly-false": {
    label: { zh: "严重误读", en: "Mostly False" },
    shortLabel: { zh: "偏误", en: "Mostly False" },
    badgeClass:
      "border-[#F7931A]/45 bg-[#F7931A]/12 text-[#FDBA74]",
  },
  nuanced: {
    label: { zh: "需补语境", en: "Nuanced" },
    shortLabel: { zh: "有语境", en: "Nuanced" },
    badgeClass:
      "border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#7DD3FC]",
  },
};

export const BITCOIN_MYTHS: readonly BitcoinMythItem[] = [
  {
    id: "myth-01-energy-peg",
    number: "01",
    topic: "monetary-policy",
    verdict: "false",
    myth: {
      zh: "比特币价格由挖矿电费锚定，属于“能源本位”货币。",
      en: "Bitcoin's price is pegged to mining electricity cost as an energy-backed currency.",
    },
    reality: {
      zh: "中本聪明确否认比特币与能源成本挂钩，指出价格最终由市场供需决定。",
      en: "Satoshi explicitly rejected any energy-peg claim, stating that market forces govern price.",
    },
    technicalEvidence: {
      zh: "难度调整（每 2016 个区块）确保平均出块间隔维持在约 10 分钟，全网发行量固定不变。因果方向恰恰相反：币价预期先决定矿工愿意投入的算力与电力预算，而不是电费倒推币价下限。",
      en: "Difficulty retargeting every 2,016 blocks locks issuance near 10-minute intervals regardless of total energy spend. Causality runs in reverse: market price drives the security budget miners are willing to burn, not the other way around.",
    },
    citations: [
      {
        archiveId: "topic234-msg1976",
        timestampUtc: "2010-07-05T21:31:14Z",
        exactQuote:
          "It's not stable-with-respect-to-energy. There was a discussion on this. It's not tied to the cost of energy. NLS's estimate based on energy was a good estimated starting point, but market forces will increasingly dominate.",
        contextNote: {
          zh: "中本聪审校 Slashdot 1.0 投稿草稿时直接删除了“锚定能源成本”的说法。",
          en: "Written while editing a draft Slashdot submission announcing Bitcoin 0.3.",
        },
      },
    ],
  },
  {
    id: "myth-02-intrinsic-value",
    number: "02",
    topic: "monetary-policy",
    verdict: "false",
    myth: {
      zh: "没有实物用途或内在价值，数字稀缺物不可能成为货币。",
      en: "Without intrinsic physical utility, a scarce digital asset cannot function as money.",
    },
    reality: {
      zh: "中本聪提出著名的“无用灰金属”思想实验，论证可跨信道传输的稀缺性本身即可触发交换价值。",
      en: "Satoshi's famous base-metal thought experiment argues that verifiable scarcity plus telecom transportability can bootstrap monetary value.",
    },
    technicalEvidence: {
      zh: "比特币把物理稀缺转化为密码学可验证规则：节点独立验证每笔 Coinbase 奖励（2100 万枚总量上限、每 21 万块减半）和 UTXO 合法性，无需依赖工业消费需求或第三方信用背书。",
      en: "Full nodes independently enforce scarcity rules (21M cap, 210,000-block halving schedule) and UTXO validity. Monetary utility emerges from transportability over communications channels and unforgeable costliness.",
    },
    citations: [
      {
        archiveId: "topic583-msg11405",
        timestampUtc: "2010-08-27T17:32:07Z",
        exactQuote:
          "If it somehow acquired any value at all for whatever reason, then anyone wanting to transfer wealth over a long distance could buy some, transmit it, and have the recipient sell it.",
        contextNote: {
          zh: "回应“比特币是否违背米塞斯回归定理”的讨论，说明稀缺且可经通信信道传输的资产如何产生交换价值。",
          en: "From the thread debating whether Bitcoin violates Mises' Regression Theorem.",
        },
      },
      {
        archiveId: "topic583-msg11405",
        timestampUtc: "2010-08-27T17:32:07Z",
        exactQuote:
          "But if there were nothing in the world with intrinsic value that could be used as money, only scarce but no intrinsic value, I think people would still take up something.",
        contextNote: {
          zh: "指出传统货币定义忽略了“纯稀缺且便于远程传输”的新形态。",
          en: "Satoshi notes that scarcity alone can still support monetary adoption when no intrinsic-value rival dominates.",
        },
      },
    ],
  },
  {
    id: "myth-03-lost-coins",
    number: "03",
    topic: "monetary-policy",
    verdict: "false",
    myth: {
      zh: "丢失私钥会让比特币系统缺血停摆，且未来矿工算力会改去盗取休眠币。",
      en: "Lost coins break Bitcoin's supply and will eventually incentivize miners to crack old keys.",
    },
    reality: {
      zh: "中本聪认为丢币相当于按比例向全体持币人捐赠，且暴力破解私钥的算力鸿沟远超挖矿收益。",
      en: "Satoshi framed lost coins as a pro-rata donation to remaining holders and noted the astronomical brute-force gap vs. mining.",
    },
    technicalEvidence: {
      zh: "secp256k1 公钥哈希地址拥有 160 位输出空间（RIPEMD-160）与 256 位私钥空间；即便面对已知公钥地址，暴力求私钥也远不如参与诚实挖矿。单位精度内部支持 8 位小数（satoshi），供应减少可通过计价单位缩放无损吸收。",
      en: "Private keys inhabit a 256-bit space (addresses hash down to 160 bits via HASH160). Internally, amounts already carry 8 decimal places (satoshis), so lost supply simply reduces float without impairing divisibility.",
    },
    citations: [
      {
        archiveId: "topic198-msg1647",
        timestampUtc: "2010-06-21T17:48:26Z",
        exactQuote:
          "Lost coins only make everyone else's coins worth slightly more. Think of it as a donation to everyone.",
        contextNote: {
          zh: "回应“死币”对货币流通总量影响的经典问答。",
          en: "Satoshi's reply in the classic 'Dying bitcoins' thread.",
        },
      },
      {
        archiveId: "topic198-msg1647",
        timestampUtc: "2010-06-21T17:48:26Z",
        exactQuote:
          "Computers have to get about 2^200 times faster before that starts to be a problem. Someone with lots of compute power could make more money by generating than by trying to steal.",
        contextNote: {
          zh: "正面回复 Laszlo 关于算力是否会转向破解丢币私钥的担忧。",
          en: "Answering Laszlo's question on mining vs. attempting to recover lost keys.",
        },
      },
    ],
  },
  {
    id: "myth-04-quantum-instant",
    number: "04",
    topic: "consensus-pow",
    verdict: "mostly-false",
    myth: {
      zh: "量子计算机一旦问世，比特币会瞬间归零且完全无法升级修复。",
      en: "Quantum computers will instantly kill Bitcoin with zero upgrade or migration path.",
    },
    reality: {
      zh: "中本聪区分了“瞬间突发突破”与“渐进演化”：若属渐进突破，协议可升级更强签名与哈希算法。",
      en: "Satoshi distinguished a sudden overnight break from gradual progress, outlining an orderly migration to stronger signatures and hashes.",
    },
    technicalEvidence: {
      zh: "未消费且未暴露公钥的 P2PKH / P2WPKH 地址仅公开哈希值（受 Grover 平方根加速约束，强度仍远优于暴力碰撞）。如量子算力渐进逼近，可通过软分叉引入后量子签名方案，让用户将资产重签迁移至新地址类型。",
      en: "Unspent P2PKH/P2WPKH outputs hide the public key behind a hash, exposing only quadratic Grover speedup rather than Shor's algorithm. Gradual advances permit adding post-quantum signature opcodes so holders migrate UTXOs to fresh outputs.",
    },
    citations: [
      {
        archiveId: "topic202-msg2133",
        timestampUtc: "2010-07-10T13:36:17Z",
        exactQuote:
          "If it happens gradually, we can still transition to something stronger. When you run the upgraded software for the first time, it would re-sign all your money with the new stronger signature algorithm.",
        contextNote: {
          zh: "说明签名算法在面临渐进密码学威胁时的自我重签迁移思路。",
          en: "Explaining how wallets can migrate funds to stronger signatures during a gradual transition.",
        },
      },
      {
        archiveId: "topic191-msg1585",
        timestampUtc: "2010-06-14T20:39:50Z",
        exactQuote:
          "If the hash breakdown came gradually, we could transition to a new hash in an orderly way. The software would be programmed to start using a new hash after a certain block number.",
        contextNote: {
          zh: "补充说明若 SHA-256 出现渐进弱化，也可按区块高度有序切换新哈希。",
          en: "Complementary note on height-activated hash-function transitions.",
        },
      },
    ],
  },
  {
    id: "myth-05-fast-hardware-prints-more",
    number: "05",
    topic: "consensus-pow",
    verdict: "false",
    myth: {
      zh: "单一僵尸网络或更快硬件能直接印出更多比特币，或必然摧毁 PoW 共识。",
      en: "Faster mining hardware or one large botnet prints extra coins and inevitably breaks PoW.",
    },
    reality: {
      zh: "全网每日产币总量恒定，更强算力只重新分配份额；PoW 只需诚实算力总和高于单一攻击者。",
      en: "Total daily issuance is fixed regardless of hardware speed, and PoW requires collective honest power to exceed any single attacker.",
    },
    technicalEvidence: {
      zh: "比特币的共识安全边界并非要求单个“好人”算力最强，而是依靠分布式参与者（长尾中小矿工）合力超过单个攻击者；且任何超发区块（如 2010-08-15 溢出漏洞事件）都会被全节点共识规则拒收。",
      en: "Faster machines shift share distribution without raising aggregate block subsidy. Security rests on the sum of independent economic miners outweighing any single adversary, while invalid over-issuance blocks are rejected by verifying nodes.",
    },
    citations: [
      {
        archiveId: "topic12-msg54",
        timestampUtc: "2009-12-12T17:52:44Z",
        exactQuote:
          "The average total coins generated across the network per day stays the same. Faster machines just get a larger share than slower machines. If everyone bought faster machines, they wouldn't get more coins than before.",
        contextNote: {
          zh: "提前澄清算力军备竞赛只影响分配比例，不增加货币供给总量。",
          en: "Clarifying that faster mining gear reallocates share rather than inflating supply.",
        },
      },
      {
        archiveId: "email-5",
        timestampUtc: "2008-11-03T16:23:49Z",
        exactQuote:
          "The requirement is that the good guys collectively have more CPU power than any single attacker.",
        contextNote: {
          zh: "在密码学邮件列表回应“10 万台僵尸网络攻击”质疑时的精确界定。",
          en: "Refining the whitepaper threat model on the Cryptography Mailing List.",
        },
      },
    ],
  },
  {
    id: "myth-06-every-user-full-node",
    number: "06",
    topic: "scaling-spv",
    verdict: "false",
    myth: {
      zh: "中本聪原意是要求全球每个普通用户都必须亲自运行全节点并参与挖矿。",
      en: "Satoshi intended every ordinary user to run a full mining network node.",
    },
    reality: {
      zh: "中本聪明确写道“每个用户都跑节点并不是大规模下的预期配置”，普通用户可使用轻客户端。",
      en: "Satoshi explicitly wrote that every user running a network node was not the intended configuration at large scale.",
    },
    technicalEvidence: {
      zh: "白皮书第 8 节专门定义了 SPV（简化支付验证）角色分层：节点与矿工承担完整验证与中继，终端钱包只需保存约 80 字节/块的区块头链并核验默克尔分支，即可独立确认交易已被包含进最长工作量证明链。",
      en: "Whitepaper Section 8 separates full validating/generating nodes from lightweight clients that track 80-byte block headers and Merkle inclusion proofs. Today's ecosystem preserves this layering across archival nodes, pruned nodes, and light wallets.",
    },
    citations: [
      {
        archiveId: "topic532-msg6306",
        timestampUtc: "2010-07-29T02:00:38Z",
        exactQuote:
          "The current system where every user is a network node is not the intended configuration for large scale. That would be like every Usenet user runs their own NNTP server.",
        contextNote: {
          zh: "著名的 Usenet / NNTP 类比，出现在与 Dan Larimer (bytemaster) 辩论扩容时。",
          en: "The famous Usenet/NNTP analogy from Satoshi's scalability debate with bytemaster.",
        },
      },
    ],
  },
  {
    id: "myth-07-spv-blind-trust",
    number: "07",
    topic: "scaling-spv",
    verdict: "false",
    myth: {
      zh: "不下载整条区块链的轻钱包，必须无条件信任某个中心化节点记账。",
      en: "Lightweight clients that skip the full chain must blindly trust a central node to verify payments.",
    },
    reality: {
      zh: "中本聪指出 SPV 轻客户端无需信任单个节点就能自己验证支付是否进入最长链。",
      en: "Satoshi emphasized that SPV clients still verify payment inclusion themselves via headers and proofs rather than blindly trusting a node.",
    },
    technicalEvidence: {
      zh: "每条区块头仅 80 字节，含前一区块哈希、难度目标与默克尔根。轻客户端校验多节点共识的区块头工作量，再配合默克尔分支验证目标交易确属该区块；其局限在于无法独立检测无效区块里的通胀违规（需依赖欺诈证明或运行精简全节点）。",
      en: "Block headers (80 bytes each) chain proof-of-work and commit to a Merkle root. An SPV client independently verifies PoW and inclusion paths; its residual caveat is inability to detect consensus-invalid state transitions inside a mined block without fraud proofs or a pruned full node.",
    },
    citations: [
      {
        archiveId: "topic286-msg2947",
        timestampUtc: "2010-07-14T21:10:52Z",
        exactQuote:
          "It does not need to trust a node to verify payments, it can still verify them itself.",
        contextNote: {
          zh: "明确说明轻客户端的核心价值在于自主验证而非纯中心化查询。",
          en: "Clarifying the trust model of Simplified Payment Verification.",
        },
      },
      {
        archiveId: "email-3",
        timestampUtc: "2008-11-03T01:37:43Z",
        exactQuote:
          "it would be safe for users to use Simplified Payment Verification (section 8) to check for double spending, which only requires having the chain of block headers",
        contextNote: {
          zh: "白皮书发布仅 3 天，中本聪在邮件列表中向 James A. Donald 阐述 SPV 扩容路径。",
          en: "Written three days after publishing the whitepaper in response to James A. Donald.",
        },
      },
    ],
  },
  {
    id: "myth-08-completely-anonymous",
    number: "08",
    topic: "privacy",
    verdict: "false",
    myth: {
      zh: "比特币是一套完全匿名、天然不可追踪的“暗网货币”。",
      en: "Bitcoin was pitched and built as a completely anonymous, untraceable currency.",
    },
    reality: {
      zh: "中本聪主动反对拿“匿名”作为首页核心宣传点，强调比特币账本公开且每枚币的流转可被关联。",
      en: "Satoshi explicitly pushed back against leading with 'anonymous' and noted coin-to-coin linkage is visible on the ledger.",
    },
    technicalEvidence: {
      zh: "比特币采用的是“伪匿名”模型：所有交易输入、输出与金额在公共账本上永久明文可查。隐私保护依赖不复用地址（每笔交易生成新密钥对）与网络层隐蔽；一旦地址与现实身份发生关联（如 KYC 交易所），链上聚类即可溯源资金链路。",
      en: "Bitcoin is pseudonymous, not anonymous. Inputs, outputs, and amounts are permanently public on-chain; privacy relies on avoiding address reuse and separating network metadata from identity. Once an address touches a known identity, graph clustering can trace flows.",
    },
    citations: [
      {
        archiveId: "topic234-msg1976",
        timestampUtc: "2010-07-05T21:31:14Z",
        exactQuote:
          'We don\'t want to lead with "anonymous". (I\'ve been meaning to edit the homepage)',
        contextNote: {
          zh: "中本聪本人纠正外部社区对“匿名”标签的过度营销。",
          en: "Satoshi correcting community marketing drafts that overclaimed anonymity.",
        },
      },
      {
        archiveId: "email-27",
        timestampUtc: "2008-11-15T18:02:00Z",
        exactQuote:
          "A new key pair is used for every transaction. It's not pseudonymous in the sense of nyms identifying people, but it is at least a little pseudonymous in that the next action on a coin can be identified as being from the owner of that coin.",
        contextNote: {
          zh: "解释同一枚币的前后花费具有链上所有权关联性，需通过每次换新密钥隔离。",
          en: "Explaining coin-owner linkability vs. identity-based pseudonymity to Ray Dillinger.",
        },
      },
    ],
  },
  {
    id: "myth-09-address-reuse-safe",
    number: "09",
    topic: "privacy",
    verdict: "false",
    myth: {
      zh: "为了方便，长期固定使用同一个比特币地址收款不会牺牲隐私。",
      en: "Reusing the same Bitcoin receiving address for convenience has no privacy downside.",
    },
    reality: {
      zh: "中本聪早就计划让客户端在每次收到付款后自动切换新地址，避免外部轻松追踪余额与交易史。",
      en: "Satoshi planned to auto-rotate the displayed receiving address after every payment to limit coin-lineage tracking.",
    },
    technicalEvidence: {
      zh: "现代 HD 钱包（BIP-32/44/84）通过单一助记词派生无限个互不关联的公钥地址。地址复用不仅暴露完整入账流水与余额，还会在首次花费后提前将椭圆曲线公钥永久暴露在链上，缩小量子防护安全余量。",
      en: "Modern HD wallets (BIP-32/44/84) derive fresh receiving addresses deterministically from one backup seed. Reusing addresses both exposes cumulative balance/history to observers and permanently reveals the raw public key on-chain after the first spend.",
    },
    citations: [
      {
        archiveId: "topic154-msg1254",
        timestampUtc: "2010-05-26T18:51:04Z",
        exactQuote:
          'This is on my list. I will soon make the "Your Bitcoin Address:" window automatically change whenever you receive anything to the address displayed.',
        contextNote: {
          zh: "来自“Tracing a coin's lineage（追踪币的血缘）”讨论帖，直接针对地址复用问题。",
          en: "From the 'Tracing a coin's lineage' thread addressing automatic address rotation.",
        },
      },
    ],
  },
  {
    id: "myth-10-dumb-transfers-only",
    number: "10",
    topic: "scripting",
    verdict: "false",
    myth: {
      zh: "比特币天生只支持死板的 A 转 B 转账，没有可编程条件与合约能力。",
      en: "Bitcoin only supports rigid A-to-B transfers and was never built with programmable conditions.",
    },
    reality: {
      zh: "中本聪在 v0.1 就内置了基于栈的谓词脚本（Script），用以泛化托管、多签、时间锁等交易条件。",
      en: "From v0.1, Satoshi embedded a stack-based predicate language (Script) so nodes can evaluate general spending conditions like escrow and multisig.",
    },
    technicalEvidence: {
      zh: "Bitcoin Script 是有意设计为非图灵完备、无状态且确定性的栈式谓词语言，避免停机问题与节点 DoS 风险；在此基础上演化出了 P2SH、CLTV/CSV 时间锁、HTLC（闪电网络基础）以及 Taproot/Tapscript 等原生合约原语。",
      en: "Bitcoin Script is intentionally non-Turing-complete and stateless so validation stays bounded and deterministic. That foundation enabled P2SH, CLTV/CSV timelocks, HTLCs (powering Lightning), and Taproot/Tapscript spending trees.",
    },
    citations: [
      {
        archiveId: "topic195-msg1611",
        timestampUtc: "2010-06-17T18:46:08Z",
        exactQuote:
          "The script is actually a predicate. It's just an equation that evaluates to true or false. Predicate is a long and unfamiliar word so I called it script.",
        contextNote: {
          zh: "中本聪亲口解释为何把交易验证条件命名为 Script（脚本）。",
          en: "Satoshi explaining why Bitcoin's transaction predicate language was named 'script'.",
        },
      },
      {
        archiveId: "topic635-msg7385",
        timestampUtc: "2010-08-04T00:40:40Z",
        exactQuote:
          "The software is designed to support things like this. I was going to post details of the plans for Escrow, but since getting slashdotted I haven't had time.",
        contextNote: {
          zh: "确认早期软件架构已为担保托管（Escrow）等进阶交易留出底层支持。",
          en: "Confirming built-in architectural intent for Escrow-style transactions.",
        },
      },
    ],
  },
  {
    id: "myth-11-set-in-stone-no-upgrades",
    number: "11",
    topic: "governance",
    verdict: "nuanced",
    myth: {
      zh: "比特币自 v0.1 起就绝对一成不变，永远不能做任何兼容升级或参数调整。",
      en: "Bitcoin has been completely frozen since v0.1 and cannot undergo any coordinated upgrades.",
    },
    reality: {
      zh: "核心架构保持稳定不可推翻，但中本聪同时设计了按区块高度分阶段激活的向后兼容升级路径。",
      en: "The core design stays anchored, yet Satoshi explicitly described height-activated, backward-compatible rollout mechanisms for future changes.",
    },
    technicalEvidence: {
      zh: "正确区分两层概念：社会契约与核心模型（如 2100 万上限、PoW 最长链）极难变更；工程实现与规则扩展则长期通过软分叉与提前部署（如 BIP-9/SegWit/Taproot）完成，确保未升级老节点仍能验证新链不掉队。",
      en: "Bitcoin separates its immutable social/monetary contract (21M cap, PoW finality) from cautious engineering evolution. Forward improvements (SegWit, Taproot, timelocks) ship as backward-compatible soft forks activated well in advance.",
    },
    citations: [
      {
        archiveId: "topic195-msg1611",
        timestampUtc: "2010-06-17T18:46:08Z",
        exactQuote:
          "The nature of Bitcoin is such that once version 0.1 was released, the core design was set in stone for the rest of its lifetime.",
        contextNote: {
          zh: "上半句强调核心设计稳定性，正因如此必须在 v0.1 预留可扩展脚本。",
          en: "Part 1: explaining why core design stability required flexible primitives up front.",
        },
      },
      {
        archiveId: "topic1347-msg15366",
        timestampUtc: "2010-10-04T19:48:40Z",
        exactQuote:
          "It can start being in versions way ahead, so by the time it reaches that block number and goes into effect, the older versions that don't have it are already obsolete.",
        contextNote: {
          zh: "讨论区块上限补丁时给出了按区块高度提前预埋、到期生效的升级方法。",
          en: "Part 2: describing height-gated upgrades deployed far ahead of activation.",
        },
      },
    ],
  },
  {
    id: "myth-12-wikileaks-welcomed",
    number: "12",
    topic: "governance",
    verdict: "false",
    myth: {
      zh: "中本聪早年主动鼓动维基解密等高争议事件介入，以此正面硬刚政府监管。",
      en: "Satoshi actively welcomed high-profile WikiLeaks confrontations to provoke governments early.",
    },
    reality: {
      zh: "事实恰恰相反：中本聪公开呼吁维基解密不要在婴儿期使用比特币，直言其“捅了马蜂窝”。",
      en: "The opposite occurred: Satoshi publicly appealed to WikiLeaks not to adopt Bitcoin in its infancy, warning they had 'kicked the hornet's nest.'",
    },
    technicalEvidence: {
      zh: "该条 2010-12-05 09:08 UTC 回复更是整个 581 条 2008–2010 法医语料中，唯一一次打破 07:00–11:59 UTC 五小时静默窗的破例发言——距中本聪最后一次在 Bitcointalk 现身（2010-12-12）仅隔 7 天。",
      en: "The Dec 5, 2010 (09:08 UTC) reply is the sole breach of Satoshi's 5-hour 07:00–11:59 UTC silence window across all 581 verified 2008–2010 messages — posted just 7 days before Satoshi's final Bitcointalk message on Dec 12.",
    },
    citations: [
      {
        archiveId: "topic1735-msg26999",
        timestampUtc: "2010-12-05T09:08:08Z",
        exactQuote:
          "I make this appeal to WikiLeaks not to try to use Bitcoin. Bitcoin is a small beta community in its infancy. You would not stand to get more than pocket change, and the heat you would bring would likely destroy us at this stage.",
        contextNote: {
          zh: "09:08 UTC 睡眠窗口唯一破例发帖，也是淡出前最直接的风险表态。",
          en: "The lone 09:08 UTC silence-window breach appealing for gradual, low-heat growth.",
        },
      },
      {
        archiveId: "topic2216-msg29280",
        timestampUtc: "2010-12-11T23:39:16Z",
        exactQuote:
          "WikiLeaks has kicked the hornet's nest, and the swarm is headed towards us.",
        contextNote: {
          zh: "中本聪倒数第二条论坛公开帖，翌日即发布 0.3.19 后彻底隐退。",
          en: "Satoshi's second-to-last public forum post, one day before releasing v0.3.19 and departing.",
        },
      },
    ],
  },
];
