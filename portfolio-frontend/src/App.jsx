import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import MainLayout from './layouts/MainLayout';

// Pages
import Dashboard from './pages/Dashboard';
import Portfolios from './pages/Portfolios';
import PortfolioDetails from './pages/PortfolioDetails';
import AllHoldings from './pages/AllHoldings';
import HistoricalPerformance from './pages/HistoricalPerformance';
import Forecasting from './pages/Forecasting';
import StockAnalysis from './pages/StockAnalysis';
import Login from './pages/Login';
import Register from './pages/Register';

// Styles
import './styles/global.css';
import './styles/dashboard.css';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Main App Layout */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/portfolios" element={<Portfolios />} />
                <Route path="/portfolios/:id" element={<PortfolioDetails />} />
                <Route path="/holdings" element={<AllHoldings />} />
                <Route path="/historical-performance" element={<HistoricalPerformance />} />
                <Route path="/forecasting" element={<Forecasting />} />
                <Route path="/stock-analysis" element={<StockAnalysis />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
