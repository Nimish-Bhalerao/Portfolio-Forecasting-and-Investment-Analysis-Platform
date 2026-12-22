import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ArrowLeft,
  History,
  Landmark,
  Layers,
  Coins,
  Pencil,
  Search,
  Sparkles,
  Rocket,
  X,
} from 'lucide-react';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmModal from '../components/ConfirmModal';
import StatCard from '../components/StatCard';
import portfolioService from '../services/portfolioService';
import holdingService from '../services/holdingService';
import stockService from '../services/stockService';
import fundamentalService from '../services/fundamentalService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

const PortfolioDetails = () => {
  const { id } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Add / Edit Holding form state
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingHolding, setEditingHolding] = useState(null);
  const [stockSymbol, setStockSymbol] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Lookup state inside modal
  const [lookingUp, setLookingUp] = useState(false);
  const [liveQuoteHint, setLiveQuoteHint] = useState(null);

  // Delete confirm modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchPortfolioData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await portfolioService.getPortfolioById(id);
      setPortfolio(data);
      setHoldings(data.holdings || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch portfolio details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPortfolioData();
  }, [fetchPortfolioData]);

  const totalCostBasis = useMemo(
    () =>
      holdings.reduce(
        (sum, h) => sum + Number(h.buyPrice || 0) * Number(h.quantity || 0),
        0
      ),
    [holdings]
  );

  const openCreateModal = () => {
    setEditingHolding(null);
    setStockSymbol('');
    setCompanyName('');
    setQuantity('');
    setBuyPrice('');
    setPurchaseDate('');
    setLiveQuoteHint(null);
    setModalMode('create');
  };

  const openEditModal = (holding) => {
    setEditingHolding(holding);
    setStockSymbol(holding.stockSymbol || '');
    setCompanyName(holding.companyName || '');
    setQuantity(String(holding.quantity ?? ''));
    setBuyPrice(String(holding.buyPrice ?? ''));
    setPurchaseDate(holding.purchaseDate || '');
    setLiveQuoteHint(null);
    setModalMode('edit');
  };

  const closeModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingHolding(null);
    setLiveQuoteHint(null);
  };

  const handleLookupTicker = async () => {
    const sym = stockSymbol.trim().toUpperCase();
    if (!sym) {
      toast.info('Enter a ticker symbol first (e.g. AAPL)');
      return;
    }

    try {
      setLookingUp(true);
      const [quoteRes, fundRes] = await Promise.allSettled([
        stockService.getStockQuote(sym),
        fundamentalService.getFundamentals(sym),
      ]);

      let foundAny = false;
      if (fundRes.status === 'fulfilled' && fundRes.value?.companyName) {
        setCompanyName(fundRes.value.companyName);
        foundAny = true;
      }
      if (quoteRes.status === 'fulfilled' && quoteRes.value?.currentPrice) {
        const price = Number(quoteRes.value.currentPrice);
        setLiveQuoteHint(price);
        if (!buyPrice) {
          setBuyPrice(price.toFixed(2));
        }
        foundAny = true;
      }

      if (foundAny) {
        toast.success(`Fetched market info for ${sym}`);
      } else {
        toast.error(`Could not find market info for ${sym}`);
      }
    } catch {
      toast.error(`Lookup failed for ${sym}`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleSaveHolding = async (e) => {
    e.preventDefault();
    if (!stockSymbol.trim() || !quantity || !buyPrice) return;

    const payload = {
      portfolioId: Number(id),
      stockSymbol: stockSymbol.trim().toUpperCase(),
      companyName: companyName.trim() || stockSymbol.trim().toUpperCase(),
      quantity: parseInt(quantity, 10),
      buyPrice: parseFloat(buyPrice),
      purchaseDate: purchaseDate ? purchaseDate : undefined,
    };

    try {
      setSubmitting(true);
      if (modalMode === 'edit' && editingHolding) {
        await holdingService.updateHolding(editingHolding.id, payload);
        toast.success(`Updated ${payload.stockSymbol} holding`);
      } else {
        await holdingService.createHolding(payload);
        toast.success(`Added ${payload.quantity} shares of ${payload.stockSymbol}`);
      }
      closeModal();
      fetchPortfolioData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save holding.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await holdingService.deleteHolding(deleteTarget.id);
      toast.success(`Removed ${deleteTarget.stockSymbol} from portfolio`);
      setDeleteTarget(null);
      fetchPortfolioData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete holding.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <Link
            to="/portfolios"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.375rem',
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              marginBottom: '0.45rem',
            }}
          >
            <ArrowLeft size={14} /> Back to Portfolios
          </Link>
          <h2 className="page-title">{portfolio?.portfolioName || `Portfolio #${id}`}</h2>
          <p className="page-subtitle">Manage stock positions, buy prices, and purchase dates</p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link to={`/historical-performance?portfolioId=${id}`} className="btn btn-secondary">
            <History size={15} /> Historical CAGR
          </Link>
          <Link to={`/forecasting?portfolioId=${id}`} className="btn btn-secondary">
            <Rocket size={15} /> Forecast
          </Link>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> Add Stock Holding
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchPortfolioData} />}

      {loading && <Loading message="Loading portfolio holdings..." />}

      {!loading && !error && (
        <>
          {holdings.length > 0 && (
            <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
              <StatCard
                title="Total Positions"
                value={holdings.length}
                subtext="Distinct stock holdings"
                icon={Layers}
                color="var(--primary)"
              />
              <StatCard
                title="Total Cost Basis"
                value={formatCurrency(totalCostBasis)}
                subtext="Sum of quantity × buy price"
                icon={Landmark}
                color="var(--info)"
              />
            </div>
          )}

          {holdings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Coins size={44} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
              <h3>No Holdings in this Portfolio</h3>
              <p style={{ color: 'var(--text-muted)', margin: '0.5rem auto 1.5rem', maxWidth: '400px' }}>
                Add your first stock (ticker symbol, quantity, and buy price) to start tracking live valuations.
              </p>
              <button className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} /> Add Stock Holding
              </button>
            </div>
          ) : (
            <div className="card">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Company</th>
                      <th>Quantity</th>
                      <th>Buy Price</th>
                      <th>Total Cost</th>
                      <th>Purchase Date</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((h) => {
                      const totalCost = Number(h.buyPrice) * Number(h.quantity);
                      return (
                        <tr key={h.id}>
                          <td>
                            <Link to={`/stock-analysis?symbol=${h.stockSymbol}`} className="ticker-pill">
                              {h.stockSymbol}
                            </Link>
                          </td>
                          <td style={{ fontWeight: 500 }}>{h.companyName}</td>
                          <td className="tabular-nums">{h.quantity}</td>
                          <td className="tabular-nums">{formatCurrency(h.buyPrice)}</td>
                          <td className="tabular-nums" style={{ fontWeight: 600 }}>
                            {formatCurrency(totalCost)}
                          </td>
                          <td className="tabular-nums">{h.purchaseDate || 'N/A'}</td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                              <button
                                onClick={() => openEditModal(h)}
                                className="btn btn-secondary btn-sm"
                                title="Edit Holding"
                              >
                                <Pencil size={13} /> Edit
                              </button>
                              <button
                                onClick={() => setDeleteTarget(h)}
                                className="btn btn-danger btn-sm"
                                title="Delete Holding"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Holding Modal */}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                {modalMode === 'edit' ? `Edit ${editingHolding?.stockSymbol}` : 'Add Stock Holding'}
              </h3>
              <button onClick={closeModal} style={{ color: 'var(--text-muted)', padding: '0.25rem' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveHolding}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Stock Symbol (Ticker)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: 1, textTransform: 'uppercase' }}
                      placeholder="e.g. AAPL, MSFT, NVDA"
                      value={stockSymbol}
                      onChange={(e) => setStockSymbol(e.target.value.toUpperCase())}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleLookupTicker}
                      disabled={lookingUp || !stockSymbol.trim()}
                      title="Fetch company name & live market price from Finnhub & FMP"
                    >
                      <Search size={14} className={lookingUp ? 'spin' : ''} />
                      {lookingUp ? 'Looking up...' : 'Lookup'}
                    </button>
                  </div>
                  {liveQuoteHint !== null && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.35rem', padding: '0.45rem 0.65rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--primary-light)', fontSize: '0.78rem', color: 'var(--primary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Sparkles size={13} /> Live Price: <strong className="tabular-nums">{formatCurrency(liveQuoteHint)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setBuyPrice(liveQuoteHint.toFixed(2))}
                        style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline', fontSize: '0.75rem' }}
                      >
                        Use Live Price
                      </button>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Apple Inc. (auto-filled via Lookup)"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 10"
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
                      placeholder="e.g. 150.00"
                      min="0.01"
                      step="0.01"
                      value={buyPrice}
                      onChange={(e) => setBuyPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Purchase Date (Optional, for Historical CAGR)</label>
                  <input
                    type="date"
                    className="form-input"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                  />
                  <span className="form-hint">
                    Leave blank to default to today's date when creating.
                  </span>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : modalMode === 'edit'
                    ? 'Save Changes'
                    : 'Add Holding'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Holding Confirmation */}
      <ConfirmModal
        open={!!deleteTarget}
        title="Remove Holding"
        message={`Are you sure you want to remove ${deleteTarget?.quantity} shares of ${deleteTarget?.stockSymbol} from this portfolio?`}
        confirmLabel="Remove Holding"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default PortfolioDetails;
