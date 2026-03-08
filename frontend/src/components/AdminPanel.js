import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import authService from '../services/authService';
import './AdminPanel.css';

const AdminPanel = ({ account, contract, web3, currentUser }) => {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const tabFromUrl = urlParams.get('tab') || 'dashboard';

  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    totalArtworks: 0,
    pendingKYC: 0
  });
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectUser, setRejectUser] = useState(null);
  const [imageModalData, setImageModalData] = useState(null);
  const adminPanelRef = useRef(null);

  useEffect(() => {
    checkAdminStatus();
  }, [currentUser]);

  useEffect(() => {
    if (adminPanelRef.current) {
      gsap.fromTo(adminPanelRef.current,
        { opacity: 0, y: 30, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: "power2.out" }
      );
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const tabFromUrl = urlParams.get('tab') || 'dashboard';
    setActiveTab(tabFromUrl);
  }, [location.search]);

  useEffect(() => {
    if (isAdmin && (activeTab === 'users' || activeTab === 'kyc')) {
      loadAdminData();
    }
  }, [activeTab]);

  const checkAdminStatus = () => {
    const userIsAdmin = currentUser?.isAdmin === true;
    setIsAdmin(userIsAdmin);
  };

  const loadAdminData = async () => {
    try {
      setLoading(true);

      // fetch real users from MongoDB API
      const usersResult = await authService.getAllUsers();
      if (usersResult.success) {
        setUsers(usersResult.users);
      } else {
        console.error('Failed to fetch users:', usersResult.error);
      }

      // fetch real stats from MongoDB API
      const statsResult = await authService.getUserStats();
      if (statsResult.success) {
        setAdminStats({
          totalUsers: statsResult.stats.totalUsers || 0,
          totalArtworks: 0,
          pendingKYC: statsResult.stats.kycPending || 0
        });
      }

      // get artworks count from localStorage
      const localArtworks = JSON.parse(localStorage.getItem('artchain_artworks') || '[]');
      setAdminStats(prev => ({
        ...prev,
        totalArtworks: localArtworks.length
      }));

    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ==================== KYC Actions ====================

  const handleKYCApproval = async (userId) => {
    try {
      setLoading(true);
      const result = await authService.verifyKYC(userId, true);
      if (result.success) {
        alert('KYC approved successfully');
        await loadAdminData();
      } else {
        alert('Failed to approve KYC: ' + result.error);
      }
    } catch (error) {
      console.error('Error approving KYC:', error);
      alert('Failed to approve KYC');
    } finally {
      setLoading(false);
    }
  };

  const openRejectModal = (user) => {
    setRejectUser(user);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const confirmRejectKYC = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection.');
      return;
    }
    try {
      setLoading(true);
      const result = await authService.verifyKYC(rejectUser._id, false, rejectReason);
      if (result.success) {
        alert('KYC rejected successfully');
        setShowRejectModal(false);
        setRejectUser(null);
        setRejectReason('');
        await loadAdminData();
      } else {
        alert('Failed to reject KYC: ' + result.error);
      }
    } catch (error) {
      console.error('Error rejecting KYC:', error);
      alert('Failed to reject KYC');
    } finally {
      setLoading(false);
    }
  };

  // ==================== User Actions ====================

  const viewUserDetails = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleWarnUser = async (user) => {
    const warningMessage = prompt(`Warning ${user.fullName}:\n\nEnter warning reason:`);
    if (warningMessage) {
      try {
        setLoading(true);
        const result = await authService.warnUser(user._id, warningMessage);
        if (result.success) {
          alert(`Warning issued to ${user.fullName}`);
          await loadAdminData();
        } else {
          alert('Failed to warn user: ' + result.error);
        }
      } catch (error) {
        console.error('Error warning user:', error);
        alert('Failed to warn user');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBanUser = (user) => {
    setSelectedUser(user);
    setBanReason('');
    setShowBanModal(true);
  };

  const confirmBanUser = async () => {
    if (!banReason.trim()) {
      alert('Please provide a reason for the ban.');
      return;
    }
    try {
      setLoading(true);
      const result = await authService.banUser(selectedUser._id, banReason);
      if (result.success) {
        alert(`${selectedUser.fullName} has been banned`);
        setShowBanModal(false);
        setBanReason('');
        setSelectedUser(null);
        await loadAdminData();
      } else {
        alert('Failed to ban user: ' + result.error);
      }
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Failed to ban user');
    } finally {
      setLoading(false);
    }
  };

  const handleUnbanUser = async (user) => {
    if (window.confirm(`Are you sure you want to unban ${user.fullName}?`)) {
      try {
        setLoading(true);
        const result = await authService.unbanUser(user._id);
        if (result.success) {
          alert(`${user.fullName} has been unbanned`);
          await loadAdminData();
        } else {
          alert('Failed to unban user: ' + result.error);
        }
      } catch (error) {
        console.error('Error unbanning user:', error);
        alert('Failed to unban user');
      } finally {
        setLoading(false);
      }
    }
  };

  // ==================== Image Modal ====================

  const openImageModal = (imageSrc, title) => {
    setImageModalData({ src: imageSrc, title });
  };

  const closeImageModal = () => {
    setImageModalData(null);
  };

  // ==================== Helpers ====================

  const getKYCImageUrl = (user, type) => {
    const docs = user.kycDocuments;
    if (!docs) return null;

    if (type === 'id') {
      return docs.idImageUrl || docs.ipfsData?.idImageUrl ||
        (docs.idImageIPFS ? `https://gateway.pinata.cloud/ipfs/${docs.idImageIPFS}` : null);
    }
    if (type === 'selfie') {
      return docs.selfieImageUrl || docs.ipfsData?.selfieImageUrl ||
        (docs.selfieImageIPFS ? `https://gateway.pinata.cloud/ipfs/${docs.selfieImageIPFS}` : null);
    }
    return null;
  };

  const getFilteredUsers = () => {
    return users.filter(user => {
      const matchesSearch =
        user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.walletAddress?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter =
        filterStatus === 'all' ||
        (filterStatus === 'verified' && user.kycVerified) ||
        (filterStatus === 'pending' && user.kycStatus === 'pending' && !user.kycVerified) ||
        (filterStatus === 'rejected' && user.kycStatus === 'rejected') ||
        (filterStatus === 'banned' && user.status === 'banned');
      return matchesSearch && matchesFilter;
    });
  };

  // ==================== Render ====================

  if (!isAdmin) {
    return (
      <div ref={adminPanelRef} className="admin-panel">
        <div className="access-denied">
          <div className="access-denied-content">
            <h2>Access Denied</h2>
            <p>You do not have administrator privileges.</p>
            <p>Contact the system administrator for access.</p>
          </div>
        </div>
      </div>
    );
  }

  const pendingKYCUsers = users.filter(u => u.kycStatus === 'pending' && !u.kycVerified && u.kycDocuments?.submittedAt);
  const verifiedKYCUsers = users.filter(u => u.kycVerified);
  const rejectedKYCUsers = users.filter(u => u.kycStatus === 'rejected');

  return (
    <div ref={adminPanelRef} className="admin-panel">
      <div className="admin-header">
        <h1 className="admin-title">Admin Dashboard</h1>
        <div className="admin-user-info">
          <span className="admin-badge">Administrator</span>
          <span className="admin-address">{currentUser?.email}</span>
        </div>
      </div>

      <div className="admin-tabs">
        <button
          className={`tab-btn fade-in-button delay-1 ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`tab-btn fade-in-button delay-2 ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          User Management
        </button>
        <button
          className={`tab-btn fade-in-button delay-4 ${activeTab === 'kyc' ? 'active' : ''}`}
          onClick={() => setActiveTab('kyc')}
        >
          KYC Management
        </button>
        <button
          className={`tab-btn fade-in-button delay-1 ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          System Settings
        </button>
      </div>

      <div className="admin-content">
        {/* ==================== Dashboard Tab ==================== */}
        {activeTab === 'dashboard' && (
          <div className="admin-dashboard">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-value">{adminStats.totalUsers}</div>
                <div className="stat-label">Total Users</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🎨</div>
                <div className="stat-value">{adminStats.totalArtworks}</div>
                <div className="stat-label">Total Artworks</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">⏳</div>
                <div className="stat-value">{adminStats.pendingKYC}</div>
                <div className="stat-label">Pending KYC</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">✅</div>
                <div className="stat-value">{verifiedKYCUsers.length}</div>
                <div className="stat-label">Verified Users</div>
              </div>
            </div>

            <div className="admin-actions">
              <button className="admin-action-btn" onClick={() => setActiveTab('kyc')}>
                Manage KYC Requests
              </button>
              <button className="admin-action-btn" onClick={() => setActiveTab('users')}>
                Manage Users
              </button>
              <button className="admin-action-btn" onClick={loadAdminData} disabled={loading}>
                Refresh Data
              </button>
            </div>
          </div>
        )}

        {/* ==================== Users Tab ==================== */}
        {activeTab === 'users' && (
          <div className="admin-users">
            <div className="users-header">
              <h3>User Management</h3>
              <div className="users-controls">
                <button
                  className="refresh-btn"
                  onClick={loadAdminData}
                  disabled={loading}
                >
                  Refresh
                </button>
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Status</option>
                  <option value="verified">KYC Verified</option>
                  <option value="pending">KYC Pending</option>
                  <option value="rejected">KYC Rejected</option>
                  <option value="banned">Banned</option>
                </select>
              </div>
            </div>
            <div className="users-table">
              <div className="table-header">
                <span>Name</span>
                <span>Email</span>
                <span>Wallet</span>
                <span>KYC Status</span>
                <span>Account Status</span>
                <span>Join Date</span>
                <span>Actions</span>
              </div>
              {getFilteredUsers().map(user => (
                <div key={user._id} className={`table-row ${user.status === 'banned' ? 'banned-row' : ''}`}>
                  <span className="user-name">
                    {user.fullName || 'N/A'}
                    {user.isAdmin && <span className="admin-badge-small">Admin</span>}
                  </span>
                  <span className="user-email">{user.email || 'N/A'}</span>
                  <span className="user-address">
                    {user.walletAddress ? `${user.walletAddress.slice(0, 8)}...` : 'N/A'}
                  </span>
                  <span className={`kyc-status ${user.kycVerified ? 'verified' : user.kycStatus || 'pending'}`}>
                    {user.kycVerified ? 'Verified' : user.kycStatus === 'rejected' ? 'Rejected' : 'Pending'}
                  </span>
                  <span className={`account-status ${user.status || 'active'}`}>
                    {user.status === 'banned' ? 'BANNED' : user.status || 'Active'}
                  </span>
                  <span>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</span>
                  <div className="user-actions">
                    <button
                      className="action-btn view"
                      onClick={() => viewUserDetails(user)}
                    >
                      View
                    </button>
                    {!user.isAdmin && user.status !== 'banned' && (
                      <>
                        <button
                          className="action-btn warn"
                          onClick={() => handleWarnUser(user)}
                        >
                          Warn
                        </button>
                        <button
                          className="action-btn ban"
                          onClick={() => handleBanUser(user)}
                        >
                          Ban
                        </button>
                      </>
                    )}
                    {user.status === 'banned' && (
                      <button
                        className="action-btn unban"
                        onClick={() => handleUnbanUser(user)}
                      >
                        Unban
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {getFilteredUsers().length === 0 && (
                <div className="no-users">
                  <p>No users found matching your criteria.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== KYC Tab ==================== */}
        {activeTab === 'kyc' && (
          <div className="admin-kyc">
            <div className="kyc-header">
              <h3>KYC Management</h3>
              <div className="kyc-stats">
                <div className="kyc-stat">
                  <span className="stat-number">{pendingKYCUsers.length}</span>
                  <span className="stat-label">Pending</span>
                </div>
                <div className="kyc-stat">
                  <span className="stat-number">{verifiedKYCUsers.length}</span>
                  <span className="stat-label">Verified</span>
                </div>
                <div className="kyc-stat">
                  <span className="stat-number">{rejectedKYCUsers.length}</span>
                  <span className="stat-label">Rejected</span>
                </div>
              </div>
              <button className="refresh-btn" onClick={loadAdminData} disabled={loading}>
                Refresh
              </button>
            </div>

            <div className="kyc-requests">
              {pendingKYCUsers.length === 0 ? (
                <div className="no-kyc-requests">
                  <h4>No Pending KYC Requests</h4>
                  <p>All KYC submissions have been reviewed.</p>
                </div>
              ) : (
                pendingKYCUsers.map(user => {
                  const idImageUrl = getKYCImageUrl(user, 'id');
                  const selfieImageUrl = getKYCImageUrl(user, 'selfie');

                  return (
                    <div key={user._id} className="kyc-request-card">
                      <div className="kyc-user-info">
                        <div className="user-avatar">
                          <span>{user.fullName ? user.fullName.charAt(0).toUpperCase() : '?'}</span>
                        </div>
                        <div className="user-details">
                          <h4>{user.fullName || 'Unknown User'}</h4>
                          <p className="user-email">{user.email}</p>
                          <p className="user-address">
                            Wallet: {user.walletAddress ? `${user.walletAddress.slice(0, 12)}...` : 'N/A'}
                          </p>
                          <p className="join-date">
                            Submitted: {user.kycDocuments?.submittedAt
                              ? new Date(user.kycDocuments.submittedAt).toLocaleDateString()
                              : 'N/A'}
                          </p>
                          <p className="doc-type">
                            Document Type: {user.kycDocuments?.documentType || 'government_id'}
                          </p>
                          <span className="kyc-status pending">Pending Verification</span>
                        </div>
                      </div>

                      <div className="kyc-documents">
                        <h5>Submitted Documents</h5>
                        <div className="document-images">
                          <div className="document-item">
                            <h6>ID Document</h6>
                            <div className="document-preview">
                              {idImageUrl ? (
                                <img
                                  src={idImageUrl}
                                  alt="ID Document"
                                  className="kyc-image"
                                  onClick={() => openImageModal(idImageUrl, 'ID Document')}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <div className="no-document" style={{ display: idImageUrl ? 'none' : 'flex' }}>
                                <p>{user.kycDocuments?.idImageIPFS
                                  ? `IPFS: ${user.kycDocuments.idImageIPFS.substring(0, 16)}...`
                                  : 'No ID document uploaded'}</p>
                              </div>
                            </div>
                          </div>

                          <div className="document-item">
                            <h6>Selfie Photo</h6>
                            <div className="document-preview">
                              {selfieImageUrl ? (
                                <img
                                  src={selfieImageUrl}
                                  alt="Selfie"
                                  className="kyc-image"
                                  onClick={() => openImageModal(selfieImageUrl, 'Selfie Photo')}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <div className="no-document" style={{ display: selfieImageUrl ? 'none' : 'flex' }}>
                                <p>{user.kycDocuments?.selfieImageIPFS
                                  ? `IPFS: ${user.kycDocuments.selfieImageIPFS.substring(0, 16)}...`
                                  : 'No selfie uploaded'}</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {user.kycDocuments?.verificationResult && (
                          <div className="verification-details">
                            <h6>AI Verification Results</h6>
                            <div className="verification-grid">
                              {user.kycDocuments.verificationResult.documentVerification && (
                                <div className="verification-item">
                                  <span>Document Verification:</span>
                                  <span className={`status ${user.kycDocuments.verificationResult.documentVerification?.isValid ? 'success' : 'warning'}`}>
                                    {user.kycDocuments.verificationResult.documentVerification?.confidence?.toFixed(1)}% confidence
                                  </span>
                                </div>
                              )}
                              {user.kycDocuments.verificationResult.faceVerification && (
                                <div className="verification-item">
                                  <span>Face Match:</span>
                                  <span className={`status ${user.kycDocuments.verificationResult.faceVerification?.isMatch ? 'success' : 'warning'}`}>
                                    {user.kycDocuments.verificationResult.faceVerification?.similarity?.toFixed(1)}% similarity
                                  </span>
                                </div>
                              )}
                              {user.kycDocuments.verificationResult.riskScore !== undefined && (
                                <div className="verification-item">
                                  <span>Risk Score:</span>
                                  <span className={`status ${user.kycDocuments.verificationResult.riskScore < 30 ? 'success' : 'warning'}`}>
                                    {user.kycDocuments.verificationResult.riskScore?.toFixed(1)}% risk
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="kyc-actions">
                        <button
                          className="kyc-btn approve"
                          onClick={() => handleKYCApproval(user._id)}
                          disabled={loading}
                        >
                          Approve KYC
                        </button>
                        <button
                          className="kyc-btn reject"
                          onClick={() => openRejectModal(user)}
                          disabled={loading}
                        >
                          Reject KYC
                        </button>
                        <button
                          className="kyc-btn review"
                          onClick={() => viewUserDetails(user)}
                        >
                          Review Details
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Verified Users Section */}
            {verifiedKYCUsers.length > 0 && (
              <div className="kyc-section">
                <h4 className="section-title">Verified Users ({verifiedKYCUsers.length})</h4>
                <div className="kyc-verified-list">
                  {verifiedKYCUsers.map(user => (
                    <div key={user._id} className="kyc-verified-item">
                      <span className="user-name">{user.fullName}</span>
                      <span className="user-email">{user.email}</span>
                      <span className="kyc-status verified">Verified</span>
                      <span className="verified-date">
                        {user.kycDocuments?.verifiedAt
                          ? new Date(user.kycDocuments.verifiedAt).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rejected Users Section */}
            {rejectedKYCUsers.length > 0 && (
              <div className="kyc-section">
                <h4 className="section-title">Rejected Users ({rejectedKYCUsers.length})</h4>
                <div className="kyc-rejected-list">
                  {rejectedKYCUsers.map(user => (
                    <div key={user._id} className="kyc-rejected-item">
                      <span className="user-name">{user.fullName}</span>
                      <span className="user-email">{user.email}</span>
                      <span className="kyc-status rejected">Rejected</span>
                      <span className="rejection-reason">
                        {user.kycDocuments?.rejectionReason || 'No reason provided'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== System Tab ==================== */}
        {activeTab === 'system' && (
          <div className="admin-system">
            <h3>System Settings</h3>
            <div className="settings-grid">
              <div className="settings-card">
                <h4>Platform Settings</h4>
                <div className="setting-item">
                  <label>Maintenance Mode</label>
                  <button className="toggle-btn">Off</button>
                </div>
                <div className="setting-item">
                  <label>New User Registration</label>
                  <button className="toggle-btn active">On</button>
                </div>
                <div className="setting-item">
                  <label>KYC Required for Trading</label>
                  <button className="toggle-btn active">On</button>
                </div>
              </div>
              <div className="settings-card">
                <h4>Fee Configuration</h4>
                <div className="setting-item">
                  <label>Platform Fee (%)</label>
                  <input type="number" defaultValue="2.5" className="setting-input" />
                </div>
                <div className="setting-item">
                  <label>Minimum Listing Price (ETH)</label>
                  <input type="number" defaultValue="0.01" className="setting-input" />
                </div>
              </div>
              <div className="settings-card">
                <h4>Security Settings</h4>
                <div className="setting-item">
                  <label>Two-Factor Authentication</label>
                  <button className="toggle-btn active">On</button>
                </div>
                <div className="setting-item">
                  <label>Session Timeout (minutes)</label>
                  <input type="number" defaultValue="30" className="setting-input" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="admin-loading">
          <div className="loading-spinner"></div>
          <p>Processing...</p>
        </div>
      )}

      {/* Image Modal */}
      {imageModalData && (
        <div className="image-modal-overlay" onClick={closeImageModal}>
          <div className="image-modal" onClick={(e) => e.stopPropagation()}>
            <div className="image-modal-header">
              <h3>{imageModalData.title}</h3>
              <button className="close-btn" onClick={closeImageModal}>x</button>
            </div>
            <div className="image-modal-body">
              <img src={imageModalData.src} alt={imageModalData.title} />
            </div>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="user-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>User Details</h3>
              <button className="close-btn" onClick={() => setShowUserModal(false)}>x</button>
            </div>
            <div className="modal-content">
              <div className="user-info-grid">
                <div className="info-item">
                  <label>Full Name:</label>
                  <span>{selectedUser.fullName || 'N/A'}</span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{selectedUser.email || 'N/A'}</span>
                </div>
                <div className="info-item">
                  <label>Wallet Address:</label>
                  <span className="address-text">{selectedUser.walletAddress || 'N/A'}</span>
                </div>
                <div className="info-item">
                  <label>KYC Status:</label>
                  <span className={`kyc-status ${selectedUser.kycVerified ? 'verified' : selectedUser.kycStatus || 'pending'}`}>
                    {selectedUser.kycVerified ? 'Verified' : selectedUser.kycStatus === 'rejected' ? 'Rejected' : 'Pending'}
                  </span>
                </div>
                <div className="info-item">
                  <label>Account Status:</label>
                  <span className={`user-status ${selectedUser.status || 'active'}`}>
                    {selectedUser.status || 'Active'}
                  </span>
                </div>
                <div className="info-item">
                  <label>Role:</label>
                  <span>{selectedUser.isAdmin ? 'Admin' : 'User'}</span>
                </div>
                <div className="info-item">
                  <label>Join Date:</label>
                  <span>{selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : 'N/A'}</span>
                </div>
                <div className="info-item">
                  <label>Last Login:</label>
                  <span>{selectedUser.lastLogin ? new Date(selectedUser.lastLogin).toLocaleDateString() : 'Never'}</span>
                </div>
                <div className="info-item">
                  <label>Login Count:</label>
                  <span>{selectedUser.loginCount || 0}</span>
                </div>
                {selectedUser.warnings && selectedUser.warnings.length > 0 && (
                  <div className="info-item warnings-section">
                    <label>Warnings ({selectedUser.warnings.length}):</label>
                    <div className="warnings-list">
                      {selectedUser.warnings.map((warning, index) => (
                        <div key={index} className="warning-item">
                          <strong>{warning.date ? new Date(warning.date).toLocaleDateString() : 'N/A'}:</strong> {warning.reason}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {selectedUser.status === 'banned' && (
                  <div className="info-item ban-section">
                    <label>Ban Information:</label>
                    <div className="ban-details">
                      <p><strong>Banned on:</strong> {selectedUser.bannedAt ? new Date(selectedUser.bannedAt).toLocaleDateString() : 'N/A'}</p>
                      <p><strong>Reason:</strong> {selectedUser.banReason || 'No reason provided'}</p>
                    </div>
                  </div>
                )}

                {/* KYC Documents in User Details */}
                {selectedUser.kycDocuments && (
                  <div className="info-item kyc-docs-section">
                    <label>KYC Documents:</label>
                    <div className="kyc-docs-preview">
                      {getKYCImageUrl(selectedUser, 'id') && (
                        <div className="doc-thumb">
                          <p>ID Document</p>
                          <img
                            src={getKYCImageUrl(selectedUser, 'id')}
                            alt="ID"
                            onClick={() => openImageModal(getKYCImageUrl(selectedUser, 'id'), 'ID Document')}
                          />
                        </div>
                      )}
                      {getKYCImageUrl(selectedUser, 'selfie') && (
                        <div className="doc-thumb">
                          <p>Selfie</p>
                          <img
                            src={getKYCImageUrl(selectedUser, 'selfie')}
                            alt="Selfie"
                            onClick={() => openImageModal(getKYCImageUrl(selectedUser, 'selfie'), 'Selfie Photo')}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ban User Modal */}
      {showBanModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowBanModal(false)}>
          <div className="ban-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ban User: {selectedUser.fullName}</h3>
              <button className="close-btn" onClick={() => setShowBanModal(false)}>x</button>
            </div>
            <div className="modal-content">
              <div className="ban-warning">
                <p>You are about to ban this user from the platform.</p>
                <p>This action will prevent them from accessing their account and participating in the marketplace.</p>
              </div>
              <div className="ban-form">
                <label htmlFor="banReason">Reason for ban:</label>
                <textarea
                  id="banReason"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Enter the reason for banning this user..."
                  rows="4"
                  required
                />
              </div>
              <div className="modal-actions">
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setShowBanModal(false);
                    setBanReason('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn-ban"
                  onClick={confirmBanUser}
                  disabled={!banReason.trim() || loading}
                >
                  Ban User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject KYC Modal */}
      {showRejectModal && rejectUser && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="ban-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reject KYC: {rejectUser.fullName}</h3>
              <button className="close-btn" onClick={() => setShowRejectModal(false)}>x</button>
            </div>
            <div className="modal-content">
              <div className="ban-warning">
                <p>You are about to reject this user's KYC submission.</p>
                <p>They will need to re-submit their documents.</p>
              </div>
              <div className="ban-form">
                <label htmlFor="rejectReason">Reason for rejection:</label>
                <textarea
                  id="rejectReason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter the reason for rejecting KYC..."
                  rows="4"
                  required
                />
              </div>
              <div className="modal-actions">
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn-ban"
                  onClick={confirmRejectKYC}
                  disabled={!rejectReason.trim() || loading}
                >
                  Reject KYC
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
