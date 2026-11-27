// Test helpers: a tiny HTTP client that keeps cookies and sends the CSRF token.
class Agent {
  constructor(base) {
    this.base = base;
    this.jar = {};
    this.csrf = null;
  }

  cookieHeader() {
    return Object.entries(this.jar)
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  store(res) {
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attrs] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expired =
        attrs.some((a) => /^\s*max-age=0/i.test(a)) ||
        attrs.some(
          (a) =>
            /^\s*expires=/i.test(a) && new Date(a.split("=")[1]) < new Date(),
        );
      if (!value || expired) delete this.jar[name];
      else this.jar[name] = value;
    }
  }

  async refreshCsrf() {
    const res = await fetch(`${this.base}/auth/csrf`, {
      headers: { Cookie: this.cookieHeader() },
    });
    this.store(res);
    this.csrf = (await res.json()).data.csrfToken;
  }

  async request(method, path, body, headers = {}) {
    if (!this.csrf) await this.refreshCsrf();
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Cookie: this.cookieHeader(),
        "X-CSRF-Token": this.csrf,
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    this.store(res);
    const json = await res.json().catch(() => null);
    return {
      status: res.status,
      body: json,
      data: json?.data,
      meta: json?.meta,
    };
  }

  // For PDF / CSV downloads: returns the raw bytes.
  async raw(method, path, headers = {}) {
    if (!this.csrf) await this.refreshCsrf();
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: {
        Cookie: this.cookieHeader(),
        "X-CSRF-Token": this.csrf,
        ...headers,
      },
    });
    this.store(res);
    return {
      status: res.status,
      headers: res.headers,
      buffer: Buffer.from(await res.arrayBuffer()),
    };
  }

  // For multipart uploads (FormData). No JSON content-type here: fetch sets the boundary itself.
  async upload(path, formData, method = "POST") {
    if (!this.csrf) await this.refreshCsrf();
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: { Cookie: this.cookieHeader(), "X-CSRF-Token": this.csrf },
      body: formData,
    });
    this.store(res);
    const json = await res.json().catch(() => null);
    return {
      status: res.status,
      body: json,
      data: json?.data,
      meta: json?.meta,
    };
  }

  get(path, headers) {
    return this.request("GET", path, undefined, headers);
  }
  post(path, body, headers) {
    return this.request("POST", path, body, headers);
  }
  patch(path, body, headers) {
    return this.request("PATCH", path, body, headers);
  }
  put(path, body, headers) {
    return this.request("PUT", path, body, headers);
  }

  async login(identifier, password, role) {
    return this.post("/auth/login", { identifier, password, role });
  }
}

let counter = 0;
const key = () =>
  `test-key-${Date.now()}-${++counter}-${Math.random().toString(36).slice(2, 8)}`;

module.exports = { Agent, key };
