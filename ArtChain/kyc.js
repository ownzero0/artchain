const express = require('express');
const router = express.Router();
const axios = require('axios');
const FormData = require('form-data');
const auth = require('./auth');

// pinata API endpoints
const PINATA_API_URL = 'https://api.pinata.cloud';
const PINATA_GATEWAY = process.env.IPFS_GATEWAY || 'https://gateway.pinata.cloud/ipfs/';

/**
 * Upload a single file to IPFS via Pinata
 * POST /api/kyc/upload
 */
router.post('/upload', async (req, res) => {
  try {
    const { file, filename, documentType, userId } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const apiKey = process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_API_KEY;

    if (!apiKey || !secretKey) {
      const mockHash = 'Qm' + Buffer.from(Date.now().toString() + Math.random().toString()).toString('base64').substring(0, 44);
      return res.json({
        success: true,
        ipfsHash: mockHash,
        gateway: PINATA_GATEWAY,
        url: `${PINATA_GATEWAY}${mockHash}`,
        mock: true
      });
    }

    const base64Data = file.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const formData = new FormData();
    formData.append('file', buffer, {
      filename: filename || `kyc_${documentType}_${Date.now()}.jpg`,
      contentType: 'image/jpeg'
    });

    formData.append('pinataMetadata', JSON.stringify({
      name: `KYC_${documentType}_${userId || 'unknown'}_${Date.now()}`,
      keyvalues: {
        documentType: documentType || 'unknown',
        userId: userId || 'unknown',
        uploadedAt: new Date().toISOString(),
        type: 'kyc_document'
      }
    }));

    formData.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));

    const response = await axios.post(
      `${PINATA_API_URL}/pinning/pinFileToIPFS`,
      formData,
      {
        maxBodyLength: Infinity,
        headers: {
          'Content-Type': `multipart/form-data; boundary=${formData._boundary}`,
          'pinata_api_key': apiKey,
          'pinata_secret_api_key': secretKey
        }
      }
    );

    const ipfsHash = response.data.IpfsHash;
    res.json({
      success: true,
      ipfsHash,
      gateway: PINATA_GATEWAY,
      url: `${PINATA_GATEWAY}${ipfsHash}`,
      pinSize: response.data.PinSize,
      timestamp: response.data.Timestamp
    });

  } catch (error) {
    console.error('IPFS upload error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to upload to IPFS', details: error.response?.data?.error || error.message });
  }
});

/**
 * Upload both KYC documents into ONE Pinata folder per user
 * POST /api/kyc/upload-documents
 * Body: { idImage: base64, selfieImage: base64, userId, documentType }
 */
