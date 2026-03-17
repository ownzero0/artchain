import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import AddPaintingModal from './AddPaintingModal';
import ArtworkCard from './ArtworkCard';
import SellModal from './SellModal';
import SearchFilter from './SearchFilter';
import authService from '../services/authService';
import './Gallery.css';
import './DashboardBackground.css';

const Gallery = ({
  artworks,
  contract,
  account,
  isKYCVerified,
  loadArtworks,
  loading,
  setLoading,
  currentUser
}) => {
  // check if current user is admin
  const isAdmin = currentUser?.isAdmin === true;
  const [showAddModal, setShowAddModal] = useState(false);
  const [filteredArtworks, setFilteredArtworks] = useState([]);
  const [selectedArtwork, setSelectedArtwork] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [sellArtwork, setSellArtwork] = useState(null);
  const galleryRef = useRef(null);

  // split artworks: created by user vs purchased from marketplace
  const createdArtworks = filteredArtworks.filter(a =>
    a.creatorWalletAddress && account &&
    a.creatorWalletAddress.toLowerCase() === account.toLowerCase()
  );
  // owned = current owner is this user but they didn't originally create it, and not currently listed for sale
  const ownedArtworks = filteredArtworks.filter(a => {
    if (!account) return false;
    const isOwner = a.owner && a.owner.toLowerCase() === account.toLowerCase();
    const isCreator = a.creatorWalletAddress && a.creatorWalletAddress.toLowerCase() === account.toLowerCase();
    return isOwner && !isCreator && !a.isForSale;
  });

  useEffect(() => {
    // gallery page fade-in animation
    if (galleryRef.current) {
      gsap.fromTo(galleryRef.current,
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

    setFilteredArtworks([...artworks]);

    // animate gallery items on load (with delay)
    gsap.fromTo('.artwork-card',
      {
        opacity: 0,
        y: 50,
        scale: 0.9
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out"
      }
    );

    // animate the plus sign continuously
    gsap.to('.animated-plus', {
      rotation: 360,
      duration: 8,
      ease: "none",
      repeat: -1
    });

    gsap.to('.animated-plus', {
      scale: 1.1,
      duration: 2,
      ease: "power2.inOut",
      yoyo: true,
      repeat: -1
    });

    // animate the container on hover
    const handlePlusHover = () => {
      gsap.to('.animated-plus-container', {
        scale: 1.05,
        duration: 0.3,
        ease: "power2.out"
      });
    };

    const handlePlusLeave = () => {
      gsap.to('.animated-plus-container', {
        scale: 1,
        duration: 0.3,
        ease: "power2.out"
      });
    };

    const plusContainer = document.querySelector('.animated-plus-container');
    if (plusContainer) {
      plusContainer.addEventListener('mouseenter', handlePlusHover);
      plusContainer.addEventListener('mouseleave', handlePlusLeave);

      return () => {
        plusContainer.removeEventListener('mouseenter', handlePlusHover);
        plusContainer.removeEventListener('mouseleave', handlePlusLeave);
      };
    }

    // listen for storage changes to refresh artwork data
    const handleStorageChange = (e) => {
      if (e.key === 'artchain_artworks') {
        // reload artworks when localStorage changes
        loadArtworks && loadArtworks();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [artworks, loadArtworks]);

  const handleSearch = (searchTerm, filters) => {
    let filtered = [...artworks];

    // search by title, artist, or description
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(artwork =>
        (artwork.title || '').toLowerCase().includes(term) ||
        (artwork.artist || '').toLowerCase().includes(term) ||
        (artwork.description || '').toLowerCase().includes(term)
      );
    }

    // filter by collection
    if (filters.collection && filters.collection !== 'all') {
      filtered = filtered.filter(artwork =>
        artwork.collection && artwork.collection.toLowerCase() === filters.collection.toLowerCase()
      );
    }

    // filter by authentication status
    if (filters.authenticated !== 'all') {
      const isAuthenticated = filters.authenticated === 'authenticated';
      filtered = filtered.filter(artwork => artwork.aiVerified === isAuthenticated);
    }

    // sort by selected option — always spread to new array so React detects the change
    if (filters.sortBy === 'newest') {
      filtered = [...filtered].sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
    } else if (filters.sortBy === 'oldest') {
      filtered = [...filtered].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
    } else if (filters.sortBy === 'rating') {
      filtered = [...filtered].sort((a, b) => Number(b.averageRating) - Number(a.averageRating));
    }

    setFilteredArtworks(filtered);
  };

  const openArtworkModal = (artwork) => {
    setSelectedArtwork(artwork);
    setIsEditingPrice(false);
    setEditPrice('');

    // animate modal appearance
    gsap.fromTo('.artwork-modal',
      { opacity: 0, scale: 0.8, xPercent: -50, yPercent: -50 },
      { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.3, ease: "back.out(1.7)" }
    );
  };

  const closeArtworkModal = () => {
    gsap.to('.artwork-modal', {
      opacity: 0,
      scale: 0.8,
      xPercent: -50,
      yPercent: -50,
      duration: 0.2,
      onComplete: () => setSelectedArtwork(null)
    });
  };

  const handleApproveArtwork = async (artworkId) => {
    try {
      setLoading(true);
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = authService.getToken();

      const response = await fetch(`${API_BASE_URL}/api/artworks/${artworkId}/approve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.msg || 'Failed to approve artwork');
      }

      // also update localStorage for backward compatibility
      const savedArtworks = JSON.parse(localStorage.getItem('artchain_artworks') || '[]');
      const updatedArtworks = savedArtworks.map(artwork =>
        artwork.id === artworkId
          ? { ...artwork, approvalStatus: 'approved', isForSale: true }
          : artwork
      );
      localStorage.setItem('artchain_artworks', JSON.stringify(updatedArtworks));

      // reload artworks to reflect changes
      if (loadArtworks) {
        await loadArtworks();
      }

      closeArtworkModal();
      alert('Artwork approved successfully!');

    } catch (error) {
      console.error('Error approving artwork:', error);
      alert('Failed to approve artwork: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRejectArtwork = async (artworkId) => {
    const reason = prompt('Enter rejection reason (optional):') || 'Artwork did not meet platform standards';
    try {
      setLoading(true);
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = authService.getToken();

      const response = await fetch(`${API_BASE_URL}/api/artworks/${artworkId}/reject`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.msg || 'Failed to reject artwork');
      }

      // also update localStorage
      const savedArtworks = JSON.parse(localStorage.getItem('artchain_artworks') || '[]');
      const updatedArtworks = savedArtworks.map(artwork =>
        artwork.id === artworkId
          ? { ...artwork, approvalStatus: 'rejected' }
          : artwork
      );
      localStorage.setItem('artchain_artworks', JSON.stringify(updatedArtworks));

      // reload artworks to reflect changes
      if (loadArtworks) {
        await loadArtworks();
      }

      closeArtworkModal();
      alert('Artwork rejected.');

    } catch (error) {
      console.error('Error rejecting artwork:', error);
      alert('Failed to reject artwork: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePrice = async (artworkId) => {
    const newPrice = parseFloat(editPrice);
    if (isNaN(newPrice) || newPrice < 0) {
      alert('Please enter a valid price (0 or greater)');
      return;
    }
    try {
      setLoading(true);
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = authService.getToken();

      const response = await fetch(`${API_BASE_URL}/api/artworks/${artworkId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify({ price: newPrice }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.msg || 'Failed to update price');
      }

      setIsEditingPrice(false);
      if (loadArtworks) await loadArtworks();
      // update the selected artwork in the modal
      setSelectedArtwork(prev => prev ? { ...prev, price: newPrice } : null);
      alert('Price updated successfully!');
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Failed to update price: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={galleryRef} className="dashboard-container gallery-layout">
      <div className="dashboard-content gallery-content-wrapper">
        <div className="gallery-page">
          <div className="gallery-container">
        {/* Gallery Header */}
        <div className="gallery-header">
          <div className="header-content">
            <h1 className="page-title">
              <span className="title-icon">🖼️</span>
              Art Gallery
            </h1>
            <p className="page-subtitle">
              Discover and explore authenticated artworks on the blockchain
            </p>
          </div>
          
          <div className="header-actions">
            <div className="stats">
              <div className="stat-item">
                <span className="stat-number">{artworks.length}</span>
                <span className="stat-label">Total Artworks</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{artworks.filter(a => a.aiVerified).length}</span>
                <span className="stat-label">Verified</span>
              </div>
              {!isAdmin && ownedArtworks.length > 0 && (
                <div className="stat-item">
                  <span className="stat-number">{ownedArtworks.length}</span>
                  <span className="stat-label">Owned</span>
                </div>
              )}
            </div>
            
            {isKYCVerified && !isAdmin && (
              <button
                className="add-artwork-btn fade-in-button delay-1"
                onClick={() => setShowAddModal(true)}
              >
                <span className="btn-icon">➕</span>
                Add Artwork
              </button>
            )}
          </div>
        </div>

        {/* Search and Filter */}
        <SearchFilter onSearch={handleSearch} />

        {/* Gallery Grid */}
        <div className="gallery-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading artworks...</p>
            </div>
          ) : filteredArtworks.length === 0 ? (
            isAdmin ? (
              <div className="empty-gallery-admin">
                <div className="empty-icon">🎨</div>
                <h3>No Artworks to Review</h3>
                <p>When users submit artworks with pending approval status, they will appear here for review.</p>
              </div>
            ) : (
              <div className="animated-add-section">
                <div className="animated-plus-container" onClick={() => setShowAddModal(true)}>
                  <div className="animated-plus">+</div>
                  <div className="add-text">
                    <h3>Add Your Artworks Here</h3>
                    <p>Start building your digital art collection</p>
                  </div>
                </div>
              </div>
            )
          ) : isAdmin ? (
            <div className="artworks-grid">
              {filteredArtworks.map((artwork, index) => (
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  onClick={() => openArtworkModal(artwork)}
                  showActions={false}
                />
              ))}
            </div>
          ) : (
            <>
              {/* My Created Artworks */}
              {createdArtworks.length > 0 && (
                <div className="gallery-section">
                  <div className="section-header">
                    <div className="section-header-left">
                      <span className="section-icon-large">🎨</span>
                      <div>
                        <h2 className="section-title">
                          My Artworks
                          <span className="section-count">{createdArtworks.length}</span>
                        </h2>
                        <p className="section-subtitle">Artworks you have added to the platform</p>
                      </div>
                    </div>
                  </div>
                  <div className="artworks-grid">
                    {createdArtworks.map((artwork) => (
                      <ArtworkCard
                        key={artwork.id}
                        artwork={artwork}
                        onClick={() => openArtworkModal(artwork)}
                        showActions={false}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Owned Artworks (Purchased from Marketplace) */}
              {ownedArtworks.length > 0 && (
                <div className="gallery-section">
                  <div className="section-header">
                    <div className="section-header-left">
                      <span className="section-icon-large">🛍️</span>
                      <div>
                        <h2 className="section-title">
                          Owned Artworks
                          <span className="section-count">{ownedArtworks.length}</span>
                        </h2>
                        <p className="section-subtitle">Artworks purchased from the marketplace</p>
                      </div>
                    </div>
                  </div>
                  <div className="artworks-grid">
                    {ownedArtworks.map((artwork) => (
                      <ArtworkCard
                        key={artwork.id}
                        artwork={artwork}
                        onClick={() => openArtworkModal(artwork)}
                        showActions={false}
                        hideCollection={true}
                        onSell={(a) => setSellArtwork(a)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state when user has no artworks at all */}
              {createdArtworks.length === 0 && ownedArtworks.length === 0 && (
                <div className="animated-add-section">
                  <div className="animated-plus-container" onClick={() => setShowAddModal(true)}>
                    <div className="animated-plus">+</div>
                    <div className="add-text">
                      <h3>Add Your Artworks Here</h3>
                      <p>Start building your digital art collection</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Artwork Detail Modal */}
        {selectedArtwork && (
          <div className="modal-overlay" onClick={closeArtworkModal}>
            <div className="artwork-modal" onClick={(e) => e.stopPropagation()}>
              <button className="close-btn fade-in-button" onClick={closeArtworkModal}>×</button>
              
              <div className="modal-content">
                <div className="artwork-image">
                  <img
                    src={selectedArtwork.imageUrl || `https://via.placeholder.com/600x800/4834d4/ffffff?text=${encodeURIComponent(selectedArtwork.title)}`}
                    alt={selectedArtwork.title}
                  />
                  {selectedArtwork.aiVerified && (
                    <div className="verification-badge">
                      <span className="badge-icon">✅</span>
                      AI Verified
                    </div>
                  )}
                </div>
                
                <div className="artwork-details">
                  <h2 className="artwork-title">{selectedArtwork.title}</h2>
                  <p className="artwork-artist">by {selectedArtwork.artist}</p>
                  
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-label">{selectedArtwork.isForSale ? 'Price:' : 'Paid:'}</span>
                      <span className="detail-value">
                        {isAdmin && isEditingPrice ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              step="0.001"
                              min="0"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              style={{
                                width: '100px',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                border: '1px solid rgba(255,255,255,0.3)',
                                background: 'rgba(0,0,0,0.3)',
                                color: '#fff',
                                fontSize: '0.85rem',
                              }}
                            />
                            <span style={{ fontSize: '0.85rem' }}>ETH</span>
                            <button
                              onClick={() => handleUpdatePrice(selectedArtwork.id)}
                              disabled={loading}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                border: 'none',
                                background: '#00b894',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setIsEditingPrice(false)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                border: 'none',
                                background: 'rgba(255,255,255,0.15)',
                                color: '#fff',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            {selectedArtwork.price ? `${selectedArtwork.price} ETH` : 'Not set'}
                            {isAdmin && (
                              <button
                                onClick={() => {
                                  setEditPrice(selectedArtwork.price?.toString() || '0');
                                  setIsEditingPrice(true);
                                }}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  border: '1px solid rgba(255,255,255,0.2)',
                                  background: 'rgba(255,255,255,0.1)',
                                  color: '#74b9ff',
                                  cursor: 'pointer',
                                  fontSize: '0.7rem',
                                }}
                              >
                                Edit
                              </button>
                            )}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Collection:</span>
                      <span className="detail-value">{selectedArtwork.collection || 'User Created'}</span>
                    </div>
                    {selectedArtwork.approvalStatus && (
                      <div className="detail-item">
                        <span className="detail-label">Status:</span>
                        <span className={`detail-value approval-badge ${selectedArtwork.approvalStatus}`}>
                          {selectedArtwork.approvalStatus === 'approved' && 'Approved'}
                          {selectedArtwork.approvalStatus === 'pending' && 'Pending Review'}
                          {selectedArtwork.approvalStatus === 'rejected' && 'Rejected'}
                        </span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-label">Owner:</span>
                      <Link 
                        to={`/artist/${selectedArtwork.owner}`}
                        className="owner-link"
                      >
                        {selectedArtwork.owner.slice(0, 6)}...{selectedArtwork.owner.slice(-4)}
                      </Link>
                    </div>
                    {selectedArtwork.synthIDCheck && selectedArtwork.synthIDCheck.source === 'sightengine' && (
                      <div className="detail-item ai-likelihood-item">
                        <span className="detail-label">AI Detection (SightEngine):</span>
                        <span className={`detail-value ai-likelihood ${
                          selectedArtwork.synthIDCheck.confidence <= 20 ? 'ai-very-low'
                          : selectedArtwork.synthIDCheck.confidence <= 40 ? 'ai-low'
                          : selectedArtwork.synthIDCheck.confidence <= 60 ? 'ai-medium'
                          : selectedArtwork.synthIDCheck.confidence <= 80 ? 'ai-high'
                          : 'ai-very-high'
                        }`}>
                          {selectedArtwork.synthIDCheck.confidence <= 20
                            ? 'Very Unlikely AI-Generated'
                            : selectedArtwork.synthIDCheck.confidence <= 40
                            ? 'Unlikely AI-Generated'
                            : selectedArtwork.synthIDCheck.confidence <= 60
                            ? 'Possibly AI-Generated'
                            : selectedArtwork.synthIDCheck.confidence <= 80
                            ? 'Likely AI-Generated'
                            : 'Highly Likely AI-Generated'}
                          {' '}({selectedArtwork.synthIDCheck.confidence}%)
                        </span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-label">Average Rating:</span>
                      <span className="detail-value">
                        {selectedArtwork.averageRating > 0 ? (
                          <>
                            {'★'.repeat(selectedArtwork.averageRating)}
                            {'☆'.repeat(5 - selectedArtwork.averageRating)}
                            <span className="rating-count">({selectedArtwork.totalRatings})</span>
                          </>
                        ) : (
                          'Not rated yet'
                        )}
                      </span>
                    </div>
                  </div>
                  
                  {selectedArtwork.description && (
                    <div className="artwork-description">
                      <h4>Description</h4>
                      <p>{selectedArtwork.description}</p>
                    </div>
                  )}
                  
                  {isAdmin && (
                    <div className="modal-actions">
                      {selectedArtwork.approvalStatus !== 'approved' && (
                        <button
                          className="action-btn success fade-in-button delay-1"
                          onClick={() => handleApproveArtwork(selectedArtwork.id)}
                        >
                          ✅ Approve
                        </button>
                      )}
                      {selectedArtwork.approvalStatus !== 'rejected' && (
                        <button
                          className="action-btn danger fade-in-button delay-2"
                          onClick={() => handleRejectArtwork(selectedArtwork.id)}
                        >
                          ❌ Reject
                        </button>
                      )}
                      {selectedArtwork.approvalStatus === 'approved' && (
                        <span className="status-badge approved">✅ Currently Approved</span>
                      )}
                      {selectedArtwork.approvalStatus === 'rejected' && (
                        <span className="status-badge rejected">❌ Currently Rejected</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Artwork Modal - Only for non-admin users */}
        {showAddModal && !isAdmin && (
          <AddPaintingModal
            contract={contract}
            account={account}
            isKYCVerified={isKYCVerified}
            currentUser={currentUser}
            onClose={() => setShowAddModal(false)}
            onSuccess={() => {
              setShowAddModal(false);
              loadArtworks();
            }}
            loading={loading}
            setLoading={setLoading}
          />
        )}

        {/* Sell Modal */}
        {sellArtwork && (
          <SellModal
            artwork={sellArtwork}
            account={account}
            onClose={() => setSellArtwork(null)}
            onSuccess={() => {
              setSellArtwork(null);
              loadArtworks();
            }}
            setLoading={setLoading}
          />
        )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Gallery;