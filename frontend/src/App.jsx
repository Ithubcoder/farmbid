import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Navbar from './components/Navbar';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Marketplace from './pages/bidder/Marketplace';

import FarmerDashboard from './pages/farmer/FarmerDashboard';
import ListCrop from './pages/farmer/ListCrop';

import BidderDashboard from './pages/bidder/BidderDashboard';
import AuctionDetail from './pages/bidder/AuctionDetail';

import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#161b27',
              color: '#f0f6ff',
              border: '1px solid rgba(255,255,255,0.08)',
              fontFamily: 'Inter, sans-serif',
            },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/marketplace" element={<Marketplace />} />

          {/* Farmer routes */}
          <Route path="/farmer" element={
            <ProtectedRoute roles={['FARMER']}>
              <FarmerDashboard />
            </ProtectedRoute>
          } />
          <Route path="/farmer/list-crop" element={
            <ProtectedRoute roles={['FARMER']}>
              <ListCrop />
            </ProtectedRoute>
          } />
          <Route path="/farmer/edit-crop/:id" element={
            <ProtectedRoute roles={['FARMER']}>
              <ListCrop />
            </ProtectedRoute>
          } />

          {/* Bidder routes */}
          <Route path="/bidder" element={
            <ProtectedRoute roles={['BIDDER']}>
              <BidderDashboard />
            </ProtectedRoute>
          } />
          <Route path="/bidder/auction/:id" element={
            <ProtectedRoute roles={['BIDDER', 'FARMER', 'ADMIN']}>
              <AuctionDetail />
            </ProtectedRoute>
          } />

          {/* Admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