router.post('/upload-documents', async (req, res) => {
  try {
    const { idImage, selfieImage, userId, documentType } = req.body;

    console.log('📤 KYC Folder Upload Request:');
    console.log(`   - User ID: ${userId || 'unknown'}`);
    console.log(`   - ID Image: ${idImage ? Math.round(idImage.length / 1024) + ' KB' : 'none'}`);
    console.log(`   - Selfie: ${selfieImage ? Math.round(selfieImage.length / 1024) + ' KB' : 'none'}`);

    const apiKey = process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_API_KEY;

    // look up user name — prefer auth token user, fall back to body userId
    let userName = 'unknown';
    try {
      const User = require('./User');
      let lookupId = userId;

      // try to get user from auth token first (more reliable)
      const authHeader = req.headers['authorization'];
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const jwt = require('jsonwebtoken');
        try {
          const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
          if (decoded.user?.id) lookupId = decoded.user.id;
        } catch (e) { /* use body userId */ }
      }

      const userDoc = await User.findById(lookupId).select('fullName');
      if (userDoc) userName = userDoc.fullName.replace(/[^a-zA-Z0-9_-]/g, '_');
    } catch (e) { /* use default */ }

    // ── Mock response when Pinata is not configured ──────────────────────────
    if (!apiKey || !secretKey) {
      const mockHash = 'Qm' + Buffer.from(userName + Date.now()).toString('base64').substring(0, 44);
      console.warn('⚠️  Pinata not configured – returning mock folder hash');
      return res.json({
        success: true,
        folderHash: mockHash,
        folderUrl: `${PINATA_GATEWAY}${mockHash}`,
        documents: {
          idImage: {
            filename: 'id-document.jpg',
            url: `${PINATA_GATEWAY}${mockHash}/${userName}/KYC/ID/id-document.jpg`,
            mock: true
          },
          selfieImage: {
            filename: 'selfie.jpg',
            url: `${PINATA_GATEWAY}${mockHash}/${userName}/KYC/Selfie/selfie.jpg`,
            mock: true
          }
        },
        gateway: PINATA_GATEWAY,
        mock: true
      });
    }

    // ── Build a SINGLE FormData with both files → one Pinata folder ──────────
    const formData = new FormData();

    if (idImage) {
      const buffer = Buffer.from(idImage.replace(/^data:image\/\w+;base64,/, ''), 'base64');
      formData.append('file', buffer, {
        filepath: `${userName}/KYC/ID/id-document.jpg`,
        contentType: 'image/jpeg'
      });
    }

    if (selfieImage) {
      const buffer = Buffer.from(selfieImage.replace(/^data:image\/\w+;base64,/, ''), 'base64');
      formData.append('file', buffer, {
        filepath: `${userName}/KYC/Selfie/selfie.jpg`,
        contentType: 'image/jpeg'
      });
    }

    // folder-level metadata visible in Pinata dashboard
    formData.append('pinataMetadata', JSON.stringify({
      name: userName,
      keyvalues: {
        folder: 'KYC',
        userName,
        userId: userId || 'unknown',
        documentType: documentType || 'government_id',
        uploadedAt: new Date().toISOString(),
        type: 'kyc_folder'
      }
    }));

    // wrapWithDirectory=true makes Pinata treat the upload as a real IPFS directory
    formData.append('pinataOptions', JSON.stringify({
      cidVersion: 1,
      wrapWithDirectory: true
    }));

    const response = await axios.post(
      `${PINATA_API_URL}/pinning/pinFileToIPFS`,
      formData,
      {
        maxBodyLength: Infinity,
        headers: {
          'Content-Type': `multipart/form-data; boundary=${formData._boundary}`,
          'pinata_api_key': apiKey,
          'pinata_secret_api_key': secretKey
        }
      }
    );

    const folderHash = response.data.IpfsHash;

    console.log(`✅ KYC folder uploaded: ${folderHash}`);
    console.log(`   Pinata name: ${userName}`);

    res.json({
      success: true,
      folderHash,
      folderUrl: `${PINATA_GATEWAY}${folderHash}`,
      documents: {
        idImage: {
          filename: 'id-document.jpg',
          ipfsHash: `${folderHash}/${userName}/KYC/ID/id-document.jpg`,
          url: `${PINATA_GATEWAY}${folderHash}/${userName}/KYC/ID/id-document.jpg`
        },
        selfieImage: {
          filename: 'selfie.jpg',
          ipfsHash: `${folderHash}/${userName}/KYC/Selfie/selfie.jpg`,
          url: `${PINATA_GATEWAY}${folderHash}/${userName}/KYC/Selfie/selfie.jpg`
        }
      },
      gateway: PINATA_GATEWAY
    });

  } catch (error) {
    console.error('KYC folder upload error:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to upload KYC documents',
      details: error.response?.data?.error || error.message
    });
  }
});

/**
 * Migrate existing users' individual KYC pins into per-user folders
 * POST /api/kyc/migrate-to-folders
 * Admin only – downloads existing files from gateway, re-uploads as a folder
 */
