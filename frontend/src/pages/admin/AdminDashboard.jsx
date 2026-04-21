import { useEffect, useState } from 'react';
import { getPendingCrops, approveCrop, rejectCrop, getAdminAuctions, endAuction, getAllUsers } from '../../api/adminApi';

function TabBtn({ active, onClick, children }) {
  return (
    <button
      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
      onClick={onClick}
    >{children}</button>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('pending');
  const [pendingCrops, setPendingCrops] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  const refresh = async () => {
    setLoading(true);
    try {
      const [pc, ac, us] = await Promise.all([getPendingCrops(), getAdminAuctions(), getAllUsers()]);
      setPendingCrops(pc.data);
      setAuctions(ac.data);
      setUsers(us.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  const handleApprove = async (id) => {
    setActionLoading(prev => ({ ...prev, [id]: 'approve' }));
    try {
      await approveCrop(id, {});
      await refresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleReject = async (id) => {
    if (!confirm('Reject this crop listing?')) return;
    setActionLoading(prev => ({ ...prev, [id]: 'reject' }));
    try {
      await rejectCrop(id);
      await refresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleEndAuction = async (id) => {
    setActionLoading(prev => ({ ...prev, [`a${id}`]: true }));
    try {
      await endAuction(id);
      await refresh();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to end auction';
      alert('Error: ' + msg);
    } finally {
      setActionLoading(prev => ({ ...prev, [`a${id}`]: null }));
    }
  };

  const stats = {
    pending: pendingCrops.length,
    active: auctions.filter(a => a.status === 'ACTIVE').length,
    ended: auctions.filter(a => a.status === 'ENDED').length,
    users: users.length,
  };

  return (
    <div className="page">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">⚙️ Admin Dashboard</h1>
            <p className="section-subtitle">Manage crops, auctions, and users</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={refresh}>🔄 Refresh</button>
        </div>

        <div className="stats-grid">
          <div className="stat-card amber">
            <div className="stat-icon">⏳</div>
            <div className="stat-value">{stats.pending}</div>
            <div className="stat-label">Pending Crops</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-icon">⚡</div>
            <div className="stat-value">{stats.active}</div>
            <div className="stat-label">Active Auctions</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{stats.ended}</div>
            <div className="stat-label">Ended Auctions</div>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">👥</div>
            <div className="stat-value">{stats.users}</div>
            <div className="stat-label">Total Users</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          <TabBtn active={tab === 'pending'} onClick={() => setTab('pending')}>⏳ Pending Crops ({stats.pending})</TabBtn>
          <TabBtn active={tab === 'auctions'} onClick={() => setTab('auctions')}>⚡ Auctions ({auctions.length})</TabBtn>
          <TabBtn active={tab === 'users'} onClick={() => setTab('users')}>👥 Users ({stats.users})</TabBtn>
        </div>

        {loading ? (
          <div className="loading-screen"><div className="spinner" /><p>Loading...</p></div>
        ) : (
          <>
            {/* Pending Crops */}
            {tab === 'pending' && (
              pendingCrops.length === 0 ? (
                <div className="empty-state">
                  <div className="emoji">✅</div>
                  <h3>All clear!</h3>
                  <p>No pending crops to review</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Farmer</th>
                        <th>Quantity</th>
                        <th>Base Price</th>
                        <th>Listed</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingCrops.map(crop => (
                        <tr key={crop.id}>
                          <td>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{crop.name}</span>
                            {crop.description && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{crop.description.substring(0, 60)}...</div>}
                          </td>
                          <td>{crop.farmerName}</td>
                          <td>{crop.quantity} {crop.unit}</td>
                          <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>₹{Number(crop.basePrice).toLocaleString()}</td>
                          <td>{crop.createdAt ? new Date(crop.createdAt).toLocaleDateString() : '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <button
                                id={`approve-${crop.id}`}
                                className="btn btn-green btn-sm"
                                onClick={() => handleApprove(crop.id)}
                                disabled={actionLoading[crop.id]}
                              >
                                {actionLoading[crop.id] === 'approve' ? '...' : '✅ Approve'}
                              </button>
                              <button
                                id={`reject-${crop.id}`}
                                className="btn btn-danger btn-sm"
                                onClick={() => handleReject(crop.id)}
                                disabled={actionLoading[crop.id]}
                              >
                                {actionLoading[crop.id] === 'reject' ? '...' : '❌ Reject'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Auctions */}
            {tab === 'auctions' && (
              auctions.length === 0 ? (
                <div className="empty-state"><div className="emoji">📋</div><h3>No auctions yet</h3></div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Farmer</th>
                        <th>Base Price</th>
                        <th>Highest Bid</th>
                        <th>Winner</th>
                        <th>Status</th>
                        <th>End Time</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auctions.map(auction => (
                        <tr key={auction.id}>
                          <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{auction.cropName}</td>
                          <td>{auction.farmerName}</td>
                          <td>₹{Number(auction.basePrice).toLocaleString()}</td>
                          <td style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>
                            ₹{Number(auction.currentHighestBid) > 0 ? Number(auction.currentHighestBid).toLocaleString() : '—'}
                          </td>
                          <td>{auction.winnerName || '—'}</td>
                          <td><span className={`badge badge-${auction.status?.toLowerCase()}`}>{auction.status}</span></td>
                          <td>{auction.endTime ? new Date(auction.endTime).toLocaleString() : '—'}</td>
                          <td>
                            {auction.status === 'ACTIVE' && (
                              <button
                                id={`end-auction-${auction.id}`}
                                className="btn btn-amber btn-sm"
                                onClick={() => handleEndAuction(auction.id)}
                                disabled={actionLoading[`a${auction.id}`]}
                              >
                                {actionLoading[`a${auction.id}`] ? '...' : '🏁 End'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Users */}
            {tab === 'users' && (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td style={{ color: 'var(--text-muted)' }}>#{user.id}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</td>
                        <td>{user.email}</td>
                        <td><span className={`badge badge-${user.role?.toLowerCase()}`}>{user.role}</span></td>
                        <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
