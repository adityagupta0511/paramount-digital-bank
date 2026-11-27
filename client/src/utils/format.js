import api from "../services/api";

// API envelope: { success, message, data, meta }
export const getData = (response) => response?.data?.data;
export const getMeta = (response) => response?.data?.meta || {};

export const errMsg = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.details?.[0]?.message ||
  err?.response?.data?.message ||
  fallback;

export const humanize = (value) =>
  String(value || "—")
    .split("_")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");

export const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
};

// Amounts from the API are in minor units (cents/paise); the currency says how many decimals.
export const formatMoney = (minor, currency) => {
  const decimals = Number.isInteger(currency?.decimals) ? currency.decimals : 2;
  const amount = Number(minor ?? 0) / 10 ** decimals;
  return `${currency?.symbol || currency?.code || ""}${amount.toLocaleString("en-IN", {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  })}`;
};

// One key per user action. The server uses it so a double click or retry moves money only once.
export const newIdempotencyKey = () =>
  (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "-");

export const PASSWORD_HINT =
  "8-64 characters with an uppercase letter, a lowercase letter, a number and a symbol.";
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;

// Downloads a file from a protected API route (cookies + auth are sent by the api client).
export async function downloadFile(path, params, fallbackName = "download") {
  const response = await api.get(path, { params, responseType: "blob" });
  const disposition = response.headers?.["content-disposition"] || "";
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const url = URL.createObjectURL(response.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = match?.[1] || fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// For blob requests the error body is a Blob: read the message out of it.
export async function blobErrMsg(err, fallback) {
  try {
    const text = await err?.response?.data?.text?.();
    if (text) return JSON.parse(text).message || fallback;
  } catch { /* fall through */ }
  return errMsg(err, fallback);
}
