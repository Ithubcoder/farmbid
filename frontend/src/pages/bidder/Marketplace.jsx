import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getActiveAuctions, getAllAuctions } from '../../api/auctionApi';

const PAGE_SIZE = 9; // 3-column grid

const CROP_EMOJIS = {
  wheat: '🌾', rice: '🌾', corn: '🌽', maize: '🌽',
  tomato: '🍅', potato: '🥔', onion: '🧅', mango: '🥭', default: '🌿'
};
function getCropEmoji(name = '') {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(CROP_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return CROP_EMOJIS.default;
}

export default function Marketplace() {
  const [auctions, setAuctions]     = useState([]);
  const [filter, setFilter]         = useState('ACTIVE');
  const [search, setSearch]         = useState('');
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage]             = useState(0);
  const [hasMore, setHasMore]       = useState(true);
  const [total, setTotal]           = useState(0);

  // Reset list when filter changes
  useEffect(() => {
    setAuctions([]);
    setPage(0);
    setHasMore(true);
  }, [filter]);

  // Fetch page whenever page number changes
  const fetchPage = useCallback(async (pageNum, isLoadMore = false) => {
    if (isLoadMore) setLoadingMore(true);
    else setLoading(true);

    try {
      let res;
      if (filter === 'ACTIVE') {
        res = await getActiveAuctions(pageNum, PAGE_SIZE);
      } else {
        // For "ALL" filter: backend returns everything via /auctions/all (no pagination needed)
        res = await getAllAuctions();
        setAuctions(res.data);
        setTotal(res.data.length);
        setHasMore(false);
        return;
      }

      // Spring returns Page<T> with { content, totalElements, last, ... }
      const { content, totalElements, last } = res.data;
      setTotal(totalElements);
      setHasMore(!last);

      if (isLoadMore) {
        setAuctions(prev => [...prev, ...content]);
      } else {
        setAuctions(content);
      }
    } catch (e) {
      console.error('Failed to load auctions', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchPage(page);
  }, [page, fetchPage]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPage(nextPage, true);
  };

  const filtered = auctions.filter(a =>
    a.cropName?.toLowerCase().includes(search.toLowerCase()) ||
    a.farmerName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">🌾 Crop Marketplace</h1>
            <p className="section-subtitle">Browse and bid on premium agricultural produce</p>
          </div>
        </div>

        {/* Filters + search */}
        <div style={{ display:'flex', gap:12, marginBottom:28, flexWrap:'wrap', alignItems:'center' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Search crop or farmer…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth:280 }}
          />
          <div style={{ display:'flex', gap:8 }}>
            {['ACTIVE', 'ALL'].map(f => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilter(f)}
              >
                {f === 'ACTIVE' ? '⚡ Live' : '📋 All Auctions'}
              </button>
            ))}
          </div>
          <span style={{ fontSize:13, color:'var(--text-muted)', marginLeft:'auto' }}>
            {filter === 'ACTIVE' ? `${total} live auctions` : `${filtered.length} found`}
          </span>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="loading-screen"><div className="spinner" /><p>Loading marketplace…</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">🌾</div>
            <h3>No auctions found</h3>
            <p>Check back later or try a different search</p>
          </div>
        ) : (
          <>
            <div className="crop-grid">
              {filtered.map(auction => (
                <div key={auction.id} className="crop-card">
                  <div className="crop-card-image">
                    {auction.cropImageUrl
                      ? <img src={auction.cropImageUrl} alt={auction.cropName}
                             style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                      : <span style={{ fontSize:56 }}>{getCropEmoji(auction.cropName)}</span>
                    }
                  </div>
                  <div className="crop-card-body">
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                      <h3 className="crop-card-title">{auction.cropName}</h3>
                      {auction.status === 'ACTIVE'
                        ? <span className="live-badge"><span className="live-dot" />LIVE</span>
                        : <span className={`badge badge-${auction.status?.toLowerCase()}`}>{auction.status}</span>
                      }
                    </div>
                    <p style={{ fontSize:12, color:'var(--text-muted)', marginBottom:12 }}>
                      by {auction.farmerName} • {auction.cropQuantity} {auction.cropUnit}
                    </p>
                    <div className="crop-card-meta">
                      <div>
                        <div style={{ fontSize:11, color:'var(--text-muted)' }}>Highest Bid</div>
                        <div className="crop-price">
                          ₹{Number(auction.currentHighestBid) > 0
                            ? Number(auction.currentHighestBid).toLocaleString()
                            : Number(auction.basePrice).toLocaleString()}
                        </div>
                      </div>
                      <div style={{ textAlign:'right', fontSize:13, color:'var(--text-muted)' }}>
                        Base: ₹{Number(auction.basePrice).toLocaleString()}
                      </div>
                    </div>
                    <Link
                      to={`/bidder/auction/${auction.id}`}
                      className={`btn btn-full btn-sm ${auction.status === 'ACTIVE' ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      {auction.status === 'ACTIVE' ? '⚡ Bid Now' : '👁 View Details'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More */}
            {filter === 'ACTIVE' && hasMore && !search && (
              <div style={{ textAlign:'center', marginTop:40 }}>
                <button
                  className="btn btn-ghost"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  style={{ minWidth:160 }}
                >
                  {loadingMore
                    ? <><span className="spinner" style={{ width:16, height:16, border:'2px solid', marginRight:8 }} />Loading…</>
                    : `Load More (${total - auctions.length} remaining)`
                  }
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
