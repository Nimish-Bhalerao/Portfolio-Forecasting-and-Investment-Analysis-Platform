import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Search, ExternalLink, Coins, BriefcaseBusiness } from 'lucide-react';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import StatCard from '../components/StatCard';
import portfolioService from '../services/portfolioService';
import { getErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/formatters';

const AllHoldings = () => {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [portfolioFilter, setPortfolioFilter] = useState('ALL');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await portfolioService.getAllPortfolios();
      setPortfolios(data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch holdings across portfolios.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const flattenedHoldings = useMemo(() => {
    const rows = [];
    portfolios.forEach((p) => {
      (p.holdings || []).forEach((h) => {
        rows.push({
          ...h,
          portfolioId: p.id,
          portfolioName: p.portfolioName,
          totalCost: Number(h.buyPrice || 0) * Number(h.quantity || 0),
        });
      });
    });
    return rows;
  }, [portfolios]);

  const filteredHoldings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flattenedHoldings.filter((h) => {
      const matchesPortfolio =
        portfolioFilter === 'ALL' || String(h.portfolioId) === String(portfolioFilter);
      const matchesQuery =
        !q ||
        h.stockSymbol?.toLowerCase().includes(q) ||
        h.companyName?.toLowerCase().includes(q) ||
        h.portfolioName?.toLowerCase().includes(q);
      return matchesPortfolio && matchesQuery;
    });
  }, [flattenedHoldings, searchQuery, portfolioFilter]);

  const totalCapital = useMemo(
    () => filteredHoldings.reduce((acc, h) => acc + h.totalCost, 0),
    [filteredHoldings]
  );

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">All Holdings</h2>
          <p className="page-subtitle">Consolidated view of every stock position across your portfolios</p>
        </div>
        <Link to="/portfolios" className="btn btn-primary">
          <BriefcaseBusiness size={15} /> Go to Portfolios
        </Link>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchData} />}
      {loading && <Loading message="Loading all holdings..." />}

      {!loading && !error && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <StatCard
              title="Visible Positions"
              value={filteredHoldings.length}
              subtext={`Across ${portfolios.length} portfolios`}
              icon={Layers}
              color="var(--primary)"
            />
            <StatCard
              title="Total Cost Basis"
              value={formatCurrency(totalCapital)}
              subtext="Combined buy-price capital"
              icon={Coins}
              color="var(--info)"
            />
          </div>

          <div className="card">
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1', minWidth: '220px', maxWidth: '320px' }}>
                <Search
                  size={15}
                  color="var(--text-light)"
                  style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '2.25rem' }}
                  placeholder="Search symbol, company, or portfolio..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                className="form-select"
                value={portfolioFilter}
                onChange={(e) => setPortfolioFilter(e.target.value)}
                style={{ minWidth: '210px' }}
              >
                <option value="ALL">All Portfolios ({portfolios.length})</option>
                {portfolios.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.portfolioName} (#{p.id})
                  </option>
                ))}
              </select>
            </div>

            {filteredHoldings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                No stock holdings found matching your filters.
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Company</th>
                      <th>Portfolio</th>
                      <th>Quantity</th>
                      <th>Buy Price</th>
                      <th>Total Cost</th>
                      <th>Purchase Date</th>
                      <th style={{ textAlign: 'right' }}>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHoldings.map((h) => (
                      <tr key={h.id}>
                        <td>
                          <Link to={`/stock-analysis?symbol=${h.stockSymbol}`} className="ticker-pill">
                            {h.stockSymbol}
                          </Link>
                        </td>
                        <td style={{ fontWeight: 500 }}>{h.companyName}</td>
                        <td>
                          <Link to={`/portfolios/${h.portfolioId}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                            {h.portfolioName}
                          </Link>
                        </td>
                        <td className="tabular-nums">{h.quantity}</td>
                        <td className="tabular-nums">{formatCurrency(h.buyPrice)}</td>
                        <td className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(h.totalCost)}</td>
                        <td className="tabular-nums">{h.purchaseDate || 'N/A'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <Link to={`/portfolios/${h.portfolioId}`} className="btn btn-secondary btn-sm">
                            Open <ExternalLink size={12} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AllHoldings;
