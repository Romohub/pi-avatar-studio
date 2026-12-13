/* Pi Avatar Studio — configuration
 * Edit these values before deploying to Pi Mainnet.
 * No secrets belong in this file. The Pi Server API Key must NEVER
 * be placed in frontend code; it lives only on your backend server.
 */
window.PI_CONFIG = {
  // Pi SDK version. Pi docs: Pi.init({ version: "2.0", sandbox: ... })
  sdkVersion: "2.0",

  // sandbox: true  -> use Pi Sandbox / Testnet while developing
  // sandbox: false -> Production Mainnet (Pi Next Hackathon target)
  // Flip to true locally if you test in the Pi Sandbox environment.
  sandbox: false,

  // Your backend base URL. Leave "" for same-origin deployment.
  // The backend must implement:
  //   POST /api/payments/approve   { paymentId }
  //   POST /api/payments/complete  { paymentId, txid }
  // See README.md "Backend (required for real payments)".
  backendBaseUrl: "",

  // Premium unlock pricing (cosmetic only). Amounts in Pi.
  prices: {
    singleStyle: 0.5, // unlock one premium style
    unlockAll: 1.0    // unlock all premium styles
  },

  appName: "Pi Avatar Studio"
};
