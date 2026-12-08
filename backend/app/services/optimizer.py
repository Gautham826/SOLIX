"""Day-ahead energy optimiser (linear programming with Google OR-Tools).

For each of the next 24 hours it decides how much solar to use at home, store in the battery or
sell, and how much battery energy to use or sell, minimising:  grid import cost − export revenue.

Export is sold at the better of the IEX DAM price (sample curve) or the net-metering credit
after the 8% banking loss. Import price includes a peak-hour (ToD) surcharge.
Falls back to a simple greedy rule if OR-Tools isn't installed.
"""
import pandas as pd

from app.services.data import NET_METERING_BANKING_LOSS
from app.services.market import export_price

try:
    from ortools.linear_solver import pywraplp
    HAS_ORTOOLS = True
except Exception:  # pragma: no cover
    HAS_ORTOOLS = False

PEAK_HOURS = set(range(6, 10)) | set(range(18, 22))
EFF = 0.95  # one-way battery efficiency


def _prices(ds: pd.Timestamp, s: dict):
    h = ds.hour
    imp = s["import_rate"] * (s["peak_multiplier"] if h in PEAK_HOURS else 1.0)
    nm = s["export_rate"] * (1 - NET_METERING_BANKING_LOSS)
    # Cap just below this hour's import price, so the plan never buys from the grid to sell at the same time.
    dam = min(export_price(ds.date(), h), imp * 0.98)
    if dam >= nm:
        return imp, dam, "IEX DAM"
    return imp, nm, "Net metering"


def _baseline(fc: pd.DataFrame, s: dict) -> dict:
    """What happens without SOLIX: solar covers the home, surplus goes to net metering, no battery strategy."""
    nm = s["export_rate"] * (1 - NET_METERING_BANKING_LOSS)
    cost = export = 0.0
    for _, r in fc.iterrows():
        imp, _, _ = _prices(r["ds"], s)
        cost += max(0, r["load"] - r["solar"]) * imp
        export += max(0, r["solar"] - r["load"]) * nm
    return {"import_cost": round(cost, 2), "export_revenue": round(export, 2), "net_cost": round(cost - export, 2)}


