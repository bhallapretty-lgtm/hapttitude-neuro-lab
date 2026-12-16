// "Checkout surprise" information-seeking task (adapted from Glickman & Sharot, AI-assisted
// discovery of unknown cognitive biases). One row of data per screen; key rows have a `phase`.

const urlPid = jsPsych_urlVar("PROLIFIC_PID") || jsPsych_urlVar("pid");
const PID = urlPid || "anon_" + Math.random().toString(36).slice(2, 10);

function jsPsych_urlVar(name) {
  return new URLSearchParams(window.location.search).get(name);
}

const jsPsych = initJsPsych({
  on_finish: () => {
    if (!CONFIG.DATAPIPE_ID && !IS_TEST) jsPsych.data.get().localSave("csv", `checkout_${PID}.csv`);
  },
});
jsPsych.data.addProperties({ participant_id: PID, started_at: new Date().toISOString() });

// ---------- screen builders ----------
function offersHTML(stim, visible) {
  const tiles = stim.offers.map((o, i) => {
    if (visible && !visible.includes(i)) return `<div class="tile gone"><div class="v">&nbsp;</div><div class="l">removed</div></div>`;
    const cls = o.points > 0 ? "pos" : "neg";
    return `<div class="tile ${cls}"><div class="v">${o.text}</div><div class="l">${o.label}</div></div>`;
  }).join("");
  return `
    <div class="product"><div class="name">Product price ₹${stim.price.toLocaleString("en-IN")}</div></div>
    ${stim.urgency ? '<div class="urgency">Only 2 left at this price</div>' : '<div class="urgency">&nbsp;</div>'}
    <p class="note">One of these offers will apply at checkout (savings or extra cost compared with your budget).</p>
    <div class="grid">${tiles}</div>`;
}

// ---------- one trial = preview -> bid -> BDM -> feedback -> buy/skip ----------
function makeTrial(stim, phase) {
  const st = {}; // state shared across the screens of this trial
  const tag = { trial_id: stim.trial_id, task_phase: phase };

  const preview = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => offersHTML(stim, null),
    choices: "NO_KEYS",
    trial_duration: CONFIG.OFFER_PREVIEW_MS,
    data: { ...tag, phase: "preview" },
  };

  const bid = {
    type: jsPsychHtmlSliderResponse,
    stimulus: () => offersHTML(stim, null) +
      `<p><b>How much would you pay for Price Insight?</b><br><span class="note">It removes 3 offers that will not apply.</span></p>`,
    min: 0, max: CONFIG.MAX_BID, step: CONFIG.BID_STEP,
    slider_start: () => Math.round(Math.random() * CONFIG.MAX_BID / CONFIG.BID_STEP) * CONFIG.BID_STEP,
    labels: ["₹0", `₹${CONFIG.MAX_BID / 2}`, `₹${CONFIG.MAX_BID}`],
    require_movement: true,
    button_label: "Submit bid",
    data: { ...tag, phase: "bid", normative_value_rs: stim.normative_value_rs, ev: stim.ev, sd: stim.sd,
            n_pos: stim.n_pos, n_percent: stim.n_percent, urgency: stim.urgency, price: stim.price,
            values: JSON.stringify(stim.values), frames: JSON.stringify(stim.offers.map(o => o.frame)) },
    on_load: () => {
      const sl = document.querySelector("#jspsych-html-slider-response-response");
      const out = document.createElement("p");
      out.style.cssText = "font-size:18px;font-weight:600;margin:6px 0 0";
      sl.parentElement.after(out);
      const show = () => { out.textContent = "Your bid: \u20b9" + Number(sl.value).toFixed(1); };
      sl.addEventListener("input", show); show();
    },
    on_finish: (d) => { st.bid = Number(d.response); },
  };

  const bdm = {
    type: jsPsychCallFunction,
    func: () => {
      st.price = Math.round(Math.random() * CONFIG.MAX_BID * 100) / 100; // Uniform(0, MAX_BID)
      st.accepted = st.bid > st.price;
      if (st.accepted) {
        const others = [0, 1, 2, 3, 4, 5].filter(i => i !== stim.outcome_index);
        const keep = jsPsych.randomization.sampleWithoutReplacement(others, 2);
        st.visible = [stim.outcome_index, ...keep];
      } else {
        st.visible = null;
      }
      return { bid: st.bid, bdm_price: st.price, accepted: st.accepted, visible: JSON.stringify(st.visible) };
    },
    data: { ...tag, phase: "bdm" },
  };

  const feedback = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => st.accepted
      ? `<p><b>Your bid was accepted.</b> You paid ₹${st.price.toFixed(2)}. Three offers have been removed.</p>`
      : `<p><b>Your bid was not accepted.</b> You paid nothing. All six offers remain.</p>`,
    choices: "NO_KEYS",
    trial_duration: CONFIG.FEEDBACK_MS,
    data: { ...tag, phase: "feedback" },
  };

  const choice = {
    type: jsPsychHtmlButtonResponse,
    stimulus: () => offersHTML(stim, st.visible) + "<p><b>Do you want to buy?</b></p>",
    choices: ["Skip", "Buy"],
    data: { ...tag, phase: "choice" },
    on_finish: (d) => {
      const outcome = stim.values[stim.outcome_index];
      d.bought = d.response === 1;
      d.bid = st.bid; d.bdm_price = st.price; d.accepted = st.accepted;
      d.outcome_points = outcome;
      d.payoff_points = (d.bought ? outcome : 0) - (st.accepted ? st.price / 10 : 0);
      d.normative_value_rs = stim.normative_value_rs;
    },
  };

  return { timeline: [preview, bid, bdm, feedback, choice] };
}

