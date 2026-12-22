import api from './api';

export const stockService = {
  // GET /api/stocks/{symbol}
  getStockQuote: async (symbol) => {
    const response = await api.get(`/stocks/${symbol.toUpperCase()}`);
    return response.data;
  },
};

export default stockService;

