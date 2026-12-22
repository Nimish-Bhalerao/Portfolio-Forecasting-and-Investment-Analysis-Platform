import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  WandSparkles,
  PiggyBank,
  ShieldCheck,
  Target,
  Rocket,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import StatCard from '../components/StatCard';
import portfolioService from '../services/portfolioService';
import analyticsService from '../services/analyticsService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatPercent, CHART_TOOLTIP_STYLE } from '../utils/formatters';

const HORIZON_PRESETS = [1, 3, 5, 10, 15];

const projectSeries = (principal, monthlyContribution, annualRatePct, years) => {
  const monthlyRate = annualRatePct / 100 / 12;
  const rows = [];
  let balance = principal;
  let totalContributed = principal;

  rows.push({ year: 0, balance: Math.round(balance), contributed: Math.round(totalContributed) });

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + monthlyContribution;
      totalContributed += monthlyContribution;
    }
    rows.push({
      year: y,
      balance: Math.round(balance),
      contributed: Math.round(totalContributed),
    });
  }
  return rows;
};

const Forecasting = () => {
  const [searchParams] = useSearchParams();
  const initialPortfolioId = searchParams.get('portfolioId') || '';
  const initialCagrParam = searchParams.get('cagr');

  const [portfolios, setPortfolios] = useState([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(initialPortfolioId);
  const [loadingCapital, setLoadingCapital] = useState(false);
  const [loadingCagr, setLoadingCagr] = useState(false);

  // Simulation parameters
  const [initialCapital, setInitialCapital] = useState(10000);
  const [monthlyContribution, setMonthlyContribution] = useState(250);
  const [years, setYears] = useState(5);
  const [conservativeRate, setConservativeRate] = useState(8);
  const [expectedRate, setExpectedRate] = useState(
    initialCagrParam && !Number.isNaN(Number(initialCagrParam))
      ? Math.max(1, Math.min(40, Number(Number(initialCagrParam).toFixed(1))))
      : 14
  );
  const [optimisticRate, setOptimisticRate] = useState(20);

  const toast = useToast();

  useEffect(() => {
    const loadPortfolios = async () => {
      try {
        const data = await portfolioService.getAllPortfolios();
        setPortfolios(data || []);
        if (!initialPortfolioId && data && data.length > 0) {
          setSelectedPortfolioId(String(data[0].id));
        }
      } catch {
        // Allow offline/manual simulation even if backend is not running
      }
    };
    loadPortfolios();
  }, [initialPortfolioId]);

  const loadPortfolioCapital = useCallback(
    async (portfolioId, showFeedback = false) => {
      if (!portfolioId) return;
      try {
        setLoadingCapital(true);
        const analytics = await analyticsService.getPortfolioAnalytics(portfolioId);
        if (analytics?.currentValue) {
          setInitialCapital(Math.round(Number(analytics.currentValue)));
          if (showFeedback) {
            toast.success(`Synced live portfolio value (${formatCurrency(analytics.currentValue)})`);
          }
        }
      } catch (err) {
        if (showFeedback) {
          toast.error(getErrorMessage(err, 'Could not fetch live portfolio valuation.'));
        }
      } finally {
        setLoadingCapital(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (selectedPortfolioId) {
      loadPortfolioCapital(selectedPortfolioId, false);
    }
  }, [selectedPortfolioId, loadPortfolioCapital]);

  const handleSeedHistoricalCagr = async () => {
    if (!selectedPortfolioId) return;
    const selected = portfolios.find((p) => String(p.id) === String(selectedPortfolioId));
    const dates = (selected?.holdings || []).map((h) => h.purchaseDate).filter(Boolean).sort();
    const earliestFrom = dates.length > 0 ? dates[dates.length - 1] : '2025-01-01';
    const todayIso = new Date().toISOString().split('T')[0];

    if (earliestFrom >= todayIso) {
      toast.info('Need at least 1 day since latest holding purchase date to compute historical CAGR.');
      return;
    }

    try {
      setLoadingCagr(true);
      const hist = await analyticsService.getHistoricalReturns(selectedPortfolioId, earliestFrom, todayIso);
      const cagr = Number(hist.annualizedReturnPercentage);
      if (!Number.isNaN(cagr)) {
        const clamped = Math.max(1, Math.min(45, Number(cagr.toFixed(1))));
        setExpectedRate(clamped);
        setConservativeRate(Math.max(1, Number((clamped * 0.65).toFixed(1))));
        setOptimisticRate(Math.min(50, Number((clamped * 1.35).toFixed(1))));
        toast.success(`Loaded historical CAGR (${cagr.toFixed(2)}%) into projection model`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not compute historical CAGR for this portfolio.'));
    } finally {
      setLoadingCagr(false);
    }
  };

  const chartData = useMemo(() => {
    const cons = projectSeries(Number(initialCapital), Number(monthlyContribution), Number(conservativeRate), years);
    const exp = projectSeries(Number(initialCapital), Number(monthlyContribution), Number(expectedRate), years);
    const opt = projectSeries(Number(initialCapital), Number(monthlyContribution), Number(optimisticRate), years);

    return exp.map((point, idx) => ({
      label: point.year === 0 ? 'Now' : `Year ${point.year}`,
      year: point.year,
      Invested: point.contributed,
      Conservative: cons[idx].balance,
      Expected: point.balance,
      Optimistic: opt[idx].balance,
    }));
  }, [initialCapital, monthlyContribution, conservativeRate, expectedRate, optimisticRate, years]);

  const finalPoint = chartData[chartData.length - 1];

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">Future Portfolio Forecasting</h2>
          <p className="page-subtitle">
            Multi-scenario compound wealth projections seeded from your live portfolio & CAGR
          </p>
        </div>

        {portfolios.length > 0 && (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="form-select"
              value={selectedPortfolioId}
              onChange={(e) => setSelectedPortfolioId(e.target.value)}
              style={{ minWidth: '210px' }}
            >
              {portfolios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.portfolioName} (#{p.id})
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => loadPortfolioCapital(selectedPortfolioId, true)}
              disabled={loadingCapital}
            >
              <RefreshCw size={14} className={loadingCapital ? 'spin' : ''} />
              Sync Live Value
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSeedHistoricalCagr}
              disabled={loadingCagr}
            >
              <WandSparkles size={14} className={loadingCagr ? 'spin' : ''} />
              {loadingCagr ? 'Fetching CAGR...' : 'Use Historical CAGR'}
            </button>
          </div>
        )}
      </div>

      {/* Interactive Parameters Panel */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.25rem',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Starting Capital ($)</label>
            <input
              type="number"
              className="form-input tabular-nums"
              min="0"
              step="100"
              value={initialCapital}
              onChange={(e) => setInitialCapital(Math.max(0, Number(e.target.value)))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Monthly Addition / SIP ($)</label>
            <input
              type="number"
              className="form-input tabular-nums"
              min="0"
              step="50"
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value)))}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label">Horizon</label>
              <strong className="tabular-nums" style={{ fontSize: '0.85rem', color: 'var(--primary)' }}>
                {years} {years === 1 ? 'Year' : 'Years'}
              </strong>
            </div>
            <input
              type="range"
              className="range-slider"
              min="1"
              max="25"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
            />
            <div className="chip-row" style={{ marginTop: '0.35rem' }}>
              {HORIZON_PRESETS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className={`chip ${years === yr ? 'active' : ''}`}
                  style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                  onClick={() => setYears(yr)}
                >
                  {yr}Y
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Conserv. %</label>
              <input
                type="number"
                className="form-input tabular-nums"
                min="0"
                max="50"
                step="0.5"
                value={conservativeRate}
                onChange={(e) => setConservativeRate(Number(e.target.value))}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Expected %</label>
              <input
                type="number"
                className="form-input tabular-nums"
                min="0"
                max="60"
                step="0.5"
                value={expectedRate}
                onChange={(e) => setExpectedRate(Number(e.target.value))}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Optimist. %</label>
              <input
                type="number"
                className="form-input tabular-nums"
                min="0"
                max="80"
                step="0.5"
                value={optimisticRate}
                onChange={(e) => setOptimisticRate(Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Scenario KPI Cards */}
      <div className="stats-grid">
        <StatCard
          title="Total Principal Invested"
          value={formatCurrency(finalPoint.Invested, 0)}
          subtext={`Start + ${years * 12} monthly contributions`}
          icon={PiggyBank}
          color="#64748b"
        />

        <StatCard
          title={`Conservative (${conservativeRate}%)`}
          value={formatCurrency(finalPoint.Conservative, 0)}
          subtext={`Gain: ${formatCurrency(finalPoint.Conservative - finalPoint.Invested, 0)}`}
          icon={ShieldCheck}
          color="var(--info)"
          badge={{
            text: formatPercent(((finalPoint.Conservative - finalPoint.Invested) / Math.max(1, finalPoint.Invested)) * 100, true),
            type: 'info',
          }}
        />

        <StatCard
          title={`Expected (${expectedRate}%)`}
          value={formatCurrency(finalPoint.Expected, 0)}
          subtext={`Gain: ${formatCurrency(finalPoint.Expected - finalPoint.Invested, 0)}`}
          icon={Target}
          color="var(--primary)"
          badge={{
            text: formatPercent(((finalPoint.Expected - finalPoint.Invested) / Math.max(1, finalPoint.Invested)) * 100, true),
            type: 'success',
          }}
        />

        <StatCard
          title={`Optimistic (${optimisticRate}%)`}
          value={formatCurrency(finalPoint.Optimistic, 0)}
          subtext={`Gain: ${formatCurrency(finalPoint.Optimistic - finalPoint.Invested, 0)}`}
          icon={Rocket}
          color="var(--success-bright)"
          badge={{
            text: formatPercent(((finalPoint.Optimistic - finalPoint.Invested) / Math.max(1, finalPoint.Invested)) * 100, true),
            type: 'success',
          }}
        />
      </div>

      {/* Growth Curve Chart */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <TrendingUp size={18} color="var(--primary)" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            {years}-Year Compounding Trajectory
          </h3>
        </div>

        <div style={{ width: '100%', height: 340 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <defs>
                <linearGradient id="optGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(val) => formatCurrency(val, 0)} />
              <Legend />
              <Area
                type="monotone"
                dataKey="Optimistic"
                stroke="#16a34a"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#optGrad)"
              />
              <Area
                type="monotone"
                dataKey="Expected"
                stroke="#2563eb"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#expGrad)"
              />
              <Area
                type="monotone"
                dataKey="Conservative"
                stroke="#0284c7"
                strokeWidth={2}
                fill="none"
              />
              <Area
                type="monotone"
                dataKey="Invested"
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth={1.75}
                fill="none"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Year-by-Year Schedule Table */}
      <div className="card">
        <h4 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem' }}>
          Year-by-Year Wealth Schedule
        </h4>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Horizon</th>
                <th>Total Invested</th>
                <th>Conservative ({conservativeRate}%)</th>
                <th>Expected ({expectedRate}%)</th>
                <th>Optimistic ({optimisticRate}%)</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((row) => (
                <tr key={row.year}>
                  <td style={{ fontWeight: 600 }}>{row.label}</td>
                  <td className="tabular-nums">{formatCurrency(row.Invested, 0)}</td>
                  <td className="tabular-nums">{formatCurrency(row.Conservative, 0)}</td>
                  <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    {formatCurrency(row.Expected, 0)}
                  </td>
                  <td className="tabular-nums" style={{ fontWeight: 600, color: 'var(--success)' }}>
                    {formatCurrency(row.Optimistic, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Forecasting;
