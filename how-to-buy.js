(() => {
  "use strict";
  const html = document.documentElement;
  const buttons = document.querySelectorAll("[data-lang]");
  const TOKEN = "0x3902139EC6f793E2c3Cba332f7099530E2F3F3c5";
  const copy = document.getElementById("copy-contract");
  const copyStatus = document.getElementById("copy-status");
  const walletStatus = document.querySelector("[data-qcoin-status]");
  let copyResult = "";
  let walletOriginal = "";
  let walletRendered = "";

  const walletMessages = new Map([
    ["MetaMask was not detected. Install or enable MetaMask, or add the token manually in your wallet: use BNB Smart Chain (BEP-20), contract " + TOKEN + ", symbol QCOIN, 18 decimals.",
      "MetaMask موجود نہیں ہے۔ MetaMask انسٹال یا فعال کریں، یا اپنے والیٹ میں ٹوکن خود شامل کریں: BNB Smart Chain (BEP-20)، کنٹریکٹ " + TOKEN + "، علامت QCOIN، 18 ڈیسیملز۔"],
    ["Check MetaMask to continue.", "جاری رکھنے کے لیے MetaMask چیک کریں۔"],
    ["Switch MetaMask to BNB Smart Chain, then try again.", "MetaMask کو BNB Smart Chain پر سوئچ کریں، پھر دوبارہ کوشش کریں۔"],
    ["QCOIN was added to MetaMask.", "QCOIN کو MetaMask میں شامل کر دیا گیا ہے۔"],
    ["QCOIN was not added. You can try again whenever you like.", "QCOIN شامل نہیں ہوا۔ آپ جب چاہیں دوبارہ کوشش کر سکتے ہیں۔"],
    ["Request cancelled. QCOIN was not added.", "درخواست منسوخ کر دی گئی۔ QCOIN شامل نہیں ہوا۔"],
    ["A MetaMask request is already open. Check MetaMask and try again.", "MetaMask کی ایک درخواست پہلے سے کھلی ہے۔ MetaMask چیک کریں اور دوبارہ کوشش کریں۔"],
    ["Could not add QCOIN automatically. Add it manually in MetaMask on BNB Smart Chain (BEP-20): " + TOKEN + ", symbol QCOIN, 18 decimals.",
      "QCOIN خود بخود شامل نہیں ہو سکا۔ اسے MetaMask میں BNB Smart Chain (BEP-20) پر خود شامل کریں: " + TOKEN + "، علامت QCOIN، 18 ڈیسیملز۔"]
  ]);

  function renderWallet() {
    if (!walletStatus) return;
    const current = walletStatus.textContent;
    if (current !== walletRendered) walletOriginal = current;
    const ur = html.lang === "ur";
    const next = ur && walletMessages.has(walletOriginal) ? walletMessages.get(walletOriginal) : walletOriginal;
    walletRendered = next;
    if (current !== next) walletStatus.textContent = next;
    document.querySelectorAll("[data-qcoin-add], [data-qcoin-mobile]").forEach((el) => {
      const label = ur ? "QCOIN کو MetaMask میں شامل کریں" : "Add QCOIN to MetaMask";
      if (el.textContent !== label) el.textContent = label;
    });
  }

  function renderCopy() {
    const messages = {
      success: ["Contract address copied.", "کنٹریکٹ ایڈریس کاپی ہو گیا۔"],
      failure: ["Could not copy automatically. Select the address and copy it manually.", "خودکار طور پر کاپی نہیں ہو سکا۔ ایڈریس منتخب کر کے خود کاپی کریں۔"]
    };
    copyStatus.textContent = copyResult ? messages[copyResult][html.lang === "ur" ? 1 : 0] : "";
  }

  function apply(lang, save) {
    if (lang !== "ur") lang = "en";
    html.lang = lang;
    html.dir = lang === "ur" ? "rtl" : "ltr";
    document.title = lang === "ur" ? "QCOIN کیسے خریدیں — QCOIN Official" : "How to Buy QCOIN — QCOIN Official";
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)));
    document.querySelectorAll('a[href^="./whitepaper.html"]').forEach((a) => {
      a.setAttribute("href", "./whitepaper.html?lang=" + lang);
    });
    renderCopy();
    renderWallet();
    if (save) {
      try { localStorage.setItem("qcoin-whitepaper-lang", lang); } catch (_) {}
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (_) {}
    }
  }

  function selectAddress() {
    const address = document.getElementById("qcoin-contract");
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  copy.addEventListener("click", async () => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(TOKEN);
        ok = true;
      }
    } catch (_) {}
    if (!ok) {
      const previous = document.activeElement;
      const area = document.createElement("textarea");
      area.value = TOKEN;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand("copy"); } catch (_) {}
      area.remove();
      if (previous && previous.focus) previous.focus({ preventScroll: true });
    }
    copyResult = ok ? "success" : "failure";
    if (!ok) selectAddress();
    renderCopy();
  });

  if (walletStatus) {
    new MutationObserver(renderWallet).observe(walletStatus, { childList: true, characterData: true, subtree: true });
  }

  let initial = "en";
  try { initial = localStorage.getItem("qcoin-whitepaper-lang") || "en"; } catch (_) {}
  const query = new URLSearchParams(location.search).get("lang");
  if (query === "en" || query === "ur") initial = query;
  apply(initial, false);
  buttons.forEach((b) => b.addEventListener("click", () => apply(b.getAttribute("data-lang"), true)));
})();
