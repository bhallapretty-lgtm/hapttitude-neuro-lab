// ---- Settings you may change ----
const IS_TEST = new URLSearchParams(window.location.search).has("test");

const CONFIG = {
  // DataPipe experiment ID (https://pipe.jspsych.org). Data is saved to Google Drive:
  // My Drive/DataPipe/Hapttitude Checkout Insight Exp1. Set to "" to download a CSV instead.
  DATAPIPE_ID: "4oQaHvQfeFHW",
  MAX_BID: 15,            // bid scale in Rs (0 to 15), same scale as normative_value_rs
  BID_STEP: 0.5,
  OFFER_PREVIEW_MS: 1500, // offers shown before the bid slider appears (as in the paper)
  FEEDBACK_MS: 1500,
  BONUS_RS_PER_POINT: 10, // real bonus: Rs per point won on the randomly chosen trial
  IEC_REF: "",            // e.g. "LPU IEC approval no. ___ dated ___" (shown on the consent page once approved)
  IEC_CONTACT: "",        // e.g. "Member Secretary, IEC, LPU, <email>"
  // Add ?test=1 to the link for a 2-round test run (file name starts with TEST_).
  N_TRIALS: IS_TEST ? 2 : null,
};
