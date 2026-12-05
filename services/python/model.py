import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.stats import poisson

MAX_GOALS = 10


class PoissonModel:
    """Modelo de goles: log(goles esperados) = base + ventaja local + ataque - defensa."""

    def __init__(self, half_life_days: float = 365.0, reg: float = 1.0):
        self.half_life_days = half_life_days
        self.reg = reg
        self.team_index: dict[int, int] = {}

    def fit(self, df: pd.DataFrame, ref_date: pd.Timestamp) -> "PoissonModel":
        teams = sorted(set(df["home_team_id"]) | set(df["away_team_id"]))
        self.team_index = {t: i for i, t in enumerate(teams)}
        n = len(teams)

        hi = df["home_team_id"].map(self.team_index).to_numpy()
        ai = df["away_team_id"].map(self.team_index).to_numpy()
        hg = df["home_goals"].to_numpy(dtype=float)
        ag = df["away_goals"].to_numpy(dtype=float)
        age_days = (ref_date - df["kickoff"]).dt.total_seconds().to_numpy() / 86400.0
        w = 0.5 ** (np.clip(age_days, 0, None) / self.half_life_days)
        reg = self.reg

        def loss(p):
            mu, h = p[0], p[1]
            a, d = p[2 : 2 + n], p[2 + n :]
            eta_h = mu + h + a[hi] - d[ai]
            eta_a = mu + a[ai] - d[hi]
            lam_h, lam_a = np.exp(eta_h), np.exp(eta_a)

            ll = w * (hg * eta_h - lam_h + ag * eta_a - lam_a)
            value = -ll.sum() + reg * (np.sum(a**2) + np.sum(d**2))

            r_h = w * (hg - lam_h)
            r_a = w * (ag - lam_a)
            g_a = 2 * reg * a
            g_d = 2 * reg * d
            np.add.at(g_a, hi, -r_h)
            np.add.at(g_a, ai, -r_a)
            np.add.at(g_d, ai, r_h)
            np.add.at(g_d, hi, r_a)
            grad = np.concatenate([[-(r_h.sum() + r_a.sum()), -r_h.sum()], g_a, g_d])
            return value, grad

        mean_goals = np.average(np.concatenate([hg, ag]), weights=np.concatenate([w, w]))
        x0 = np.zeros(2 + 2 * n)
        x0[0] = np.log(mean_goals)
        res = minimize(loss, x0, jac=True, method="L-BFGS-B")

        self.mu, self.h = res.x[0], res.x[1]
        self.a, self.d = res.x[2 : 2 + n], res.x[2 + n :]
        return self

    def expected_goals(self, home_id: int, away_id: int):
        i = self.team_index.get(home_id)
        j = self.team_index.get(away_id)
        if i is None or j is None:
            return None  # equipo que el modelo no conoce (por ejemplo, recién ascendido)
        lam_h = np.exp(self.mu + self.h + self.a[i] - self.d[j])
        lam_a = np.exp(self.mu + self.a[j] - self.d[i])
        return lam_h, lam_a

    def predict_proba(self, home_id: int, away_id: int):
        eg = self.expected_goals(home_id, away_id)
        if eg is None:
            return None
        g = np.arange(MAX_GOALS + 1)
        m = np.outer(poisson.pmf(g, eg[0]), poisson.pmf(g, eg[1]))
        m = m / m.sum()
        return np.array([np.tril(m, -1).sum(), np.trace(m), np.triu(m, 1).sum()])