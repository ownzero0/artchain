const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const { initIPFS } = require('./config/ipfs');

// load env vars
dotenv.config();

const app = express();

// enable CORS
app.use(cors());

// body Parser Middleware - increased limit for base64 image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// seed default admin account
async function seedAdminAccount() {
  try {
    const User = require('./User');
    const existingAdmin = await User.findOne({ email: 'admin@artchain.com' });
    if (!existingAdmin) {
      const admin = new User({
        fullName: 'ArtChain Admin',
        email: 'admin@artchain.com',
        password: 'admin12345',
        isAdmin: true,
        role: 'admin',
        kycVerified: true,
        kycStatus: 'verified',
        status: 'active',
        walletAddress: '0x0000000000000000000000000000000000000001',
      });
      await admin.save();
      console.log('✓ Default admin account created: admin@artchain.com');
    } else {
      // ensure existing admin has the correct role
      if (existingAdmin.role !== 'admin' || !existingAdmin.isAdmin) {
        existingAdmin.role = 'admin';
        existingAdmin.isAdmin = true;
        await existingAdmin.save();
      }
      console.log('✓ Admin account already exists: admin@artchain.com');
    }
  } catch (err) {
    console.error('⚠ Error seeding admin account:', err.message);
  }
}

// connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✓ MongoDB Connected...');
    await seedAdminAccount();
  })
  .catch(err => console.error('✗ MongoDB Connection Error:', err));

// initialize IPFS
try {
  initIPFS();
} catch (err) {
  console.warn('⚠ IPFS initialization warning:', err.message);
  console.warn('  The application will still run, but IPFS features may not be available.');
  console.warn('  Please configure IPFS settings in .env file.');
}

// define Routes
app.use('/api/users', require('./users.js'));
app.use('/api/artworks', require('./artworks.js'));
app.use('/api/ratings', require('./ratings.js'));
app.use('/api/transactions', require('./transactions.js'));
app.use('/api/kyc', require('./kyc.js'));

// health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date(),
    mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
  });
});