router.post('/migrate-to-folders', auth, async (req, res) => {
  try {
    const User = require('./User');

    // require admin
    const admin = await User.findById(req.user.id);
    if (!admin || !admin.isAdmin) {
      return res.status(403).json({ msg: 'Admin access required' });
    }

    const apiKey = process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_API_KEY;
    if (!apiKey || !secretKey) {
      return res.status(400).json({ msg: 'Pinata credentials not configured' });
    }

    // find users who have KYC docs with individual hashes but no folder hash yet
    const users = await User.find({
      'kycDocuments.idImageUrl': { $exists: true, $ne: null },
      'kycDocuments.selfieImageUrl': { $exists: true, $ne: null },
      'kycDocuments.folderIPFS': { $exists: false }
    });

    console.log(`🔄 Migrating KYC documents for ${users.length} users to folders...`);

    const results = { migrated: [], failed: [], skipped: [] };

    for (const user of users) {
      try {
        const { idImageUrl, selfieImageUrl } = user.kycDocuments;
        if (!idImageUrl || !selfieImageUrl) {
          results.skipped.push({ userId: user._id, reason: 'Missing image URLs' });
          continue;
        }

        const userName = user.fullName.replace(/[^a-zA-Z0-9_-]/g, '_');

        // download both files from the existing IPFS gateway URLs
        const [idResponse, selfieResponse] = await Promise.all([
          axios.get(idImageUrl, { responseType: 'arraybuffer', timeout: 15000 }),
          axios.get(selfieImageUrl, { responseType: 'arraybuffer', timeout: 15000 })
        ]);

        const idBuffer = Buffer.from(idResponse.data);
        const selfieBuffer = Buffer.from(selfieResponse.data);

        // re-upload as a folder
        const formData = new FormData();
        formData.append('file', idBuffer, {
          filepath: `${userName}/KYC/ID/id-document.jpg`,
          contentType: 'image/jpeg'
        });
        formData.append('file', selfieBuffer, {
          filepath: `${userName}/KYC/Selfie/selfie.jpg`,
          contentType: 'image/jpeg'
        });
        formData.append('pinataMetadata', JSON.stringify({
          name: userName,
          keyvalues: {
            folder: 'KYC',
            userName,
            userId: user._id.toString(),
            type: 'kyc_folder_migrated',
            migratedAt: new Date().toISOString()
          }
        }));
        formData.append('pinataOptions', JSON.stringify({
          cidVersion: 1,
          wrapWithDirectory: true
        }));

        const pinataResponse = await axios.post(
          `${PINATA_API_URL}/pinning/pinFileToIPFS`,
          formData,
          {
            maxBodyLength: Infinity,
            headers: {
              'Content-Type': `multipart/form-data; boundary=${formData._boundary}`,
              'pinata_api_key': apiKey,
              'pinata_secret_api_key': secretKey
            }
          }
        );

        const folderHash = pinataResponse.data.IpfsHash;

        // update the user's document with the new folder info
        user.kycDocuments.folderIPFS = folderHash;
        user.kycDocuments.folderUrl = `${PINATA_GATEWAY}${folderHash}`;
        user.kycDocuments.idImageUrl = `${PINATA_GATEWAY}${folderHash}/${userName}/KYC/ID/id-document.jpg`;
        user.kycDocuments.selfieImageUrl = `${PINATA_GATEWAY}${folderHash}/${userName}/KYC/Selfie/selfie.jpg`;
        await user.save();

        console.log(`   ✅ ${user.fullName} → ${folderHash}`);
        results.migrated.push({ userId: user._id, fullName: user.fullName, folderHash });

      } catch (err) {
        console.error(`   ❌ Failed for ${user.fullName}:`, err.message);
        results.failed.push({ userId: user._id, fullName: user.fullName, error: err.message });
      }
    }

    res.json({
      msg: `Migration complete. ${results.migrated.length} migrated, ${results.failed.length} failed, ${results.skipped.length} skipped.`,
      results
    });

  } catch (err) {
    console.error('Migration error:', err.message);
    res.status(500).json({ msg: 'Migration failed', error: err.message });
  }
});

/**
 * Get IPFS gateway URL
 * GET /api/kyc/gateway
 */
router.get('/gateway', (_req, res) => {
  res.json({
    gateway: PINATA_GATEWAY,
    configured: !!(process.env.PINATA_API_KEY && process.env.PINATA_SECRET_API_KEY)
  });
});

/**
 * Test Pinata connection
 * GET /api/kyc/test-connection
 */
router.get('/test-connection', async (_req, res) => {
  try {
    const apiKey = process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_API_KEY;

    if (!apiKey || !secretKey) {
      return res.json({ connected: false, message: 'Pinata credentials not configured' });
    }

    const response = await axios.get(`${PINATA_API_URL}/data/testAuthentication`, {
      headers: { 'pinata_api_key': apiKey, 'pinata_secret_api_key': secretKey }
    });

    res.json({ connected: true, message: response.data.message || 'Pinata connection successful' });

  } catch (error) {
    res.json({ connected: false, message: 'Pinata connection failed', error: error.response?.data?.error || error.message });
  }
});

module.exports = router;
