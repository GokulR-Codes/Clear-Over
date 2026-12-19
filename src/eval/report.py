"""Render reports from frozen CSVs. Never select models or re-score final labels here."""
import json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from src.eval.splits import SECTORS, BINS
from src.models.forecast import Engine
from src.settings import CACHE, CONFIG, RESULTS, ROOT, iso

FIGURES = ROOT/"docs/figures"
BLUE, GREEN, RED = "#235580", "#00796c", "#bb4a30"
plt.rcParams.update({"font.size":10,"axes.spines.top":False,"axes.spines.right":False,
                     "axes.titleweight":"bold","axes.titlelocation":"left","text.color":"#142d3d"})


def save(fig,name):
    FIGURES.mkdir(parents=True,exist_ok=True)
    fig.savefig(FIGURES/(name+".png"),dpi=145,bbox_inches="tight",facecolor="white")
    plt.close(fig)


def figures(metrics, winner, wrapper):
    lags=CONFIG["lags"]
    order=[f"{b}/{lag}" for b in BINS for lag in lags]
    def cells(model, w=wrapper):
        m = metrics[(metrics.model==model)&(metrics.wrapper==w)]
        return m.set_index("slice").reindex(order)
    fig,axes=plt.subplots(2,2,figsize=(11,6),layout="constrained")
    fig.suptitle("Error reduction vs station baselines  ·  positive values favour "+winner,weight="bold")
    for row,baseline in enumerate(["B0","B1"]):
        for col,metric in enumerate(["rmse","crps"]):
            ax=axes[row,col]
            values=(cells(baseline)[metric]-cells(winner)[metric]).values.reshape(4,5)
            limit=np.nanmax(abs(values))
            ax.imshow(values,cmap="RdBu",aspect="auto",vmin=-limit,vmax=limit)
            for (i,j),v in np.ndenumerate(values):
                ax.text(j,i,f"{v:.1f}" if np.isfinite(v) else "—",ha="center",va="center",
                        color="white" if abs(v)>.55*limit else "#152a3c")
            ax.set(xticks=range(5),xticklabels=[str(x)+"h" for x in lags],yticks=range(4),
                   yticklabels=[b+" km" for b in BINS],title=f"{baseline}   /   {metric.upper()} gain (µg/m³)")
    fig.supxlabel("Forced lag on nearest monitor   ·   B2 unavailable without issue-time archives",fontsize=10)
    save(fig,"ablation_rmse_crps_heatmap")
    fig,axes=plt.subplots(3,1,figsize=(12,7),sharex=True,layout="constrained")
    for w,color,name in zip(["U0","U1","U2"],[BLUE,RED,GREEN],["Raw","Split conformal","GeoCP"]):
        df=cells(winner,w)
        for ax,field in zip(axes,["picp80","piw80"]):
            ax.plot(range(20),df[field],marker="o",ms=4,label=name,color=color)
    axes[0].axhline(.8,color="#444",ls="--")
    axes[0].legend(ncol=3,loc="lower left",fontsize=8)
    axes[2].bar(range(20),df.ess,color=GREEN)
    axes[2].axhline(CONFIG["ess_min"],color=RED,ls="--")
    for ax,title in zip(axes,["Coverage at 80%","Mean width (µg/m³)","Mean local ESS"]):
        ax.set_ylabel(title)
        for v in [4.5,9.5,14.5]:
            ax.axvline(v,color="#999",lw=.6)
    axes[2].set(xticks=range(20),xticklabels=order,xlabel="Distance (km) / lag (hours)")
    axes[2].tick_params(axis="x",labelrotation=45)
    fig.suptitle(winner+"  ·  held-out monitor uncertainty",weight="bold")
    save(fig,"coverage_vs_distance_lag")
    bins=pd.read_csv(RESULTS/"reliability.csv")
    bins=bins[(bins.model==winner)&(bins.slice=="all")]
    used=bins[bins["count"]>0]
    fig,(a,b)=plt.subplots(2,1,figsize=(7,6),height_ratios=[3,1],sharex=True,layout="constrained")
    a.plot([0,1],[0,1],"--",color="#789")
    a.scatter(used.predicted,used.observed,color=RED,s=48)
    a.set(ylim=(0,1),ylabel="Observed fraction A cleaner",title="Pair reliability  ·  simultaneous held-out readings")
    b.bar((bins.bin+.5)/10,bins["count"],width=.09,color=BLUE)
    for r in used.itertuples():
        b.text((r.bin+.5)/10,r.count,str(r.count),ha="center",va="bottom")
    b.set(xlim=(0,1),ylim=(0,bins["count"].max()*1.3),xlabel="Predicted P(A cleaner)",ylabel="Pairs")
    save(fig,"pairwise_reliability")
    sector=metrics[(metrics.model==winner)&(metrics.wrapper==wrapper)&metrics.slice.isin(SECTORS)]
    sector=sector.sort_values("picp80")
    fig,ax=plt.subplots(figsize=(7,3.5),layout="constrained")
    bars=ax.barh(sector.slice,sector.picp80,color=[RED,GREEN,GREEN,GREEN])
    ax.bar_label(bars,labels=[f" {r.picp80:.1%}   (n={r.n})" for r in sector.itertuples()],padding=3)
    ax.axvline(.8,color="#345",ls="--")
    ax.set(xlim=(0,1.12),title="Spatial holdout  ·  lowest coverage in "+sector.iloc[0].slice,
           xlabel="80% interval coverage by withheld local sector")
    save(fig,"worst_sector_audit")


