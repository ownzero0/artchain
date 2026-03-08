export const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
export const contractABI = [
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "id",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "title",
        "type": "string"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "fingerprint",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "aiVerified",
        "type": "bool"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "score",
        "type": "uint256"
      }
    ],
    "name": "ArtworkRegistered",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "KYCVerified",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "artworkId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string[]",
        "name": "similarImages",
        "type": "string[]"
      }
    ],
    "name": "PlagiarismDetected",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "artworkCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "artworks",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "id",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "title",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "artist",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "description",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "period",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "ipfsHash",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "imageFingerprint",
        "type": "string"
      },
      {
        "internalType": "bool",
        "name": "aiVerified",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "verificationScore",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "kycVerified",
        "type": "bool"
      },
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isAuthentic",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "createPainting",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_id",
        "type": "uint256"
      }
    ],
    "name": "getArtwork",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "id",
            "type": "uint256"
          },
          {
            "internalType": "string",
            "name": "title",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "artist",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "description",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "period",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "ipfsHash",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "imageFingerprint",
            "type": "string"
          },
          {
            "internalType": "bool",
            "name": "aiVerified",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "verificationScore",
            "type": "uint256"
          },
          {
            "internalType": "bool",
            "name": "kycVerified",
            "type": "bool"
          },
          {
            "internalType": "address",
            "name": "owner",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          },
          {
            "internalType": "bool",
            "name": "isAuthentic",
            "type": "bool"
          }
        ],
        "internalType": "struct ArtChain.Artwork",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_artworkId",
        "type": "uint256"
      }
    ],
    "name": "getVerificationDetails",
    "outputs": [
      {
        "components": [
          {
            "internalType": "string",
            "name": "fingerprint",
            "type": "string"
          },
          {
            "internalType": "bool",
            "name": "plagiarismCheck",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "aiAuthenticityScore",
            "type": "uint256"
          },
          {
            "internalType": "string[]",
            "name": "similarImages",
            "type": "string[]"
          },
          {
            "internalType": "uint256",
            "name": "verificationTimestamp",
            "type": "uint256"
          }
        ],
        "internalType": "struct ArtChain.VerificationData",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "isUserKYCVerified",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "kycVerified",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "name",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "paintingCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "_title",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_artist",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_description",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_period",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_ipfsHash",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_fingerprint",
        "type": "string"
      },
      {
        "internalType": "bool",
        "name": "_aiVerified",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "_score",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "_plagiarismFree",
        "type": "bool"
      }
    ],
    "name": "registerArtwork",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_artworkId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_fingerprint",
        "type": "string"
      },
      {
        "internalType": "bool",
        "name": "_plagiarismCheck",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "_aiScore",
        "type": "uint256"
      },
      {
        "internalType": "string[]",
        "name": "_similarImages",
        "type": "string[]"
      }
    ],
    "name": "setVerificationData",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "name": "usedFingerprints",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "verificationDetails",
    "outputs": [
      {
        "internalType": "string",
        "name": "fingerprint",
        "type": "string"
      },
      {
        "internalType": "bool",
        "name": "plagiarismCheck",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "aiAuthenticityScore",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "verificationTimestamp",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "verifyKYC",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];
