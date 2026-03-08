import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import ArtworkCard from './ArtworkCard';
import PurchaseModal from './PurchaseModal';
import nftService from '../services/nftService';
import './DashboardBackground.css';
import './Marketplace.css';

const Marketplace = ({ account, web3, contract, currentUser, loadArtworks: reloadUserArtworks, updateAccountInfo }) => {
  const [artworks, setArtworks] = useState([]);
  const [allArtworks, setAllArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('price_desc');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(12);
  const marketplaceRef = useRef(null);
  const [selectedArtwork, setSelectedArtwork] = useState(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);

  const categories = [
    { id: 'all', name: 'All NFTs', icon: '🎨' },
    { id: 'artchain', name: 'ArtChain', icon: '🖼️' },
    { id: 'bored-ape-yacht-club', name: 'Bored Apes', icon: '🐵' },
    { id: 'cryptopunks', name: 'CryptoPunks', icon: '👾' },
    { id: 'azuki', name: 'Azuki', icon: '🌸' },
    { id: 'doodles-official', name: 'Doodles', icon: '✏️' },
    { id: 'cool-cats-nft', name: 'Cool Cats', icon: '😎' },
    { id: 'mutant-ape-yacht-club', name: 'Mutant Apes', icon: '🧬' },
    { id: 'pudgy-penguins', name: 'Pudgy Penguins', icon: '🐧' },
    { id: 'moonbirds', name: 'Moonbirds', icon: '🦉' }
  ];

  const sortOptions = [
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'volume_desc', label: 'Volume: High to Low' },
    { value: 'recent', label: 'Recently Listed' },
    { value: 'popular', label: 'Most Popular' },
    { value: 'verified', label: 'Verified First' },
    { value: 'rarity', label: 'Rarity Rank' }
  ];

  useEffect(() => {
    // marketplace page fade-in animation
    if (marketplaceRef.current) {
      gsap.fromTo(marketplaceRef.current,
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

    loadArtworks();
  }, [selectedCategory, sortBy]);

  // update filter when category changes
  useEffect(() => {
    if (allArtworks.length > 0) {
      let filteredArtworks = allArtworks;

      if (selectedCategory === 'artchain') {
        filteredArtworks = allArtworks.filter(artwork => artwork.fromBackend);
      } else if (selectedCategory !== 'all') {
        filteredArtworks = allArtworks.filter(artwork =>
          artwork.collection === selectedCategory ||
          (selectedCategory === 'verisart-certified' && artwork.verisart_certified)
        );
      }

      const sortedArtworks = sortArtworks(filteredArtworks, sortBy);
      setArtworks(sortedArtworks);
      setCurrentPage(1); // Reset to first page when filtering
    }
  }, [selectedCategory, sortBy, allArtworks]);

  const generateSampleArtworks = () => {
    const sampleArtworks = [
      {
        id: 'sample-1',
        title: 'The Starry Night Reimagined',
        artist: 'Vincent van Gogh',
        period: 'Impressionism',
        price: '2.5',
        description: 'A modern interpretation of the classic masterpiece',
        imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=400',
        owner: '0x1234...5678',
        isForSale: true,
        isFeatured: true,
        aiVerified: true,
        averageRating: 5,
        totalRatings: 127
      },
      {
        id: 'sample-2',
        title: 'Digital Dreams',
        artist: 'AI Collective',
        period: 'Digital',
        price: '1.8',
        description: 'Cutting-edge digital art created with advanced AI',
        imageUrl: 'https://images.unsplash.com/photo-1549887534-1541e9326642?w=400',
        owner: '0x2345...6789',
        isForSale: true,
        isFeatured: false,
        aiVerified: true,
        averageRating: 4,
        totalRatings: 89
      },
      {
        id: 'sample-3',
        title: 'Abstract Emotion #47',
        artist: 'Marina Chen',
        period: 'Abstract',
        price: '3.2',
        description: 'Bold abstract composition exploring human emotions',
        imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        owner: '0x3456...7890',
        isForSale: true,
        isFeatured: true,
        aiVerified: true,
        averageRating: 5,
        totalRatings: 203
      },
      {
        id: 'sample-4',
        title: 'Renaissance Revival',
        artist: 'Alessandro Martini',
        period: 'Renaissance',
        price: '5.7',
        description: 'Classical techniques meet modern subjects',
        imageUrl: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400',
        owner: '0x4567...8901',
        isForSale: true,
        isFeatured: false,
        aiVerified: true,
        averageRating: 5,
        totalRatings: 156
      },
      {
        id: 'sample-5',
        title: 'Neon Cityscape',
        artist: 'CyberArt Studio',
        period: 'Contemporary',
        price: '0.9',
        description: 'Vibrant urban landscape with neon aesthetics',
        imageUrl: 'https://images.unsplash.com/photo-1561998338-13ad7883b20f?w=400',
        owner: '0x5678...9012',
        isForSale: true,
        isFeatured: false,
        aiVerified: true,
        averageRating: 4,
        totalRatings: 67
      },
      {
        id: 'sample-6',
        title: 'Baroque Shadows',
        artist: 'Isabella Rodriguez',
        period: 'Baroque',
        price: '4.1',
        description: 'Dramatic lighting and rich textures in classical style',
        imageUrl: 'https://images.unsplash.com/photo-1578662017861-c19e8c2d9c4a?w=400',
        owner: '0x6789...0123',
        isForSale: true,
        isFeatured: true,
        aiVerified: true,
        averageRating: 5,
        totalRatings: 182
      }
    ];

    return sampleArtworks;
  };

  const loadArtworks = async () => {
    try {
      setLoading(true);
      setError(null);

      const IPFS_GATEWAY = 'https://brown-casual-smelt-478.mypinata.cloud/ipfs/';
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

      // load artworks from backend API (approved and for sale)
      let backendArtworks = [];
      try {
        const response = await fetch(`${API_BASE_URL}/api/artworks`);
        if (response.ok) {
          const artworks = await response.json();
          // filter approved artworks that are for sale
          backendArtworks = artworks
            .filter(artwork => artwork.approved && artwork.isForSale)
            .map(artwork => {
              // use stored imageUrl if it has nested path or file extension
              let imageUrl = artwork.imageUrl;
              if (artwork.ipfsHash && artwork.imageUrl) {
                const hasNestedPath = artwork.imageUrl.includes(artwork.ipfsHash + '/');
                const hasFileExtension = /\.(jpg|jpeg|png|gif|webp|bmp)($|\?)/i.test(artwork.imageUrl);
                if (!hasNestedPath && !hasFileExtension) {
                  imageUrl = `${IPFS_GATEWAY}${artwork.ipfsHash}`;
                }
              } else if (artwork.ipfsHash && !artwork.imageUrl) {
                imageUrl = `${IPFS_GATEWAY}${artwork.ipfsHash}`;
              }

              return {
                id: artwork._id,
                name: artwork.title,
                title: artwork.title,
                artist: artwork.artist,
                collection: artwork.collection || 'user-created',
                price: artwork.price || '0',
                current_price: { value: artwork.price?.toString() || '0', currency: artwork.currency || 'ETH' },
                description: artwork.description,
                image_url: imageUrl,
                imageUrl: imageUrl,
                owner: artwork.ownerWalletAddress || artwork.owner?.walletAddress || '',
                creatorWalletAddress: artwork.creatorWalletAddress || artwork.owner?.walletAddress || '',
                creator: { name: artwork.artist },
                isForSale: artwork.isForSale,
                verified: artwork.aiVerified,
                timestamp: new Date(artwork.timestamp || artwork.createdAt).getTime(),
                fromBackend: true,
              };
            });
        }
      } catch (apiError) {
        console.warn('Could not load artworks from backend:', apiError);
      }

      // fetch NFT data from APIs (excluding verisart-certified items)
      let apiArtworks = [];
      try {
        console.log('Fetching trending NFTs from APIs...');
        const nfts = await nftService.getTrendingNFTs(50);
        // filter out verisart-certified items (those with certificate button)
        apiArtworks = nfts.filter(nft =>
          !nft.verisart_certified &&
          nft.collection !== 'verisart-certified'
        );
        console.log(`Loaded ${apiArtworks.length} NFTs from APIs (excluded verisart)`);
      } catch (apiError) {
        console.warn('Failed to fetch from APIs, using fallback data:', apiError);
        apiArtworks = generateSampleArtworks();
      }

      // combine backend and API artworks (backend first for priority)
      const allArtworkData = [...backendArtworks, ...apiArtworks];

      setAllArtworks(allArtworkData);

      // sort by recent
      const sortedArtworks = sortArtworks(allArtworkData, 'recent');
      setArtworks(sortedArtworks);

    } catch (err) {
      console.error('Error loading artworks:', err);
      setError('Failed to load NFTs. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const sortArtworks = (artworkList, sortType) => {
    const sorted = [...artworkList];

    switch (sortType) {
      case 'price_desc':
        return sorted.sort((a, b) => {
          const priceA = parseFloat(a.current_price?.value || a.price || 0);
          const priceB = parseFloat(b.current_price?.value || b.price || 0);
          return priceB - priceA;
        });
      case 'price_asc':
        return sorted.sort((a, b) => {
          const priceA = parseFloat(a.current_price?.value || a.price || 0);
          const priceB = parseFloat(b.current_price?.value || b.price || 0);
          return priceA - priceB;
        });
      case 'volume_desc':
        return sorted.sort((a, b) => (b.volume || 0) - (a.volume || 0));
      case 'recent':
        return sorted.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      case 'popular':
        return sorted.sort((a, b) => (b.owners || b.averageRating || 0) - (a.owners || a.averageRating || 0));
      case 'verified':
        return sorted.sort((a, b) => {
          const aVerified = a.verified || a.verisart_certified || false;
          const bVerified = b.verified || b.verisart_certified || false;
          if (aVerified === bVerified) {
            // if same verification status, sort by price
            const priceA = parseFloat(a.current_price?.value || a.price || 0);
            const priceB = parseFloat(b.current_price?.value || b.price || 0);
            return priceB - priceA;
          }
          return bVerified - aVerified;
        });
      case 'rarity':
        return sorted.sort((a, b) => {
          const rarityA = a.rarity_rank || 999999;
          const rarityB = b.rarity_rank || 999999;
          return rarityA - rarityB;
        });
      default:
        return sorted;
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      loadArtworks();
      return;
    }

    try {
      setLoading(true);

      // search in all artworks
      const searchResults = allArtworks.filter(artwork =>
        artwork.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        artwork.collection.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (artwork.creator && artwork.creator.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (artwork.traits && artwork.traits.some(trait =>
          trait.value.toLowerCase().includes(searchQuery.toLowerCase())
        ))
      );

      const sortedResults = sortArtworks(searchResults, sortBy);
      setArtworks(sortedResults);
    } catch (err) {
      console.error('Search error:', err);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleArtworkClick = (artwork) => {
    // only allow purchase for backend artworks that are for sale
    if (artwork.fromBackend && artwork.isForSale) {
      if (!account) {
        alert('Please connect your wallet to make a purchase');
        return;
      }
      // check if admin (admin cannot purchase)
      if (currentUser?.isAdmin) {
        alert('Admin accounts cannot make purchases');
        return;
      }
      // check if user is the current owner
      const artworkOwner = (artwork.owner || artwork.ownerWalletAddress || '').toLowerCase();
      if (artworkOwner && artworkOwner === account.toLowerCase()) {
        alert('You cannot purchase your own artwork');
        return;
      }
      // check if user is the original creator
      const creator = (artwork.creatorWalletAddress || '').toLowerCase();
      if (creator && creator === account.toLowerCase()) {
        alert('You cannot purchase an artwork you created');
        return;
      }
      setSelectedArtwork(artwork);
      setShowPurchaseModal(true);
    } else if (!artwork.fromBackend) {
      // for external NFTs, open OpenSea or external link
      if (artwork.permalink) {
        window.open(artwork.permalink, '_blank');
      }
    }
  };

  const handlePurchaseComplete = (artwork, txHash) => {
    // remove purchased artwork from the marketplace list
    setArtworks(prev => prev.filter(a => a.id !== artwork.id));
    setAllArtworks(prev => prev.filter(a => a.id !== artwork.id));
    // reload user's artworks in App so the purchased one appears in Gallery
    if (reloadUserArtworks) reloadUserArtworks();
    // immediately refresh balance so deducted ETH shows right away
    if (updateAccountInfo && account) updateAccountInfo(account);
  };

  // no additional filtering needed since we removed filters
  const filteredArtworks = artworks;

  // split into ArtChain and external NFTs
  const artchainNFTs = filteredArtworks.filter(a => a.fromBackend);
  const externalNFTs = filteredArtworks.filter(a => !a.fromBackend);

  // calculate pagination (on external NFTs only, ArtChain shown separately)
  const paginatedList = selectedCategory === 'artchain' ? artchainNFTs : externalNFTs;
  const totalPages = Math.ceil(paginatedList.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentExternalNFTs = externalNFTs.slice(startIndex, endIndex);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div ref={marketplaceRef} className="marketplace-container">
      <div className="marketplace-content">
        {/* Header Section */}
        <div className="marketplace-header">
          <div className="header-content">
            <div className="title-section">
              <h1 className="marketplace-title">🎨 ArtChain NFT Marketplace</h1>
              <p className="marketplace-subtitle">
                Discover, collect, and trade verified NFTs
              </p>
            </div>

          </div>
        </div>

        {/* Search and Filters */}
        <div className="marketplace-filters">
          <div className="search-section">
            <form onSubmit={handleSearch} className="search-form">
              <input
                type="text"
                placeholder="Search NFTs, collections, creators, or traits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              <button type="submit" className="search-btn fade-in-button delay-1">
                🔍 Search
              </button>
            </form>
          </div>

          <div className="filter-controls">
            <div className="category-filters">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  className={`category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <span className="category-icon">{cat.icon}</span>
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="sort-filters">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            {error}
            <button onClick={() => setError(null)} className="dismiss-btn">×</button>
          </div>
        )}

        {/* Artworks Grid */}
        <div className="artworks-grid-section">
          {loading ? (
            <div className="loading-grid">
              {[...Array(12)].map((_, index) => (
                <div key={index} className="artwork-skeleton">
                  <div className="skeleton-image"></div>
                  <div className="skeleton-content">
                    <div className="skeleton-line"></div>
                    <div className="skeleton-line short"></div>
                    <div className="skeleton-price"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredArtworks.length > 0 ? (
            <>
              {/* ArtChain Artworks Section */}
              {artchainNFTs.length > 0 && selectedCategory !== 'artchain' && selectedCategory === 'all' && (
                <div className="marketplace-section">
                  <div className="section-header-bar">
                    <div className="section-header-left">
                      <span className="section-icon-large">🖼️</span>
                      <div>
                        <h2 className="section-title-text">ArtChain Artworks</h2>
                        <p className="section-desc">Artworks created and verified on the ArtChain platform</p>
                      </div>
                    </div>
                    <span className="section-badge artchain-badge">{artchainNFTs.length} Listed</span>
                  </div>
                  <div className="artworks-grid">
                    {artchainNFTs.map((artwork, index) => (
                      <ArtworkCard
                        key={`artchain-${artwork.id}-${index}`}
                        artwork={artwork}
                        onClick={() => handleArtworkClick(artwork)}
                        showActions={false}
                        onListForSale={() => {}}
                        onRemoveFromSale={() => {}}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* ArtChain-only view when category is selected */}
              {selectedCategory === 'artchain' && (
                <div className="marketplace-section">
                  <div className="section-header-bar">
                    <div className="section-header-left">
                      <span className="section-icon-large">🖼️</span>
                      <div>
                        <h2 className="section-title-text">ArtChain Artworks</h2>
                        <p className="section-desc">Artworks created and verified on the ArtChain platform</p>
                      </div>
                    </div>
                    <span className="section-badge artchain-badge">{artchainNFTs.length} Listed</span>
                  </div>
                  {artchainNFTs.length > 0 ? (
                    <div className="artworks-grid">
                      {artchainNFTs.map((artwork, index) => (
                        <ArtworkCard
                          key={`artchain-${artwork.id}-${index}`}
                          artwork={artwork}
                          onClick={() => handleArtworkClick(artwork)}
                          showActions={false}
                          onListForSale={() => {}}
                          onRemoveFromSale={() => {}}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="no-results">
                      <div className="no-results-icon">🖼️</div>
                      <h3>No ArtChain Artworks Listed</h3>
                      <p>No artworks are currently for sale on ArtChain. Check back later!</p>
                    </div>
                  )}
                </div>
              )}

              {/* External NFT Collections Section */}
              {currentExternalNFTs.length > 0 && selectedCategory !== 'artchain' && (
                <div className="marketplace-section">
                  <div className="section-header-bar">
                    <div className="section-header-left">
                      <span className="section-icon-large">🌐</span>
                      <div>
                        <h2 className="section-title-text">External Collections</h2>
                        <p className="section-desc">Trending NFTs from popular collections across the ecosystem</p>
                      </div>
                    </div>
                    <span className="section-badge external-badge">{externalNFTs.length} NFTs</span>
                  </div>
                  <div className="artworks-grid">
                    {currentExternalNFTs.map((artwork, index) => (
                      <ArtworkCard
                        key={`external-${artwork.id || artwork.identifier}-${index}`}
                        artwork={artwork}
                        onClick={() => handleArtworkClick(artwork)}
                        showActions={true}
                        onListForSale={() => {}}
                        onRemoveFromSale={() => {}}
                      />
                    ))}
                  </div>

                  {/* Pagination for external NFTs */}
                  {totalPages > 1 && (
                    <div className="pagination">
                      <button
                        className="pagination-btn fade-in-button delay-1"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        ← Previous
                      </button>

                      <div className="pagination-numbers">
                        {[...Array(totalPages)].map((_, index) => {
                          const page = index + 1;
                          return (
                            <button
                              key={page}
                              className={`pagination-number fade-in-button delay-${Math.min(index + 2, 5)} ${currentPage === page ? 'active' : ''}`}
                              onClick={() => handlePageChange(page)}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        className="pagination-btn fade-in-button delay-2"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="no-results">
              <div className="no-results-icon">🎨</div>
              <h3>No NFTs Found</h3>
              <p>Try adjusting your search criteria or browse different collections.</p>
              <button onClick={loadArtworks} className="reset-filters-btn fade-in-button delay-1">
                Reset Filters
              </button>
            </div>
          )}
        </div>

        {/* ArtChain Footer */}
        <div className="marketplace-footer">
          <div className="attribution-section">
            <p className="attribution-text">
              <strong>🎨 ArtChain NFT Marketplace:</strong> Browse ArtChain platform artworks and trending external NFT collections.
              ArtChain artworks are verified on-chain with AI authentication and blockchain provenance.
            </p>
            <p className="disclaimer">
              <strong>🔒 Data Sources:</strong> ArtChain artworks are stored on IPFS and verified via smart contracts.
              External NFT data is sourced from OpenSea, Alchemy, and Reservoir APIs.
              Platform powered by ArtChain smart contracts for maximum security and transparency.
            </p>
          </div>
        </div>
      </div>

      {/* Purchase Modal */}
      {showPurchaseModal && selectedArtwork && (
        <PurchaseModal
          artwork={selectedArtwork}
          web3={web3}
          contract={contract}
          account={account}
          onClose={() => {
            setShowPurchaseModal(false);
            setSelectedArtwork(null);
          }}
          onPurchaseComplete={handlePurchaseComplete}
        />
      )}
    </div>
  );
};

export default Marketplace;