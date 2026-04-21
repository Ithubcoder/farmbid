import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getActiveAuctions } from '../../api/auctionApi';
import { getMyBids } from '../../api/bidApi';

const CROP_EMOJIS = { wheat: '🌾', rice: '🌾', corn: '🌽', maize: '🌽', tomato: '🍅', potato: '🥔', onion: '🧅', mango: '🥭', default: '🌿' };
function getCropEmoji(name = '') {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(CROP_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return CROP_EMOJIS.default;
}

export default function BidderDashboard() {
  const [auctions, setAuctions] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getActiveAuctions(0, 20), getMyBids(0, 50)])
      .then(([aRes, bRes]) => {
        // getActiveAuctions now returns Page<T> — extract .content array
        const auctionData = aRes.data?.content ?? aRes.data ?? [];
        // getMyBids now returns Page<T> — extract .content array
        const bidData = bRes.data?.content ?? bRes.data ?? [];
        setAuctions(Array.isArray(auctionData) ? auctionData : []);
        setMyBids(Array.isArray(bidData) ? bidData : []);
      })
      .catch(() => {
        setAuctions([]);
        setMyBids([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const uniqueAuctions = [...new Set(myBids.map(b => b.auctionId))].length;
  const highestBidAmount = myBids.length > 0 ? Math.max(...myBids.map(b => Number(b.amount))) : 0;

  if (loading) return <div className="loading-screen"><div className="spinner" /><p>Loading...</p></div>;

  return (
    <div className="page">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">💼 Bidder Dashboard</h1>
            <p className="section-subtitle">Discover live auctions and place your bids</p>
          </div>
          <Link to="/marketplace" className="btn btn-primary">🌾 Browse Marketplace</Link>
        </div>

        <div className="stats-grid">
          <div className="stat-card blue">
            <div className="stat-icon">⚡</div>
            <div className="stat-value">{auctions.length}</div>
            <div className="stat-label">Live Auctions</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">🎯</div>
            <div className="stat-value">{myBids.length}</div>
            <div className="stat-label">Total Bids Placed</div>
          </div>
          <div className="stat-card amber">
            <div className="stat-icon">📋</div>
            <div className="stat-value">{uniqueAuctions}</div>
            <div className="stat-label">Auctions Participated</div>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">💰</div>
            <div className="stat-value">₹{highestBidAmount > 0 ? Number(highestBidAmount).toLocaleString() : '0'}</div>
            <div className="stat-label">Highest Bid</div>
          </div>
        </div>

        {/* Live Auctions */}
        <div className="section-header" style={{ marginTop: 8 }}>
          <div>
            <h2 className="section-title" style={{ fontSize: 20 }}>
              <span className="live-dot" style={{ marginRight: 8 }} />
              Live Auctions
            </h2>
          </div>
        </div>

        {auctions.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">🔔</div>
            <h3>No live auctions right now</h3>
            <p>Check back soon — new crops are approved daily</p>
          </div>
        ) : (
          <div className="crop-grid" style={{ marginBottom: 40 }}>
            {auctions.map(auction => (
              <div key={auction.id} className="crop-card">
                <div className="crop-card-image">
                  {auction.cropImageUrl
                    ? <img src={auction.cropImageUrl} alt={auction.cropName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 56 }}>{getCropEmoji(auction.cropName)}</span>}
                </div>
                <div className="crop-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <h3 className="crop-card-title">{auction.cropName}</h3>
                    <span className="live-badge"><span className="live-dot" />LIVE</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                    by {auction.farmerName} • {auction.cropQuantity} {auction.cropUnit}
                  </p>
                  <div className="crop-card-meta">
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Highest Bid</div>
                      <div className="crop-price">
                        ₹{Number(auction.currentHighestBid) > 0 ? Number(auction.currentHighestBid).toLocaleString() : Number(auction.basePrice).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Base Price</div>
                      <div style={{ fontWeight: 600 }}>₹{Number(auction.basePrice).toLocaleString()}</div>
                    </div>
                  </div>
                  <Link to={`/bidder/auction/${auction.id}`} className="btn btn-primary btn-full">
                    ⚡ Bid Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bid History */}
        {myBids.length > 0 && (
          <>
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: 20 }}>📋 My Bid History</h2>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Auction ID</th>
                    <th>Amount</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {myBids.slice(0, 10).map(bid => (
                    <tr key={bid.id}>
                      <td><Link to={`/bidder/auction/${bid.auctionId}`} style={{ color: 'var(--color-primary)' }}>#{bid.auctionId}</Link></td>
                      <td style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>₹{Number(bid.amount).toLocaleString()}</td>
                      <td>{bid.bidTime ? new Date(bid.bidTime).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
