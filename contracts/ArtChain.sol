// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ArtChain is ReentrancyGuard, Ownable {
    string public name = "ArtChain";
    uint256 public artworkCount = 0;
    uint256 public listingPrice = 0.025 ether;
    
    struct Artwork {
        uint256 id;
        string title;
        string artist;
        string description;
        string period;
        string ipfsHash;
        string imageFingerprint;
        bool aiVerified;
        uint256 verificationScore;
        bool kycVerified;
        address owner;
        uint256 timestamp;
        bool isAuthentic;
        uint256 price;
        bool isForSale;
        uint256 totalRatings;
        uint256 averageRating;
    }

    struct Rating {
        address reviewer;
        uint256 rating;
        string comment;
        uint256 timestamp;
    }
    
    struct VerificationData {
        string fingerprint;
        bool plagiarismCheck;
        uint256 aiAuthenticityScore;
        string[] similarImages;
        uint256 verificationTimestamp;
    }
    
    mapping(uint256 => Artwork) public artworks;
    mapping(string => bool) public usedFingerprints;
    mapping(address => bool) public kycVerified;
    mapping(uint256 => VerificationData) public verificationDetails;
    mapping(uint256 => Rating[]) public artworkRatings;
    mapping(address => uint256[]) public userArtworks;
    mapping(address => bool) public authorizedKYCProviders;
    
    event ArtworkRegistered(
        uint256 indexed id, 
        string title,
        address indexed owner,
        string fingerprint, 
        bool aiVerified,
        uint256 score
    );
    event KYCVerified(address indexed user, uint256 timestamp);
    event PlagiarismDetected(uint256 indexed artworkId, string[] similarImages);
    event ArtworkListed(uint256 indexed artworkId, uint256 price, address indexed seller);
    event ArtworkSold(uint256 indexed artworkId, uint256 price, address indexed buyer, address indexed seller);
    event ArtworkRated(uint256 indexed artworkId, address indexed reviewer, uint256 rating);
    
    modifier onlyKYCVerified() {
        require(kycVerified[msg.sender], "KYC verification required");
        _;
    }
    
    modifier onlyKYCProvider() {
        require(authorizedKYCProviders[msg.sender] || msg.sender == owner(), "Only authorized KYC providers");
        _;
    }
    
    modifier onlyArtworkOwner(uint256 _artworkId) {
        require(artworks[_artworkId].owner == msg.sender, "Only artwork owner can perform this action");
        _;
    }
    
    constructor() Ownable(msg.sender) {
        authorizedKYCProviders[msg.sender] = true;
    }
    
    function verifyKYC(address user) public onlyKYCProvider {
        kycVerified[user] = true;
        emit KYCVerified(user, block.timestamp);
    }
    
    function addKYCProvider(address provider) public onlyOwner {
        authorizedKYCProviders[provider] = true;
    }
    
    function removeKYCProvider(address provider) public onlyOwner {
        authorizedKYCProviders[provider] = false;
    }
    
    function setListingPrice(uint256 _price) public onlyOwner {
        listingPrice = _price;
    }
    
    function getListingPrice() public view returns (uint256) {
        return listingPrice;
    }
    
    function registerArtwork(
        string memory _title,
        string memory _artist,
        string memory _description,
        string memory _period,
        string memory _ipfsHash,
        string memory _fingerprint,
        bool _aiVerified,
        uint256 _score,
        bool _plagiarismFree
    ) public onlyKYCVerified {
        require(!usedFingerprints[_fingerprint], "Artwork fingerprint already exists - possible duplicate");
        require(_aiVerified, "Artwork must pass AI authenticity verification");
        require(_plagiarismFree, "Artwork failed plagiarism check");
        require(_score >= 80, "AI verification score too low (minimum 80%)");
        
        artworkCount++;
        
        artworks[artworkCount] = Artwork({
            id: artworkCount,
            title: _title,
            artist: _artist,
            description: _description,
            period: _period,
            ipfsHash: _ipfsHash,
            imageFingerprint: _fingerprint,
            aiVerified: _aiVerified,
            verificationScore: _score,
            kycVerified: true,
            owner: msg.sender,
            timestamp: block.timestamp,
            isAuthentic: true,
            price: 0,
            isForSale: false,
            totalRatings: 0,
            averageRating: 0
        });
        
        userArtworks[msg.sender].push(artworkCount);
        
        usedFingerprints[_fingerprint] = true;
        
        emit ArtworkRegistered(artworkCount, _title, msg.sender, _fingerprint, _aiVerified, _score);
    }
    
    function setVerificationData(
        uint256 _artworkId,
        string memory _fingerprint,
        bool _plagiarismCheck,
        uint256 _aiScore,
        string[] memory _similarImages
    ) public {
        verificationDetails[_artworkId] = VerificationData({
            fingerprint: _fingerprint,
            plagiarismCheck: _plagiarismCheck,
            aiAuthenticityScore: _aiScore,
            similarImages: _similarImages,
            verificationTimestamp: block.timestamp
        });
        
        if (_similarImages.length > 0) {
            emit PlagiarismDetected(_artworkId, _similarImages);
        }
    }
    
    function getArtwork(uint256 _id) public view returns (Artwork memory) {
        require(_id > 0 && _id <= artworkCount, "Artwork does not exist");
        return artworks[_id];
    }
    
    function getVerificationDetails(uint256 _artworkId) public view returns (VerificationData memory) {
        return verificationDetails[_artworkId];
    }
    
    function isUserKYCVerified(address user) public view returns (bool) {
        return kycVerified[user];
    }
    
    // Marketplace Functions
    function listArtworkForSale(uint256 _artworkId, uint256 _price) public onlyArtworkOwner(_artworkId) {
        require(_price > 0, "Price must be greater than zero");
        require(artworks[_artworkId].isAuthentic, "Only authentic artworks can be sold");
        
        artworks[_artworkId].price = _price;
        artworks[_artworkId].isForSale = true;
        
        emit ArtworkListed(_artworkId, _price, msg.sender);
    }
    
    function removeFromSale(uint256 _artworkId) public onlyArtworkOwner(_artworkId) {
        artworks[_artworkId].isForSale = false;
        artworks[_artworkId].price = 0;
    }
    
    function buyArtwork(uint256 _artworkId) public payable nonReentrant onlyKYCVerified {
        Artwork storage artwork = artworks[_artworkId];
        require(artwork.isForSale, "Artwork is not for sale");
        require(msg.value == artwork.price, "Incorrect payment amount");
        require(msg.sender != artwork.owner, "Cannot buy your own artwork");
        
        address seller = artwork.owner;
        uint256 price = artwork.price;
        
        // Transfer ownership
        artwork.owner = msg.sender;
        artwork.isForSale = false;
        artwork.price = 0;
        
        // Update user artwork arrays
        userArtworks[msg.sender].push(_artworkId);
        
        // Transfer payment to seller
        payable(seller).transfer(price);
        
        emit ArtworkSold(_artworkId, price, msg.sender, seller);
    }

    // Rating System
    function rateArtwork(uint256 _artworkId, uint256 _rating, string memory _comment) public {
        require(_rating >= 1 && _rating <= 5, "Rating must be between 1 and 5");
        require(artworks[_artworkId].id != 0, "Artwork does not exist");
        
        artworkRatings[_artworkId].push(Rating({
            reviewer: msg.sender,
            rating: _rating,
            comment: _comment,
            timestamp: block.timestamp
        }));
        
        // Update average rating
        Artwork storage artwork = artworks[_artworkId];
        artwork.totalRatings++;
        
        // Recalculate average
        uint256 totalScore = 0;
        for (uint i = 0; i < artworkRatings[_artworkId].length; i++) {
            totalScore += artworkRatings[_artworkId][i].rating;
        }
        artwork.averageRating = totalScore / artwork.totalRatings;
        
        emit ArtworkRated(_artworkId, msg.sender, _rating);
    }
    
    // View Functions
    function getUserArtworks(address _user) public view returns (uint256[] memory) {
        return userArtworks[_user];
    }

    function getMarketplaceArtworks() public view returns (uint256[] memory) {
        uint256[] memory forSaleIds = new uint256[](artworkCount);
        uint256 count = 0;
        
        for (uint256 i = 1; i <= artworkCount; i++) {
            if (artworks[i].isForSale) {
                forSaleIds[count] = i;
                count++;
            }
        }
        
        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = forSaleIds[i];
        }
        
        return result;
    }
    
    function getArtworkRatings(uint256 _artworkId) public view returns (Rating[] memory) {
        return artworkRatings[_artworkId];
    }

    // Legacy function for backward compatibility
    function createPainting() public {
        artworkCount++;
    }
    
    function paintingCount() public view returns (uint256) {
        return artworkCount;
    }
    
    function fetchMarketPaintings() public view returns (Artwork[] memory) {
        uint256[] memory marketplaceIds = getMarketplaceArtworks();
        Artwork[] memory marketArtworks = new Artwork[](marketplaceIds.length);
        
        for (uint256 i = 0; i < marketplaceIds.length; i++) {
            marketArtworks[i] = artworks[marketplaceIds[i]];
        }
        
        return marketArtworks;
    }
}