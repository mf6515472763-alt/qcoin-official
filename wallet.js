(function () {
  "use strict";
  var MOBILE_URL = "https://metamask.app.link/dapp/mf6515472763-alt.github.io/qcoin-official/";
  var TOKEN = {
    address: "0x3902139EC6f793E2c3Cba332f7099530E2F3F3c5",
    symbol: "QCOIN",
    decimals: 18,
    image: "https://mf6515472763-alt.github.io/qcoin-official/assets/qcoin-logo.png"
  };
  var announced = null;
  window.addEventListener("eip6963:announceProvider", function (event) {
    var d = event.detail;
    if (d && d.info && d.info.rdns === "io.metamask" && d.provider) {
      announced = d.provider;
      refresh();
    }
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));

  function getProvider() {
    if (announced) return announced;
    var eth = window.ethereum;
    if (!eth) return null;
    if (Array.isArray(eth.providers)) {
      for (var i = 0; i < eth.providers.length; i++) {
        var p = eth.providers[i];
        if (p && p.isMetaMask && !p.isBraveWallet && !p.isCoinbaseWallet) return p;
      }
    }
    return eth.isMetaMask && !eth.isBraveWallet && !eth.isCoinbaseWallet ? eth : null;
  }
  function isMobile() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function hasCode(err, code) {
    if (!err) return false;
    return err.code === code || err.code === String(code) ||
      (err.data && err.data.originalError && err.data.originalError.code === code) ||
      (err.error && err.error.code === code);
  }
  function refresh() {
    var mobileFallback = isMobile() && !getProvider();
    document.querySelectorAll("[data-qcoin-wallet]").forEach(function (box) {
      box.querySelector("[data-qcoin-add]").hidden = mobileFallback;
      box.querySelector("[data-qcoin-mobile]").hidden = !mobileFallback;
    });
  }

  document.querySelectorAll("[data-qcoin-wallet]").forEach(function (box) {
    var button = box.querySelector("[data-qcoin-add]");
    var mobile = box.querySelector("[data-qcoin-mobile]");
    var status = box.querySelector("[data-qcoin-status]");
    mobile.href = MOBILE_URL;

    button.addEventListener("click", async function () {
      window.dispatchEvent(new Event("eip6963:requestProvider"));
      var provider = getProvider();
      if (!provider) {
        if (isMobile()) {
          refresh();
          window.location.href = MOBILE_URL;
          return;
        }
        status.textContent = "MetaMask was not detected. Install or enable MetaMask, or add the token manually in your wallet: use BNB Smart Chain (BEP-20), contract " + TOKEN.address + ", symbol QCOIN, 18 decimals.";
        return;
      }
      if (button.disabled) return;
      button.disabled = true;
      status.textContent = "Check MetaMask to continue.";
      try {
        var chain = await provider.request({ method: "eth_chainId" });
        if (typeof chain !== "string" || parseInt(chain, 16) !== 56) {
          try {
            await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x38" }] });
          } catch (switchError) {
            if (hasCode(switchError, 4902)) {
              await provider.request({
                method: "wallet_addEthereumChain",
                params: [{
                  chainId: "0x38",
                  chainName: "BNB Smart Chain",
                  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
                  rpcUrls: ["https://bsc-dataseed.bnbchain.org"],
                  blockExplorerUrls: ["https://bscscan.com"]
                }]
              });
            } else {
              throw switchError;
            }
          }
          var after = await provider.request({ method: "eth_chainId" });
          if (typeof after !== "string" || parseInt(after, 16) !== 56) {
            status.textContent = "Switch MetaMask to BNB Smart Chain, then try again.";
            return;
          }
        }
        var added = await provider.request({
          method: "wallet_watchAsset",
          params: { type: "ERC20", options: TOKEN }
        });
        status.textContent = added
          ? "QCOIN was added to MetaMask."
          : "QCOIN was not added. You can try again whenever you like.";
      } catch (error) {
        if (hasCode(error, 4001)) {
          status.textContent = "Request cancelled. QCOIN was not added.";
        } else if (hasCode(error, -32002)) {
          status.textContent = "A MetaMask request is already open. Check MetaMask and try again.";
        } else {
          status.textContent = "Could not add QCOIN automatically. Add it manually in MetaMask on BNB Smart Chain (BEP-20): " + TOKEN.address + ", symbol QCOIN, 18 decimals.";
        }
      } finally {
        button.disabled = false;
      }
    });
  });
  refresh();
  window.addEventListener("ethereum#initialized", refresh, { once: true });
  window.addEventListener("pageshow", refresh);
})();
