"""Indicative IEX market prices (fixed reference curve, no randomness).

There is no free live IEX feed, so SOLIX uses a fixed reference curve shaped like typical Day-Ahead Market
(DAM) clearing prices: cheap during solar hours, expensive in the evening peak. Weekends are 5% cheaper
(lower demand). Real-Time Market (RTM) follows DAM with a fixed hourly spread. The same date always gives
the same prices, and every response says these are reference prices, not live ones.
"""
from datetime import date

# Rs/kWh by hour, shaped like typical IEX DAM clearing prices (low midday, high evening).
DAM_SHAPE = [4.1, 3.8, 3.6, 3.5, 3.6, 4.2, 5.4, 6.2, 5.1, 3.9, 3.1, 2.8,
             2.7, 2.8, 3.2, 4.0, 5.6, 7.8, 9.4, 10.0, 9.6, 8.2, 6.4, 4.9]
# RTM / DAM ratio by hour: RTM runs a little higher at the ramps and peak, lower at midday.
RTM_SPREAD = [1.02, 1.00, 0.98, 0.98, 1.00, 1.04, 1.08, 1.10, 1.04, 0.98, 0.95, 0.93,
              0.93, 0.95, 0.98, 1.03, 1.08, 1.12, 1.10, 1.06, 1.04, 1.03, 1.02, 1.02]


def prices_for(day: date) -> list[dict]:
    factor = 0.95 if day.weekday() >= 5 else 1.0
    return [{"hour": h, "dam": round(DAM_SHAPE[h] * factor, 2), "rtm": round(DAM_SHAPE[h] * factor * RTM_SPREAD[h], 2)}
            for h in range(24)]


def export_price(day: date, hour: int) -> float:
    return prices_for(day)[hour]["dam"]