def optimize(fc: pd.DataFrame, s: dict) -> dict:
    cap = float(s.get("battery_kwh") or 0)
    pwr = float(s.get("battery_kw") or 0) if cap > 0 else 0.0
    can_export = bool(s.get("grid_feedback", True))
    soc0 = 0.3 * cap
    T = len(fc)
    prices = [_prices(r["ds"], s) for _, r in fc.iterrows()]

    if HAS_ORTOOLS:
        solver = pywraplp.Solver.CreateSolver("GLOP")
        inf = solver.infinity()
        V = lambda name, ub=inf: solver.NumVar(0, ub, name)  # noqa: E731
        sh, sb, se, bh, be, gi, soc = ([] for _ in range(7))
        for t in range(T):
            sh.append(V(f"sh{t}")); sb.append(V(f"sb{t}", pwr)); se.append(V(f"se{t}", inf if can_export else 0))
            bh.append(V(f"bh{t}")); be.append(V(f"be{t}", inf if can_export else 0)); gi.append(V(f"gi{t}"))
            soc.append(V(f"soc{t}", cap))
            r = fc.iloc[t]
            solver.Add(sh[t] + sb[t] + se[t] <= float(r["solar"]))
            solver.Add(sh[t] + bh[t] + gi[t] == float(r["load"]))
            solver.Add(bh[t] + be[t] <= pwr)
            prev = soc0 if t == 0 else soc[t - 1]
            solver.Add(soc[t] == prev + EFF * sb[t] - (bh[t] + be[t]) * (1 / EFF))
        solver.Add(soc[T - 1] >= soc0)  # don't drain the battery to look good
        solver.Minimize(sum(gi[t] * prices[t][0] - (se[t] + be[t]) * prices[t][1] for t in range(T)))
        status = solver.Solve()
        if status != pywraplp.Solver.OPTIMAL:
            raise RuntimeError("Optimiser could not find a solution")
        val = lambda v: max(0.0, v.solution_value())  # noqa: E731
        plan = [dict(sh=val(sh[t]), sb=val(sb[t]), se=val(se[t]), bh=val(bh[t]), be=val(be[t]),
                     gi=val(gi[t]), soc=val(soc[t])) for t in range(T)]
        solver_name = "OR-Tools LP (GLOP)"
    else:
        plan, level = [], soc0
        for t in range(T):
            r = fc.iloc[t]
            home = min(r["solar"], r["load"]); extra = r["solar"] - home; need = r["load"] - home
            charge = min(extra, pwr, (cap - level) / EFF) if cap else 0
            level += charge * EFF
            dis = min(need, pwr, level * EFF) if cap else 0
            level -= dis / EFF
            plan.append(dict(sh=home, sb=charge, se=(extra - charge) if can_export else 0,
                             bh=dis, be=0, gi=need - dis, soc=level))
        solver_name = "Greedy rules (install ortools for LP)"

    rows, imp_cost, exp_rev = [], 0.0, 0.0
    for t, p in enumerate(plan):
        r = fc.iloc[t]
        imp, expp, channel = prices[t]
        export = p["se"] + p["be"]
        imp_cost += p["gi"] * imp
        exp_rev += export * expp
        if export > 0.05:
            action = f"Sell {export:.1f} kWh ({channel})"
        elif p["sb"] > 0.05:
            action = f"Store {p['sb']:.1f} kWh in battery"
        elif p["bh"] > 0.05:
            action = f"Run home on battery ({p['bh']:.1f} kWh)"
        elif p["sh"] > 0.05:
            action = "Run home on solar"
        else:
            action = "Grid supply"
        rows.append({
            "time": r["ds"].strftime("%Y-%m-%d %H:00"), "hour": r["ds"].strftime("%H:00"),
            "solar": round(r["solar"], 2), "load": round(r["load"], 2),
            "solar_to_home": round(p["sh"], 2), "to_battery": round(p["sb"], 2),
            "battery_to_home": round(p["bh"], 2), "export": round(export, 2),
            "grid_import": round(p["gi"], 2), "battery_soc": round(p["soc"], 2),
            "import_price": round(imp, 2), "export_price": round(expp, 2), "channel": channel,
            "peak": r["ds"].hour in PEAK_HOURS, "action": action,
        })

    base = _baseline(fc, s)
    df = pd.DataFrame(rows)
    load_total = df["load"].sum() or 1
    solar_total = df["solar"].sum()
    used_solar = df["solar_to_home"].sum() + df["to_battery"].sum()
    base_peak = sum(max(0, r["load"] - r["solar"]) for _, r in fc.iterrows() if r["ds"].hour in PEAK_HOURS)
    opt_peak = df.loc[df["peak"], "grid_import"].sum()
    net = imp_cost - exp_rev
    return {
        "solver": solver_name,
        "battery": {"capacity_kwh": cap, "power_kw": pwr, "start_soc_kwh": round(soc0, 2)},
        "plan": {  # the PPT's "Optimization Plan": use / store / sell
            "use_kwh": round(df["solar_to_home"].sum(), 1),
            "store_kwh": round(df["to_battery"].sum(), 1),
            "sell_kwh": round(df["export"].sum(), 1),
            "grid_kwh": round(df["grid_import"].sum(), 1),
        },
        "totals": {
            "solar_kwh": round(solar_total, 1), "load_kwh": round(load_total, 1),
            "import_cost": round(imp_cost, 2), "export_revenue": round(exp_rev, 2), "net_cost": round(net, 2),
            "baseline_net_cost": base["net_cost"], "baseline_import_cost": base["import_cost"],
            "baseline_export_revenue": base["export_revenue"],
            "savings": round(base["net_cost"] - net, 2),
            "self_consumption_pct": round(100 * used_solar / solar_total, 1) if solar_total else 0,
            "self_sufficiency_pct": round(100 * (1 - df["grid_import"].sum() / load_total), 1),
            "peak_import_baseline_kwh": round(base_peak, 1), "peak_import_kwh": round(opt_peak, 1),
            "peak_shifted_kwh": round(base_peak - opt_peak, 1),
        },
        "schedule": rows,
    }
