export const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
export const contractABI = [
  {
    "type": "constructor",
    "stateMutability": "undefined",
    "payable": false,
    "inputs": []
  },
  {
    "type": "error",
    "name": "OwnableInvalidOwner",
    "inputs": [
      {
        "type": "address",
        "name": "owner"
      }
    ]
  },
  {
    "type": "error",
    "name": "OwnableUnauthorizedAccount",
    "inputs": [
      {
        "type": "address",
        "name": "account"
      }
    ]
  },
  {
    "type": "error",
    "name": "ReentrancyGuardReentrantCall",
    "inputs": []
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "ArtworkListed",
    "inputs": [
      {
        "type": "uint256",
        "name": "artworkId",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "price",
        "indexed": false
      },
      {
        "type": "address",
        "name": "seller",
        "indexed": true
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "ArtworkRated",
    "inputs": [
      {
        "type": "uint256",
        "name": "artworkId",
        "indexed": true
      },
      {
        "type": "address",
        "name": "reviewer",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "rating",
        "indexed": false
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "ArtworkRegistered",
    "inputs": [
      {
        "type": "uint256",
        "name": "id",
        "indexed": true
      },
      {
        "type": "string",
        "name": "title",
        "indexed": false
      },
      {
        "type": "address",
        "name": "owner",
        "indexed": true
      },
      {
        "type": "string",
        "name": "fingerprint",
        "indexed": false
      },
      {
        "type": "bool",
        "name": "aiVerified",
        "indexed": false
      },
      {
        "type": "uint256",
        "name": "score",
        "indexed": false
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "ArtworkSold",
    "inputs": [
      {
        "type": "uint256",
        "name": "artworkId",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "price",
        "indexed": false
      },
      {
        "type": "address",
        "name": "buyer",
        "indexed": true
      },
      {
        "type": "address",
        "name": "seller",
        "indexed": true
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "KYCVerified",
    "inputs": [
      {
        "type": "address",
        "name": "user",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "timestamp",
        "indexed": false
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "OwnershipTransferred",
    "inputs": [
      {
        "type": "address",
        "name": "previousOwner",
        "indexed": true
      },
      {
        "type": "address",
        "name": "newOwner",
        "indexed": true
      }
    ]
  },
  {
    "type": "event",
    "anonymous": false,
    "name": "PlagiarismDetected",
    "inputs": [
      {
        "type": "uint256",
        "name": "artworkId",
        "indexed": true
      },
      {
        "type": "string[]",
        "name": "similarImages"
      }
    ]
  },
  {
    "type": "function",
    "name": "addKYCProvider",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "provider"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "artworkCount",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "artworkRatings",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": ""
      },
      {
        "type": "uint256",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "address",
        "name": "reviewer"
      },
      {
        "type": "uint256",
        "name": "rating"
      },
      {
        "type": "string",
        "name": "comment"
      },
      {
        "type": "uint256",
        "name": "timestamp"
      }
    ]
  },
  {
    "type": "function",
    "name": "artworks",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "uint256",
        "name": "id"
      },
      {
        "type": "string",
        "name": "title"
      },
      {
        "type": "string",
        "name": "artist"
      },
      {
        "type": "string",
        "name": "description"
      },
      {
        "type": "string",
        "name": "period"
      },
      {
        "type": "string",
        "name": "ipfsHash"
      },
      {
        "type": "string",
        "name": "imageFingerprint"
      },
      {
        "type": "bool",
        "name": "aiVerified"
      },
      {
        "type": "uint256",
        "name": "verificationScore"
      },
      {
        "type": "bool",
        "name": "kycVerified"
      },
      {
        "type": "address",
        "name": "owner"
      },
      {
        "type": "uint256",
        "name": "timestamp"
      },
      {
        "type": "bool",
        "name": "isAuthentic"
      },
      {
        "type": "uint256",
        "name": "price"
      },
      {
        "type": "bool",
        "name": "isForSale"
      },
      {
        "type": "uint256",
        "name": "totalRatings"
      },
      {
        "type": "uint256",
        "name": "averageRating"
      }
    ]
  },
  {
    "type": "function",
    "name": "authorizedKYCProviders",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "bool",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "buyArtwork",
    "constant": false,
    "stateMutability": "payable",
    "payable": true,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "createPainting",
    "constant": false,
    "payable": false,
    "inputs": [],
    "outputs": []
  },
  {
    "type": "function",
    "name": "fetchMarketPaintings",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "tuple[]",
        "name": "",
        "components": [
          {
            "type": "uint256",
            "name": "id"
          },
          {
            "type": "string",
            "name": "title"
          },
          {
            "type": "string",
            "name": "artist"
          },
          {
            "type": "string",
            "name": "description"
          },
          {
            "type": "string",
            "name": "period"
          },
          {
            "type": "string",
            "name": "ipfsHash"
          },
          {
            "type": "string",
            "name": "imageFingerprint"
          },
          {
            "type": "bool",
            "name": "aiVerified"
          },
          {
            "type": "uint256",
            "name": "verificationScore"
          },
          {
            "type": "bool",
            "name": "kycVerified"
          },
          {
            "type": "address",
            "name": "owner"
          },
          {
            "type": "uint256",
            "name": "timestamp"
          },
          {
            "type": "bool",
            "name": "isAuthentic"
          },
          {
            "type": "uint256",
            "name": "price"
          },
          {
            "type": "bool",
            "name": "isForSale"
          },
          {
            "type": "uint256",
            "name": "totalRatings"
          },
          {
            "type": "uint256",
            "name": "averageRating"
          }
        ]
      }
    ]
  },
  {
    "type": "function",
    "name": "getArtwork",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_id"
      }
    ],
    "outputs": [
      {
        "type": "tuple",
        "name": "",
        "components": [
          {
            "type": "uint256",
            "name": "id"
          },
          {
            "type": "string",
            "name": "title"
          },
          {
            "type": "string",
            "name": "artist"
          },
          {
            "type": "string",
            "name": "description"
          },
          {
            "type": "string",
            "name": "period"
          },
          {
            "type": "string",
            "name": "ipfsHash"
          },
          {
            "type": "string",
            "name": "imageFingerprint"
          },
          {
            "type": "bool",
            "name": "aiVerified"
          },
          {
            "type": "uint256",
            "name": "verificationScore"
          },
          {
            "type": "bool",
            "name": "kycVerified"
          },
          {
            "type": "address",
            "name": "owner"
          },
          {
            "type": "uint256",
            "name": "timestamp"
          },
          {
            "type": "bool",
            "name": "isAuthentic"
          },
          {
            "type": "uint256",
            "name": "price"
          },
          {
            "type": "bool",
            "name": "isForSale"
          },
          {
            "type": "uint256",
            "name": "totalRatings"
          },
          {
            "type": "uint256",
            "name": "averageRating"
          }
        ]
      }
    ]
  },
  {
    "type": "function",
    "name": "getArtworkRatings",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      }
    ],
    "outputs": [
      {
        "type": "tuple[]",
        "name": "",
        "components": [
          {
            "type": "address",
            "name": "reviewer"
          },
          {
            "type": "uint256",
            "name": "rating"
          },
          {
            "type": "string",
            "name": "comment"
          },
          {
            "type": "uint256",
            "name": "timestamp"
          }
        ]
      }
    ]
  },
  {
    "type": "function",
    "name": "getListingPrice",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "getMarketplaceArtworks",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "uint256[]",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "getUserArtworks",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "_user"
      }
    ],
    "outputs": [
      {
        "type": "uint256[]",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "getVerificationDetails",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      }
    ],
    "outputs": [
      {
        "type": "tuple",
        "name": "",
        "components": [
          {
            "type": "string",
            "name": "fingerprint"
          },
          {
            "type": "bool",
            "name": "plagiarismCheck"
          },
          {
            "type": "uint256",
            "name": "aiAuthenticityScore"
          },
          {
            "type": "string[]",
            "name": "similarImages"
          },
          {
            "type": "uint256",
            "name": "verificationTimestamp"
          }
        ]
      }
    ]
  },
  {
    "type": "function",
    "name": "isUserKYCVerified",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "user"
      }
    ],
    "outputs": [
      {
        "type": "bool",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "kycVerified",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "bool",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "listArtworkForSale",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      },
      {
        "type": "uint256",
        "name": "_price"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "listingPrice",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "name",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "string",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "owner",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "address",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "paintingCount",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [],
    "outputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "rateArtwork",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      },
      {
        "type": "uint256",
        "name": "_rating"
      },
      {
        "type": "string",
        "name": "_comment"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "registerArtwork",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "string",
        "name": "_title"
      },
      {
        "type": "string",
        "name": "_artist"
      },
      {
        "type": "string",
        "name": "_description"
      },
      {
        "type": "string",
        "name": "_period"
      },
      {
        "type": "string",
        "name": "_ipfsHash"
      },
      {
        "type": "string",
        "name": "_fingerprint"
      },
      {
        "type": "bool",
        "name": "_aiVerified"
      },
      {
        "type": "uint256",
        "name": "_score"
      },
      {
        "type": "bool",
        "name": "_plagiarismFree"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "removeFromSale",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "removeKYCProvider",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "provider"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "renounceOwnership",
    "constant": false,
    "payable": false,
    "inputs": [],
    "outputs": []
  },
  {
    "type": "function",
    "name": "setListingPrice",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_price"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "setVerificationData",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": "_artworkId"
      },
      {
        "type": "string",
        "name": "_fingerprint"
      },
      {
        "type": "bool",
        "name": "_plagiarismCheck"
      },
      {
        "type": "uint256",
        "name": "_aiScore"
      },
      {
        "type": "string[]",
        "name": "_similarImages"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "transferOwnership",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "newOwner"
      }
    ],
    "outputs": []
  },
  {
    "type": "function",
    "name": "usedFingerprints",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "string",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "bool",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "userArtworks",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": ""
      },
      {
        "type": "uint256",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ]
  },
  {
    "type": "function",
    "name": "verificationDetails",
    "constant": true,
    "stateMutability": "view",
    "payable": false,
    "inputs": [
      {
        "type": "uint256",
        "name": ""
      }
    ],
    "outputs": [
      {
        "type": "string",
        "name": "fingerprint"
      },
      {
        "type": "bool",
        "name": "plagiarismCheck"
      },
      {
        "type": "uint256",
        "name": "aiAuthenticityScore"
      },
      {
        "type": "uint256",
        "name": "verificationTimestamp"
      }
    ]
  },
  {
    "type": "function",
    "name": "verifyKYC",
    "constant": false,
    "payable": false,
    "inputs": [
      {
        "type": "address",
        "name": "user"
      }
    ],
    "outputs": []
  }
];