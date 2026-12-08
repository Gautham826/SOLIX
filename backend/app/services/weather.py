"""Weather from Open-Meteo (free, no API key). Falls back gracefully when offline."""
import logging
import time
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import httpx

log = logging.getLogger("solix.weather")
IST = ZoneInfo("Asia/Kolkata")

_cache: dict = {}
TTL = 30 * 60  # 30 minutes
URL = "https://api.open-meteo.com/v1/forecast"

WEATHER_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    80: "Rain showers", 81: "Rain showers", 82: "Heavy showers", 95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
}


def _open_meteo(lat: float, lon: float) -> dict:
    r = httpx.get(URL, params={
        "latitude": lat, "longitude": lon,
        "current": "temperature_2m,cloud_cover,weather_code",
        "hourly": "cloud_cover,temperature_2m",
        "forecast_days": 16, "timezone": "Asia/Kolkata",
    }, timeout=8)
    r.raise_for_status()
    j = r.json()
    cur = j.get("current", {})
    return {
        "current": {
            "temperature": cur.get("temperature_2m"),
            "cloud_cover": cur.get("cloud_cover"),
            "description": WEATHER_CODES.get(cur.get("weather_code"), "Weather"),
        },
        "hourly": dict(zip(j["hourly"]["time"], j["hourly"]["cloud_cover"])),
        "temps": dict(zip(j["hourly"]["time"], j["hourly"]["temperature_2m"])),
    }


MET_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"
MET_SYMBOLS = {"clearsky": "Clear sky", "fair": "Mainly clear", "partlycloudy": "Partly cloudy", "cloudy": "Overcast",
               "fog": "Fog", "lightrain": "Light rain", "rain": "Rain", "heavyrain": "Heavy rain",
               "lightrainshowers": "Rain showers", "rainshowers": "Rain showers", "heavyrainshowers": "Heavy showers"}


def _met_norway(lat: float, lon: float) -> dict:
    """Backup source (free, no key; needs a User-Agent). Times are UTC, converted to IST hours."""
    r = httpx.get(MET_URL, params={"lat": round(lat, 4), "lon": round(lon, 4)},
                  headers={"User-Agent": "SOLIX/2.0 github.com/Gautham826/SOLIX"}, timeout=8)
    r.raise_for_status()
    ts = r.json()["properties"]["timeseries"]
    pts = []
    for t in ts:
        when = datetime.fromisoformat(t["time"].replace("Z", "+00:00")).astimezone(IST).replace(minute=0, second=0, tzinfo=None)
        d = t["data"]["instant"]["details"]
        pts.append((when, d.get("cloud_area_fraction"), d.get("air_temperature")))
    hourly, temps = {}, {}
    for i, (when, cloud, temp) in enumerate(pts):  # later entries are 6-hourly: fill the hours in between
        end = pts[i + 1][0] if i + 1 < len(pts) else when + timedelta(hours=1)
        h = when
        while h < end:
            key = h.strftime("%Y-%m-%dT%H:00")
            hourly[key], temps[key] = cloud, temp
            h += timedelta(hours=1)
    first = ts[0]["data"]
    sym = (first.get("next_1_hours") or {}).get("summary", {}).get("symbol_code", "")
    return {
        "current": {
            "temperature": first["instant"]["details"].get("air_temperature"),
            "cloud_cover": first["instant"]["details"].get("cloud_area_fraction"),
            "description": MET_SYMBOLS.get(sym.split("_")[0], "Weather"),
        },
        "hourly": hourly,
        "temps": temps,
    }


def get_weather(lat: float, lon: float) -> dict | None:
    """Returns {"current": {...}, "hourly": {"YYYY-MM-DDTHH:00": cloud%}, "temps": {...}} or None if unreachable.
    Tries Open-Meteo first, then MET Norway (Open-Meteo often rate-limits shared cloud servers)."""
    key = (round(lat, 2), round(lon, 2))
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < TTL:
        return hit[1]
    for source in (_open_meteo, _met_norway):
        try:
            data = source(lat, lon)
            _cache[key] = (time.time(), data)
            return data
        except Exception as exc:
            log.warning("Weather source %s failed: %s", source.__name__, exc)
    return None


def solar_factor(cloud_pct: float | None) -> float:
    """Scale a clear-pattern solar forecast by cloud cover.

    The model learns the site's *typical* conditions; Chennai averages roughly 35-40% cloud.
    More cloud than that lowers output, less raises it slightly. Bounded to stay sensible.
    """
    if cloud_pct is None:
        return 1.0
    return max(0.35, min(1.15, 1 - 0.75 * (cloud_pct / 100 - 0.38)))
