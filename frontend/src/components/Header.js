import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import KYCVerification from './KYCVerification';
import authService from '../services/authService';
import './Header.css';

const Header = ({ account, balance, isKYCVerified, setIsKYCVerified, contract, connectWallet, currentUser, handleLogout }) => {
  const location = useLocation();
  const [showKYCModal, setShowKYCModal] = useState(false);
  const [walletExpanded, setWalletExpanded] = useState(false);

  const isAdmin = currentUser?.isAdmin === true;

  const handleKYCVerification = async (kycData) => {
    try {
      // submit KYC data to backend so admin can review it
      await authService.submitKYC({
        ipfsData: kycData?.ipfsData || null,
        verificationResult: kycData?.verificationResult || null,
        documentType: kycData?.documentType || 'government_id',
        verified: false,
      });

      setShowKYCModal(false);

      // update localStorage to reflect pending status
      const authData = JSON.parse(localStorage.getItem('artchain_auth') || '{}');
      authData.kycStatus = 'pending_review';
      authData.kycVerified = false;
      localStorage.setItem('artchain_auth', JSON.stringify(authData));
    } catch (error) {
      console.error('Error submitting KYC:', error);
      setShowKYCModal(false);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="main-header">
        <div className="header-container">
          <Link to="/dashboard" className="logo">
            <span className="logo-icon">🎨</span>
            <span className="logo-text">ArtChain</span>
          </Link>

          <nav className="main-nav">
            <Link 
              to="/dashboard" 
              className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
            >
              <span className="nav-icon">📊</span>
              Dashboard
            </Link>
            <Link 
              to="/gallery" 
              className={`nav-link ${isActive('/gallery') ? 'active' : ''}`}
            >
              <span className="nav-icon">🖼️</span>
              Gallery
            </Link>
            <Link 
              to="/marketplace" 
              className={`nav-link ${isActive('/marketplace') ? 'active' : ''}`}
            >
              <span className="nav-icon">🏪</span>
              Marketplace
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
              >
                <span className="nav-icon">🛠️</span>
                Admin
              </Link>
            )}
          </nav>

          <div className="header-controls">
            {!isKYCVerified && account && !isAdmin && currentUser?.kycStatus !== 'pending_review' && (
              <button className="kyc-btn" onClick={() => setShowKYCModal(true)}>
                <span className="kyc-icon">🔐</span>
                Complete KYC
              </button>
            )}
            {!isKYCVerified && !isAdmin && currentUser?.kycStatus === 'pending_review' && (
              <span className="kyc-pending-badge">
                <span className="pending-icon">⏳</span>
                KYC Pending
              </span>
            )}
            {(isKYCVerified || isAdmin) && (
              <span className="kyc-verified-badge">
                <span className="verified-icon">✅</span>
                {isAdmin ? 'Admin' : 'KYC Verified'}
              </span>
            )}
            {!isAdmin && (
              <div className="wallet-info">
                <button
                  className={`wallet-connect-btn ${walletExpanded ? 'expanded' : ''} ${account ? 'connected' : ''}`}
                  onClick={async (e) => {
                    e.preventDefault();
                    if (!account) {
                      const result = await connectWallet();
                      if (result && !result.success) {
                        alert(result.error);
                      }
                    } else {
                      setWalletExpanded(!walletExpanded);
                    }
                  }}
                >
                  <div className="wallet-content">
                    <span className="wallet-icon">⚡</span>
                    <span className="wallet-address">
                      {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Connect Wallet'}
                    </span>
                    {account && walletExpanded && (
                      <div className="wallet-details">
                        <div className="balance-section">
                          <span className="balance-label">Balance:</span>
                          <span className="balance-amount">{balance} ETH</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {account && (
                    <span className={`expand-arrow ${walletExpanded ? 'rotated' : ''}`}>
                      ▼
                    </span>
                  )}
                </button>
              </div>
            )}
            {currentUser && (
              <button className="logout-btn" onClick={handleLogout}>
                <span className="logout-icon">🚪</span>
                Logout
              </button>
            )}
          </div>
        </div>
      </header>

      {showKYCModal && (
        <KYCVerification
          onVerificationComplete={handleKYCVerification}
          onClose={() => setShowKYCModal(false)}
          userId={currentUser?.id}
        />
      )}
    </>
  );
};

export default Header;