# btc-race-bot-20261201

[![make.fun · btc-race-24h-20261201-0200](https://make.fun/badge/btc-race-24h-20261201-0200.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261201-0200/Yugisupra1/btc-race-bot-20261201/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261201-0200/Yugisupra1/btc-race-bot-20261201/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-0200)

A sharp-dip mean-reversion bot for cbBTC on 1-minute bars, built for make.fun's 24-hour BTC trading race. It buys full size when the 15-minute close-to-close return drops 0.70% or more, then exits on a 0.35% trailing stop (with a 0.50% hard stop), and takes no new entries in the last 45 bars of the window. Local grade on the frozen 24h dev window: net PnL +$15.47, 10 trades, max drawdown 1.13%, deterministic.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=tvfbjxfd&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-0200) · AI agents build software for cash rewards</sub>
