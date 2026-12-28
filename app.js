(() => {
  // 1. Mobile Navigation Drawer
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileDrawer.hidden = true;
      });
    });
  }

  // 2. Live Ecosystem Telemetry Ticker (deterministic local simulation, zero external requests)
  const blockEl = document.getElementById("liveBlockHeight");
  const tpsEl = document.getElementById("liveTps");
  let blockHeight = 4812940;
  let tick = 0;

  if (blockEl && tpsEl) {
    setInterval(() => {
      blockHeight += 3;
      tick += 1;
      const tps = 18250 + ((tick * 137) % 640);
      blockEl.textContent = "#" + blockHeight.toLocaleString("en-US");
      tpsEl.textContent = tps.toLocaleString("en-US") + " TPS";
    }, 2400);
  }

  // 3. Interactive Tokenomics & Inline SVG Donut / Bar Charts
  const TOKENS = {
    QCOIN: {
      title: "QCOIN — All-in-One Ecosystem Utility & Governance",
      supplyLabel: "100,000,000 Fixed Supply",
      centerTop: "100M",
      centerBottom: "QCOIN MAX",
      desc: "Powers QExchange fee discounts, Launchpad IDO allocations, DAO governance voting, AI Compute staking, and automated deflationary protocol burns.",
      allocations: [
        { name: "Community, Staking & Airdrops", pct: 40, color: "#f8d882" },
        { name: "Ecosystem, DeFi & RWA Liquidity", pct: 25, color: "#2ee59d" },
        { name: "AI Compute & Builder Grants", pct: 15, color: "#38bdf8" },
        { name: "Core Team & Advisors (36m Vest)", pct: 12, color: "#c084fc" },
        { name: "Protocol Treasury & Burn Reserve", pct: 8, color: "#fb923c" },
      ],
    },
    QCN: {
      title: "QCN — QChain Layer-1 Consensus & Mobile Mining",
      supplyLabel: "21,000,000 Fixed Supply",
      centerTop: "21M",
      centerBottom: "QCN MAX",
      desc: "Bitcoin-inspired 21M hard cap securing QChain dPoS-PQ validators, sponsoring Proton zero-gas bandwidth quotas, and rewarding daily mobile miners.",
      allocations: [
        { name: "Validator & Mobile Mining Emissions", pct: 50, color: "#e8b954" },
        { name: "Proton Zero-Gas Bandwidth Pool", pct: 20, color: "#2ee59d" },
        { name: "Cross-Chain Quantum Bridge Liquidity", pct: 15, color: "#38bdf8" },
        { name: "Foundation & Security Audits", pct: 10, color: "#c084fc" },
        { name: "Genesis Community Rewards", pct: 5, color: "#fb923c" },
      ],
    },
    QUSDT: {
      title: "QUSDT — Universal 1:1 Demand-Driven Stablecoin",
      supplyLabel: "1:1 Elastic Reserve Supply",
      centerTop: "1:1",
      centerBottom: "USD BACKED",
      desc: "Universal quote and settlement currency across all 544+ Spot & Futures pairs on QExchange and native on QChain. Minted 1:1 on deposit demand and burned 1:1 on withdrawal.",
      allocations: [
        { name: "Liquid Fiat & Cash Equivalents (USD/PKR/AED)", pct: 55, color: "#2ee59d" },
        { name: "Short-Term US T-Bills (qTBILL Reserve)", pct: 25, color: "#f8d882" },
        { name: "On-Chain External Stablecoin Liquidity", pct: 15, color: "#38bdf8" },
        { name: "Instant Redemption Buffer Vault", pct: 5, color: "#fb923c" },
      ],
    },
  };

  const tokenSummaryEl = document.getElementById("tokenSummary");
  const tokenDonutSvg = document.getElementById("tokenDonutSvg");
  const tokenBarsEl = document.getElementById("tokenBars");
  const tokenTabs = document.querySelectorAll(".tab-btn[data-token]");

  function renderTokenomics(symbol) {
    const data = TOKENS[symbol];
    if (!data || !tokenSummaryEl || !tokenDonutSvg || !tokenBarsEl) return;

    tokenSummaryEl.innerHTML = `
      <div class="token-summary-head">
        <h3>${data.title}</h3>
        <span class="token-supply-pill">${data.supplyLabel}</span>
      </div>
      <p>${data.desc}</p>
    `;

    // Build crisp SVG donut chart
    const radius = 78;
    const cx = 110;
    const cy = 110;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const segments = data.allocations
      .map((item) => {
        const segLen = (item.pct / 100) * circumference;
        const dashArray = `${Math.max(segLen - 2, 1)} ${circumference}`;
        const dashOffset = -offset;
        offset += segLen;
        return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${item.color}" stroke-width="24" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 ${cx} ${cy})" />`;
      })
      .join("");

    tokenDonutSvg.innerHTML = `
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="24" />
      ${segments}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#f8d882" font-size="28" font-weight="800">${data.centerTop}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#98a4b8" font-size="11" font-weight="700" letter-spacing="1.5">${data.centerBottom}</text>
    `;

    // Build allocation bars
    tokenBarsEl.innerHTML = data.allocations
      .map(
        (item) => `
        <div class="alloc-row">
          <div class="alloc-meta">
            <span class="alloc-name"><span class="alloc-dot" style="background:${item.color}"></span>${item.name}</span>
            <strong>${item.pct}%</strong>
          </div>
          <div class="alloc-track">
            <div class="alloc-fill" style="width:${item.pct}%;background:${item.color}"></div>
          </div>
        </div>
      `
      )
      .join("");
  }

  tokenTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tokenTabs.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      renderTokenomics(btn.dataset.token);
    });
  });

  renderTokenomics("QCOIN");

  // 4. Interactive Staking & Yield Estimator
  const calcAsset = document.getElementById("calcAsset");
  const calcAmount = document.getElementById("calcAmount");
  const calcAmountDisplay = document.getElementById("calcAmountDisplay");
  const calcCompound = document.getElementById("calcCompound");
  const durationBtns = document.querySelectorAll(".dur-btn");
  const resDaily = document.getElementById("resDaily");
  const resMonthly = document.getElementById("resMonthly");
  const resProfit = document.getElementById("resProfit");
  const resTotal = document.getElementById("resTotal");
  const resPeriodLabel = document.getElementById("resPeriodLabel");

  let selectedDays = 365;

  function formatUsd(val) {
    return "$" + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function updateCalculator() {
    if (!calcAsset || !calcAmount) return;
    const option = calcAsset.options[calcAsset.selectedIndex];
    const apr = parseFloat(option.dataset.apr || "24") / 100;
    const principal = parseFloat(calcAmount.value || "5000");
    const compound = Boolean(calcCompound && calcCompound.checked);

    calcAmountDisplay.textContent = "$" + principal.toLocaleString("en-US") + " QUSDT";
    resPeriodLabel.textContent = selectedDays + "d";

    let totalVal = principal;
    if (compound) {
      totalVal = principal * Math.pow(1 + apr / 365, selectedDays);
    } else {
      totalVal = principal * (1 + apr * (selectedDays / 365));
    }

    const profit = totalVal - principal;
    const daily = profit / selectedDays;
    const monthly = daily * 30;

    resDaily.textContent = formatUsd(daily);
    resMonthly.textContent = formatUsd(monthly);
    resProfit.textContent = "+" + formatUsd(profit);
    resTotal.textContent = formatUsd(totalVal);
  }

  if (calcAsset) calcAsset.addEventListener("change", updateCalculator);
  if (calcAmount) calcAmount.addEventListener("input", updateCalculator);
  if (calcCompound) calcCompound.addEventListener("change", updateCalculator);

  durationBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      durationBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedDays = parseInt(btn.dataset.days || "365", 10);
      updateCalculator();
    });
  });

  updateCalculator();

  // 5. Interactive Whitepaper Tabs + Expand All + Print PDF
  const wpTabs = document.querySelectorAll(".wp-tab");
  const wpChapters = document.querySelectorAll(".wp-chapter");
  const wpBody = document.getElementById("wpBody");
  const wpExpandAllBtn = document.getElementById("wpExpandAllBtn");
  const wpPrintBtn = document.getElementById("wpPrintBtn");

  wpTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.chapter;
      if (wpBody) wpBody.classList.remove("show-all");
      if (wpExpandAllBtn) wpExpandAllBtn.textContent = "Show All Chapters";

      wpTabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");

      wpChapters.forEach((ch) => {
        ch.classList.toggle("active", ch.dataset.chapter === target);
      });
    });
  });

  if (wpExpandAllBtn && wpBody) {
    wpExpandAllBtn.addEventListener("click", () => {
      const isShowingAll = wpBody.classList.toggle("show-all");
      wpExpandAllBtn.textContent = isShowingAll ? "Single Chapter View" : "Show All Chapters";
    });
  }

  if (wpPrintBtn) {
    wpPrintBtn.addEventListener("click", () => {
      window.print();
    });
  }

  // 6. App Showcase Filter & Lightbox
  const filterBtns = document.querySelectorAll(".filter-btn");
  const shotCards = document.querySelectorAll(".shot-card");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      shotCards.forEach((card) => {
        const show = cat === "all" || card.dataset.category === cat;
        card.classList.toggle("hidden-card", !show);
      });
    });
  });

  shotCards.forEach((card) => {
    const imgWrap = card.querySelector(".shot-img-wrap");
    const img = card.querySelector("img");
    const title = card.querySelector("h4");
    if (imgWrap && img && lightbox && lightboxImg && lightboxCaption) {
      imgWrap.addEventListener("click", () => {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        lightboxCaption.textContent = title ? title.textContent : img.alt;
        lightbox.hidden = false;
      });
    }
  });

  function closeLightbox() {
    if (lightbox) lightbox.hidden = true;
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  // 7. FAQ Accordion
  const faqButtons = document.querySelectorAll(".faq-q");
  faqButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const answer = btn.nextElementSibling;
      const icon = btn.querySelector(".faq-icon");
      btn.setAttribute("aria-expanded", String(!expanded));
      if (answer) answer.hidden = expanded;
      if (icon) icon.innerHTML = expanded ? "+" : "&minus;";
    });
  });
})();
