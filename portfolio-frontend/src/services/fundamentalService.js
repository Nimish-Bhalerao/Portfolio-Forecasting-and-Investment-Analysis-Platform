import api from './api';

export const fundamentalService = {
  // GET /api/fundamentals/{symbol}
  getFundamentals: async (symbol) => {
    const response = await api.get(`/fundamentals/${symbol.toUpperCase()}`);
    return response.data;
  },
};

export default fundamentalService;

