import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { listCrop, getCropById, updateCrop } from '../../api/cropApi';

export default function ListCrop() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', description: '', quantity: '', unit: 'kg', basePrice: '', imageUrl: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit) {
      getCropById(id).then(res => {
        const c = res.data;
        setForm({
          name: c.name, description: c.description || '',
          quantity: c.quantity, unit: c.unit, basePrice: c.basePrice, imageUrl: c.imageUrl || ''
        });
      });
    }
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, quantity: Number(form.quantity), basePrice: Number(form.basePrice) };
      if (isEdit) await updateCrop(id, payload);
      else await listCrop(payload);
      navigate('/farmer');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save crop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="section-header" style={{ borderBottom: 'none', marginBottom: 8 }}>
          <div>
            <h1 className="section-title">{isEdit ? '✏️ Edit Crop' : '🌾 List New Crop'}</h1>
            <p className="section-subtitle">{isEdit ? 'Update your crop details' : 'Add a crop for auction approval'}</p>
          </div>
        </div>

        <div className="card" style={{ marginTop: 24 }}>
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Crop Name *</label>
              <input id="crop-name" name="name" type="text" className="form-control"
                placeholder="e.g., Basmati Rice, Alphonso Mango" value={form.name} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea id="crop-desc" name="description" className="form-control"
                placeholder="Describe your crop quality, origin, and special features..."
                value={form.description} onChange={handleChange} rows={3} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Quantity *</label>
                <input id="crop-quantity" name="quantity" type="number" step="0.01" min="0" className="form-control"
                  placeholder="e.g., 100" value={form.quantity} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Unit *</label>
                <select id="crop-unit" name="unit" className="form-control" value={form.unit} onChange={handleChange}>
                  <option value="kg">kg</option>
                  <option value="quintal">Quintal</option>
                  <option value="ton">Ton</option>
                  <option value="piece">Piece</option>
                  <option value="dozen">Dozen</option>
                  <option value="liter">Liter</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Base Price (₹) *</label>
              <input id="crop-price" name="basePrice" type="number" step="0.01" min="0" className="form-control"
                placeholder="Minimum acceptable price" value={form.basePrice} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label className="form-label">Image URL (optional)</label>
              <input id="crop-image" name="imageUrl" type="url" className="form-control"
                placeholder="https://example.com/crop-image.jpg" value={form.imageUrl} onChange={handleChange} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button id="crop-submit" type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? 'Saving...' : isEdit ? '✅ Update Crop' : '🚀 Submit for Approval'}
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={() => navigate('/farmer')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
