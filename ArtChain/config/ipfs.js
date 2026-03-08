// Try to load IPFS modules, but make them optional
let create = null;
let pinataSDK = null;

try {
  const ipfsModule = require('ipfs-http-client');
  create = ipfsModule.create;
} catch (err) {
  console.warn('⚠ ipfs-http-client module not available:', err.message);
}

try {
  pinataSDK = require('@pinata/sdk');
} catch (err) {
  console.warn('⚠ @pinata/sdk module not available:', err.message);
}

/**
 * IPFS Configuration
 * Supports multiple IPFS providers: Local node, Infura, and Pinata
 */

// Initialize IPFS client based on provider
let ipfsClient = null;
let pinata = null;

const initIPFS = () => {
  if (!create && !pinataSDK) {
    throw new Error('No IPFS modules available. IPFS functionality will be disabled.');
  }

  const provider = process.env.IPFS_PROVIDER || 'local';

  switch (provider.toLowerCase()) {
    case 'infura':
      // Infura IPFS configuration
      const projectId = process.env.INFURA_IPFS_PROJECT_ID;
      const projectSecret = process.env.INFURA_IPFS_PROJECT_SECRET;

      if (!projectId || !projectSecret) {
        throw new Error('Infura IPFS credentials not configured');
      }

      if (!create) {
        throw new Error('ipfs-http-client module not available');
      }

      const auth = 'Basic ' + Buffer.from(projectId + ':' + projectSecret).toString('base64');

      ipfsClient = create({
        host: 'ipfs.infura.io',
        port: 5001,
        protocol: 'https',
        headers: {
          authorization: auth,
        },
      });

      console.log('✓ IPFS client initialized with Infura');
      break;

    case 'pinata':
      // Pinata configuration
      const apiKey = process.env.PINATA_API_KEY;
      const secretApiKey = process.env.PINATA_SECRET_API_KEY;

      if (!apiKey || !secretApiKey) {
        throw new Error('Pinata API credentials not configured');
      }

      if (!pinataSDK) {
        throw new Error('@pinata/sdk module not available');
      }

      pinata = new pinataSDK(apiKey, secretApiKey);

      // Test Pinata authentication
      pinata.testAuthentication()
        .then(() => console.log('✓ Pinata IPFS client authenticated'))
        .catch((err) => console.error('✗ Pinata authentication failed:', err.message));

      break;

    case 'local':
    default:
      // Local IPFS node configuration
      const host = process.env.IPFS_HOST || 'localhost';
      const port = process.env.IPFS_PORT || 5001;
      const protocol = process.env.IPFS_PROTOCOL || 'http';

      if (!create) {
        throw new Error('ipfs-http-client module not available');
      }

      ipfsClient = create({
        host,
        port,
        protocol,
      });

      console.log(`✓ IPFS client initialized with local node (${protocol}://${host}:${port})`);
      break;
  }
};

// Get IPFS gateway URL
const getIPFSGateway = () => {
  return process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/';
};

// Get configured IPFS provider
const getProvider = () => {
  return process.env.IPFS_PROVIDER || 'local';
};

module.exports = {
  initIPFS,
  getIPFSClient: () => ipfsClient,
  getPinataClient: () => pinata,
  getIPFSGateway,
  getProvider,
};