def demo():
    if not (CACHE/"demo.json").exists():
        return
    d = json.loads((CACHE/"demo.json").read_bytes())
    engine = Engine()
    targets,obs,near = map(np.array,(d["targets"],d["obs"],d["support"]))
    t = targets[0,0]
    points,pairs = engine.estimate(obs,targets,near)
    pair=pairs["0/1"]
    fig,(a,b)=plt.subplots(2,1,figsize=(10,6),layout="constrained")
    fig.suptitle(f'{d["city"].replace("-"," ").title()}    /    {iso(t)}    /    {pair["decision"]}',weight="bold")
    a.set(title=f'Latent PM2.5  ·  80% intervals    |    P(A cleaner) {pair["p_a_cleaner"]:.1%}',
          xlabel="PM2.5 (µg/m³)",yticks=[1,0],
          yticklabels=[f"{k}    {r[0]:.1f} km  /  {r[1]:.0f} h" for k,r in zip("AB",near)],ylim=(-.6,1.6))
    for i,p in enumerate(points):
        lo,hi = p["intervals"]["80"]
        a.plot([lo,hi],[1-i]*2,lw=5,color=BLUE)
        a.scatter(p["p50"],1-i,s=100,color=GREEN,zorder=5)
        a.text(p["p50"],1-i+.2,str(p["p50"]),ha="center")
    curve=[]
    for j in range(24):
        targets[:,0]=t+j
        pts,_=engine.estimate(obs,targets,near+[0,j])
        curve.append([p["p_below"] for p in pts])
    for i,c in enumerate([BLUE,GREEN]):
        b.plot(range(24),np.array(curve)[:,i],color=c,label="AB"[i],marker="o",ms=3)
    b.axhline(.8,color=RED,ls="--")
    b.axvspan(max(0,12-near[:,1].max()),23,color="#777",alpha=.14,label="Beyond tested lag for at least one site")
    b.set(title=f"Estimated probability below {engine.threshold} µg/m³  ·  observations frozen at issue",
          xlabel="Hours ahead from held-out monitor pair",ylim=(0,1),xlim=(0,23))
    b.legend(loc="upper left",fontsize=8)
    save(fig,"captain_demo_card")


def telemetry():
    info = json.loads((CACHE/"final.json").read_bytes())
    artifact = ROOT/"artifacts/india.json"
    audit = json.loads((RESULTS/"data_audit.json").read_bytes())
    poll = json.loads((CACHE/"poll.json").read_bytes()) if (CACHE/"poll.json").exists() else {}
    for rule in ("missing","negative","spike","inversion"):
        audit["qc_quarters"].setdefault(rule,0)
    if poll:
        audit["live"] = {k: v for k,v in poll.items() if k != "sources"}
    (RESULTS/"data_audit.json").write_text(json.dumps(audit,indent=2)+"\n")
    size = ROOT/".cache/size.json"
    info.update(wrapper="U"+str(json.loads(artifact.read_bytes())["wrapper"]),
        stations=audit["stations"], cities=audit["cities"], hours=audit["valid_hours"],
        artifact_bytes=artifact.stat().st_size,
        bundle_bytes=json.loads(size.read_bytes())["unzipped_bytes"] if size.exists() else "NOT RUN",
        poll_at=poll.get("at","NOT RUN"),poll_calls=poll.get("calls",{}).get("openaq","NOT RUN"),
        poll_stations=poll.get("stations","NOT RUN"),poll_cities=poll.get("cities","NOT RUN"),
        local_city_ms=poll.get("median_city_ms","NOT RUN"),lambda_cold_ms="NOT RUN",lambda_warm_ms="NOT RUN")
    pd.DataFrame([info]).to_csv(RESULTS/"telemetry.csv",index=False)


