import api from './api';

export const holdingService = {
  // GET /api/holdings
  getAllHoldings: async () => {
    const response = await api.get('/holdings');
    return response.data;
  },

  // GET /api/holdings/{id}
  getHoldingById: async (id) => {
    const response = await api.get(`/holdings/${id}`);
    return response.data;
  },

  // POST /api/holdings
  createHolding: async (holdingData) => {
    // Expected: { stockSymbol, companyName, quantity, buyPrice, portfolioId }
    const response = await api.post('/holdings', holdingData);
    return response.data;
  },

  // PUT /api/holdings/{id}
  updateHolding: async (id, holdingData) => {
    const response = await api.put(`/holdings/${id}`, holdingData);
    return response.data;
  },

  // DELETE /api/holdings/{id}
  deleteHolding: async (id) => {
    const response = await api.delete(`/holdings/${id}`);
    return response.data;
  },
};

export default holdingService;