// aPI endpoint to get users as JSON (for Excel export)
app.get('/api/admin/users-export', async (req, res) => {
  try {
    const User = require('./User');
    const users = await User.find({}).select('-password').lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// root endpoint - serves HTML dashboard
app.get('/', async (req, res) => {
  // get stats and users from MongoDB
  let userCount = 0;
  let artworkCount = 0;
  let mongoStatus = 'Disconnected';                             
  let users = [];

  try {
    if (mongoose.connection.readyState === 1) {
      mongoStatus = 'Connected';
      const User = require('./User');
      const Artwork = require('./Artwork');
      userCount = await User.countDocuments();
      artworkCount = await Artwork.countDocuments();
      users = await User.find({}).select('-password').lean();
    }
  } catch (err) {
    console.error('Stats error:', err.message);
  }

  // generate user rows for the table
  const userRows = users.map(user => {
    const kycStatus = user.kycVerified ? '✅ Verified' : (user.kycDocuments ? '⏳ Pending' : '❌ Not Submitted');
    const idDocHash = user.kycDocuments?.idImageIPFS || user.kycDocuments?.ipfsData?.idImageHash || '-';
    const selfieHash = user.kycDocuments?.selfieImageIPFS || user.kycDocuments?.ipfsData?.selfieImageHash || '-';
    const idDocUrl = user.kycDocuments?.ipfsData?.idImageUrl || (idDocHash !== '-' ? 'https://gateway.pinata.cloud/ipfs/' + idDocHash : '');
    const selfieUrl = user.kycDocuments?.ipfsData?.selfieImageUrl || (selfieHash !== '-' ? 'https://gateway.pinata.cloud/ipfs/' + selfieHash : '');

    return '<tr>' +
      '<td>' + (user._id || '-') + '</td>' +
      '<td>' + (user.fullName || '-') + '</td>' +
      '<td>' + (user.email || '-') + '</td>' +
      '<td class="wallet-cell" title="' + (user.walletAddress || '-') + '">' + (user.walletAddress ? user.walletAddress.substring(0, 10) + '...' : '-') + '</td>' +
      '<td><span class="status-badge ' + (user.kycVerified ? 'verified' : (user.kycDocuments ? 'pending' : 'not-submitted')) + '">' + kycStatus + '</span></td>' +
      '<td>' + (user.kycDocuments?.documentType || '-') + '</td>' +
      '<td>' + (idDocHash !== '-' ? '<a href="' + idDocUrl + '" target="_blank" class="ipfs-link">' + idDocHash.substring(0, 12) + '...</a>' : '-') + '</td>' +
      '<td>' + (selfieHash !== '-' ? '<a href="' + selfieUrl + '" target="_blank" class="ipfs-link">' + selfieHash.substring(0, 12) + '...</a>' : '-') + '</td>' +
      '<td><span class="role-badge role-' + (user.role || (user.isAdmin ? 'admin' : 'user')) + '">' +
        (user.role === 'admin' || user.isAdmin ? '👑 Admin' :
         user.role === 'moderator' ? '🛡️ Moderator' : '👤 User') +
      '</span></td>' +
      '<td>' + (user.status || 'active') + '</td>' +
      '<td>' + (user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-') + '</td>' +
      '</tr>';
  }).join('');

  const usersTableHtml = users.length > 0
    ? '<div class="table-wrapper"><table class="excel-table" id="usersTable"><thead><tr>' +
      '<th>ID</th><th>Full Name</th><th>Email</th><th>Wallet Address</th><th>KYC Status</th>' +
      '<th>Doc Type</th><th>ID Document (IPFS)</th><th>Selfie (IPFS)</th><th>Role</th><th>Status</th><th>Registered</th>' +
      '</tr></thead><tbody>' + userRows + '</tbody></table></div>'
    : '<div class="no-data">No users registered yet</div>';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ArtChain API Server</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      min-height: 100vh;
      color: #fff;
      padding: 40px 20px;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    .header { text-align: center; margin-bottom: 40px; }
    .header h1 {
      font-size: 2.5rem;
      background: linear-gradient(90deg, #e94560, #f39c12);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 10px;
    }
    .header .version { color: #888; font-size: 1rem; }
    .status-bar {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin-bottom: 40px;
      flex-wrap: wrap;
    }
    .status-item {
      background: rgba(255,255,255,0.1);
      padding: 15px 25px;
      border-radius: 10px;
      text-align: center;
      min-width: 150px;
    }
    .status-item .label { font-size: 0.85rem; color: #aaa; margin-bottom: 5px; }
    .status-item .value { font-size: 1.5rem; font-weight: bold; }
    .status-item .value.connected { color: #4ade80; }
    .status-item .value.disconnected { color: #f87171; }
    .section {
      background: rgba(255,255,255,0.05);
      border-radius: 15px;
      padding: 25px;
      margin-bottom: 30px;
      overflow-x: auto;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 15px;
    }
    .section h2 {
      font-size: 1.3rem;
      color: #e94560;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .download-btn {
      background: linear-gradient(90deg, #22c55e, #16a34a);
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .download-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 15px rgba(34, 197, 94, 0.4);
    }
    .excel-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
      min-width: 1200px;
    }
    .excel-table th, .excel-table td {
      padding: 10px 12px;
      text-align: left;
      border: 1px solid rgba(255,255,255,0.15);
      white-space: nowrap;
    }
    .excel-table th {
      background: linear-gradient(135deg, #e94560, #d63850);
      font-weight: 600;
      color: white;
      position: sticky;
      top: 0;
    }
    .excel-table tr:nth-child(even) { background: rgba(255,255,255,0.03); }
    .excel-table tr:hover { background: rgba(233, 69, 96, 0.15); }
    .wallet-cell { max-width: 120px; overflow: hidden; text-overflow: ellipsis; }
    .status-badge { padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; }
    .status-badge.verified { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
    .status-badge.pending { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
    .status-badge.not-submitted { background: rgba(239, 68, 68, 0.2); color: #f87171; }
    .ipfs-link { color: #60a5fa; text-decoration: none; font-family: monospace; font-size: 0.8rem; }
    .ipfs-link:hover { text-decoration: underline; color: #93c5fd; }
    .role-badge { padding: 4px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700; display: inline-block; }
    .role-badge.role-admin { background: linear-gradient(135deg, #8b5cf6, #6366f1); color: #fff; box-shadow: 0 0 8px rgba(139,92,246,0.4); }
    .role-badge.role-moderator { background: linear-gradient(135deg, #06b6d4, #0284c7); color: #fff; }
    .role-badge.role-user { background: rgba(255,255,255,0.1); color: #aaa; }
    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    .stat-card {
      background: linear-gradient(135deg, rgba(233, 69, 96, 0.2), rgba(243, 156, 18, 0.2));
      padding: 20px;
      border-radius: 10px;
      text-align: center;
    }
    .stat-card .number { font-size: 2.5rem; font-weight: bold; color: #f39c12; }
    .stat-card .label { color: #aaa; margin-top: 5px; }
    .no-data { text-align: center; padding: 40px; color: #888; }
    .footer { text-align: center; margin-top: 40px; color: #666; font-size: 0.9rem; }
    a { color: #e94560; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .table-wrapper { max-height: 500px; overflow-y: auto; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎨 ArtChain API Server</h1>
      <div class="version">Version 2.0.0</div>
    </div>

    <div class="status-bar">
      <div class="status-item">
        <div class="label">Server Status</div>
        <div class="value connected">● Online</div>
      </div>
      <div class="status-item">
        <div class="label">MongoDB</div>
        <div class="value ${mongoStatus === 'Connected' ? 'connected' : 'disconnected'}">● ${mongoStatus}</div>
      </div>
      <div class="status-item">
        <div class="label">Environment</div>
        <div class="value">${process.env.NODE_ENV || 'development'}</div>
      </div>
    </div>

    <div class="section">
      <h2>📊 Database Statistics</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="number">${userCount}</div>
          <div class="label">Registered Users</div>
        </div>
        <div class="stat-card">
          <div class="number">${artworkCount}</div>
          <div class="label">Artworks</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-header">
        <h2>👥 Registered Users</h2>
        <button class="download-btn" onclick="downloadExcel()">
          📥 Download Excel
        </button>
      </div>
      ${usersTableHtml}
    </div>

    <div class="footer">
      <p>Frontend: <a href="http://localhost:3000">http://localhost:3000</a></p>
      <p style="margin-top: 10px;">© ${new Date().getFullYear()} ArtChain - NFT Marketplace</p>
    </div>
  </div>

  <script>
    async function downloadExcel() {
      try {
        const response = await fetch('/api/admin/users-export');
        const users = await response.json();

        const excelData = users.map(user => ({
          'ID': user._id || '',
          'Full Name': user.fullName || '',
          'Email': user.email || '',
          'Wallet Address': user.walletAddress || '',
          'KYC Verified': user.kycVerified ? 'Yes' : 'No',
          'KYC Status': user.kycVerified ? 'Verified' : (user.kycDocuments ? 'Pending' : 'Not Submitted'),
          'Document Type': user.kycDocuments?.documentType || '',
          'ID Document IPFS Hash': user.kycDocuments?.idImageIPFS || user.kycDocuments?.ipfsData?.idImageHash || '',
          'ID Document URL': user.kycDocuments?.ipfsData?.idImageUrl || '',
          'Selfie IPFS Hash': user.kycDocuments?.selfieImageIPFS || user.kycDocuments?.ipfsData?.selfieImageHash || '',
          'Selfie URL': user.kycDocuments?.ipfsData?.selfieImageUrl || '',
          'Role': user.role === 'admin' || user.isAdmin ? 'Admin' : user.role === 'moderator' ? 'Moderator' : 'User',
          'Account Status': user.status || 'active',
          'Registered Date': user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '',
          'Last Login': user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : '',
        }));

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);

        ws['!cols'] = [
          { wch: 26 }, { wch: 20 }, { wch: 25 }, { wch: 45 }, { wch: 12 },
          { wch: 15 }, { wch: 15 }, { wch: 50 }, { wch: 60 }, { wch: 50 },
          { wch: 60 }, { wch: 10 }, { wch: 12 }, { wch: 15 }, { wch: 15 },
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'Users');

        const date = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, 'ArtChain_Users_' + date + '.xlsx');
      } catch (error) {
        console.error('Error downloading Excel:', error);
        alert('Failed to download Excel file. Please try again.');
      }
    }
  </script>
</body>
</html>
  `;

  res.send(html);
});

// error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    msg: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('═══════════════════════════════════════════════════');
  console.log(`✓ ArtChain Server started on port ${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✓ Server URL: http://localhost:${PORT}`);
  console.log('═══════════════════════════════════════════════════');
});
