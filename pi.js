/* Pi Avatar Studio — Pi Network integration
 *
 * Flow (per Pi Platform docs):
 *  1. Pi.init({ version: "2.0", sandbox })            — from pi-config.js
 *  2. Pi.authenticate(['username','payments'], onIncompletePaymentFound)
 *  3. Pi.createPayment(paymentData, callbacks)
 *       onReadyForServerApproval(paymentId)  -> POST /api/payments/approve
 *       onReadyForServerCompletion(paymentId, txid)
 *                                            -> POST /api/payments/complete
 *       onCancel(paymentId) / onError(error, payment)
 *
 * The backend endpoints are TODO placeholders in this repo: they must be
 * implemented on a server holding the Pi Server API Key (see README.md).
 * The frontend must never contain that key.
 *
 * Outside Pi Browser (no window.Pi), everything degrades gracefully:
 * free styles keep working in guest mode; premium shows a notice.
 */
(function () {
  "use strict";
  var cfg = window.PI_CONFIG || {};
  var state = {
    available: typeof window.Pi !== "undefined",
    user: null,          // { uid, username } after authenticate
    authError: null
  };

  function backend(path) {
    return (cfg.backendBaseUrl || "") + path;
  }

  function postJson(path, body) {
    return fetch(backend(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error("Backend " + path + " returned " + res.status);
      return res.json().catch(function () { return {}; });
    });
  }

  // Called by Pi if a previous payment was left incomplete.
  // TODO(backend): POST the payment to your server so it can complete it
  // with the Server API Key. Until the backend exists, log and surface it.
  function onIncompletePaymentFound(payment) {
    console.warn("[Pi] Incomplete payment found:", payment);
    if (payment && payment.identifier && payment.transaction && payment.transaction.txid) {
      return postJson("/api/payments/complete", {
        paymentId: payment.identifier,
        txid: payment.transaction.txid
      }).catch(function (e) {
        console.warn("[Pi] Could not complete incomplete payment (backend TODO?):", e);
      });
    }
  }

  function init() {
    if (!state.available) return false;
    try {
      window.Pi.init({
        version: cfg.sdkVersion || "2.0",
        sandbox: !!cfg.sandbox
      });
      return true;
    } catch (e) {
      console.warn("[Pi] init failed:", e);
      state.available = false;
      return false;
    }
  }

  function authenticate() {
    if (!state.available) {
      return Promise.reject(new Error("Open in Pi Browser to sign in with Pi."));
    }
    return window.Pi.authenticate(["username", "payments"], onIncompletePaymentFound)
      .then(function (auth) {
        state.user = auth && auth.user ? auth.user : null;
        return state.user;
      })
      .catch(function (e) {
        state.authError = e;
        throw e;
      });
  }

  /**
   * Buy a cosmetic unlock.
   * @param {Object} opts { amount, memo, metadata } metadata e.g.
   *        { product: "style:cosmic-cat" } or { product: "unlock-all" }
   * Resolves only after server completion succeeds.
   */
  function pay(opts) {
    if (!state.available) {
      return Promise.reject(new Error("Open in Pi Browser to pay with Pi."));
    }
    var ensureAuth = state.user ? Promise.resolve(state.user) : authenticate();
    return ensureAuth.then(function () {
      return new Promise(function (resolve, reject) {
        window.Pi.createPayment(
          { amount: opts.amount, memo: opts.memo, metadata: opts.metadata || {} },
          {
            onReadyForServerApproval: function (paymentId) {
              // TODO(backend): server approves via Pi Platform API:
              // POST https://api.minepi.com/v2/payments/{paymentId}/approve
              // with Authorization: Key <SERVER_API_KEY>
              postJson("/api/payments/approve", { paymentId: paymentId })
                .catch(function (e) {
                  console.error("[Pi] Server approval failed:", e);
                  reject(new Error("Server approval failed. Payment not completed."));
                });
            },
            onReadyForServerCompletion: function (paymentId, txid) {
              // TODO(backend): server completes via Pi Platform API:
              // POST https://api.minepi.com/v2/payments/{paymentId}/complete
              // body { txid }, Authorization: Key <SERVER_API_KEY>
              postJson("/api/payments/complete", { paymentId: paymentId, txid: txid })
                .then(function () { resolve({ paymentId: paymentId, txid: txid }); })
                .catch(function (e) {
                  console.error("[Pi] Server completion failed:", e);
                  reject(new Error("Server completion failed. Contact support with your payment ID."));
                });
            },
            onCancel: function (paymentId) {
              reject(new Error("Payment cancelled."));
              console.info("[Pi] Payment cancelled:", paymentId);
            },
            onError: function (error, payment) {
              console.error("[Pi] Payment error:", error, payment);
              reject(error instanceof Error ? error : new Error(String(error || "Payment error")));
            }
          }
        );
      });
    });
  }

  window.PiStudio = {
    init: init,
    authenticate: authenticate,
    pay: pay,
    isAvailable: function () { return state.available; },
    getUser: function () { return state.user; },
    config: cfg
  };
})();
