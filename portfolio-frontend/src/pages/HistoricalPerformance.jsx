import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  TrendingUp,
  BadgeDollarSign,
  History,
  Calculator,
  BarChart3,
  CalendarRange,
  Info,
  Rocket,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import StatCard from '../components/StatCard';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import portfolioService from '../services/portfolioService';
import analyticsService from '../services/analyticsService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatSignedCurrency,
  formatPercent,
  CHART_TOOLTIP_STYLE,
} from '../utils/formatters';

const toIsoDate = (dateObj) => dateObj.toISOString().split('T')[0];

const HistoricalPerformance = () => {
  const [searchParams] = useSearchParams();
  const initialPortfolioId = searchParams.get('portfolioId') || '';

  const [portfolios, setPortfolios] = useState([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(initialPortfolioId);
  const [fromDate, setFromDate] = useState('2025-02-10');
  const [toDate, setToDate] = useState(() => toIsoDate(new Date()));

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingPortfolios, setLoadingPortfolios] = useState(true);
  const [error, setError] = useState(null);

  const toast = useToast();

  useEffect(() => {
    const loadPortfolios = async () => {
      try {
        setLoadingPortfolios(true);
        const data = await portfolioService.getAllPortfolios();
        setPortfolios(data || []);
        if (data && data.length > 0) {
          setSelectedPortfolioId((prev) =>
            prev && data.some((p) => String(p.id) === String(prev)) ? prev : String(data[0].id)
          );
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load portfolios.'));
      } finally {
        setLoadingPortfolios(false);
      }
    };
    loadPortfolios();
  }, []);

  const selectedPortfolio = useMemo(
    () => portfolios.find((p) => String(p.id) === String(selectedPortfolioId)) || null,
    [portfolios, selectedPortfolioId]
  );

  // Latest purchase date across all holdings in the selected portfolio
  const earliestValidFrom = useMemo(() => {
    const holdings = selectedPortfolio?.holdings || [];
    const dates = holdings.map((h) => h.purchaseDate).filter(Boolean).sort();
    return dates.length > 0 ? dates[dates.length - 1] : null;
  }, [selectedPortfolio]);

  const hasHoldings = (selectedPortfolio?.holdings || []).length > 0;

  // Automatically keep fromDate valid when portfolio changes
  useEffect(() => {
    if (!earliestValidFrom) return;
    setResult(null);
    setError(null);
    setFromDate((prev) => (!prev || prev < earliestValidFrom ? earliestValidFrom : prev));
  }, [selectedPortfolioId, earliestValidFrom]);

  const applyPreset = (monthsBack) => {
    const end = new Date();
    const start = new Date();
    if (monthsBack === 'YTD') {
      start.setMonth(0, 1);
    } else if (monthsBack === 'MAX' && earliestValidFrom) {
      setFromDate(earliestValidFrom);
      setToDate(toIsoDate(end));
      return;
    } else {
      start.setMonth(start.getMonth() - monthsBack);
    }

    let startIso = toIsoDate(start);
    if (earliestValidFrom && startIso < earliestValidFrom) {
      startIso = earliestValidFrom;
      toast.info(`Clamped start date to earliest valid purchase date (${earliestValidFrom})`);
    }
    setFromDate(startIso);
    setToDate(toIsoDate(end));
  };

  const runCalculation = useCallback(
    async (portfolioId, start, end) => {
      if (!portfolioId || !start || !end) return;
      if (start >= end) {
        setError("'From Date' must be strictly earlier than 'To Date'.");
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await analyticsService.getHistoricalReturns(portfolioId, start, end);
        setResult(data);
      } catch (err) {
        const msg = getErrorMessage(err, 'Failed to calculate historical returns.');
        setError(msg);
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleCalculate = (e) => {
    e.preventDefault();
    runCalculation(selectedPortfolioId, fromDate, toDate);
  };

  const netGain = result ? Number(result.finalValue) - Number(result.initialValue) : 0;
  const isGainPositive = netGain >= 0;

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">Historical Returns & CAGR</h2>
          <p className="page-subtitle">
            Backtest compound annual growth rate using FMP end-of-day historical market prices
          </p>
        </div>
      </div>

      {/* Control Card */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <form
          onSubmit={handleCalculate}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            alignItems: 'flex-end',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Select Portfolio</label>
            <select
              className="form-select"
              value={selectedPortfolioId}
              onChange={(e) => setSelectedPortfolioId(e.target.value)}
              disabled={loadingPortfolios || portfolios.length === 0}
              required
            >
              {portfolios.length === 0 && <option value="">No portfolios available</option>}
              {portfolios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.portfolioName} (#{p.id})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">From Date (Start)</label>
            <input
              type="date"
              className="form-input"
              value={fromDate}
              min={earliestValidFrom || undefined}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">To Date (End)</label>
            <input
              type="date"
              className="form-input"
              value={toDate}
              min={fromDate || earliestValidFrom || undefined}
              onChange={(e) => setToDate(e.target.value)}
              required
            />
          </div>

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', height: '40px' }}
              disabled={loading || !hasHoldings}
            >
              <TrendingUp size={16} />
              {loading ? 'Calculating...' : 'Calculate CAGR'}
            </button>
          </div>
        </form>

        {/* Presets & Earliest Date Hint */}
        <div
          style={{
            marginTop: '1rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div className="chip-row">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Quick Range:
            </span>
            <button type="button" className="chip" onClick={() => applyPreset(1)}>
              1M
            </button>
            <button type="button" className="chip" onClick={() => applyPreset(3)}>
              3M
            </button>
            <button type="button" className="chip" onClick={() => applyPreset(6)}>
              6M
            </button>
            <button type="button" className="chip" onClick={() => applyPreset('YTD')}>
              YTD
            </button>
            {earliestValidFrom && (
              <button type="button" className="chip" onClick={() => applyPreset('MAX')}>
                Max Valid ({earliestValidFrom})
              </button>
            )}
          </div>

          {selectedPortfolio && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <Info size={14} color="var(--primary)" />
              {!hasHoldings ? (
                <span>This portfolio has no holdings yet.</span>
              ) : earliestValidFrom ? (
                <span>
                  Earliest valid start date: <strong>{earliestValidFrom}</strong> (latest purchase date in portfolio)
                </span>
              ) : (
                <span>All purchase dates unrestricted</span>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <ErrorMessage
          message={error}
          hint={
            earliestValidFrom
              ? `Ensure 'From Date' is on or after ${earliestValidFrom} and earlier than 'To Date'.`
              : undefined
          }
        />
      )}

      {loading && <Loading message="Querying FMP historical daily candles and compounding returns..." />}

      {!loading && result && (
        <div className="page-enter">
          <div className="stats-grid">
            <StatCard
              title="Initial Value"
              value={formatCurrency(result.initialValue)}
              subtext={`Market close on ${result.fromDate}`}
              icon={CalendarRange}
              color="var(--primary)"
            />

            <StatCard
              title="Final Value"
              value={formatCurrency(result.finalValue)}
              subtext={`Market close on ${result.toDate}`}
              icon={BadgeDollarSign}
              color="var(--info)"
              badge={{
                text: `${formatSignedCurrency(netGain)} net`,
                type: isGainPositive ? 'success' : 'danger',
              }}
            />

            <StatCard
              title="Total Return"
              value={formatPercent(result.totalReturnPercentage, true)}
              subtext={`Absolute gain over ${result.durationDays} days`}
              icon={TrendingUp}
              color={Number(result.totalReturnPercentage) >= 0 ? 'var(--success-bright)' : 'var(--danger)'}
              badge={{
                text: formatPercent(result.totalReturnPercentage, true),
                type: Number(result.totalReturnPercentage) >= 0 ? 'success' : 'danger',
              }}
            />

            <StatCard
              title="Annualized Return (CAGR)"
              value={`${formatPercent(result.annualizedReturnPercentage, true)} / yr`}
              subtext="365.25-day Julian annualization"
              icon={History}
              color="var(--indigo)"
              badge={{
                text: 'CAGR',
                type: Number(result.annualizedReturnPercentage) >= 0 ? 'info' : 'danger',
              }}
            />
          </div>

          {/* Visual Growth Comparison Chart */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart3 size={18} color="var(--primary)" />
                <h4 style={{ fontSize: '1.08rem', fontWeight: 600 }}>Portfolio Valuation Comparison</h4>
              </div>

              <Link
                to={`/forecasting?portfolioId=${result.portfolioId}&cagr=${result.annualizedReturnPercentage}`}
                className="btn btn-primary btn-sm"
              >
                <Rocket size={14} />
                Project Future Wealth with {Number(result.annualizedReturnPercentage).toFixed(1)}% CAGR
                <ArrowRight size={14} />
              </Link>
            </div>

            <div style={{ width: '100%', height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { stage: `Start (${result.fromDate})`, value: Number(result.initialValue) },
                    { stage: `End (${result.toDate})`, value: Number(result.finalValue) },
                  ]}
                  margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                  <XAxis dataKey="stage" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={(val) => `$${val}`} />
                  <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(value) => [formatCurrency(value), 'Portfolio Value']} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={76}>
                    <Cell fill="#64748b" />
                    <Cell fill={isGainPositive ? '#2563eb' : '#dc2626'} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Analysis Note Card */}
          <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Calculator size={18} color="var(--primary)" />
              <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>CAGR Calculation Breakdown</h4>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              The backend retrieved Financial Modeling Prep (FMP) daily closing prices for every holding in portfolio{' '}
              <strong>#{result.portfolioId}</strong> on or immediately before <strong>{result.fromDate}</strong> and{' '}
              <strong>{result.toDate}</strong>, then annualized the {result.durationDays}-day return using the 365.25 Julian year convention:
            </p>
            <code
              className="tabular-nums"
              style={{
                display: 'block',
                backgroundColor: 'var(--bg-subtle)',
                padding: '0.8rem 1rem',
                borderRadius: 'var(--radius-sm)',
                marginTop: '0.65rem',
                fontSize: '0.82rem',
                color: 'var(--text-main)',
              }}
            >
              CAGR = [({formatCurrency(result.finalValue)} / {formatCurrency(result.initialValue)}) ^ (365.25 / {result.durationDays})] - 1 ={' '}
              {formatPercent(result.annualizedReturnPercentage, true)}
            </code>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoricalPerformance;
