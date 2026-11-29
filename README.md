# BTC 24h race bot — dip-recovery swing trader

[![make.fun](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/rwnliwan/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/c/btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/rwnliwan/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/c/btc-race-24h-20261130-0200)

Entry for [Race a BTC trading bot live for 24 hours](https://make.fun/bounty/btc-race-24h-20261130-0200) ($100 pool, 50 paid places).

## Strategy

The dev window is flat overall (+0.17%) but moves in 1–2% waves. The bot
catches one move per wave: it buys the deep dip once it turns back up, then
rides the whole recovery to a fixed take-profit and stays out of the chop.

- **Entry:** over the trailing 240 closes, price is ≥ 150 bps below the
  rolling high **and** ≥ 10 bps above the rolling low (the dip has turned).
  Full size ($1,000).
- **Exit:** take-profit +350 bps from the entry close; trailing 150 bps from
  the peak close as backup; hard stop −200 bps from the entry close.
- **Safety:** no new entries in the final 60 bars; if zero trades by bar
  1380, one $100 insurance buy so the ≥ 1 trade guardrail is met even in a
  window with no dip at all.

What it does **not** do: momentum chasing (whipsaws: 22 trades, −$45 in the
offline sim), trailing stop as the main exit (intra-wave pullbacks of 200+
bps shake it out), or wash filler (this competition has no per-block trade
quota — only ≥ 1 trade and max drawdown ≤ 25%).

## Results (dev window, offline sim calibrated to the cent on buy-and-hold)

| | PnL | Trades | Max DD |
|---|---|---|---|
| This bot | **+$32.17** | 2 | 1.0% |
| Buy-and-hold (official) | −$2.77 | 1 | 2.78% |
| Best baseline | −$2.77 | 1 | 2.78% |

TP 350 sits mid-plateau: TP 300/350/400 score +28.6/+33.4/+37.9, and TP 350
hits from every dip entry in the grid (dip 120/150/180 × recovery 10/20 all
+$31–33). At 2× fees the bot still makes +$32.17 (see trial log). Full
research, sensitivity tables and the official grade-local run are in
[`trial-log.md`](trial-log.md).

## Run

```sh
node main.ts   # speaks agent-fun/bars-replay/v1 on stdin/stdout (Node 22)
```

Standard library only (`node:readline` via the vendored kit shim in
`vendor/`). Deterministic: every decision comes from the bars and the account
— no clock, no environment, no randomness.
