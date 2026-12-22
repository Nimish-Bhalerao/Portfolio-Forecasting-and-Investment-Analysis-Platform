import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  Plus,
  Trash2,
  ArrowRight,
  CalendarRange,
  Pencil,
  Layers,
  Coins,
  X,
} from 'lucide-react';
import { CardGridSkeleton } from '../components/Skeleton';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmModal from '../components/ConfirmModal';
import portfolioService from '../services/portfolioService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

const Portfolios = () => {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create / Edit modal state
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingPortfolio, setEditingPortfolio] = useState(null);
  const [portfolioName, setPortfolioName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirm modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchPortfolios = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await portfolioService.getAllPortfolios();
      setPortfolios(data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch portfolios from backend.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortfolios();
  }, [fetchPortfolios]);

  const openCreateModal = () => {
    setEditingPortfolio(null);
    setPortfolioName('');
    setModalMode('create');
  };

  const openEditModal = (portfolio, e) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingPortfolio(portfolio);
    setPortfolioName(portfolio.portfolioName || '');
    setModalMode('edit');
  };

  const closeModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingPortfolio(null);
    setPortfolioName('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = portfolioName.trim();
    if (!trimmed) return;

    try {
      setSubmitting(true);
      if (modalMode === 'edit' && editingPortfolio) {
        await portfolioService.updatePortfolio(editingPortfolio.id, {
          portfolioName: trimmed,
        });
        toast.success(`Renamed portfolio to "${trimmed}"`);
      } else {
        await portfolioService.createPortfolio({ portfolioName: trimmed });
        toast.success(`Created portfolio "${trimmed}"`);
      }
      closeModal();
      fetchPortfolios();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save portfolio.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await portfolioService.deletePortfolio(deleteTarget.id);
      toast.success(`Deleted portfolio "${deleteTarget.portfolioName}"`);
      setDeleteTarget(null);
      fetchPortfolios();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete portfolio.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h2 className="page-title">Portfolios</h2>
          <p className="page-subtitle">Create, rename, and organize your investment portfolios</p>
        </div>

        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          Create Portfolio
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchPortfolios} />}

      {loading && <CardGridSkeleton count={3} />}

      {!loading && !error && portfolios.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <BriefcaseBusiness size={44} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
          <h3>No Portfolios Yet</h3>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem auto 1.5rem', maxWidth: '400px' }}>
            Create your first portfolio to start tracking stocks, measuring performance, and projecting future wealth.
          </p>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> Create Portfolio
          </button>
        </div>
      )}

      {!loading && portfolios.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {portfolios.map((portfolio) => {
            const holdings = portfolio.holdings || [];
            const totalCost = holdings.reduce(
              (sum, h) => sum + Number(h.buyPrice || 0) * Number(h.quantity || 0),
              0
            );

            return (
              <div
                key={portfolio.id}
                className="card card-interactive"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-primary">ID #{portfolio.id}</span>

                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        onClick={(e) => openEditModal(portfolio, e)}
                        className="btn btn-ghost"
                        title="Rename Portfolio"
                        aria-label={`Edit ${portfolio.portfolioName}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDeleteTarget(portfolio);
                        }}
                        className="btn btn-ghost"
                        style={{ color: 'var(--danger)' }}
                        title="Delete Portfolio"
                        aria-label={`Delete ${portfolio.portfolioName}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0.8rem 0 0.5rem' }}>
                    {portfolio.portfolioName}
                  </h3>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Layers size={14} color="var(--primary)" />
                      {holdings.length} {holdings.length === 1 ? 'Holding' : 'Holdings'}
                    </span>

                    <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Coins size={14} color="var(--success)" />
                      Cost: <strong style={{ color: 'var(--text-main)' }}>{formatCurrency(totalCost)}</strong>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-light)', marginTop: '0.65rem' }}>
                    <CalendarRange size={13} />
                    <span>
                      Created: {portfolio.createdAt ? new Date(portfolio.createdAt).toLocaleDateString() : 'Seeded / N/A'}
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: '1.35rem', display: 'flex', gap: '0.6rem' }}>
                  <Link to={`/portfolios/${portfolio.id}`} className="btn btn-primary" style={{ flex: 1 }}>
                    Manage Holdings <ArrowRight size={14} />
                  </Link>
                  <Link
                    to={`/historical-performance?portfolioId=${portfolio.id}`}
                    className="btn btn-secondary"
                    title="View Historical CAGR"
                  >
                    CAGR
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                {modalMode === 'edit' ? 'Rename Portfolio' : 'Create New Portfolio'}
              </h3>
              <button onClick={closeModal} style={{ color: 'var(--text-muted)', padding: '0.25rem' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Portfolio Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Long-term Tech, Dividend Growth"
                    value={portfolioName}
                    onChange={(e) => setPortfolioName(e.target.value)}
                    required
                    autoFocus
                  />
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
                    : 'Create Portfolio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Portfolio"
        message={`Are you sure you want to delete "${deleteTarget?.portfolioName}" (ID #${deleteTarget?.id})? All holdings inside this portfolio will be permanently removed.`}
        confirmLabel="Delete Portfolio"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default Portfolios;
