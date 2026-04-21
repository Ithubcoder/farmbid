import { Link } from 'react-router-dom';

const CROP_EMOJIS = {
  wheat: '🌾', rice: '🌾', corn: '🌽', maize: '🌽',
  tomato: '🍅', potato: '🥔', onion: '🧅', garlic: '🧄',
  mango: '🥭', banana: '🍌', apple: '🍎', orange: '🍊',
  default: '🌿'
};

function getCropEmoji(name = '') {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(CROP_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return CROP_EMOJIS.default;
}

function getStatusClass(status) {
  const map = {
    PENDING: 'badge-pending', APPROVED: 'badge-approved',
    REJECTED: 'badge-rejected', SOLD: 'badge-sold',
  };
  return map[status] || 'badge-pending';
}

export default function CropCard({ crop, actions }) {
  return (
    <div className="crop-card">
      <div className="crop-card-image">
        {crop.imageUrl ? (
          <img src={crop.imageUrl} alt={crop.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ fontSize: 56 }}>{getCropEmoji(crop.name)}</span>
        )}
      </div>
      <div className="crop-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <h3 className="crop-card-title">{crop.name}</h3>
          <span className={`badge ${getStatusClass(crop.status)}`}>{crop.status}</span>
        </div>

        {crop.description && (
          <p className="crop-card-desc">{crop.description}</p>
        )}

        <div className="crop-card-meta">
          <div>
            <div className="crop-price">₹{Number(crop.basePrice).toLocaleString()}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Base Price</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
              {crop.quantity} {crop.unit}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>by {crop.farmerName}</div>
          </div>
        </div>

        {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
      </div>
    </div>
  );
}
