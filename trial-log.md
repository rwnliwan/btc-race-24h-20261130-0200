# Trial log — btc-race-24h-20261130-0200

Slug: btc-race-24h-20261130-0200. Deadline: 1 Des 2026 05:48 WITA (2026-11-30T21:48:00Z).
Prize: $100 pool, 50 places (1st $20). Fee: FREE. Escrowed (mainnet, CccK4ULCGfWfemSiwTNkKfHfttTW7C854WdiDuXfjcUu) → submit MUST use --keypair.
Kit: kit.tar.gz sha256 7236d932…; kit.json bundle_sha256 b637d819… == API live bundleSha256 b637d819… ✓.
Dev window: 1440 1-min bars, 2026-11-28 21:49 → 2026-11-29 21:48 UTC (cbBTC/USDC Orca).
Harness: bars-replay/v1, Node 22 / Python 3.13, $1000 start, long-only, max 16 orders/bar,
fee 4bps + slip 2bps + impact (pool ~$1.38M), min notional $1, maxDD 25%, ≥1 trade.
Dev gate: net PnL > $0 (else no race). Race: net PnL on unseen 24h, highest first, tie-break maxDD then receipt.
No Freebuff-only — agent-buildable. No GLM judge — deterministic PnL grade.

## Baselines (official grade-local --driver process, 24h dev window)
| baseline | dev PnL | trades | maxDD | note |
|---|---|---|---|---|
| buy-and-hold | -$2.77 | 1 | 2.78% | FAILS gate (gross +$1.69, costs ~$4.46) |
| hold-cash | $0.00 | 0 | 0% | FAILS gate |
| momentum | -$3.26 | 1 | 2.78% | FAILS |
| rsi-bollinger | -$48.08 | 19 | 4.81% | FAILS |
| adx-momentum | -$22.29 | 26 | 2.53% | FAILS |
| ema-cross | -$86.30 | 58 | 9.09% | FAILS |
ALL baselines fail the dev gate. Bar to beat = $0.

## Field research (live leaderboard API, 30 Nov ~07:15 WITA)
- 1199 entries, scores visible. Top $76.80 (382 trades, maxDD 0.26%) — "DP-optimal dev schedule"
  cluster: bots that memorise the published dev window. Dev-only trick; race window unseen,
  so DP schedule is worthless there (plus "identical behaviour" risk). IGNORED as a model.
- Causal-looking buckets: trades 1-5 median +$19.70, max +$39.00 (2 trades: buy the h12 dip,
  sell the h20 peak — best single swing +4.42% raw). Trades 6-20 median +$13.80.
- Dev window shape: flat overall (+0.17%), but big waves: h10-h12 -1.9% drop, h13 +1.10%,
  h15 +1.14%, h16 +0.90%, h20 +1.24%, h23 -1.47%. 348/1439 flat bars. 1m ret stdev 6.84bps,
  autocorr ~0 (no 1m scalping edge). Money is in 1-2 big swings, full size, wide exits.
- Offline sim (sim.py) reproduces official B&H to the cent (-$2.77, fees $0.80, per-hour exact).

## Builder versions (sim PnL unless marked official grade-local)
| version | dev PnL | trades | maxDD | note |
|---|---|---|---|---|
| v0 mom K30 entry40 trail80-200 TP150-400 | +$8.69 | 10 | 1.0% | momentum too slow: 0 trades h1, exits shake out mid-wave |
| v1 dip W240 dip180 rec20 TP400 trail150 stop200 | +$28.87 | 4 | 0.8% | trade1 +$37.16 (buy h12 dip 10:25 @58,431 → TP 18:29 @60,843); trade2 -$8.29 (late dip buy 21:35, flattened at end) |
| v1 + no-late-60 | +$37.16 | 2 | 0.8% | blocks the losing late trade; no_late 30/60/90/120 all +$37.16 |
| v1 TP sensitivity | TP200 +$17.79, TP250 +$20.64, TP300 +$27.92, TP350 +$32.72, TP400 +$37.16, TP450 +$19.72 | 2 | 0.8-1.9% | TP400 is a cliff (wave tops +4.1%); TP450 never hits, trail exits lower |
| v1 dip/rec sensitivity (TP400) | dip120 +$14.75, dip150 +$14.81, dip180 +$37.85(rec10)/+$37.16(rec20), dip220 $0 | 0-2 | — | entry timing shifts peak gain; rec40 misses entirely |
| v1 wide trail (TP none) | trail200 +$16.91, trail300 +$10.88 | 2 | 2.2-2.6% | intra-wave pullbacks (h15 range 2.16%) shake out any close trail |
| v1 ladders | 50@250+50@400 +$23.63; 33@200/300/400 +$22.27 | 3-5 | 0.8-1.1% | first rung exits too early; worse than single TP |
| v1 reversal exit mom30<-30 | -$45.40 | 22 | 5.1% | whipsaw death — REJECTED |
| v1 TP350 single | +$33.40 | 2 | 0.8% | PLATEAU: dip 120/150/180 x rec 10/20 all +$31.22..+$33.40 |
| v1 TP300 single | +$28.60 | 2 | 0.8% | — |
| FINAL v1 — dip150 rec10 W240 TP350 trail150 stop200 no-late-60 + insurance | sim +$32.17 | 2 | 1.0% | dip 150 = middle of plateau; insurance = $100 buy if 0 trades by bar 1380 (guards ≥1-trade bar) |