def reports():
    run = pd.read_csv(RESULTS/"telemetry.csv").iloc[0]
    winner,wrapper=run.winner,run.wrapper
    stats=pd.read_csv(RESULTS/"metrics.csv")
    rows=stats[(stats.model==winner)&(stats.wrapper==wrapper)]
    worst=rows[rows.slice.isin(SECTORS)].sort_values("picp80").iloc[0]
    overall=rows[rows.slice=="all"].iloc[0]
    pairs=pd.read_csv(RESULTS/"pair_metrics.csv")
    pair=pairs[(pairs.model==winner)&(pairs.slice=="all")].iloc[0]
    lines=["# India ground comparison evidence","",
        f"Frozen model **{winner} / {wrapper}**. Final UTC interval {iso(run.start)} to {iso(run.end)} (exclusive).",
        f"Archive screening retained {run.hours:,} hours from {run.stations} stations across {run.cities} catalogue areas.",
        "", "## Decision quality", "",
        f"Across {pair.n} non-tied simultaneous pairs, Brier was **{pair.brier:.4f}**, ECE {pair.ece:.4f} and abstention {pair.abstention:.1%}.",
        f"Accuracy on {pair.decisions} decisions was "+(f"{pair.accuracy:.1%}." if pair.decisions else "undefined."),
        "A constant 50% prediction scores 0.25 on binary Brier loss. Ground selection has no demonstrated advantage here.",
        "Use the time curve cautiously. Threshold probabilities are approximations, and the full 24-hour forecast has no prospective validation.",
        "", "## Held-out monitors", "",
        f"80% coverage was **{overall.picp80:.1%}** across {overall.n} held-out cases. The worst block was **{worst.slice}** at {worst.picp80:.1%} ({worst.n} cases).",
        "", "| Model | Slice | n | RMSE | MAE | Bias | Median AE | CRPS | Log CRPS | 80% coverage | Width |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|"]
    for r in stats[(stats.wrapper==wrapper)&stats.slice.isin(["all","stale/distant"])].itertuples():
        lines.append(f"| {r.model} | {r.slice} | {r.n} | {r.rmse:.2f} | {r.mae:.2f} | {r.bias:.2f} | {r.medae:.2f} | {r.crps:.2f} | {r.crps_log:.3f} | {r.picp80:.1%} | {r.piw80:.1f} |")
    lines+=["","Units are µg/m³ except log CRPS and coverage. Hard cases require ≥5 km and ≥3 hours. Counts include masked repetitions.",
            "", "## Paired uncertainty", "", "95% day-block bootstrap intervals for frozen minus comparator loss on hard cases. Negative favours the frozen model.", ""]
    for r in pd.read_csv(RESULTS/"bootstrap.csv").query("slice == 'stale/distant'").itertuples():
        lines.append(f"- {r.against} {r.metric.upper()} [{r.lower:.3f}, {r.upper:.3f}]")
    lines+=["","The final intervals include zero against separable M2. The test does not establish an advantage for advection.",
            "B2 CAMS and GEOS-CF were NOT RUN without aligned, as-issued historical fields.",
            "", "## Systems", "",
            f"Offline fit {run.fit_seconds:.1f} s. Artifact {run.artifact_bytes:,} bytes. Unzipped Linux package {run.bundle_bytes} bytes with zero layers.",
            f"Local poll at {run.poll_at} used {run.poll_calls} OpenAQ requests and returned {run.poll_stations} stations and {run.poll_cities} comparison areas.",
            f"Median local inference time per city was {run.local_city_ms} ms. AWS cold and warm measurements were NOT RUN.",
            "", "See [CSV outputs](results/) for every slice, [plots](figures/) and [reproduction steps](INDIA.md)."]
    (ROOT/"docs/EVIDENCE.md").write_text("\n".join(lines)+"\n",encoding="utf8")
    (ROOT/"docs/MODEL_CARD.md").write_text((ROOT/"config/model_card.md").read_text(encoding="utf8")
        .replace("{{model}}",winner+" / "+wrapper).replace("{{sector}}",f"{worst.slice} ({worst.picp80:.1%})")
        .replace("{{abstention}}",f"{pair.abstention:.1%}"),encoding="utf8")
    figures(stats,winner,wrapper)
    demo()


if __name__=="__main__":
    if (CACHE/"final.json").exists():
        telemetry()
    reports()
