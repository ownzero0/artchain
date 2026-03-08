const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { getIPFSClient, getPinataClient, getIPFSGateway, getProvider } = require('../config/ipfs');

/**
 * Upload a file to IPFS
 * @param {Buffer} fileBuffer - File buffer
 * @param {String} fileName - Original file name
 * @param {Object} [folderInfo] - Optional folder organization info
 * @param {String} [folderInfo.folder] - Folder name (e.g. 'KYC', 'Artworks')
 * @param {String} [folderInfo.userName] - User's name for subfolder
 * @param {String} [folderInfo.userId] - User ID for metadata
 * @returns {Object} { ipfsHash, gatewayUrl }
 */
const uploadToIPFS = async (fileBuffer, fileName, folderInfo = {}) => {
  try {
    const provider = getProvider();

    if (provider === 'pinata') {
      // Upload to Pinata using REST API with directory wrapping
      const apiKey = process.env.PINATA_API_KEY;
      const secretKey = process.env.PINATA_SECRET_API_KEY;

      if (!apiKey || !secretKey) {
        throw new Error('Pinata API credentials not configured');
      }

      // Build metadata for organization
      const userName = (folderInfo.userName || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');

      const formData = new FormData();

      // Upload with directory wrapping so the CID represents the folder
      formData.append('file', fileBuffer, {
        filepath: `${userName}/Artwork/${safeFileName}`,
        contentType: 'application/octet-stream',
      });

      const metadata = JSON.stringify({
        name: userName,
        keyvalues: {
          folder: 'Artwork',
          userName: userName,
          userId: folderInfo.userId || 'unknown',
          originalName: fileName,
          uploadedAt: new Date().toISOString(),
        },
      });
      formData.append('pinataMetadata', metadata);

      const pinataOptions = JSON.stringify({
        wrapWithDirectory: true,
      });
      formData.append('pinataOptions', pinataOptions);

      const response = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          maxBodyLength: Infinity,
          headers: {
            ...formData.getHeaders(),
            'pinata_api_key': apiKey,
            'pinata_secret_api_key': secretKey,
          },
        }
      );

      const ipfsHash = response.data.IpfsHash;
      const gatewayUrl = `${getIPFSGateway()}${ipfsHash}/${userName}/Artwork/${safeFileName}`;

      return {
        ipfsHash,
        gatewayUrl,
        provider: 'pinata',
      };
    } else {
      // Upload to IPFS (Infura or Local)
      const client = getIPFSClient();

      if (!client) {
        throw new Error('IPFS client not initialized');
      }

      const result = await client.add(fileBuffer, {
        pin: true,
        progress: (bytes) => console.log(`Uploaded ${bytes} bytes`),
      });

      const ipfsHash = result.path;
      const gatewayUrl = `${getIPFSGateway()}${ipfsHash}`;

      return {
        ipfsHash,
        gatewayUrl,
        provider: provider,
      };
    }
  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    throw new Error(`IPFS upload failed: ${error.message}`);
  }
};

/**
 * Upload a file from file path to IPFS
 * @param {String} filePath - Path to file
 * @returns {Object} { ipfsHash, gatewayUrl }
 */
const uploadFileToIPFS = async (filePath) => {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = filePath.split('/').pop();
    return await uploadToIPFS(fileBuffer, fileName);
  } catch (error) {
    console.error('Error reading or uploading file:', error);
    throw new Error(`File upload failed: ${error.message}`);
  }
};

/**
 * Retrieve a file from IPFS
 * @param {String} ipfsHash - IPFS hash/CID
 * @returns {Buffer} File buffer
 */
const retrieveFromIPFS = async (ipfsHash) => {
  try {
    const provider = getProvider();

    if (provider === 'pinata') {
      // For Pinata, we typically retrieve via gateway
      const gatewayUrl = `${getIPFSGateway()}${ipfsHash}`;
      const response = await fetch(gatewayUrl);

      if (!response.ok) {
        throw new Error(`Failed to fetch from gateway: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } else {
      // Retrieve from IPFS client
      const client = getIPFSClient();

      if (!client) {
        throw new Error('IPFS client not initialized');
      }

      const chunks = [];
      for await (const chunk of client.cat(ipfsHash)) {
        chunks.push(chunk);
      }

      return Buffer.concat(chunks);
    }
  } catch (error) {
    console.error('Error retrieving from IPFS:', error);
    throw new Error(`IPFS retrieval failed: ${error.message}`);
  }
};

/**
 * Get IPFS gateway URL for a hash
 * @param {String} ipfsHash - IPFS hash/CID
 * @returns {String} Gateway URL
 */
const getGatewayUrl = (ipfsHash) => {
  return `${getIPFSGateway()}${ipfsHash}`;
};

/**
 * Pin a file to IPFS (ensure it stays available)
 * @param {String} ipfsHash - IPFS hash/CID
 * @returns {Boolean} Success
 */
const pinToIPFS = async (ipfsHash) => {
  try {
    const provider = getProvider();

    if (provider === 'pinata') {
      const pinata = getPinataClient();

      if (!pinata) {
        throw new Error('Pinata client not initialized');
      }

      await pinata.pinByHash(ipfsHash);
      return true;
    } else {
      const client = getIPFSClient();

      if (!client) {
        throw new Error('IPFS client not initialized');
      }

      await client.pin.add(ipfsHash);
      return true;
    }
  } catch (error) {
    console.error('Error pinning to IPFS:', error);
    throw new Error(`IPFS pinning failed: ${error.message}`);
  }
};

/**
 * Unpin a file from IPFS
 * @param {String} ipfsHash - IPFS hash/CID
 * @returns {Boolean} Success
 */
const unpinFromIPFS = async (ipfsHash) => {
  try {
    const provider = getProvider();

    if (provider === 'pinata') {
      const pinata = getPinataClient();

      if (!pinata) {
        throw new Error('Pinata client not initialized');
      }

      await pinata.unpin(ipfsHash);
      return true;
    } else {
      const client = getIPFSClient();

      if (!client) {
        throw new Error('IPFS client not initialized');
      }

      await client.pin.rm(ipfsHash);
      return true;
    }
  } catch (error) {
    console.error('Error unpinning from IPFS:', error);
    throw new Error(`IPFS unpinning failed: ${error.message}`);
  }
};

module.exports = {
  uploadToIPFS,
  uploadFileToIPFS,
  retrieveFromIPFS,
  getGatewayUrl,
  pinToIPFS,
  unpinFromIPFS,
};
