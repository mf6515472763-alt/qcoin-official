(() => {
  "use strict";
  const root = document.getElementById("live-market");
  if (!root) return;

  const TOKEN = "0x3902139EC6f793E2c3Cba332f7099530E2F3F3c5";
  const PAIR = "0xf6D91C1E73f2F9124eA636B3EeCE4BBA8e672ED9";
  const DEX = "https://api.dexscreener.com/latest/dex/pairs/bsc/" + PAIR;
  const GECKO = "https://api.geckoterminal.com/api/v2/networks/bsc/";
  const GOPLUS = "https://api.gopluslabs.io/api/v1/token_security/56?contract_addresses=" + TOKEN;
  const RPCS = [
    "https://bsc-dataseed.bnbchain.org",
    "https://bsc-rpc.publicnode.com",
    "https://bsc-dataseed.binance.org"
  ];
  const $ = (name) => root.querySelector("[data-market-" + name + "]");
  const set = (name, text) => {
    const el = $(name);
    if (el) el.textContent = text;
  };

  async function request(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, Object.assign({ signal: controller.signal, credentials: "omit" }, options));
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function num(value, positive = false) {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || (positive && n === 0)) return null;
    return n;
  }

  function price(n) {
    if (n === null) return "Unavailable";
    const digits = n >= 1 ? 2 : Math.min(15, Math.max(2, 3 - Math.floor(Math.log10(n))));
    let s = n.toFixed(digits);
    if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return "$" + s;
  }

  function usd(n) {
    if (n === null) return "Unavailable";
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function amount(n) {
    return n.toLocaleString("en-US", { maximumFractionDigits: n >= 100 ? 0 : 2 });
  }

  async function fromDex() {
    const data = await request(DEX);
    const p = data.pair || (data.pairs || []).find((x) => x.pairAddress && x.pairAddress.toLowerCase() === PAIR.toLowerCase());
    if (!p || String(p.pairAddress).toLowerCase() !== PAIR.toLowerCase()) throw new Error("Pair not found");
    const result = {
      source: "DexScreener",
      price: num(p.priceUsd, true),
      liquidity: num(p.liquidity && p.liquidity.usd),
      volume: num(p.volume && p.volume.h24),
      base: num(p.liquidity && p.liquidity.base),
      quote: num(p.liquidity && p.liquidity.quote),
      change: p.priceChange && p.priceChange.h24 !== undefined && p.priceChange.h24 !== null && Number.isFinite(Number(p.priceChange.h24)) ? Number(p.priceChange.h24) : null
    };
    if (result.price === null || result.liquidity === null || result.volume === null) throw new Error("Incomplete data");
    return result;
  }

  async function fromGecko() {
    const data = await request(GECKO + "pools/" + PAIR.toLowerCase(), { headers: { Accept: "application/json" } });
    const a = data.data && data.data.attributes;
    if (!a) throw new Error("Pair not found");
    const result = {
      source: "GeckoTerminal",
      price: num(a.base_token_price_usd, true),
      liquidity: num(a.reserve_in_usd),
      volume: num(a.volume_usd && a.volume_usd.h24),
      base: null,
      quote: null,
      change: a.price_change_percentage && a.price_change_percentage.h24 != null && Number.isFinite(Number(a.price_change_percentage.h24)) ? Number(a.price_change_percentage.h24) : null
    };
    if (result.price === null || result.liquidity === null || result.volume === null) throw new Error("Incomplete data");
    return result;
  }

  async function rpc(url, to, data) {
    const j = await request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] })
    });
    if (!j || typeof j.result !== "string" || !/^0x[0-9a-f]+$/i.test(j.result)) throw new Error("RPC error");
    return j.result.slice(2);
  }

  async function fromChain() {
    for (const url of RPCS) {
      try {
        // QCOIN (0x3902...) is token0 and USDT (0x55d3...) is token1 in this pair.
        const hex = await rpc(url, PAIR, "0x0902f1ac");
        if (hex.length < 128) throw new Error("Invalid reserves");
        const base = Number(BigInt("0x" + hex.slice(0, 64))) / 1e18;
        const quote = Number(BigInt("0x" + hex.slice(64, 128))) / 1e18;
        if (base <= 0 || quote < 0) throw new Error("Empty pool");
        return {
          source: "BNB Smart Chain RPC",
          price: quote / base,
          liquidity: quote * 2,
          volume: null,
          base,
          quote,
          change: null,
          chain: true
        };
      } catch (_) {
        // Try the next public node.
      }
    }
    throw new Error("RPC unavailable");
  }

  function time() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  let marketBusy = null;
  function loadMarket() {
    if (marketBusy) return marketBusy;
    marketBusy = (async () => {
      let data = null;
      for (const source of [fromDex, fromGecko, fromChain]) {
        try {
          data = await source();
          break;
        } catch (_) {}
      }
      if (!data) {
        set("price", "Unavailable");
        set("liquidity", "Unavailable");
        set("volume", "Unavailable");
        set("price-sub", "Check DexScreener or BscScan");
        set("liquidity-sub", "Could not load pool data");
        set("volume-sub", "Could not load trading volume");
        set("status", "Live market data is temporarily unavailable. This page will try again automatically. You can also open DexScreener or BscScan below.");
        return;
      }
      set("price", data.chain ? price(data.price).slice(1) + " USDT" : price(data.price));
      set("liquidity", (data.chain ? "≈ " : "") + usd(data.liquidity));
      set("volume", usd(data.volume));
      set("price-sub", data.change === null
        ? (data.chain ? "Calculated from pool reserves" : "Per QCOIN")
        : "24h change: " + (data.change > 0 ? "+" : "") + data.change.toFixed(2) + "%");
      set("liquidity-sub", data.base !== null && data.quote !== null
        ? amount(data.base) + " QCOIN + " + amount(data.quote) + " USDT"
        : "Both sides of the pool");
      set("volume-sub", data.volume === null ? "24h volume unavailable from chain reserves" : "PancakeSwap v2 QCOIN / USDT");
      set("status", (data.source === "DexScreener" ? "Source: " : "Backup source: ") + data.source +
        " · Updated " + time() + (data.chain ? " · Liquidity estimated with 1 USDT = $1" : "") + " · Refreshes every minute");
    })().finally(() => { marketBusy = null; });
    return marketBusy;
  }

  function count(value) {
    if (value === null || value === undefined || value === "") throw new Error("No holder count");
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 0) throw new Error("Invalid holder count");
    return n;
  }

  async function loadHolders() {
    if (loadHolders.busy) return loadHolders.busy;
    loadHolders.busy = (async () => {
      const value = $("holders");
      try {
        let n = null;
        let source = "";
        try {
          const data = await request(GECKO + "tokens/" + TOKEN.toLowerCase() + "/info", { headers: { Accept: "application/json" } });
          n = count(data.data.attributes.holders.count);
          source = "GeckoTerminal";
        } catch (_) {
          const data = await request(GOPLUS);
          n = count(data.result[TOKEN.toLowerCase()].holder_count);
          source = "GoPlus";
        }
        value.classList.remove("market-link-value");
        value.textContent = n.toLocaleString("en-US");
        set("holders-sub", source + " · Includes the liquidity pool");
      } catch (_) {
        const link = document.createElement("a");
        link.href = "https://bscscan.com/token/" + TOKEN + "#balances";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "text-link";
        link.textContent = "View holders on BscScan";
        value.classList.add("market-link-value");
        value.replaceChildren(link);
        set("holders-sub", "Holder count temporarily unavailable");
      }
    })().finally(() => { loadHolders.busy = null; });
    return loadHolders.busy;
  }

  const charts = {
    dexscreener: "https://dexscreener.com/bsc/" + PAIR.toLowerCase() + "?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15",
    geckoterminal: "https://www.geckoterminal.com/bsc/pools/" + PAIR.toLowerCase() + "?embed=1&info=0&swaps=0&light_chart=0&chart_type=price&resolution=15m"
  };
  const frame = $("chart");
  root.querySelectorAll("[data-chart-source]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.getAttribute("data-chart-source");
      if (!frame || !charts[key]) return;
      frame.loading = "eager";
      if (frame.getAttribute("src") !== charts[key]) frame.setAttribute("src", charts[key]);
      root.querySelectorAll("[data-chart-source]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    });
  });

  const refresh = $("refresh");
  async function refreshAll(withHolders = true) {
    if (refresh) refresh.disabled = true;
    try {
      await Promise.all(withHolders ? [loadMarket(), loadHolders()] : [loadMarket()]);
    } finally {
      if (refresh) refresh.disabled = false;
    }
  }
  if (refresh) refresh.addEventListener("click", () => refreshAll(true));

  refreshAll(true);
  let ticks = 0;
  setInterval(() => {
    if (document.hidden) return;
    ticks += 1;
    // Holder counts change slowly; refresh them every five minutes.
    refreshAll(ticks % 5 === 0);
  }, 60000);
})();
