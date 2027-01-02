"""สร้างค่าอ้างอิงจาก SciPy / statsmodels / pingouin / factor_analyzer แล้วบันทึกเป็น reference.json
รันใหม่: pip install scipy statsmodels pingouin factor_analyzer pandas && python test/make_reference.py"""
import json, os, warnings
import numpy as np, pandas as pd, scipy.stats as st
import statsmodels.api as sm, statsmodels.formula.api as smf
from statsmodels.stats.oneway import anova_oneway
from statsmodels.stats.stattools import durbin_watson
from statsmodels.stats.outliers_influence import variance_inflation_factor as vif
import pingouin as pg
warnings.filterwarnings("ignore")
r = np.random.default_rng(7)
n = 90
d = pd.DataFrame({"g2": r.integers(0, 2, n), "g3": r.integers(0, 3, n), "g4": r.integers(0, 4, n)})
d["x1"] = r.normal(50, 10, n).round(2); d["x2"] = (0.5 * d.x1 + r.normal(0, 8, n)).round(2); d["x3"] = r.exponential(3, n).round(2)
d["x4"] = r.normal(0, 1, n).round(3)
d["y"] = (3 + 0.4 * d.x1 - 0.2 * d.x2 + 2 * d.g3 + 1.5 * d.g2 + r.normal(0, 4 + 1.5 * d.g3, n)).round(2)
d["bin"] = (r.random(n) < 1 / (1 + np.exp(-(0.08 * (d.x1 - 50) + 0.4 * d.x4)))).astype(int)
f1, f2 = r.normal(0, 1, n), r.normal(0, 1, n)
items = [f"q{i}" for i in range(1, 9)]
for i, q in enumerate(items):
    d[q] = np.clip(np.round(3.4 + 0.75 * (f1 if i < 4 else f2) + r.normal(0, 0.7, n)), 1, 5).astype(int)
for i in range(1, 5): d[f"t{i}"] = (10 + i * 0.5 + 2 * f1 + r.normal(0, 1 + 0.3 * i, n)).round(2)
R = {"data": {c: d[c].tolist() for c in d.columns}}
f = float; o = R["ref"] = {}
G = lambda v, g: [d[v][d[g] == k].values for k in sorted(d[g].unique())]
# distributions
o["dist"] = {"t": [[t, v, f(2 * st.t.sf(t, v))] for t in (0.3, 2, 5, 12) for v in (1, 4.7, 30, 400)],
 "chi2": [[x, v, f(st.chi2.sf(x, v))] for x in (0.1, 3, 20, 90) for v in (1, 5, 28)],
 "f": [[x, a, b, f(st.f.sf(x, a, b))] for x in (0.2, 1, 4, 15) for a in (1, 3, 10) for b in (5, 60.5, 500)],
 "norm": [[z, f(st.norm.sf(z))] for z in (-7, -2, 0, 1.3, 4.9, 5.1, 9)],
 "tukey": [[q, k, v, f(st.studentized_range.sf(q, k, v))] for q in (0.5, 2, 3.5, 6) for k in (2, 3, 6) for v in (3, 20, 200)]}
