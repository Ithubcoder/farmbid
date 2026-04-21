import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import { getAuctionById } from '../../api/auctionApi';
import { getBidsForAuction, placeBid } from '../../api/bidApi';
import { useAuth } from '../../context/AuthContext';
import './AuctionDetail.css';

/**
 * AuctionDetail — Real-time bidding page
 *
 * WebSocket channels subscribed:
 *   /topic/auction/{id}        → new bid arrives (BidUpdateMessage)
 *   /topic/auction-ended/{id}  → admin ended auction (AuctionEndedMessage)
 *
 * Both update the UI instantly with NO page refresh.
 */
export default function AuctionDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [auction, setAuction]       = useState(null);
  const [bids, setBids]             = useState([]);
  const [bidAmount, setBidAmount]   = useState('');
  const [error, setError]           = useState('');
  const [success, setSuccess]       = useState('');
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [connected, setConnected]   = useState(false);
  const [flashBid, setFlashBid]     = useState(false);
  const [auctionEnded, setAuctionEnded] = useState(false);
  const [endedInfo, setEndedInfo]   = useState(null);  // { winnerName, finalBid }
  const [totalBids, setTotalBids]   = useState(0);

  const stompClientRef = useRef(null);
  const bidsEndRef     = useRef(null);

  // ─── Initial data fetch ───────────────────────────────────────────────────
  useEffect(() => {
    Promise.all([getAuctionById(id), getBidsForAuction(id)])
      .then(([aRes, bRes]) => {
        setAuction(aRes.data);
        setBids(bRes.data);
        setTotalBids(bRes.data.length);
        if (aRes.data.status === 'ENDED') {
          setAuctionEnded(true);
          setEndedInfo({
            winnerName: aRes.data.winnerName,
            finalBid:   aRes.data.currentHighestBid,
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // ─── WebSocket setup using native WS (no SockJS import needed) ────────────────
  useEffect(() => {
    const token = localStorage.getItem('token');
    // Dev:  ws://localhost:5173/ws/websocket  (Vite proxies → localhost:8080)
    // Prod: wss://your-app.railway.app/ws/websocket (set VITE_WS_URL in Vercel)
    const wsUrl = import.meta.env.VITE_WS_URL
      ? `${import.meta.env.VITE_WS_URL}/ws/websocket`
      : `ws://${window.location.hostname}:5173/ws/websocket`;

    const client = new Client({
      brokerURL: wsUrl,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,

      onConnect: () => {
        setConnected(true);

        // Channel 1: new bid — updates highest bid panel + prepends to bid list
        client.subscribe(`/topic/auction/${id}`, (msg) => {
          const data = JSON.parse(msg.body);
          setAuction(prev => prev ? { ...prev, currentHighestBid: data.highestBid } : prev);
          const newBid = {
            id: data.bidId, auctionId: data.auctionId,
            bidderName: data.bidderName, amount: data.highestBid, bidTime: data.bidTime,
          };
          setBids(prev => [newBid, ...prev]);
          setTotalBids(data.totalBids ?? 0);
          setFlashBid(true);
          setTimeout(() => setFlashBid(false), 1200);
        });

        // Channel 2: auction ended — shows banner, disables bid form
        client.subscribe(`/topic/auction-ended/${id}`, (msg) => {
          const data = JSON.parse(msg.body);
          setAuction(prev => prev ? { ...prev, status: 'ENDED' } : prev);
          setAuctionEnded(true);
          setEndedInfo({ winnerName: data.winnerName, finalBid: data.finalBid });
        });
      },

      onDisconnect: () => setConnected(false),
      onStompError: (frame) => {
        console.warn('STOMP error', frame.headers?.message);
        setConnected(false);
      },
    });

    client.activate();
    stompClientRef.current = client;

    return () => { client.deactivate(); };
  }, [id]);

  // ─── Place bid ────────────────────────────────────────────────────────────
  const handlePlaceBid = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const amount = Number(bidAmount);
    if (!amount || amount <= 0) {
      setError('Please enter a valid bid amount');
      return;
    }
    setSubmitting(true);
    try {
      await placeBid({ auctionId: Number(id), amount });
      setSuccess(`✅ Bid of ₹${amount.toLocaleString()} placed! Live update incoming…`);
      setBidAmount('');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place bid');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Derived values ───────────────────────────────────────────────────────
  const minBid = auction
    ? (Number(auction.currentHighestBid) > 0
        ? Number(auction.currentHighestBid) + 1
        : Number(auction.basePrice))
    : 0;

  const isActive = auction?.status === 'ACTIVE' && !auctionEnded;

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <p>Loading auction…</p>
    </div>
  );
  if (!auction) return (
    <div className="page">
      <div className="container">
        <div className="alert alert-error">Auction not found</div>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="container">
        <div style={{ marginBottom: 24 }}>
          <Link to="/marketplace" className="btn btn-ghost btn-sm">← Back to Marketplace</Link>
        </div>

        {/* ── Auction-ended banner ─────────────────────────────────────── */}
        {auctionEnded && (
          <div className="alert alert-info" style={{
            fontSize: 16, marginBottom: 24, justifyContent: 'center',
            background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.4)',
          }}>
            🏁 <strong>Auction has ended</strong>
            {endedInfo?.winnerName && (
              <span style={{ marginLeft: 12 }}>
                🏆 Winner: <strong>{endedInfo.winnerName}</strong>
                {endedInfo.finalBid && ` — ₹${Number(endedInfo.finalBid).toLocaleString()}`}
              </span>
            )}
          </div>
        )}

        <div className="auction-layout">
          {/* ─── Left: Crop Info ──────────────────────────────────────── */}
          <div className="auction-info">
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
                <div>
                  <h1 style={{ fontFamily:'var(--font-heading)', fontSize:28, marginBottom:8 }}>
                    {auction.cropName}
                  </h1>
                  <p style={{ color:'var(--text-muted)', fontSize:14 }}>by {auction.farmerName}</p>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
                  <span className={`badge badge-${auctionEnded ? 'ended' : auction.status?.toLowerCase()}`}>
                    {auctionEnded ? 'ENDED' : auction.status}
                  </span>
                  {isActive && <span className="live-badge"><span className="live-dot" />LIVE</span>}
                </div>
              </div>

              {auction.cropDescription && (
                <p style={{ color:'var(--text-secondary)', fontSize:14, lineHeight:1.7, marginBottom:20 }}>
                  {auction.cropDescription}
                </p>
              )}

              <div className="auction-meta-grid">
                <div className="auction-meta-item">
                  <span className="auction-meta-label">Quantity</span>
                  <span className="auction-meta-value">{auction.cropQuantity} {auction.cropUnit}</span>
                </div>
                <div className="auction-meta-item">
                  <span className="auction-meta-label">Base Price</span>
                  <span className="auction-meta-value" style={{ color:'var(--text-primary)' }}>
                    ₹{Number(auction.basePrice).toLocaleString()}
                  </span>
                </div>
                {auction.startTime && (
                  <div className="auction-meta-item">
                    <span className="auction-meta-label">Started</span>
                    <span className="auction-meta-value">{new Date(auction.startTime).toLocaleString()}</span>
                  </div>
                )}
                {auction.endTime && (
                  <div className="auction-meta-item">
                    <span className="auction-meta-label">Ends</span>
                    <span className="auction-meta-value">{new Date(auction.endTime).toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* ── Current Highest Bid panel (flashes on every new bid) ── */}
              <div className={`highest-bid-display ${flashBid ? 'bid-flash' : ''}`}>
                <div style={{ fontSize:13, color:'var(--text-muted)', marginBottom:6 }}>
                  Current Highest Bid
                  {totalBids > 0 && (
                    <span style={{ marginLeft:10, color:'var(--color-primary)', fontWeight:600 }}>
                      ({totalBids} bid{totalBids !== 1 ? 's' : ''})
                    </span>
                  )}
                </div>
                <div className="highest-bid-amount">
                  ₹{Number(auction.currentHighestBid) > 0
                    ? Number(auction.currentHighestBid).toLocaleString()
                    : Number(auction.basePrice).toLocaleString()}
                </div>
                {auction.winnerName && (
                  <div style={{ fontSize:13, color:'var(--color-secondary)', marginTop:8 }}>
                    🏆 Leading: {auction.winnerName}
                  </div>
                )}
              </div>

              {/* WebSocket status indicator */}
              <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:16, fontSize:12 }}>
                <span style={{
                  width:8, height:8, borderRadius:'50%',
                  background: connected ? 'var(--color-secondary)' : 'var(--color-accent)',
                  display:'inline-block',
                  animation: connected ? 'pulse 1.5s ease-in-out infinite' : 'none',
                }} />
                <span style={{ color:'var(--text-muted)' }}>
                  {connected ? 'Live updates connected' : 'Reconnecting…'}
                </span>
              </div>
            </div>

            {/* ── Bid Form (only for active BIDDER) ──────────────────── */}
            {isActive && user?.role === 'BIDDER' && (
              <div className="card" style={{ marginTop:20 }}>
                <h3 style={{ fontFamily:'var(--font-heading)', fontSize:18, marginBottom:16 }}>
                  ⚡ Place Your Bid
                </h3>
                {error   && <div className="alert alert-error">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}
                <form onSubmit={handlePlaceBid}>
                  <div className="form-group">
                    <label className="form-label">
                      Your Bid (₹) — Minimum: ₹{minBid.toLocaleString()}
                    </label>
                    <input
                      id="bid-amount"
                      type="number"
                      className="form-control"
                      placeholder={`Min ₹${minBid.toLocaleString()}`}
                      value={bidAmount}
                      onChange={e => setBidAmount(e.target.value)}
                      min={minBid}
                      step="1"
                      required
                    />
                  </div>
                  <button
                    id="bid-submit"
                    type="submit"
                    className="btn btn-primary btn-full btn-lg"
                    disabled={submitting}
                  >
                    {submitting ? '⏳ Placing…' : '⚡ Place Bid'}
                  </button>
                </form>
              </div>
            )}

            {/* Ended — bid form replaced by result */}
            {auctionEnded && user?.role === 'BIDDER' && (
              <div className="card" style={{ marginTop:20, textAlign:'center', padding:32 }}>
                <div style={{ fontSize:48, marginBottom:12 }}>🏁</div>
                <h3 style={{ fontFamily:'var(--font-heading)', fontSize:20, marginBottom:8 }}>
                  Auction Ended
                </h3>
                {endedInfo?.winnerName
                  ? <p style={{ color:'var(--color-secondary)' }}>
                      Won by <strong>{endedInfo.winnerName}</strong> at{' '}
                      ₹{Number(endedInfo.finalBid).toLocaleString()}
                    </p>
                  : <p style={{ color:'var(--text-muted)' }}>No winner — no bids were placed.</p>
                }
              </div>
            )}
          </div>

          {/* ─── Right: Bid History (updates in real-time) ────────────── */}
          <div className="bid-history-panel">
            <div className="card" style={{ height:'100%' }}>
              <h3 style={{ fontFamily:'var(--font-heading)', fontSize:18, marginBottom:16 }}>
                📋 Bid History
                <span style={{ fontSize:13, fontWeight:400, color:'var(--text-muted)', marginLeft:8 }}>
                  ({bids.length} bids)
                </span>
              </h3>
              {bids.length === 0 ? (
                <div className="empty-state" style={{ padding:'40px 20px' }}>
                  <div className="emoji" style={{ fontSize:40 }}>💬</div>
                  <p>No bids yet. Be the first!</p>
                </div>
              ) : (
                <div className="bid-list">
                  {bids.map((bid, index) => (
                    <div
                      key={bid.id || index}
                      className={`bid-item ${index === 0 ? 'top-bid' : ''} ${index === 0 && flashBid ? 'bid-flash' : ''}`}
                    >
                      <div>
                        <div style={{ fontWeight:600, color:'var(--text-primary)', fontSize:14 }}>
                          {bid.bidderName}
                          {index === 0 && <span style={{ marginLeft:6, color:'var(--color-secondary)' }}>🏆</span>}
                        </div>
                        <div className="bid-meta">
                          {bid.bidTime ? new Date(bid.bidTime).toLocaleTimeString() : 'Just now'}
                        </div>
                      </div>
                      <div className="bid-amount">₹{Number(bid.amount).toLocaleString()}</div>
                    </div>
                  ))}
                  <div ref={bidsEndRef} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
