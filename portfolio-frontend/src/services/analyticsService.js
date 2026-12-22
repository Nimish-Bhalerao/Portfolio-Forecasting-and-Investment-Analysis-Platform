import api from './api';

export const analyticsService = {
  // GET /api/analytics/portfolio/{id}
  getPortfolioAnalytics: async (portfolioId) => {
    const response = await api.get(`/analytics/portfolio/${portfolioId}`);
    return response.data;
  },

  // GET /api/analytics/portfolio/{id}/historical-returns?from=YYYY-MM-DD&to=YYYY-MM-DD
  getHistoricalReturns: async (portfolioId, from, to) => {
    const response = await api.get(`/analytics/portfolio/${portfolioId}/historical-returns`, {
      params: { from, to },
    });
    return response.data;
  },
};

export default analyticsService;