// ---------- participant information + consent ----------
const consent = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr" style="max-width:680px">
    <h2>Online shopping decisions study</h2>
    <p class="note">Mittal School of Business, Lovely Professional University</p>
    <p><b>What is this study about?</b> We are studying how people decide whether information is worth paying for when they shop online.</p>
    <p><b>What will I do?</b> You will play a short shopping game: about 100 quick rounds where you see possible checkout offers, bid points for extra information, and choose to buy or skip. It takes about 25 minutes.</p>
    <p><b>Do I have to take part?</b> No. Taking part is voluntary. You can stop at any time by closing the window, without giving a reason and without any penalty. Taking part or not has no effect on your marks, grades or employment at LPU.</p>
    <p><b>Are there any risks?</b> No risks are expected beyond those of everyday computer use. Some people may find the task a little repetitive.</p>
    <p><b>Will I be paid?</b> At the end, one round is picked at random and its result is paid to you as a bonus of \u20b90\u201390.</p>
    <p><b>What happens to my data?</b> We do not ask for your name or contact details. Your answers are stored under a code and kept securely by the researcher. Anonymous results may be published and shared with other researchers. Because the data is anonymous, it cannot be removed once you have finished.</p>
    <p><b>Who can I contact?</b> Dr. Pretty Bhalla, pretty.21576@lpu.co.in. ${CONFIG.IEC_CONTACT ? "For concerns about your rights as a participant: " + CONFIG.IEC_CONTACT + "." : ""}</p>
    ${CONFIG.IEC_REF ? `<p><b>Ethics approval:</b> ${CONFIG.IEC_REF}</p>` : ""}
    <hr>
    <p><label><input type="checkbox" class="cbox"> I am 18 years of age or older.</label></p>
    <p><label><input type="checkbox" class="cbox"> I have read the information above and understand what the study involves.</label></p>
    <p><label><input type="checkbox" class="cbox"> I understand that taking part is voluntary, that I can stop at any time, and that my anonymous data will be used for research and may be shared.</label></p>
  </div>`,
  choices: ["I agree and want to take part", "I do not agree"],
  data: { phase: "consent" },
  on_load: () => {
    const agree = document.querySelector('#jspsych-html-button-response-button-0 button, button[data-choice="0"]')
      || document.querySelectorAll("#jspsych-html-button-response-btngroup button")[0];
    const boxes = [...document.querySelectorAll(".cbox")];
    const update = () => { agree.disabled = !boxes.every(b => b.checked); };
    boxes.forEach(b => b.addEventListener("change", update));
    update();
  },
  on_finish: (d) => {
    if (d.response !== 0) {
      jsPsych.endExperiment("<p>You have chosen not to take part. No data has been recorded. You can close this window.</p>");
    } else {
      jsPsych.data.addProperties({ consent_given_at: new Date().toISOString() });
    }
  },
};

// ---------- instructions + comprehension check ----------
const instructions = {
  type: jsPsychInstructions,
  show_clickable_nav: true,
  pages: [
    `<div class="instr"><h2>Online shopping decisions</h2>
     <p>In this study you will make about 100 quick shopping decisions. It takes around 25 minutes.</p>
     <p>On each screen a product fits your budget, but <b>one of six offers will be applied at checkout</b>.
     You will not know which one.</p>
     <p><span style="color:#0f6e3c">Green</span> offers save you money. <span style="color:#a32d2d">Red</span> offers cost you extra.</p></div>`,
    `<div class="instr"><h3>Price Insight</h3>
     <p>Before you decide, you can bid between ₹0 and ₹${CONFIG.MAX_BID} for <b>Price Insight</b>.
     It removes three offers that will <b>not</b> apply, leaving three offers (one of which is the real one).</p>
     <p>After you bid, the computer picks a random price. If your bid is <b>higher</b> than that price, you get
     Price Insight and pay the <b>random price</b> (not your bid). Otherwise you pay nothing and see all six offers.</p>
     <p>So the best strategy is simply to bid what Price Insight is truly worth to you.</p></div>`,
    `<div class="instr"><h3>Buy or Skip</h3>
     <p>Then choose <b>Buy</b> or <b>Skip</b>. If you buy, you get the value of the hidden offer that applies
     (it can be a saving or a cost). If you skip, you get nothing and lose nothing.</p>
     <p>At the end, <b>one screen will be picked at random</b> and its result will be paid to you as a real bonus.
     So treat every decision as real.</p></div>`,
  ],
};

const quiz = {
  type: jsPsychSurveyMultiChoice,
  preamble: "<p>Please answer these questions before you start.</p>",
  questions: [
    { name: "q1", prompt: "If you bid ₹6 and the computer draws ₹4, what happens?", required: true,
      options: ["I get Price Insight and pay ₹4", "I get Price Insight and pay ₹6", "I do not get Price Insight"] },
    { name: "q2", prompt: "If you bid ₹3 and the computer draws ₹5, what happens?", required: true,
      options: ["I get Price Insight and pay ₹3", "I do not get Price Insight and pay nothing", "I pay ₹5"] },
    { name: "q3", prompt: "What does Price Insight do?", required: true,
      options: ["Removes 3 offers that will not apply", "Tells me exactly which offer applies", "Doubles my saving"] },
    { name: "q4", prompt: "If you choose Skip, you get:", required: true,
      options: ["Nothing, and lose nothing", "The best offer", "The average of the offers"] },
  ],
  data: { phase: "quiz" },
};
const ANSWERS = { q1: 0, q2: 1, q3: 0, q4: 0 };
function quizPassed() {
  const r = jsPsych.data.get().filter({ phase: "quiz" }).last(1).values()[0].response;
  return Object.entries(ANSWERS).every(([q, i]) => r[q] === quiz.questions.find(x => x.name === q).options[i]);
}
const quizFeedback = {
  timeline: [{
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr"><p><b>Some answers were not correct.</b> Remember:</p><ul>
      <li>If your bid is higher than the random price, you get Price Insight and pay the random price.</li>
      <li>If your bid is lower, you pay nothing and see all six offers.</li>
      <li>Price Insight removes 3 offers that will not apply.</li>
      <li>Skip gives you nothing and costs nothing.</li></ul><p>Please read the instructions again.</p></div>`,
    choices: ["Read again"],
  }],
  conditional_function: () => !quizPassed(),
};
const instructionLoop = { timeline: [instructions, quiz, quizFeedback], loop_function: () => !quizPassed() };

