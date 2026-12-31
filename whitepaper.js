(() => {
  "use strict";
  const html = document.documentElement;
  const buttons = document.querySelectorAll("[data-lang]");

  function apply(lang, save) {
    if (lang !== "ur") lang = "en";
    html.lang = lang;
    html.dir = lang === "ur" ? "rtl" : "ltr";
    document.title = lang === "ur" ? "QCOIN وائٹ پیپر اور روڈ میپ — QCOIN Official" : "QCOIN Whitepaper & Roadmap — QCOIN Official";
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)));
    // Keep numeric table columns aligned with the reading direction.
    document.querySelectorAll(".doc-table td").forEach((td) => {
      td.style.textAlign = lang === "ur" ? "right" : "left";
    });
    if (save) {
      try { localStorage.setItem("qcoin-whitepaper-lang", lang); } catch (_) {}
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (_) {}
    }
  }

  let initial = "en";
  try { initial = localStorage.getItem("qcoin-whitepaper-lang") || "en"; } catch (_) {}
  const query = new URLSearchParams(location.search).get("lang");
  if (query === "en" || query === "ur") initial = query;
  apply(initial, false);
  buttons.forEach((b) => b.addEventListener("click", () => apply(b.getAttribute("data-lang"), true)));

  // Update distribution from the public chain; retain the dated snapshot on failure.
  const TOKEN = "0x3902139EC6f793E2c3Cba332f7099530E2F3F3c5";
  const addresses = {
    creator: "0x2C4e278BFBe5fF724C071BdDA8bD69D5B901C066",
    pool: "0xf6D91C1E73f2F9124eA636B3EeCE4BBA8e672ED9"
  };
  const rpcs = ["https://bsc-dataseed.bnbchain.org", "https://bsc-rpc.publicnode.com"];

  async function call(url, data) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: TOKEN, data }, "latest"] }),
        signal: controller.signal
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      if (!j || typeof j.result !== "string" || !/^0x[0-9a-f]+$/i.test(j.result)) throw new Error("RPC error");
      return Number(BigInt(j.result)) / 1e18;
    } finally {
      clearTimeout(timer);
    }
  }

  async function update() {
    const balance = (a) => "0x70a08231" + a.slice(2).toLowerCase().padStart(64, "0");
    for (const url of rpcs) {
      try {
        const [total, creator, pool] = await Promise.all([
          call(url, "0x18160ddd"),
          call(url, balance(addresses.creator)),
          call(url, balance(addresses.pool))
        ]);
        const other = total - creator - pool;
        if (total <= 0 || other < 0) throw new Error("Invalid balances");
        const values = { creator, pool, other };
        Object.keys(values).forEach((key) => {
          const pct = values[key] / total * 100;
          document.querySelector('[data-dist="' + key + '"]').textContent = Math.round(values[key]).toLocaleString("en-US");
          document.querySelector('[data-pct="' + key + '"]').textContent = pct.toFixed(2) + "%";
          document.querySelector('[data-bar="' + key + '"]').style.width = pct.toFixed(4) + "%";
        });
        document.getElementById("dist-snapshot").hidden = true;
        document.getElementById("dist-live").hidden = false;
        return;
      } catch (_) {}
    }
  }
  update();
})();
