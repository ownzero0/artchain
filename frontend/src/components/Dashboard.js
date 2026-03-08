import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { TextPlugin } from 'gsap/TextPlugin';
import AddPaintingModal from './AddPaintingModal';
import './DashboardBackground.css';

gsap.registerPlugin(TextPlugin);

const Dashboard = ({
  paintingsCount,
  totalValue,
  account,
  balance,
  onShowGallery,
  onAddPainting,
  loading,
  currentUser,
  handleLogout,
  artworks,
  contract,
  isKYCVerified,
  loadArtworks,
  setLoading
}) => {
  const navigate = useNavigate();
  const [showAddModal, setShowAddModal] = useState(false);

  // refs for GSAP animations
  const dashboardRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const featuresRef = useRef([]);
  const terminalRef = useRef(null);
  const asciiBackgroundRef = useRef(null);
  const ethTrackerRef = useRef(null);

  const isAdmin = currentUser?.isAdmin === true;

  const [adminStats, setAdminStats] = useState({ totalUsers: 0, pendingKYC: 0, totalArtworks: 0 });

  // aSCII art characters for background animation
  const asciiChars = [
    '🎨', '🖌️', '✨', '*', '·', '/', '\\', '|', '-', '+', '×', '○', '◦', '▪', '▫', '□', '■',
    '$', '#', '@', '%', '&', '~', '^', '`', "'", '"', ':', ';', '<', '>', '?', '!',
    'A', 'R', 'T', 'C', 'H', 'A', 'I', 'N', '🔗', '⚡', '💎', '🔒', '🌐', '📈', '🔍'
  ];

  // eTH tracker data for shuffling animation
  const ethTrackerData = isAdmin ? [
    `ArtChain Admin Panel | System Online 🟢`,
    `Users: ${adminStats.totalUsers} | Artworks: ${adminStats.totalArtworks}`,
    `Pending KYC: ${adminStats.pendingKYC} | Status: Active`,
    `ETH/USD: $2,500.00 | Gas: 15 gwei`,
    `Platform Status: Operational ✅`,
  ] : [
    `ETH: ${balance} | $${(parseFloat(balance) * 2500).toFixed(2)}`,
    `Balance: ${balance} ETH | ↑ 2.3%`,
    `Portfolio: $${(parseFloat(balance) * 2500).toFixed(2)} | 24h: +$125.50`,
    `ETH/USD: $2,500.00 | Gas: 15 gwei`,
    `Your ETH: ${balance} | Market: Bullish 📈`,
    `Value: $${(parseFloat(balance) * 2500).toFixed(2)} | Change: +4.2%`,
    `Balance: ${balance} ETH | Status: Connected 🟢`
  ];

  // terminal-style text arrays for shuffling animation
  const terminalTexts = isAdmin ? [
    `Admin: ${currentUser?.fullName || 'Admin'} | Role: Administrator`,
    "🔒 Security & Ownership: Immutable blockchain records ensure authentic provenance",
    "Each artwork gets a unique NFT certificate of authenticity",
    "Anti-fraud protection through blockchain verification",
    "⚡ Technology & Innovation: Instant, secure transactions without intermediaries",
    "Complete ownership and transaction history",
    "AI-powered authenticity verification",
    `Platform Users: ${adminStats.totalUsers} | Artworks: ${adminStats.totalArtworks}`,
    `Pending KYC Reviews: ${adminStats.pendingKYC} | System Status: Online`,
  ] : [
    `Balance: ${balance} ETH | Status: Connected`,
    "🔒 Security & Ownership: Immutable blockchain records ensure authentic provenance",
    "Each artwork gets a unique NFT certificate of authenticity",
    "Anti-fraud protection through blockchain verification",
    "💎 Trading & Investment: Fractional ownership of high-value artworks",
    "Global marketplace connecting collectors worldwide",
    "Real-time portfolio performance tracking",
    "⚡ Technology & Innovation: Instant, secure transactions without intermediaries",
    "Complete ownership and transaction history",
    "AI-powered authenticity verification",
    "🌐 Global Reach: Connect with artists and collectors worldwide in our decentralized marketplace",
    "📈 Investment Tracking: Monitor your art portfolio's performance and market trends in real-time",
    "🔍 Transparent History: Every artwork comes with complete provenance and transaction history",
    `Wallet: ${account?.slice(0, 6)}...${account?.slice(-4)} | Network: Ethereum`,
    `User: ${currentUser?.fullName || 'Anonymous'} | KYC: ${currentUser?.kycVerified ? 'Verified' : 'Pending'}`,
    `ETH Balance: ${balance} | Portfolio Value: $${(parseFloat(balance) * 2500).toFixed(2)}`
  ];

  useEffect(() => {
    // dashboard fade-in animation
    if (dashboardRef.current) {
      gsap.fromTo(dashboardRef.current,
        {
          opacity: 0,
          y: 30,
          scale: 0.95
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.2,
          ease: "power2.out"
        }
      );
    }

    // initial animations when component mounts
    const tl = gsap.timeline({ delay: 0.3 });

    // animate title (simple fade-in since text is already set)
    if (titleRef.current) {
      tl.fromTo(titleRef.current,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out"
        }
      );
    }

    // animate subtitle after title
    if (subtitleRef.current) {
      tl.fromTo(subtitleRef.current,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out"
        },
        "-=0.5"
      );
    }

    // animate feature items with stagger
    if (featuresRef.current.length > 0) {
      tl.fromTo(featuresRef.current,
        { opacity: 0, x: -30 },
        {
          opacity: 1,
          x: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: "power2.out"
        },
        "-=0.3"
      );
    }

    // start terminal shuffling animation
    startTerminalAnimation();

    // start ETH tracker animation
    startEthTrackerAnimation();

    // create ASCII background
    createAsciiBackground();

    return () => {
      // kill the intro timeline
      tl.kill();
      // kill tweens on all ref elements
      gsap.killTweensOf([dashboardRef.current, titleRef.current, subtitleRef.current, featuresRef.current, terminalRef.current, asciiBackgroundRef.current, ethTrackerRef.current]);
      // kill all tweens on dynamically created ASCII char elements
      if (asciiBackgroundRef.current) {
        const chars = asciiBackgroundRef.current.querySelectorAll('.ascii-char');
        chars.forEach(char => gsap.killTweensOf(char));
        asciiBackgroundRef.current.innerHTML = '';
      }
    };
  }, []);

  const createAsciiBackground = () => {
    if (!asciiBackgroundRef.current) return;

    // clear existing content
    asciiBackgroundRef.current.innerHTML = '';

    // create ASCII characters
    for (let i = 0; i < 80; i++) {
      const char = document.createElement('span');
      char.className = 'ascii-char';
      char.textContent = asciiChars[Math.floor(Math.random() * asciiChars.length)];

      // random position
      char.style.left = Math.random() * 100 + '%';
      char.style.top = Math.random() * 100 + '%';

      asciiBackgroundRef.current.appendChild(char);

      // animate each character
      gsap.to(char, {
        duration: Math.random() * 3 + 2,
        y: Math.random() * 50 - 25,
        x: Math.random() * 50 - 25,
        rotation: Math.random() * 360,
        opacity: Math.random() * 0.3 + 0.1,
        repeat: -1,
        yoyo: true,
        delay: Math.random() * 2,
        ease: "power2.inOut"
      });

      // continuous character shuffling
      const shuffleChar = () => {
        char.textContent = asciiChars[Math.floor(Math.random() * asciiChars.length)];
        gsap.delayedCall(Math.random() * 3 + 1, shuffleChar);
      };
      gsap.delayedCall(Math.random() * 2, shuffleChar);
    }
  };

  const startTerminalAnimation = () => {
    if (!terminalRef.current) return;

    let currentIndex = 0;

    const animateTerminalText = () => {
      const nextIndex = (currentIndex + 1) % terminalTexts.length;

      // glitch effect before changing text
      gsap.to(terminalRef.current, {
        duration: 0.1,
        repeat: 3,
        yoyo: true,
        skewX: 2,
        ease: "power2.inOut",
        onComplete: () => {
          // change text with typing effect
          gsap.to(terminalRef.current, {
            text: {
              value: terminalTexts[nextIndex],
              delimiter: ""
            },
            duration: 2,
            ease: "none",
            onComplete: () => {
              currentIndex = nextIndex;
              // wait before starting next animation
              gsap.delayedCall(3, animateTerminalText);
            }
          });
        }
      });
    };

    // start the animation cycle
    gsap.delayedCall(2, animateTerminalText);
  };

  const startEthTrackerAnimation = () => {
    if (!ethTrackerRef.current) return;

    let currentIndex = 0;

    const animateEthTracker = () => {
      const nextIndex = (currentIndex + 1) % ethTrackerData.length;

      // glitch effect before changing text
      gsap.to(ethTrackerRef.current, {
        duration: 0.1,
        repeat: 2,
        yoyo: true,
        skewX: 1,
        ease: "power2.inOut",
        onComplete: () => {
          // change text with typing effect
          gsap.to(ethTrackerRef.current, {
            text: {
              value: ethTrackerData[nextIndex],
              delimiter: ""
            },
            duration: 1.5,
            ease: "none",
            onComplete: () => {
              currentIndex = nextIndex;
              // wait before starting next animation
              gsap.delayedCall(4, animateEthTracker);
            }
          });
        }
      });
    };

    // start the animation cycle
    gsap.delayedCall(1, animateEthTracker);
  };

  const handleAddArtworkClick = () => {
    setShowAddModal(true);
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAdminStats();
    }
  }, [isAdmin]);

  const fetchAdminStats = async () => {
    const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    const token = localStorage.getItem('artchain_token');
    try {
      // fetch user stats from backend
      const statsRes = await fetch(`${API_BASE_URL}/api/users/stats`, {
        headers: token ? { 'x-auth-token': token } : {},
      });
      const statsData = statsRes.ok ? await statsRes.json() : {};

      // fetch artworks count from backend
      const artworksRes = await fetch(`${API_BASE_URL}/api/artworks`);
      const artworksData = artworksRes.ok ? await artworksRes.json() : [];

      setAdminStats({
        totalUsers: statsData.totalUsers || 0,
        pendingKYC: statsData.kycPending || 0,
        totalArtworks: artworksData.length || 0,
      });
    } catch (err) {
      console.warn('Failed to fetch admin stats:', err);
    }
  };

  const handleUserManagement = () => {
    console.log('Navigating to User Management');
    navigate('/admin?tab=users');
  };

  const handleSystemSettings = () => {
    console.log('Navigating to System Settings');
    navigate('/admin?tab=system');
  };


  const handleKYCManagement = () => {
    console.log('Navigating to KYC Management');
    navigate('/admin?tab=kyc');
  };

  const handleArtworkModeration = () => {
    console.log('Navigating to Gallery for Content Moderation');
    navigate('/gallery');
  };

  return (
    <div ref={dashboardRef} className="dashboard-container">
      <div className="dashboard-content">
        {/* Enhanced About ArtChain Section with Terminal Animation */}
        <div className="dashboard-card about-section top-section">
          <div className="about-header-centered">
            <div className="artchain-logo">
              <div className="logo-container">
                <div className="logo-chain">⛓️</div>
                <div className="logo-art">🎨</div>
                <div className="logo-chain">⛓️</div>
              </div>
              <div className="logo-text-container">
                <span className="logo-art-text">Art</span>
                <span className="logo-chain-text">Chain</span>
              </div>
            </div>
            <h2 ref={titleRef} className="dashboard-title terminal-title">About ArtChain</h2>
            <p ref={subtitleRef} className="dashboard-subtitle">Decentralized Art Authentication & Trading Platform</p>
          </div>

          <div className="terminal-full-width">
            <div className="terminal-container">
              <div className="terminal-header">
                <div className="terminal-controls">
                  <span className="terminal-dot red"></span>
                  <span className="terminal-dot yellow"></span>
                  <span className="terminal-dot green"></span>
                </div>
                <span className="terminal-title-bar">ArtChain Terminal v2.0</span>
                <div className="eth-tracker">
                  <span ref={ethTrackerRef} className="eth-tracker-text">{isAdmin ? `Admin Panel | System Online` : `ETH: ${balance} | $${(parseFloat(balance) * 2500).toFixed(2)}`}</span>
                </div>
              </div>
              <div className="terminal-body">
                <div ref={asciiBackgroundRef} className="ascii-background"></div>
                <div className="terminal-line">
                  <span className="terminal-prompt">artchain@blockchain:~$</span>
                  <span ref={terminalRef} className="terminal-text">Initializing ArtChain platform...</span>
                  <span className="terminal-cursor">|</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          {/* Action Buttons Section */}
          <div className="dashboard-card action-buttons">
            <h2 className="dashboard-title">Quick Actions</h2>
            <div className="button-grid">
              {isAdmin ? (
                <>
                  <button className="action-button admin fade-in-button delay-1" onClick={handleUserManagement}>
                    👥 User Management
                  </button>
                  <button className="action-button admin fade-in-button delay-2" onClick={handleSystemSettings}>
                    ⚙️ System Settings
                  </button>
                  <button className="action-button admin fade-in-button delay-3" onClick={handleArtworkModeration}>
                    🎨 Content Moderation
                  </button>
                  <button className="action-button admin fade-in-button delay-4" onClick={handleKYCManagement}>
                    🔐 KYC Management
                  </button>
                </>
              ) : (
                <>
                  <button className="action-button user fade-in-button delay-1" onClick={onShowGallery}>
                    🖼️ View Gallery
                  </button>
                  <button className="action-button user fade-in-button delay-2" onClick={handleAddArtworkClick}>
                    ➕ Add Artwork
                  </button>
                  <button className="action-button user fade-in-button delay-3" onClick={() => navigate('/marketplace')}>
                    🏪 Marketplace
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stats Section */}
          <div className="dashboard-card stats-card">
            <h2 className="dashboard-title">Platform Stats</h2>
            <div className="stats-grid">
              {isAdmin ? (
                <>
                  <div className="stat-item">
                    <span className="stat-number">{adminStats.totalUsers}</span>
                    <span className="stat-label">Total Users</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">{adminStats.totalArtworks}</span>
                    <span className="stat-label">Artworks</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">{adminStats.pendingKYC}</span>
                    <span className="stat-label">Pending KYC</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="stat-item">
                    <span className="stat-number">{paintingsCount}</span>
                    <span className="stat-label">Your Artworks</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">{balance}</span>
                    <span className="stat-label">ETH Balance</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">{currentUser?.kycVerified ? 'Yes' : 'No'}</span>
                    <span className="stat-label">KYC Verified</span>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Add Artwork Modal */}
      {showAddModal && (
        <AddPaintingModal
          contract={contract}
          account={account}
          isKYCVerified={isKYCVerified}
          currentUser={currentUser}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            loadArtworks && loadArtworks();
          }}
          loading={loading}
          setLoading={setLoading}
        />
      )}
    </div>
  );
};

export default Dashboard;