(() => {
  "use strict";
  const results = new Map();
  const messages = {
    success: ["Contract address copied.", "کنٹریکٹ ایڈریس کاپی ہو گیا۔"],
    failure: ["Could not copy automatically. Select the address and copy it manually.", "خودکار طور پر کاپی نہیں ہو سکا۔ ایڈریس منتخب کر کے خود کاپی کریں۔"]
  };
  function render() {
    const ur = document.documentElement.lang === "ur";
    document.querySelectorAll("[data-copy-coin]").forEach((button) => {
      const sym = button.dataset.symbol;
      button.setAttribute("aria-label", ur ? sym + " کا کنٹریکٹ ایڈریس کاپی کریں" : "Copy " + sym + " contract address");
      const card = button.closest(".coin-card");
      const status = card.querySelector(".coin-copy-status");
      if (results.has(card)) status.textContent = messages[results.get(card)][ur ? 1 : 0];
    });
  }
  document.querySelectorAll("[data-copy-coin]").forEach((button) => {
    button.addEventListener("click", async () => {
      const address = button.dataset.copyCoin;
      const card = button.closest(".coin-card");
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(address);
          ok = true;
        }
      } catch (_) {}
      if (!ok) {
        const area = document.createElement("textarea");
        area.value = address;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { ok = document.execCommand("copy"); } catch (_) {}
        area.remove();
        button.focus({ preventScroll: true });
      }
      if (!ok) {
        const range = document.createRange();
        range.selectNodeContents(card.querySelector(".coin-address"));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      results.set(card, ok ? "success" : "failure");
      render();
    });
  });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  render();
})();
