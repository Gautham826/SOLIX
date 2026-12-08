// Set NEXT_PUBLIC_API_URL in frontend/.env.local (e.g. http://localhost:8000 when running locally).
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://solix-swys.onrender.com";

function token() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("solix_token");
}

export function logout() {
  localStorage.removeItem("solix_token");
  localStorage.removeItem("solix_user");
  document.cookie = "solix_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

/** Authenticated request. On 401 the session is cleared and the user is sent to /login. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const t = token();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: "no-store" });
  if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth")) {
    logout();
    window.location.href = "/login";
  }
  return res;
}

async function getJson<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.detail || `${path} failed (${res.status})`);
  return data as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// ---------- Types ----------
export type Surplus = {
  date: string | null;
  solar_generated: number;
  consumed: number;
  surplus: number;
  self_consumption: number;
  exported: number;
  grid_import: number;
  savings: number;
  export_revenue_estimate: number;
  net_metering_value: number;
  iex_value: number;
  banking_loss_kwh: number;
  import_rate?: number;
  export_rate?: number;
};
export type MeterRow = { id: number; timestamp: string; consumption_kwh: number; solar_generation_kwh: number };
export type DailyRow = {
  date: string; solar: number; load: number; self_use: number; import: number; export: number;
  surplus: number; savings: number; revenue: number;
};
export type DailyForecast = {
  forecast_date: string; predicted_solar: number; predicted_load: number; confidence: number;
  peak_load_hour: string; peak_load_kw: number; avg_cloud: number | null;
};
export type HourlyForecast = {
  time: string; hour: string; predicted_solar: number; predicted_load: number;
  solar_lo: number; solar_hi: number; load_lo: number; load_hi: number; cloud_cover: number | null;
};
export type Accuracy = {
  accuracy: number | null; accuracy_solar: number | null; accuracy_load: number | null; model: string;
  method: string; trained_on_hours: number; data_from: string; data_to: string; last_trained: string;
  weather_adjusted: boolean; prophet_installed: boolean;
};
export type Weather = {
  available: boolean; city: string; temperature?: number; cloud_cover?: number; description?: string;
  solar_factor_now?: number; next_24h?: { time: string; cloud_cover: number; temperature: number }[];
};
export type ScheduleRow = {
  time: string; hour: string; solar: number; load: number; solar_to_home: number; to_battery: number;
  battery_to_home: number; export: number; grid_import: number; battery_soc: number;
  import_price: number; export_price: number; channel: string; peak: boolean; action: string;
};
export type Optimization = {
  solver: string; model: string;
  battery: { capacity_kwh: number; power_kw: number; start_soc_kwh: number };
  plan: { use_kwh: number; store_kwh: number; sell_kwh: number; grid_kwh: number };
  totals: {
    solar_kwh: number; load_kwh: number; import_cost: number; export_revenue: number; net_cost: number;
    baseline_net_cost: number; baseline_import_cost: number; baseline_export_revenue: number; savings: number;
    self_consumption_pct: number; self_sufficiency_pct: number;
    peak_import_baseline_kwh: number; peak_import_kwh: number; peak_shifted_kwh: number;
  };
  schedule: ScheduleRow[];
};
export type Recommendation = {
  id: number; recommendation: string; saving_amount: number; action_time: string;
  priority: "high" | "medium" | "low" | string; strategy?: string; detail?: string;
};
export type Profile = { id: number; name: string; email: string; role: string };
export type UserSettings = {
  city: string; state: string; pincode: string; electricity_board: string; capacity_kw: number; panels: number;
  install_date: string; panel_brand: string; import_rate: number; export_rate: number; peak_multiplier: number;
  battery_kwh: number; battery_kw: number; self_consumption: boolean; grid_feedback: boolean; auto_tune: boolean;
  public_api: boolean;
};
export type MarketBlock = { hour: number; dam: number; rtm: number };
export type Market = {
  sample_data: boolean; note: string; date: string; today: MarketBlock[]; tomorrow: MarketBlock[];
  avg_dam: number; avg_rtm: number; best_hour: MarketBlock; lowest_hour: MarketBlock; net_metering_rate: number;
};

// ---------- Calls ----------
export const fetchSurplus = () => getJson<Surplus>("/meter/surplus");
export const fetchMeterData = (limit = 200) => getJson<MeterRow[]>(`/meter/data?limit=${limit}`);
export const fetchMeterSummary = () =>
  getJson<{ records: number; from: string | null; to: string | null; days: number }>("/meter/summary");
export const fetchDaily = (days = 30) => getJson<DailyRow[]>(`/meter/daily?days=${days}`);
export const fetchForecasts = (days = 7) => getJson<DailyForecast[]>(`/forecast/?days=${days}`);
export const fetchHourlyForecast = () => getJson<HourlyForecast[]>("/forecast/hourly");
export const fetchAccuracy = () => getJson<Accuracy>("/forecast/accuracy");
export const fetchWeather = () => getJson<Weather>("/forecast/weather");
export const fetchOptimization = () => getJson<Optimization>("/optimize/", { method: "POST" });
export const fetchRecommendations = () => getJson<Recommendation[]>("/recommendations/");
export const fetchSettings = () => getJson<{ profile: Profile; settings: UserSettings }>("/settings/");
export const saveSettings = (s: Partial<UserSettings>) =>
  getJson<{ profile: Profile; settings: UserSettings }>("/settings/", json("PUT", s));
export const saveProfile = (p: { name?: string; role?: string }) => getJson<Profile>("/settings/profile", json("PUT", p));
export const fetchMarket = () => getJson<Market>("/market/");
export const fetchAnalytics = () => getJson<any>("/analytics/");
export const fetchReport = (period: string) => getJson<any>(`/reports/summary?period=${period}`);

export async function downloadForecastCsv(days = 30) {
  const res = await apiFetch(`/forecast/csv?days=${days}`);
  if (!res.ok) throw new Error("Could not download the forecast");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = `solix-forecast-${days}-days.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function clearMeterData() {
  const res = await apiFetch("/meter/data", { method: "DELETE" });
  if (!res.ok) throw new Error("Could not clear the data");
  return res.json() as Promise<{ message: string; deleted: number }>;
}

export async function downloadReportCsv(period: string) {
  const res = await apiFetch(`/reports/csv?period=${period}`);
  if (!res.ok) throw new Error("Could not download the report");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = `solix-${period}-report.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function uploadCsv(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return getJson<{ message: string; inserted: number; skipped: number; duplicates: number }>("/meter/upload-csv", {
    method: "POST",
    body: formData,
  });
}

export async function registerUser(data: { name: string; email: string; password: string; role: string }) {
  const res = await fetch(`${API_BASE}/auth/register`, json("POST", data));
  return res.json();
}

export async function loginUser(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, json("POST", { email, password }));
  return res.json();
}

export async function sendContact(body: { name: string; email: string; message: string }) {
  const res = await fetch(`${API_BASE}/contact/`, json("POST", body));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data?.detail) ? "Please check your name, email and message." : data?.detail || "Could not send");
  return data as { ok: boolean; message: string };
}