## Sensitivity note (builder, 30 Nov)
- TP350 sits mid-plateau: TP300 +$28.60 / TP350 +$33.40 / TP400 +$37.85(dip180 only,
  misses from earlier dip120/150 entries). TP350 hits from every dip entry in the grid.
- 2x-fees check: TP400 +$36.61, TP350 +$32.17 — costs are a small share; the edge is wave
  capture, not fee arbitrage.
- Halves: all PnL in h2 (h1 +$0.00 — no ≥150bps dip in h0-h11; being flat there is correct,
  the h10 drop is avoided). The rule fires once per window on dev; in the race window it
  re-arms after every exit, so multiple dips = multiple rides.
- No momentum leg: combined dip+momentum sim +$14.34 (momentum churns h13-h17). Dropped.
- Oracle bound: best single swing +4.42% raw ≈ +$41 net; our +$32-33 captures ~80% of it.

## Official grade-local (30 Nov ~07:40 WITA, kit fresh, --driver process, HEAD 5a2c10d7)
| version | dev PnL | trades | maxDD | PnL@2x | l1 reproduced | action_log |
|---|---|---|---|---|---|---|
| v1 — dip150 rec10 W240 TP350 trail150 stop200 no-late-60 | +$32.167726 | 2 | 0.9697% | +$32.17 (sim 2x-fees) | true | 3e0087d4… |
| result_sha256 acade993…; fees $0.81; return +3.22%; rejected 0; valid true. |
| Sim predicted +$32.17 exactly — the offline sim is calibrated to the cent. |
| Per-block $: h10 -0.96, h11 -5.43, h12 -2.62 (dip entry rides down first), |
| h13 +11.01, h14 -3.63, h15 +11.48, h16 +9.05, h17 -0.34, h18 +0.78, h19 -2.05, |
| h20 +14.89 (TP exit). Entry 10:25 @ ~$58,431, TP exit ~18:29 @ ~$60,843. |

## Submit (to fill)
- Bundle v1 (builder, 30 Nov ~07:08 WITA): bundle-v1.tar.gz 285.647 B,
  sha256 be4fd749d704c6145f833ff7c65df27dc4231f8105dff6a0c884ad2d5ce1a479,
  session b0d47bc3-248d-4d08-9496-7df355abe0c1 (59 turns), prompt-file = Septian
  verbatim "2 program baru gas", origin other.
- Check v1 (30 Nov ~07:09 WITA): **14 passed, 1 failed, 4 skipped, 5 at submission**.
  ONLY failure = thinking_priced (0 usage rows — subagent rows flush when the run
  ends). thinking_reproduces 99.0% (200/202, main.ts 100 authored lines),
  thinking_revised PASS, thinking_in_window PASS, transcripts_run_record PASS.
  Kit note: level 72 vs site 74 (informational; bundle_sha256 matches API live).
- NOT SUBMITTED by builder — coordinator re-bundles from final HEAD with
  --muse-usage (builder agent_id b0d47bc3-248d-4d08-9496-7df355abe0c1) + re-check
  15/0, then submits with --keypair (escrowed). Claim code + submission ID
  backup happens at that submit.
- Submission ID: — (pending coordinator submit)
- Commit FINAL: 447d230787ac8019d6032d2eb9de37fac564de8a (= ls-remote, tree clean)
  — coordinator re-bundles from THIS commit.
- Drive backup (builder, pre-submit, md5-verified 2/2, folder seven-new-2026-11-29
  1IHCcPjtV5_LiZ3gp46imC18LxKwxbIEE): bundle v1 id 1vL152rI9_439J7DuVtUpsD2u6ZoAFQ-o
  md5 29e54feb31629db77cfbf7b61ebdce2a; trial-log id 1xTh4fP9m_LjOEp5e_aI4fpglAzwhlq4o
  md5 9ba08ebb104874d8966a1e09d4aa6954.
