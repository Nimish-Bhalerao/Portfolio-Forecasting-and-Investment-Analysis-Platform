import api from './api';

export const portfolioService = {
  // GET /api/portfolios
  getAllPortfolios: async () => {
    const response = await api.get('/portfolios');
    return response.data;
  },

  // GET /api/portfolios/{id}
  getPortfolioById: async (id) => {
    const response = await api.get(`/portfolios/${id}`);
    return response.data;
  },

  // POST /api/portfolios
  createPortfolio: async (portfolioData) => {
    const response = await api.post('/portfolios', portfolioData);
    return response.data;
  },

  // PUT /api/portfolios/{id}
  updatePortfolio: async (id, portfolioData) => {
    const response = await api.put(`/portfolios/${id}`, portfolioData);
    return response.data;
  },

  // DELETE /api/portfolios/{id}
  deletePortfolio: async (id) => {
    const response = await api.delete(`/portfolios/${id}`);
    return response.data;
  },
};

export default portfolioService;

