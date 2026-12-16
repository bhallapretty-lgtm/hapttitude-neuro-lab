"""
Combine participant CSV files and compute the information-valuation bias per trial.

  bias = bid (Rs) - normative value of information (Rs)
  > 0  overvaluation,  < 0  undervaluation

Run:  python3 compute_bias.py data/*.csv
Writes bias_by_trial.csv (one row per participant x trial), the input for the
Phase 1 neural network + clustering step.
"""
import csv, glob, json, os, sys

files = [f for a in sys.argv[1:] for f in glob.glob(a)]
if not files:
    sys.exit("Give the data files, e.g. python3 compute_bias.py data/*.csv")

rows = []
for path in files:
    with open(path, newline="", encoding="utf-8") as f:
        data = list(csv.DictReader(f))
    bids = {r["trial_id"]: r for r in data if r.get("phase") == "bid" and r.get("task_phase") == "main"}
    choices = {r["trial_id"]: r for r in data if r.get("phase") == "choice" and r.get("task_phase") == "main"}
    for tid, b in bids.items():
        c = choices.get(tid, {})
        bid = float(b["response"])
        nv = float(b["normative_value_rs"])
        vals = json.loads(b["values"])
        rows.append({
            "participant_id": b["participant_id"], "trial_id": tid,
            "bid_rs": bid, "normative_value_rs": nv, "bias_rs": round(bid - nv, 4),
            "ev": b["ev"], "sd": b["sd"], "n_pos": b["n_pos"], "n_percent": b["n_percent"],
            "urgency": b["urgency"], "price": b["price"],
            **{f"offer{i+1}": v for i, v in enumerate(vals)},
            "accepted": c.get("accepted"), "bought": c.get("bought"), "rt_bid_ms": b.get("rt"),
        })

out = "bias_by_trial.csv"
with open(out, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)
mean_bias = sum(r["bias_rs"] for r in rows) / len(rows)
print(f"{len(files)} participants, {len(rows)} trials -> {out}. Mean bias: Rs {mean_bias:.2f}")
