import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CandlestickChart,
  Scale,
  Gauge,
  ShieldCheck,
  Coins,
  PlusCircle,
  Sparkles,
  CheckCircle2,
  Building2,
  HeartPulse,
  X,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import stockService from '../services/stockService';
import fundamentalService from '../services/fundamentalService';
import portfolioService from '../services/portfolioService';
import holdingService from '../services/holdingService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatCompactCurrency } from '../utils/formatters';

const POPULAR_TICKERS = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'TSLA', 'META'];

const StockAnalysis = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol')?.toUpperCase() || 'AAPL';

  const [symbol, setSymbol] = useState(initialSymbol);
  const [activeSymbol, setActiveSymbol] = useState(initialSymbol);
  const [quote, setQuote] = useState(null);
  const [fundamentals, setFundamentals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Quick Add to Portfolio modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [portfolios, setPortfolios] = useState([]);
  const [targetPortfolioId, setTargetPortfolioId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [buyPrice, setBuyPrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();

  const analyzeTicker = useCallback(async (tickerToFetch) => {
    const clean = tickerToFetch.trim().toUpperCase();
    if (!clean) return;

    try {
      setLoading(true);
      setError(null);
      setActiveSymbol(clean);

      const [quoteData, fundData] = await Promise.allSettled([
        stockService.getStockQuote(clean),
        fundamentalService.getFundamentals(clean),
      ]);

      if (quoteData.status === 'fulfilled') {
        setQuote(quoteData.value);
      } else {
        setQuote(null);
      }

      if (fundData.status === 'fulfilled') {
        setFundamentals(fundData.value);
      } else {
        setFundamentals(null);
      }

      if (quoteData.status === 'rejected' && fundData.status === 'rejected') {
        const reason = quoteData.reason || fundData.reason;
        setError(getErrorMessage(reason, `No stock data found for ticker: ${clean}`));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch stock information.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const paramSym = searchParams.get('symbol')?.toUpperCase() || 'AAPL';
    setSymbol(paramSym);
    analyzeTicker(paramSym);
  }, [searchParams, analyzeTicker]);

  const handleSearch = (e) => {
    e.preventDefault();
    const clean = symbol.trim().toUpperCase();
    if (!clean) return;
    setSearchParams({ symbol: clean });
  };

  const handleQuickPick = (ticker) => {
    setSymbol(ticker);
    setSearchParams({ symbol: ticker });
  };

  // Compute Valuation & Fundamental Health Evaluation (Module 4 & 6)
  const evaluation = useMemo(() => {
    if (!fundamentals) return null;
    const pe = fundamentals.peRatio !== null && fundamentals.peRatio !== undefined ? Number(fundamentals.peRatio) : null;
    const roePct = fundamentals.roe !== null && fundamentals.roe !== undefined ? Number(fundamentals.roe) * 100 : null;
    const de = fundamentals.debtToEquity !== null && fundamentals.debtToEquity !== undefined ? Number(fundamentals.debtToEquity) : null;
    const cr = fundamentals.currentRatio !== null && fundamentals.currentRatio !== undefined ? Number(fundamentals.currentRatio) : null;
    const npmPct = fundamentals.netProfitMargin !== null && fundamentals.netProfitMargin !== undefined ? Number(fundamentals.netProfitMargin) * 100 : null;

    let score = 50;
    const checks = [];

    if (pe !== null) {
      if (pe > 0 && pe <= 18) {
        score += 12;
        checks.push({ label: 'P/E Valuation', status: 'Cheap / Value', type: 'success' });
      } else if (pe > 18 && pe <= 35) {
        score += 8;
        checks.push({ label: 'P/E Valuation', status: 'Fair Value', type: 'info' });
      } else {
        score -= 4;
        checks.push({ label: 'P/E Valuation', status: pe < 0 ? 'Negative Earnings' : 'Expensive Multiple', type: 'warning' });
      }
    }

    if (roePct !== null) {
      if (roePct >= 15) {
        score += 15;
        checks.push({ label: 'ROE Efficiency', status: 'Strong (>15%)', type: 'success' });
      } else if (roePct >= 8) {
        score += 7;
        checks.push({ label: 'ROE Efficiency', status: 'Moderate', type: 'info' });
      } else {
        score -= 8;
        checks.push({ label: 'ROE Efficiency', status: 'Weak (<8%)', type: 'danger' });
      }
    }

    if (de !== null) {
      if (de <= 1.0) {
        score += 10;
        checks.push({ label: 'Debt Leverage', status: 'Conservative (<=1.0)', type: 'success' });
      } else if (de <= 2.0) {
        score += 4;
        checks.push({ label: 'Debt Leverage', status: 'Manageable', type: 'warning' });
      } else {
        score -= 10;
        checks.push({ label: 'Debt Leverage', status: 'High Leverage (>2.0)', type: 'danger' });
      }
    }

    if (cr !== null) {
      if (cr >= 1.2) {
        score += 8;
        checks.push({ label: 'Liquidity', status: 'Healthy (>=1.2)', type: 'success' });
      } else {
        checks.push({ label: 'Liquidity', status: 'Tight (<1.2)', type: 'warning' });
      }
    }

    if (npmPct !== null) {
      if (npmPct >= 15) {
        score += 10;
        checks.push({ label: 'Profitability', status: 'High Margin (>15%)', type: 'success' });
      } else if (npmPct > 0) {
        score += 4;
        checks.push({ label: 'Profitability', status: 'Positive Margin', type: 'info' });
      } else {
        score -= 10;
        checks.push({ label: 'Profitability', status: 'Unprofitable', type: 'danger' });
      }
    }

    const finalScore = Math.max(0, Math.min(100, Math.round(score)));
    const rating =
      finalScore >= 85 ? 'Excellent' : finalScore >= 70 ? 'Strong' : finalScore >= 55 ? 'Average' : 'Weak';

    return { score: finalScore, rating, checks, pe, roePct, de, cr, npmPct };
  }, [fundamentals]);

  const openAddToPortfolio = async () => {
    try {
      const data = await portfolioService.getAllPortfolios();
      setPortfolios(data || []);
      if (data && data.length > 0) {
        setTargetPortfolioId(String(data[0].id));
      }
      setBuyPrice(quote?.currentPrice ? Number(quote.currentPrice).toFixed(2) : '');
      setQuantity('10');
      setPurchaseDate('');
      setShowAddModal(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load your portfolios.'));
    }
  };

  const handleAddToPortfolio = async (e) => {
    e.preventDefault();
    if (!targetPortfolioId || !quantity || !buyPrice) return;

    try {
      setSubmitting(true);
      await holdingService.createHolding({
        portfolioId: Number(targetPortfolioId),
        stockSymbol: (fundamentals?.symbol || quote?.symbol || activeSymbol).toUpperCase(),
        companyName: fundamentals?.companyName || quote?.companyName || activeSymbol,
        quantity: parseInt(quantity, 10),
        buyPrice: parseFloat(buyPrice),
        purchaseDate: purchaseDate || undefined,
      });
      toast.success(`Added ${quantity} shares of ${activeSymbol} to portfolio #${targetPortfolioId}`);
      setShowAddModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to add stock to portfolio.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">Stock Fundamental & Market Analysis</h2>
          <p className="page-subtitle">
            Live Finnhub pricing paired with FMP financial ratios and quality scoring
          </p>
        </div>
      </div>

      {/* Search & Quick Picks */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input"
            style={{ width: '260px', fontSize: '0.95rem', textTransform: 'uppercase', fontWeight: 600 }}
            placeholder="Enter Ticker (e.g. AAPL, NVDA)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <CandlestickChart size={16} />
            {loading ? 'Analyzing...' : 'Analyze Stock'}
          </button>
        </form>

        <div className="chip-row" style={{ marginTop: '0.9rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Popular:</span>
          {POPULAR_TICKERS.map((t) => (
            <button
              key={t}
              type="button"
              className={`chip ${activeSymbol === t ? 'active' : ''}`}
              onClick={() => handleQuickPick(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => analyzeTicker(activeSymbol)} />}

      {loading && <Loading message={`Fetching Finnhub quote and FMP fundamentals for ${activeSymbol}...`} />}

      {/* Results */}
      {!loading && (quote || fundamentals) && (
        <div className="page-enter" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header Card */}
          <div
            className="card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <span className="badge badge-primary">{fundamentals?.symbol || quote?.symbol}</span>
                {evaluation && (
                  <span
                    className={`badge ${
                      evaluation.score >= 70
                        ? 'badge-success'
                        : evaluation.score >= 55
                        ? 'badge-info'
                        : 'badge-warning'
                    }`}
                  >
                    <Sparkles size={12} /> Quality Score: {evaluation.score}/100 ({evaluation.rating})
                  </span>
                )}
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                {fundamentals?.companyName || quote?.companyName || activeSymbol}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                {fundamentals?.sector
                  ? `${fundamentals.sector} • ${fundamentals.industry}`
                  : 'Equity Market Quote'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
              {quote?.currentPrice !== undefined && quote?.currentPrice !== null && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    LIVE MARKET PRICE
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {formatCurrency(quote.currentPrice)}
                  </div>
                </div>
              )}

              <button onClick={openAddToPortfolio} className="btn btn-primary">
                <PlusCircle size={16} /> Add to Portfolio
              </button>
            </div>
          </div>

          {/* Key Fundamental Ratios Grid */}
          {fundamentals && (
            <div className="stats-grid" style={{ marginBottom: 0 }}>
              <StatCard
                title="P/E Ratio"
                value={evaluation?.pe != null ? evaluation.pe.toFixed(2) : 'N/A'}
                subtext="Price to Earnings (Valuation)"
                icon={Scale}
                color="var(--primary)"
                badge={
                  evaluation?.pe != null
                    ? {
                        text: evaluation.pe <= 18 ? 'Cheap' : evaluation.pe <= 35 ? 'Fair' : 'Expensive',
                        type: evaluation.pe <= 18 ? 'success' : evaluation.pe <= 35 ? 'info' : 'warning',
                      }
                    : undefined
                }
              />

              <StatCard
                title="Return on Equity (ROE)"
                value={evaluation?.roePct != null ? `${evaluation.roePct.toFixed(2)}%` : 'N/A'}
                subtext="Shareholder capital efficiency"
                icon={Gauge}
                color="var(--success-bright)"
                badge={
                  evaluation?.roePct != null
                    ? {
                        text: evaluation.roePct >= 15 ? 'Strong (>15%)' : 'Moderate',
                        type: evaluation.roePct >= 15 ? 'success' : 'warning',
                      }
                    : undefined
                }
              />

              <StatCard
                title="Debt to Equity"
                value={evaluation?.de != null ? evaluation.de.toFixed(2) : 'N/A'}
                subtext="Financial leverage ratio"
                icon={ShieldCheck}
                color="var(--warning)"
                badge={
                  evaluation?.de != null
                    ? {
                        text: evaluation.de <= 1 ? 'Low Debt' : evaluation.de <= 2 ? 'Moderate' : 'High Debt',
                        type: evaluation.de <= 1 ? 'success' : evaluation.de <= 2 ? 'warning' : 'danger',
                      }
                    : undefined
                }
              />

              <StatCard
                title="Net Profit Margin"
                value={evaluation?.npmPct != null ? `${evaluation.npmPct.toFixed(2)}%` : 'N/A'}
                subtext="Bottom-line net margin"
                icon={Coins}
                color="var(--info)"
                badge={
                  evaluation?.npmPct != null
                    ? {
                        text: evaluation.npmPct >= 15 ? 'High Margin' : evaluation.npmPct > 0 ? 'Profitable' : 'Loss',
                        type: evaluation.npmPct >= 15 ? 'success' : evaluation.npmPct > 0 ? 'info' : 'danger',
                      }
                    : undefined
                }
              />
            </div>
          )}

          {/* Detailed Overview + Health Checks */}
          {fundamentals && (
            <div className="two-col-grid">
              <div className="card">
                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Building2 size={17} color="var(--primary)" /> Company Financial Profile
                </h4>
                <div className="table-container">
                  <table className="data-table">
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 600, width: '42%' }}>Market Capitalization</td>
                        <td className="tabular-nums">
                          {formatCompactCurrency(fundamentals.marketCap)}
                          {fundamentals.marketCap && (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginLeft: '0.5rem' }}>
                              ({formatCurrency(fundamentals.marketCap, 0)})
                            </span>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Current Ratio</td>
                        <td className="tabular-nums">
                          {evaluation?.cr != null ? evaluation.cr.toFixed(2) : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Sector</td>
                        <td>{fundamentals.sector || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Industry</td>
                        <td>{fundamentals.industry || 'N/A'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {evaluation && (
                <div className="card">
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <HeartPulse size={17} color="var(--primary)" /> Fundamental Health Checks
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {evaluation.checks.map((c) => (
                      <div
                        key={c.label}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.65rem 0.85rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-subtle)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', fontWeight: 600 }}>
                          <CheckCircle2 size={15} color="var(--primary)" />
                          {c.label}
                        </span>
                        <span className={`badge badge-${c.type}`}>{c.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Add to Portfolio Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => !submitting && setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                Add {activeSymbol} to Portfolio
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ color: 'var(--text-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddToPortfolio}>
              <div className="modal-body">
                {portfolios.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    No portfolios found. Create a portfolio on the Portfolios page first.
                  </p>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Target Portfolio</label>
                      <select
                        className="form-select"
                        value={targetPortfolioId}
                        onChange={(e) => setTargetPortfolioId(e.target.value)}
                        required
                      >
                        {portfolios.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.portfolioName} (#{p.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label className="form-label">Quantity</label>
                        <input
                          type="number"
                          className="form-input"
                          min="1"
                          step="1"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Buy Price ($)</label>
                        <input
                          type="number"
                          className="form-input"
                          min="0.01"
                          step="0.01"
                          value={buyPrice}
                          onChange={(e) => setBuyPrice(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Purchase Date (Optional)</label>
                      <input
                        type="date"
                        className="form-input"
                        value={purchaseDate}
                        onChange={(e) => setPurchaseDate(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                {portfolios.length > 0 && (
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Adding...' : 'Add Holding'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockAnalysis;
