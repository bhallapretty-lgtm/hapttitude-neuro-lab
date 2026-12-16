// ---- Settings you may change ----
const CONFIG = {
  // DataPipe experiment ID (from https://pipe.jspsych.org). Leave "" to download data as CSV
  // at the end instead (useful for testing).
  DATAPIPE_ID: "",
  MAX_BID: 15,            // bid scale in Rs (0 to 15), same scale as normative_value_rs
  BID_STEP: 0.5,
  OFFER_PREVIEW_MS: 1500, // offers shown before the bid slider appears (as in the paper)
  FEEDBACK_MS: 1500,
  BONUS_RS_PER_POINT: 10, // real bonus: Rs per point won on the randomly chosen trial
  N_TRIALS: null,         // null = all trials in stimuli.js; set e.g. 10 for a quick test
};
