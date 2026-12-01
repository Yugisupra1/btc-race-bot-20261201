// Dip-Bounce bot for "Race a BTC trading bot live for 24 hours" (btc-race-24h-20261201-0200).
//
// Strategy: sharp-dip mean reversion on 1-minute cbBTC bars.
//   - ENTER (full size, long only) when the 15-minute close-to-close return
//     is -0.70% or worse: a sharp dislocation that usually snaps back.
//   - EXIT (sell everything) on a trailing stop: when the close falls 0.35%
//     below the highest close seen since entry, or on a hard stop of -0.50%
//     from the entry close, whichever comes first — or on a take profit of
//     +1.50% from the entry close, which locks in a full bounce instead of
//     trailing it all the way back down (tested: the dev window's bounces
//     top out just above +1.50%, so a take profit there keeps the best
//     part of every winning bounce).
//   - No new entries in the last 45 bars of the window: a late entry would be
//     flattened at the close before any bounce can pay for the ~26 bps
//     round-trip cost (4 bps fee + 2 bps slippage + price impact).
//
// Why this shape: on the published 24h dev window the 15-minute drops of
// 0.7%+ bounced 0.4-1.6% within the next hour in every observed case, while
// shallower drops often kept falling. A trailing stop (instead of a fixed
// take-profit) lets the good bounces run and cuts the bad ones early.
// The bot is a pure function of the closes it has seen: no clock, no
// environment, no randomness, so two runs are byte-for-byte identical.
//
// Costs it must beat: a full-size round trip pays ~26 bps, so only sharp
// dislocations (well above that) are worth trading. Fewer, bigger trades.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

// Entry: 15-bar (15-minute) close-to-close return at or below -0.70%.
const DIP_BPS = 70; // in basis points of the close 15 bars back
const LOOKBACK_BARS = 15;

// Exit: trailing stop 0.35% below the peak close since entry.
const TRAIL_BPS = 35;
// Hard stop: -0.50% from the entry close (safety net; the trail normally exits first).
const STOP_BPS = 50;
// Take profit: +1.50% from the entry close — lock in a full bounce instead
// of trailing it all the way back down. Grade-local sweep on the dev window:
// TP +1.00% -> +$16.41, TP +1.50% -> +$19.52, TP +1.75% -> +$15.47 (never
// triggers; the bounces top out below +1.75%). +1.50% is the peak.
const TAKE_BPS = 150;

// Do not open a new position in the final 45 bars of the window.
const NO_ENTER_LAST_BARS = 45;
const WINDOW_BARS = 1440;

// Max slippage vs the latest close we accept on a fill (150 bps). The
// modelled slippage + impact of a full-size fill is ~13 bps; a 1-minute
// move beyond 150 bps would mean chasing a gap, so let the order reject.
const MAX_SLIPPAGE_BPS = 150;

const closes: number[] = [];
let barsSeen = 0;
let entryClose = 0;
let peakClose = 0;

await runBars({
  onBatch(state) {
    if (state.warmingUp) return [];

    const bar = state.latest.get(SYMBOL);
    if (bar === undefined) return [];
    const close = Number(bar.c);
    if (!Number.isFinite(close) || close <= 0) return [];

    closes.push(close);
    barsSeen += 1;

    const pos = state.positions.get(SYMBOL);
    if (pos !== undefined && pos.qty > 0n) {
      // In a position: trail the peak and stop out.
      if (close > peakClose) peakClose = close;
      const downFromPeakBps = ((peakClose - close) * 10000) / peakClose;
      const downFromEntryBps = ((entryClose - close) * 10000) / entryClose;
      const upFromEntryBps = ((close - entryClose) * 10000) / entryClose;
      if (downFromPeakBps >= TRAIL_BPS || downFromEntryBps >= STOP_BPS || upFromEntryBps >= TAKE_BPS) {
        return [{ side: 'sell', symbol: SYMBOL, qty: pos.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: look for a sharp 15-minute dip.
    if (barsSeen > WINDOW_BARS - NO_ENTER_LAST_BARS) return [];
    if (closes.length <= LOOKBACK_BARS) return [];
    const ref = closes[closes.length - 1 - LOOKBACK_BARS]!;
    const dropBps = ((ref - close) * 10000) / ref;
    if (dropBps < DIP_BPS) return [];

    // Buy with all available cash (long only, at most one open position).
    if (state.cash <= 0n) return [];
    entryClose = close;
    peakClose = close;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});
