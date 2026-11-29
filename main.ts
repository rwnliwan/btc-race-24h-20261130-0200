// BTC 24h race bot — dip-recovery swing trader (fresh build, 30 Nov 2026).
//
// Idea (from the dev window, verified in the offline sim): the window is flat
// overall (+0.17%) but moves in 1-2% waves. The money is in ONE move per wave:
// buy the deep dip once it turns back up, then ride the whole recovery to a
// fixed take-profit and stay out of the chop in between. No momentum chasing
// (it whipsaws: 22 trades, -$45 in the sim), no trailing stop as the main exit
// (intra-wave pullbacks of 200+ bps shake it out), no wash filler (no per-block
// trade quota in this competition — only >= 1 trade and maxDD <= 25%).
//
// Entry: over the trailing 240 closes, price is >= 150 bps below the rolling
// high AND >= 10 bps above the rolling low (the dip has turned). Full size.
// Exit: take-profit +350 bps from the entry close (mid-plateau: TP 300/350/400
// score +28.6/+33.4/+37.9 in the sim, and TP 350 hits from every dip entry
// while TP 400 misses the earlier ones); trailing 150 bps from the peak close
// as backup; hard stop -200 bps from the entry close.
// Safety: no new entries in the final 60 bars (too little time to reach TP);
// if zero trades by bar 1380, one $100 insurance buy so the >= 1 trade
// guardrail is met even in a window with no dip at all.
//
// Deterministic: every decision comes from the bars and the account only.
// No clock, no environment, no randomness. All money math is integer
// micro-USDC / basis points on BigInt closes.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const WINDOW_BARS = 240; // rolling window for the dip test, in closes
const DIP_BPS = 150n; // entry: this far below the rolling high
const REC_BPS = 10n; // entry: this far above the rolling low
const TP_BPS = 350n; // exit: take-profit from the entry close
const TRAIL_BPS = 150n; // exit: trailing stop from the peak close (backup)
const STOP_BPS = 200n; // exit: hard stop from the entry close
const TOTAL_BARS = 1440; // published window length of this competition
const NO_LATE_BARS = 60; // no new entries in the final bars
const INSURANCE_BAR = 1380; // if still zero trades by here, buy a small ticket
const INSURANCE_NOTIONAL = 100_000_000n; // $100 in micro-USDC
const MAX_SLIPPAGE_BPS = 500; // 1m moves are <= ~100 bps; this never binds

const BPS = 10_000n;

function bpsDrop(from: bigint, to: bigint): bigint {
  // (from - to) / from in bps, floored; negative when to > from.
  return ((from - to) * BPS) / from;
}

function bpsGain(from: bigint, to: bigint): bigint {
  return ((to - from) * BPS) / from;
}

const closes: bigint[] = [];
let firstCloseMs = 0;
let entryClose: bigint | null = null;
let peakClose: bigint | null = null;
let ordersSent = 0;

await runBars({
  onHello(state) {
    firstCloseMs = state.hello.first_close_ms;
  },

  onBatch(state, batch) {
    if (state.warmingUp) return [];
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    closes.push(BigInt(bar.c));
    const close = BigInt(bar.c);
    const barIndex = firstCloseMs > 0 ? Math.floor((batch.t - firstCloseMs) / 60_000) : state.seq;

    const held = state.positions.get(SYMBOL);
    const qty = held === undefined ? 0n : BigInt(held.qty);

    if (qty > 0n) {
      // A position is open. (Re)learn the entry the first batch we see it:
      // the decision bar is the previous close.
      if (entryClose === null) {
        entryClose = closes.length >= 2 ? closes[closes.length - 2]! : close;
        peakClose = entryClose > close ? entryClose : close;
      }
      if (close > peakClose!) peakClose = close;
      const entry = entryClose!;
      const peak = peakClose!;
      const gain = bpsGain(entry, close);
      const trailHit = gain >= 0n && bpsDrop(peak, close) >= TRAIL_BPS;
      const tpHit = gain >= TP_BPS;
      const stopHit = bpsDrop(entry, close) >= STOP_BPS;
      if (tpHit || trailHit || stopHit) {
        entryClose = null;
        peakClose = null;
        ordersSent++;
        return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat. Forget any stale entry tracking.
    entryClose = null;
    peakClose = null;

    // Insurance: a window with no dip at all must still show >= 1 trade.
    if (ordersSent === 0 && barIndex >= INSURANCE_BAR) {
      const notional = state.cash >= INSURANCE_NOTIONAL ? INSURANCE_NOTIONAL : state.cash;
      if (notional >= 1_000_000n) {
        ordersSent++;
        return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Dip entry: deep below the rolling high, already turning up off the low.
    if (closes.length < WINDOW_BARS) return [];
    if (barIndex > TOTAL_BARS - NO_LATE_BARS) return [];
    let hi = closes[closes.length - WINDOW_BARS]!;
    let lo = hi;
    for (let i = closes.length - WINDOW_BARS; i < closes.length; i++) {
      const c = closes[i]!;
      if (c > hi) hi = c;
      if (c < lo) lo = c;
    }
    const belowHigh = bpsDrop(hi, close) >= DIP_BPS;
    const aboveLow = bpsGain(lo, close) >= REC_BPS;
    if (belowHigh && aboveLow && state.cash >= 1_000_000n) {
      ordersSent++;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  },
});
