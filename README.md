# Hapttitude Neuro Lab

**Hapttitude** is a framework I developed that brings together happiness science and Indian philosophical traditions, especially *Chardi Kalan* (lasting optimism and resilience). It asks whether a deliberate, happiness-oriented attitude changes how people think, feel and choose.

This repository holds the open-source experiments behind that question. Participants complete decision tasks while we record behaviour (and, in the lab, EEG, eye movements and physiological signals). Machine learning and large language models help detect hidden biases, and controlled follow-up studies test whether Hapttitude practices reduce them.

**Research questions**
1. Do people high in Hapttitude show less mental strain on complex decisions?
2. Does a brief Hapttitude intervention reduce biased information-seeking?
3. Which neural and physiological signals mark a Hapttitude mindset?

*Investigator: Dr. Pretty Bhalla, Mittal School of Business, Lovely Professional University.*

---

## Experiment 1: Checkout Insight

An online experiment on how consumers value price information under complexity. It adapts the information-seeking task of Glickman & Sharot, *AI-assisted discovery of unknown cognitive biases* (PsyArXiv, 2026), to an online shopping setting.

![Choice screen](choice_screen.png)

## What participants do (about 25 min)

1. Read instructions and pass a 4-question comprehension check. If they get any answer wrong, they read the instructions again.
2. Do 3 practice rounds, then 100 main rounds. On each round:
   - They see six possible checkout offers. One of them secretly applies.
   - They bid ₹0–15 for **Price Insight** (Becker–DeGroot–Marschak rule). Price Insight removes 3 offers that won't apply.
   - They choose **Buy** or **Skip**.
3. One random round is paid as a real bonus.

The offers vary in **₹ vs % framing**, **offer labels**, **urgency cue** and **product price**. These are the marketing features the Phase 1 model can link to bias.

## Repository layout

| Path | What it is |
|---|---|
| `index.html` | Entry page (loads jsPsych 7 from a CDN) |
| `config.js` | **Settings**: DataPipe ID, bid range, bonus rate, test mode |
| `experiment.js` | The task |
| `stimuli.js` | The 100 trials + 3 practice trials (generated) |
| `stimuli.csv` | Same trials with normative values, for analysis |
| `generate_stimuli.py` | Creates new trials (`python3 generate_stimuli.py --seed 2027`) |
| `compute_bias.py` | Bias = bid − normative value, one row per participant × trial |

## Run it

**Test on your computer:** in this folder, run `python3 -m http.server`, then open http://localhost:8000. Add `?test=1` to the address for a short run.

**Put it online (GitHub Pages):** Settings → Pages → Source: *Deploy from a branch* → `main` / root → Save. The link will be `https://<username>.github.io/hapttitude-neuro-lab/`.

**Data saving (already set up):** each participant's data is saved by [DataPipe](https://pipe.jspsych.org) to Google Drive, in `My Drive/DataPipe/Hapttitude Checkout Insight Exp1`. The experiment ID is in `config.js`. To pause collection, switch off *Accept new data* on the DataPipe dashboard.

**Test run:** add `?test=1` to the link for a 2-round version. Its file name starts with `TEST_`, so you can delete it before analysis.

**Participant links:** add `?pid=STUDENT123` to the URL. A Prolific link passes `PROLIFIC_PID` automatically.

## Analyse

```bash
python3 compute_bias.py data/*.csv
```

This produces `bias_by_trial.csv`, the input for Phase 1 (neural network + clustering). The paper's model and clustering code is at https://github.com/affective-brain-lab/ai-bias-discovery.

## Before collecting real data

- Get IEC approval. Put the consent form before the instructions.
- Pilot with 10–15 people and check the comprehension-check pass rate and how long the study takes.
- Pre-register the Phase 3 hypotheses (e.g., on OSF).
- **Keep the repository private** if it will hold any data. GitHub Pages on a private repository needs a paid plan, so either keep the repository public with **no data in it** (data goes to Google Drive through DataPipe), or host the task on Pavlovia instead.
