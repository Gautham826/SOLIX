"""Indicative IEX market prices.

There is no free live IEX feed, so SOLIX uses a sample price curve shaped like recent Day-Ahead Market
(DAM) patterns: cheap during solar hours, expensive in the evening peak. Real-Time Market (RTM) is DAM with
short-term variation. Every response says these are sample prices.
"""
import math
import random
from datetime import date

# ₹/kWh by hour, shaped like typical IEX DAM clearing prices (low midday, high evening).
DAM_SHAPE = [4.1, 3.8, 3.6, 3.5, 3.6, 4.2, 5.4, 6.2, 5.1, 3.9, 3.1, 2.8,
             2.7, 2.8, 3.2, 4.0, 5.6, 7.8, 9.4, 10.0, 9.6, 8.2, 6.4, 4.9]


def prices_for(day: date) -> list[dict]:
    rng = random.Random(day.toordinal())
    day_shift = rng.uniform(-0.4, 0.6)
    out = []
    for h in range(24):
        dam = max(1.5, DAM_SHAPE[h] + day_shift + rng.uniform(-0.25, 0.25))
        rtm = max(1.2, dam * (1 + 0.12 * math.sin(h * 1.7 + rng.random()) + rng.uniform(-0.08, 0.08)))
        out.append({"hour": h, "dam": round(dam, 2), "rtm": round(rtm, 2)})
    return out


def export_price(day: date, hour: int) -> float:
    return prices_for(day)[hour]["dam"]
