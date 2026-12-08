"""Weather from Open-Meteo (free, no API key). Falls back gracefully when offline."""
import time

import httpx

_cache: dict = {}
TTL = 30 * 60  # 30 minutes
URL = "https://api.open-meteo.com/v1/forecast"

WEATHER_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    80: "Rain showers", 81: "Rain showers", 82: "Heavy showers", 95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
}


def get_weather(lat: float, lon: float) -> dict | None:
    """Returns {"current": {...}, "hourly": {"YYYY-MM-DDTHH:00": cloud%}} or None if unreachable."""
    key = (round(lat, 2), round(lon, 2))
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < TTL:
        return hit[1]
    try:
        r = httpx.get(URL, params={
            "latitude": lat, "longitude": lon,
            "current": "temperature_2m,cloud_cover,weather_code",
            "hourly": "cloud_cover,temperature_2m",
            "forecast_days": 16, "timezone": "Asia/Kolkata",
        }, timeout=8)
        r.raise_for_status()
        j = r.json()
        cur = j.get("current", {})
        hourly = dict(zip(j["hourly"]["time"], j["hourly"]["cloud_cover"]))
        temps = dict(zip(j["hourly"]["time"], j["hourly"]["temperature_2m"]))
        data = {
            "current": {
                "temperature": cur.get("temperature_2m"),
                "cloud_cover": cur.get("cloud_cover"),
                "description": WEATHER_CODES.get(cur.get("weather_code"), "Weather"),
            },
            "hourly": hourly,
            "temps": temps,
        }
        _cache[key] = (time.time(), data)
        return data
    except Exception:
        return None


def solar_factor(cloud_pct: float | None) -> float:
    """Scale a clear-pattern solar forecast by cloud cover.

    The model learns the site's *typical* conditions; Chennai averages roughly 35-40% cloud.
    More cloud than that lowers output, less raises it slightly. Bounded to stay sensible.
    """
    if cloud_pct is None:
        return 1.0
    return max(0.35, min(1.15, 1 - 0.75 * (cloud_pct / 100 - 0.38)))
