"""Turns the forecast + optimiser plan into plain-language recommendations with ₹ savings."""
import pandas as pd

APPLIANCES = {
    "household": [("Run the washing machine", 1.5, 2), ("Charge the EV", 7.0, 3), ("Pre-cool with the AC", 2.4, 2)],
    "msme": [("Run heavy machinery", 12.0, 3), ("Run water pumps", 4.0, 2), ("Pre-cool the workshop", 5.0, 2)],
    "factory": [("Run the production line at full load", 40.0, 4), ("Run compressors and pumps", 15.0, 3), ("Charge forklifts / EVs", 20.0, 3)],
}


def _window(rows: list[dict], key: str, width: int) -> tuple[int, float]:
    best_i, best_v = 0, -1.0
    for i in range(0, len(rows) - width + 1):
        v = sum(r[key] for r in rows[i:i + width])
        if v > best_v:
            best_i, best_v = i, v
    return best_i, best_v


def _span(rows, i, w):
    start = int(rows[i]["hour"][:2])
    return f"{start:02d}:00–{(start + w) % 24:02d}:00"


def build(opt: dict, role: str, settings: dict) -> list[dict]:
    rows = opt["schedule"]
    recs = []
    df = pd.DataFrame(rows)
    df["surplus"] = (df["solar"] - df["load"]).clip(lower=0)

    # 1. Best selling window
    if df["export"].sum() > 0.1:
        i, kwh = _window(rows, "export", 2)
        if kwh > 0.1:
            price = max(r["export_price"] for r in rows[i:i + 2])
            nm = settings["export_rate"] * 0.92
            recs.append({"recommendation": f"Sell {kwh:.1f} kWh between {_span(rows, i, 2)} ({rows[i]['channel']})",
                         "saving_amount": round(kwh * price, 0), "action_time": _span(rows, i, 2),
                         "strategy": "Market export",
                         "detail": f"Best export price today is about ₹{price:.2f}/kWh vs ₹{nm:.2f} net-metering credit after the 8% banking loss."})

    # 2. Battery charging
    if df["to_battery"].sum() > 0.1:
        i, kwh = _window(rows, "to_battery", 3)
        if kwh > 0.1:
            peak_price = settings["import_rate"] * settings["peak_multiplier"]
            recs.append({"recommendation": f"Charge the battery with {kwh:.1f} kWh of solar, {_span(rows, i, 3)}",
                         "saving_amount": round(kwh * 0.9 * peak_price, 0), "action_time": _span(rows, i, 3),
                         "strategy": "Storage optimisation",
                         "detail": "Stored midday solar covers the evening peak instead of buying grid power at the peak tariff."})

    # 3. Appliance shifts into the best solar-surplus window
    for name, kwh, width in APPLIANCES.get(role, APPLIANCES["household"]):
        i, surplus = _window(rows, "solar", width)
        if surplus <= 0:
            continue
        covered = min(kwh, df["surplus"].iloc[i:i + width].sum() + 0.5 * kwh)
        saving = covered * settings["import_rate"] * settings["peak_multiplier"] - covered * rows[i]["export_price"] * 0.5
        if saving > 5:
            recs.append({"recommendation": f"{name} between {_span(rows, i, width)}",
                         "saving_amount": round(saving, 0), "action_time": _span(rows, i, width),
                         "strategy": "Load shifting",
                         "detail": f"About {kwh:g} kWh runs on forecast solar instead of evening grid power."})

    # 4. Peak-hour warning (largest continuous block of peak-tariff grid use)
    blocks, cur = [], []
    for r in rows:
        if r["peak"] and r["grid_import"] > 0.2:
            cur.append(r)
        elif cur:
            blocks.append(cur); cur = []
    if cur:
        blocks.append(cur)
    if blocks:
        blk = max(blocks, key=lambda b: sum(x["grid_import"] for x in b))
        kwh = sum(x["grid_import"] for x in blk)
        span = f"{blk[0]['hour']}–{(int(blk[-1]['hour'][:2]) + 1) % 24:02d}:00"
        recs.append({"recommendation": f"Avoid heavy loads during the {span} peak tariff",
                     "saving_amount": round(kwh * settings["import_rate"] * (settings["peak_multiplier"] - 1), 0),
                     "action_time": span, "strategy": "Peak avoidance",
                     "detail": f"{kwh:.1f} kWh still comes from the grid at peak rates; move flexible loads earlier."})

    recs.sort(key=lambda r: r["saving_amount"], reverse=True)
    for n, r in enumerate(recs, 1):
        r["id"] = n
        # Rank-based, so it works for a 3 kW home and a 500 kW factory alike.
        r["priority"] = "high" if n <= 2 else "medium" if n <= 4 else "low"
    return recs
