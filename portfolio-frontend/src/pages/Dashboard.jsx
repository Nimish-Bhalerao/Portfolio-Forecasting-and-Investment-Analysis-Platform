import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Landmark,
  BadgeDollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  PlusCircle,
  ExternalLink,
  RefreshCw,
  Trophy,
  Search,
  ArrowUpDown,
  Rocket,
  Gauge,
  PieChart as PieChartIcon,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import StatCard from '../components/StatCard';
import { DashboardSkeleton } from '../components/Skeleton';
import ErrorMessage from '../components/ErrorMessage';
import portfolioService from '../services/portfolioService';
import analyticsService from '../services/analyticsService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatSignedCurrency,
  formatPercent,
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
} from '../utils/formatters';

const Dashboard = () => {
  const [portfolios, setPortfolios] = useState([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [noHoldings, setNoHoldings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filterText, setFilterText] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'currentValue', direction: 'desc' });
  const [lastUpdated, setLastUpdated] = useState(null);

  const navigate = useNavigate();
  const toast = useToast();

  const fetchPortfolios = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await portfolioService.getAllPortfolios();
      setPortfolios(data || []);
      if (data && data.length > 0) {
        setSelectedPortfolioId((prev) =>
          prev && data.some((p) => String(p.id) === String(prev)) ? prev : String(data[0].id)
        );
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch portfolios from backend.'));
      setLoading(false);
    }
  }, []);

  const fetchAnalytics = useCallback(
    async (portfolioId, { isManualRefresh = false, portfolioList = portfolios } = {}) => {
      if (!portfolioId) return;

      const selected = portfolioList.find((p) => String(p.id) === String(portfolioId));
      if (selected && Array.isArray(selected.holdings) && selected.holdings.length === 0) {
        setNoHoldings(true);
        setAnalytics(null);
        setError(null);
        setLoading(false);
        return;
      }

      try {
        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
        setNoHoldings(false);
        const data = await analyticsService.getPortfolioAnalytics(portfolioId);
        setAnalytics(data);
        setLastUpdated(new Date());
        if (isManualRefresh) {
          toast.success('Live market valuations refreshed');
        }
      } catch (err) {
        const msg = getErrorMessage(err, 'Failed to fetch portfolio analytics.');
        if (msg.toLowerCase().includes('no holdings found')) {
          setNoHoldings(true);
          setAnalytics(null);
        } else {
          setError(msg);
          setAnalytics(null);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [portfolios, toast]
  );

  useEffect(() => {
    fetchPortfolios();
  }, [fetchPortfolios]);

  useEffect(() => {
    if (selectedPortfolioId) {
      fetchAnalytics(selectedPortfolioId, { portfolioList: portfolios });
    }
  }, [selectedPortfolioId, portfolios, fetchAnalytics]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
  };

  const processedHoldings = useMemo(() => {
    const list = analytics?.holdings ? [...analytics.holdings] : [];
    const filtered = list.filter((h) => {
      const q = filterText.trim().toLowerCase();
      if (!q) return true;
      return (
        h.stockSymbol?.toLowerCase().includes(q) ||
        h.companyName?.toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (typeof valA === 'string') {
        return sortConfig.direction === 'asc'
          ? valA.localeCompare(valB || '')
          : (valB || '').localeCompare(valA);
      }
      const numA = Number(valA || 0);
      const numB = Number(valB || 0);
      return sortConfig.direction === 'asc' ? numA - numB : numB - numA;
    });

    return filtered;
  }, [analytics, filterText, sortConfig]);

  const { bestPerformer, worstPerformer, allocationData, comparisonData } = useMemo(() => {
    const list = analytics?.holdings || [];
    if (list.length === 0) {
      return { bestPerformer: null, worstPerformer: null, allocationData: [], comparisonData: [] };
    }

    const sortedByReturn = [...list].sort(
      (a, b) => Number(b.returnPercentage || 0) - Number(a.returnPercentage || 0)
    );

    const totalVal = Number(analytics.currentValue || 0);

    const allocation = list.map((h) => ({
      name: h.stockSymbol,
      value: Number(h.currentValue || 0),
      weight: totalVal > 0 ? ((Number(h.currentValue || 0) / totalVal) * 100).toFixed(1) : '0.0',
    }));

    const comparison = list.map((h) => ({
      symbol: h.stockSymbol,
      Invested: Number(h.investment || 0),
      Current: Number(h.currentValue || 0),
    }));

    return {
      bestPerformer: sortedByReturn[0],
      worstPerformer: sortedByReturn[sortedByReturn.length - 1],
      allocationData: allocation,
      comparisonData: comparison,
    };
  }, [analytics]);

  const isProfit = Number(analytics?.unrealizedProfit || 0) >= 0;

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">Portfolio Overview</h2>
          <p className="page-subtitle">
            Real-time Finnhub valuations, asset allocation, and holding performance
            {lastUpdated && (
              <span style={{ marginLeft: '0.5rem', color: 'var(--text-light)' }}>
                • Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {portfolios.length > 0 && (
            <select
              className="form-select"
              value={selectedPortfolioId}
              onChange={(e) => setSelectedPortfolioId(e.target.value)}
              style={{ minWidth: '220px' }}
              aria-label="Select portfolio"
            >
              {portfolios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.portfolioName} (#{p.id})
                </option>
              ))}
            </select>
          )}

          {selectedPortfolioId && (
            <button
              className="btn btn-secondary"
              onClick={() => fetchAnalytics(selectedPortfolioId, { isManualRefresh: true })}
              disabled={refreshing || loading}
              title="Refresh live stock prices"
            >
              <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          )}

          {selectedPortfolioId && (
            <Link to={`/forecasting?portfolioId=${selectedPortfolioId}`} className="btn btn-secondary">
              <Rocket size={15} />
              Forecast
            </Link>
          )}

          <Link to="/portfolios" className="btn btn-primary">
            <PlusCircle size={15} />
            Manage Portfolios
          </Link>
        </div>
      </div>

      {error && (
        <ErrorMessage
          message={error}
          hint="Verify Spring Boot is running on port 8080 and MySQL database 'pf' is online."
          onRetry={() => fetchPortfolios()}
        />
      )}

      {loading && <DashboardSkeleton />}

      {!loading && !error && portfolios.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Wallet size={48} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>No Portfolios Found</h3>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem auto 1.5rem', maxWidth: '420px' }}>
            Create your first investment portfolio and add stock holdings to unlock live tracking, CAGR backtesting, and forecasting.
          </p>
          <Link to="/portfolios" className="btn btn-primary">
            <PlusCircle size={16} /> Create Your First Portfolio
          </Link>
        </div>
      )}

      {!loading && noHoldings && (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Wallet size={48} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>No Holdings in This Portfolio</h3>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem auto 1.5rem', maxWidth: '420px' }}>
            This portfolio is empty. Add stock positions to view real-time market valuations and charts.
          </p>
          <Link to={`/portfolios/${selectedPortfolioId}`} className="btn btn-primary">
            <PlusCircle size={16} /> Add Stock Holdings
          </Link>
        </div>
      )}

      {!loading && analytics && (
        <div className="page-enter">
          {/* Key Metric Cards */}
          <div className="stats-grid">
            <StatCard
              title="Total Invested"
              value={formatCurrency(analytics.totalInvestment)}
              subtext={`Cost basis across ${analytics.holdings?.length || 0} holdings`}
              icon={Landmark}
              color="var(--primary)"
            />

            <StatCard
              title="Current Value"
              value={formatCurrency(analytics.currentValue)}
              subtext="Live Finnhub market valuation"
              icon={BadgeDollarSign}
              color="var(--info)"
            />

            <StatCard
              title="Unrealized P&L"
              value={formatSignedCurrency(analytics.unrealizedProfit)}
              subtext="Current Value minus Investment"
              icon={isProfit ? TrendingUp : TrendingDown}
              color={isProfit ? 'var(--success-bright)' : 'var(--danger)'}
              badge={{
                text: isProfit ? 'Net Profit' : 'Net Loss',
                type: isProfit ? 'success' : 'danger',
              }}
            />

            <StatCard
              title="Portfolio Return"
              value={formatPercent(analytics.returnPercentage, true)}
              subtext="Cumulative return on cost"
              icon={Gauge}
              color={isProfit ? 'var(--success-bright)' : 'var(--danger)'}
              badge={{
                text: formatPercent(analytics.returnPercentage, true),
                type: isProfit ? 'success' : 'danger',
              }}
            />
          </div>

          {/* Best & Worst Performing Stocks */}
          {bestPerformer && worstPerformer && (
            <div className="two-col-grid">
              <div className="card card-interactive" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--success)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    <Trophy size={15} /> Top Performer
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginTop: '0.4rem' }}>
                    <button
                      onClick={() => navigate(`/stock-analysis?symbol=${bestPerformer.stockSymbol}`)}
                      className="ticker-pill"
                    >
                      {bestPerformer.stockSymbol}
                    </button>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {bestPerformer.companyName}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Unrealized gain: <strong className="tabular-nums" style={{ color: 'var(--success)' }}>{formatSignedCurrency(bestPerformer.profit)}</strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge badge-success" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
                    {formatPercent(bestPerformer.returnPercentage, true)}
                  </span>
                </div>
              </div>

              <div className="card card-interactive" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: Number(worstPerformer.returnPercentage) < 0 ? 'var(--danger)' : 'var(--warning)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    <TrendingDown size={15} /> Lagging Performer
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginTop: '0.4rem' }}>
                    <button
                      onClick={() => navigate(`/stock-analysis?symbol=${worstPerformer.stockSymbol}`)}
                      className="ticker-pill"
                    >
                      {worstPerformer.stockSymbol}
                    </button>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {worstPerformer.companyName}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                    Unrealized P&L:{' '}
                    <strong
                      className="tabular-nums"
                      style={{ color: Number(worstPerformer.profit) >= 0 ? 'var(--success)' : 'var(--danger)' }}
                    >
                      {formatSignedCurrency(worstPerformer.profit)}
                    </strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    className={`badge ${Number(worstPerformer.returnPercentage) >= 0 ? 'badge-warning' : 'badge-danger'}`}
                    style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}
                  >
                    {formatPercent(worstPerformer.returnPercentage, true)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Charts Row */}
          <div className="charts-grid">
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <PieChartIcon size={17} color="var(--primary)" /> Portfolio Allocation
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Share of current market value by stock</p>
                </div>
              </div>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocationData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {allocationData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      {...CHART_TOOLTIP_STYLE}
                      formatter={(val, name, props) => [
                        `${formatCurrency(val)} (${props.payload.weight}%)`,
                        name,
                      ]}
                    />
                    <Legend
                      formatter={(value, entry) => `${value} (${entry.payload.weight}%)`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div style={{ marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <BarChart3 size={17} color="var(--primary)" /> Invested vs. Current Value
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Cost basis compared against live valuation</p>
              </div>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: 4, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="symbol" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={(v) => `$${v}`} />
                    <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(val) => formatCurrency(val)} />
                    <Legend />
                    <Bar dataKey="Invested" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Current" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Holdings Breakdown Table */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Holdings Breakdown</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Click any ticker symbol to inspect fundamentals</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={14}
                    color="var(--text-light)"
                    style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '2.1rem', paddingTop: '0.45rem', paddingBottom: '0.45rem', width: '210px' }}
                    placeholder="Filter symbol or company..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                  />
                </div>

                <Link to={`/portfolios/${selectedPortfolioId}`} className="btn btn-secondary btn-sm">
                  Edit Holdings <ExternalLink size={13} />
                </Link>
              </div>
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => handleSort('stockSymbol')}>
                      Symbol <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                    </th>
                    <th>Company</th>
                    <th>Qty</th>
                    <th>Buy Price</th>
                    <th>Live Price</th>
                    <th className="sortable" onClick={() => handleSort('investment')}>
                      Invested <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('currentValue')}>
                      Current Value <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('profit')}>
                      Profit / Loss <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                    </th>
                    <th className="sortable" onClick={() => handleSort('returnPercentage')}>
                      Return % <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {processedHoldings.map((h) => {
                    const holdingProfit = Number(h.profit || 0);
                    const isHoldingProfitable = holdingProfit >= 0;
                    return (
                      <tr key={h.stockSymbol}>
                        <td>
                          <Link
                            to={`/stock-analysis?symbol=${h.stockSymbol}`}
                            className="ticker-pill"
                            title={`Analyze ${h.stockSymbol}`}
                          >
                            {h.stockSymbol}
                          </Link>
                        </td>
                        <td style={{ fontWeight: 500 }}>{h.companyName}</td>
                        <td className="tabular-nums">{h.quantity}</td>
                        <td className="tabular-nums">{formatCurrency(h.buyPrice)}</td>
                        <td className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(h.currentPrice)}</td>
                        <td className="tabular-nums">{formatCurrency(h.investment)}</td>
                        <td className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(h.currentValue)}</td>
                        <td
                          className="tabular-nums"
                          style={{
                            color: isHoldingProfitable ? 'var(--success)' : 'var(--danger)',
                            fontWeight: 600,
                          }}
                        >
                          {formatSignedCurrency(holdingProfit)}
                        </td>
                        <td>
                          <span className={`badge ${isHoldingProfitable ? 'badge-success' : 'badge-danger'}`}>
                            {formatPercent(h.returnPercentage, true)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {processedHoldings.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        No holdings match "{filterText}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