x = d.x3; 
o["desc"] = dict(mean=f(x.mean()), sd=f(x.std()), skew=f(x.skew()), kurt=f(x.kurt()), q1=f(np.percentile(x, 25, method="weibull")), q3=f(np.percentile(x, 75, method="weibull")), median=f(x.median()), ci=[f(v) for v in st.t.interval(.95, n - 1, x.mean(), x.sem())])
o["shapiro"] = [[v, k, *map(f, st.shapiro(d[v][:k]))] for v in ("x1", "x3", "q1") for k in (3, 5, 9, 11, 12, 40, 90)]
from statsmodels.stats.diagnostic import lilliefors
o["lillie"] = [[v, f(lilliefors(d[v], pvalmethod="approx")[0]), f(lilliefors(d[v], pvalmethod="approx")[1])] for v in ("x1", "x3", "q1", "y")]
a, b = G("y", "g2"); t = st.ttest_ind(a, b); w = st.ttest_ind(a, b, equal_var=False); lv = st.levene(a, b, center="mean")
o["tind"] = dict(t=f(t.statistic), p=f(t.pvalue), ci=[f(v) for v in t.confidence_interval()], wt=f(w.statistic), wp=f(w.pvalue), wdf=f(w.df), wci=[f(v) for v in w.confidence_interval()], F=f(lv.statistic), Fp=f(lv.pvalue), d=f(pg.compute_effsize(a, b, eftype="cohen")), g=f(pg.compute_effsize(a, b, eftype="hedges")))
t = st.ttest_rel(d.t1, d.t2); o["tpair"] = dict(t=f(t.statistic), p=f(t.pvalue), ci=[f(v) for v in t.confidence_interval()])
t = st.ttest_1samp(d.x1, 48); o["tone"] = dict(t=f(t.statistic), p=f(t.pvalue), ci=[f(v - 48) for v in t.confidence_interval()])
g = G("y", "g3"); fo = st.f_oneway(*g); we = anova_oneway(g, use_var="unequal", welch_correction=True); lv = st.levene(*g, center="mean")
o["anova"] = dict(F=f(fo.statistic), p=f(fo.pvalue), wF=f(we.statistic), wp=f(we.pvalue), wdf=f(we.df_denom), L=f(lv.statistic), Lp=f(lv.pvalue))
tk = st.tukey_hsd(*g); ci = tk.confidence_interval(); o["tukey"] = [[i, j, f(tk.statistic[i, j]), f(tk.pvalue[i, j]), f(ci.low[i, j]), f(ci.high[i, j])] for i in range(3) for j in range(3) if i != j]
gh = pg.pairwise_gameshowell(d, dv="y", between="g3"); pc = [c for c in gh.columns if c.startswith("p")][0]
o["games"] = [[int(q.A), int(q.B), f(q["diff"]), f(q.se), f(q[pc])] for _, q in gh.iterrows()]
import scikit_posthocs as sp
o["scheffe"] = sp.posthoc_scheffe(d, val_col="y", group_col="g3").loc[[0, 1, 2], [0, 1, 2]].values.tolist()  # เรียงตามรหัสกลุ่ม
m = smf.ols("y ~ C(g2, Sum)*C(g3, Sum)", d).fit(); T = sm.stats.anova_lm(m, typ=3)
o["glm2"] = [[f(T["sum_sq"].iloc[i]), f(T["df"].iloc[i]), f(T["F"].iloc[i]), f(T["PR(>F)"].iloc[i])] for i in range(4)]; o["glm2r2"] = f(m.rsquared)
m = smf.ols("y ~ x1 + C(g2, Sum)*C(g3, Sum)", d).fit(); T = sm.stats.anova_lm(m, typ=3).loc[["Intercept", "x1", "C(g2, Sum)", "C(g3, Sum)", "C(g2, Sum):C(g3, Sum)"]]
o["ancova"] = [[f(T["sum_sq"].iloc[i]), f(T["df"].iloc[i]), f(T["F"].iloc[i]), f(T["PR(>F)"].iloc[i])] for i in range(5)]
L = d[["t1", "t2", "t3", "t4"]].reset_index().melt("index"); q = pg.rm_anova(L, dv="value", within="variable", subject="index", correction=True, detailed=True, effsize="np2")
sp_ = pg.sphericity(d[["t1", "t2", "t3", "t4"]]); W4 = d[["t1", "t2", "t3", "t4"]]
o["rm"] = dict(F=f(q["F"].iloc[0]), gg=f(pg.epsilon(W4, correction="gg")), hf=f(pg.epsilon(W4, correction="hf")), W=f(sp_.W), chi2=f(sp_.chi2), p=f(sp_.pval), ssA=f(q["SS"].iloc[0]), ssE=f(q["SS"].iloc[1]))
o["corr"] = dict(pearson=[*map(f, st.pearsonr(d.x1, d.x2))], spearman=[*map(f, st.spearmanr(d.x1, d.q1))], kendall=[*map(f, st.kendalltau(d.q1, d.q2, method="asymptotic"))])
P = pg.partial_corr(d, "y", "x1", ["x2", "x4"]); pc = [c for c in P.columns if c.startswith("p")][0]; o["partial"] = [f(P["r"].iloc[0]), f(P[pc].iloc[0])]
X = sm.add_constant(d[["x1", "x2", "x3", "x4"]]); m = sm.OLS(d.y, X).fit(); c = m.conf_int()
o["ols"] = dict(b=m.params.tolist(), se=m.bse.tolist(), p=m.pvalues.tolist(), lo=c[0].tolist(), hi=c[1].tolist(), r2=f(m.rsquared), adj=f(m.rsquared_adj), F=f(m.fvalue), Fp=f(m.f_pvalue), dw=f(durbin_watson(m.resid)), vif=[f(vif(X.values, i)) for i in range(1, 5)])
m = sm.Logit(d.bin, sm.add_constant(d[["x1", "x4"]])).fit(disp=0, tol=1e-12); o["logit"] = dict(b=m.params.tolist(), se=m.bse.tolist(), p=m.pvalues.tolist(), ll=f(m.llf), ll0=f(m.llnull), lrp=f(m.llr_pvalue))
O = pd.crosstab(d.g3, d.g4).values; c = st.chi2_contingency(O, correction=False); l = st.chi2_contingency(O, correction=False, lambda_="log-likelihood")
o["chi"] = dict(O=O.tolist(), x=f(c.statistic), p=f(c.pvalue), lr=f(l.statistic), v=f(st.contingency.association(O, "cramer")))
O = pd.crosstab(d.g2, d.bin).values; c = st.chi2_contingency(O, correction=True); o["chi22"] = dict(O=O.tolist(), y=f(c.statistic), yp=f(c.pvalue), fisher=f(st.fisher_exact(O).pvalue))
fx = [[3, 1], [2, 9]]; o["fisher_small"] = [fx, f(st.fisher_exact(fx).pvalue)]
c = st.chisquare([30, 25, 35], [30, 30, 30]); o["gof"] = [f(c.statistic), f(c.pvalue)]
a, b = G("q1", "g2"); u = st.mannwhitneyu(a, b, method="asymptotic", use_continuity=False); o["mw"] = [f(min(u.statistic, len(a) * len(b) - u.statistic)), f(u.pvalue)]
u = st.mannwhitneyu([1.1, 2.3, 4.8, 9.1, 7.7], [3.1, 5.2, 8.4, 10.2, 11.5, 12.1], method="exact"); o["mwx"] = f(u.pvalue)
w = st.wilcoxon(d.q1, d.q2, zero_method="wilcox", correction=False, method="asymptotic"); o["wil"] = [f(w.statistic), f(w.pvalue)]
k = st.kruskal(*G("q1", "g3")); o["kw"] = [f(k.statistic), f(k.pvalue)]; o["dunn"] = sp.posthoc_dunn(d, val_col="q1", group_col="g3", p_adjust="bonferroni").loc[[0, 1, 2], [0, 1, 2]].values.tolist()
k = st.friedmanchisquare(d.q1, d.q2, d.q3, d.q4); o["fr"] = [f(k.statistic), f(k.pvalue)]
o["alpha"] = [f(pg.cronbach_alpha(d[items[:4]])[0]), *[f(pg.cronbach_alpha(d[[q for q in items[:4] if q != e]])[0]) for e in items[:4]]]
from factor_analyzer.factor_analyzer import calculate_kmo, calculate_bartlett_sphericity
from factor_analyzer.rotator import Rotator
km = calculate_kmo(d[items]); bt = calculate_bartlett_sphericity(d[items])
ev, V = np.linalg.eigh(d[items].corr()); ix = ev.argsort()[::-1]; ev, V = ev[ix], V[:, ix]; A = V[:, :2] * np.sqrt(ev[:2])
o["efa"] = dict(msa=km[0].tolist(), kmo=f(km[1]), chi2=f(bt[0]), p=f(bt[1]), eig=ev.tolist(), load=np.abs(A).tolist(), rot=np.abs(Rotator(method="varimax", tol=1e-12, max_iter=5000).fit_transform(A)).tolist())
C = d[items].corr().values; h = 1 - 1 / np.diag(np.linalg.inv(C))
for _ in range(5000):
    Z = C.copy(); np.fill_diagonal(Z, h); e, V = np.linalg.eigh(Z); e, V = e[::-1][:2], V[:, ::-1][:, :2]; h2 = ((V * np.sqrt(e)) ** 2).sum(1)
    if np.abs(h2 - h).max() < 1e-10: break
    h = h2
o["paf"] = h2.tolist()
json.dump(R, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference.json"), "w"))
print("ok", len(o))
