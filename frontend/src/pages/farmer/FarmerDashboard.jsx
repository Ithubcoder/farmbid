import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyCrops, deleteCrop } from '../../api/cropApi';
import CropCard from '../../components/CropCard';

export default function FarmerDashboard() {
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCrops = async () => {
    try {
      const res = await getMyCrops();
      setCrops(res.data);
    } catch (err) {
      setError('Failed to load crops');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCrops(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this crop listing?')) return;
    try {
      await deleteCrop(id);
      setCrops(crops.filter(c => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete crop');
    }
  };

  const stats = {
    total: crops.length,
    pending: crops.filter(c => c.status === 'PENDING').length,
    approved: crops.filter(c => c.status === 'APPROVED').length,
    sold: crops.filter(c => c.status === 'SOLD').length,
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="section-header">
          <div>
            <h1 className="section-title">👨‍🌾 Farmer Dashboard</h1>
            <p className="section-subtitle">Manage your crop listings and track auction status</p>
          </div>
          <Link to="/farmer/list-crop" className="btn btn-primary">+ List New Crop</Link>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card blue">
            <div className="stat-icon">📦</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Listed</div>
          </div>
          <div className="stat-card amber">
            <div className="stat-icon">⏳</div>
            <div className="stat-value">{stats.pending}</div>
            <div className="stat-label">Pending Approval</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{stats.approved}</div>
            <div className="stat-label">In Auction</div>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">🏆</div>
            <div className="stat-value">{stats.sold}</div>
            <div className="stat-label">Sold</div>
          </div>
        </div>

        {/* Crop List */}
        {loading ? (
          <div className="loading-screen"><div className="spinner" /><p>Loading your crops...</p></div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : crops.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">🌱</div>
            <h3>No crops listed yet</h3>
            <p>Start by listing your first crop for auction</p>
            <Link to="/farmer/list-crop" className="btn btn-primary">+ List Your First Crop</Link>
          </div>
        ) : (
          <div className="crop-grid">
            {crops.map(crop => (
              <CropCard
                key={crop.id}
                crop={crop}
                actions={
                  crop.status === 'PENDING' ? [
                    <Link key="edit" to={`/farmer/edit-crop/${crop.id}`} className="btn btn-ghost btn-sm">✏️ Edit</Link>,
                    <button key="del" className="btn btn-danger btn-sm" onClick={() => handleDelete(crop.id)}>🗑 Delete</button>
                  ] : null
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
