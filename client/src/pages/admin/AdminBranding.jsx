import { useEffect, useState } from "react";
import api from "../../services/api";
import { Alert, Card, Field, PageHeader, inputClass, primaryBtn, secondaryBtn } from "../../components/common/ui";
import { errMsg, getData } from "../../utils/format";

const FIELDS = [
  ["bankName", "Bank name"], ["tagline", "Tagline"], ["contactEmail", "Contact email"],
  ["contactPhone", "Contact phone"], ["address", "Address"], ["website", "Website"], ["footerText", "Footer text"],
];

// Bank name, contact details and logo shown on the public website and receipts.
const AdminBranding = () => {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [logoKey, setLogoKey] = useState(0);
  const [hasLogo, setHasLogo] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.get("/branding")
      .then((r) => {
        const b = getData(r)?.branding || getData(r) || {};
        setForm(Object.fromEntries(FIELDS.map(([k]) => [k, b[k] || ""])));
        setHasLogo(Boolean(b.logoUrl));
      })
      .catch((e) => { setForm({}); setError(errMsg(e, "Could not load branding.")); });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError(""); setOk(""); setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([, v]) => String(v).trim() !== ""));
      await api.patch("/branding", body);
      setOk("Branding saved.");
    } catch (err) {
      setError(errMsg(err, "Could not save branding."));
    } finally { setSaving(false); }
  };

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(""); setOk("");
    if (!["image/png", "image/jpeg"].includes(file.type)) return setError("The logo must be a PNG or JPEG image.");
    if (file.size > 2 * 1024 * 1024) return setError("The logo must be 2 MB or smaller.");
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      await api.post("/uploads/branding/logo", fd);
      setOk("Logo uploaded.");
      setHasLogo(true);
      setLogoKey((k) => k + 1);
    } catch (err) {
      setError(errMsg(err, "Could not upload the logo."));
    } finally { setUploading(false); }
  };

  const apiBase = (api.defaults?.baseURL || "/api").replace(/\/$/, "");

  return (
    <div className="space-y-6">
      <PageHeader title="Branding" subtitle="Bank name, contact details and logo." />
      <Alert>{error}</Alert>
      <Alert type="success">{ok}</Alert>

      <Card title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-400">
            {hasLogo ? <img key={logoKey} src={`${apiBase}/branding/logo?v=${logoKey}`} alt="Bank logo" className="max-h-full max-w-full object-contain" onError={() => setHasLogo(false)} /> : "No logo"}
          </div>
          <label className={`${secondaryBtn} cursor-pointer`}>
            {uploading ? "Uploading…" : "Choose PNG or JPEG (max 2 MB)"}
            <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label="Upload logo" onChange={uploadLogo} disabled={uploading} />
          </label>
        </div>
      </Card>

      <Card title="Details">
        {!form ? <div className="text-sm text-slate-500">Loading…</div> : (
          <form onSubmit={save} className="grid max-w-3xl gap-4 sm:grid-cols-2">
            {FIELDS.map(([k, label]) => (
              <Field key={k} label={label} htmlFor={`b-${k}`}>
                <input id={`b-${k}`} className={inputClass} value={form[k] || ""} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} />
              </Field>
            ))}
            <div className="sm:col-span-2"><button type="submit" disabled={saving} className={primaryBtn}>{saving ? "Saving…" : "Save branding"}</button></div>
          </form>
        )}
      </Card>
    </div>
  );
};

export default AdminBranding;