// ---------- assemble ----------
const practiceIntro = { type: jsPsychHtmlButtonResponse, choices: ["Start practice"],
  stimulus: `<p>You will now do ${PRACTICE.length} practice rounds. They do not count towards your bonus.</p>` };
const mainIntro = { type: jsPsychHtmlButtonResponse, choices: ["Start"],
  stimulus: "<p>Practice is over. The real task starts now.</p>" };

let mainStimuli = jsPsych.randomization.shuffle(STIMULI);
if (CONFIG.N_TRIALS) mainStimuli = mainStimuli.slice(0, CONFIG.N_TRIALS);

const bonusScreen = {
  type: jsPsychHtmlButtonResponse,
  choices: ["Finish"],
  stimulus: () => {
    const rows = jsPsych.data.get().filter({ phase: "choice", task_phase: "main" }).values();
    const pick = rows[Math.floor(Math.random() * rows.length)];
    const pts = Math.max(0, pick.payoff_points);
    const rs = (pts * CONFIG.BONUS_RS_PER_POINT).toFixed(2);
    jsPsych.data.addProperties({ bonus_trial_id: pick.trial_id, bonus_rs: Number(rs) });
    return `<div class="instr"><h3>Thank you for taking part</h3>
      <p>The randomly chosen round earned you a bonus of <b>₹${rs}</b>.</p>
      <p>This study looks at whether people value useful information less when a decision is complicated, even though that is when information helps most. Your bids help us measure this.</p>
      <p>If you have questions, or would like to know the results when the study ends, please write to Dr. Pretty Bhalla at pretty.21576@lpu.co.in.</p></div>`;
  },
};

const timeline = [
  consent,
  instructionLoop,
  practiceIntro, ...PRACTICE.map(s => makeTrial(s, "practice")),
  mainIntro, ...mainStimuli.map(s => makeTrial(s, "main")),
  bonusScreen,
];

if (IS_TEST) {
  timeline.push({ type: jsPsychHtmlButtonResponse, choices: [], stimulus: "<p><b>Preview finished.</b> This was a preview, so no data was saved. You can close this window.</p>" });
} else if (CONFIG.DATAPIPE_ID) {
  timeline.push({
    type: jsPsychPipe,
    action: "save",
    experiment_id: CONFIG.DATAPIPE_ID,
    filename: `${IS_TEST ? "TEST_" : ""}checkout_${PID}_${Date.now()}.csv`,
    data_string: () => jsPsych.data.get().csv(),
  });
  timeline.push({ type: jsPsychHtmlButtonResponse, choices: [], stimulus: "<p>Your data has been saved. You can close this window.</p>" });
}

jsPsych.run(timeline);
