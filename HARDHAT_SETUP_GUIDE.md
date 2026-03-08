# ArtChain Hardhat Local Blockchain Setup Guide

This guide explains how to set up a local Ethereum blockchain using Hardhat for testing the ArtChain purchase functionality.

## Prerequisites

- Node.js installed
- MetaMask browser extension installed
- ArtChain project cloned

## Step 1: Start Hardhat Local Node

Open a **new terminal** in the ArtChain project root and run:

```bash
cd c:\Users\mazti\Downloads\ArtChain
npx hardhat node
```

This will start a local Ethereum blockchain and display **20 test accounts**, each with **10,000 ETH**:

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d

Account #2: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC (10000 ETH)
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a

... (and more)
```

**Keep this terminal running** - it's your local blockchain.

## Step 2: Deploy the Smart Contract

In a **second terminal**, deploy the ArtChain contract:

```bash
cd c:\Users\mazti\Downloads\ArtChain
npx hardhat run scripts/deploy.js --network localhost
```

This will output the contract address:
```
ArtChain deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

## Step 3: Configure MetaMask

### Add Hardhat Network to MetaMask

1. Open MetaMask
2. Click the network dropdown (top)
3. Click "Add network" → "Add a network manually"
4. Enter these details:
   - **Network name:** Hardhat Local
   - **New RPC URL:** http://127.0.0.1:8545
   - **Chain ID:** 31337
   - **Currency symbol:** ETH
5. Click "Save"

### Import Test Accounts

To test purchases between users, import at least 2 test accounts:

**Account #0 (Seller):**
1. In MetaMask, click the account icon → "Import account"
2. Select "Private key"
3. Paste: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
4. Click "Import"
5. Rename to "Hardhat Seller"

**Account #1 (Buyer):**
1. Click the account icon → "Import account"
2. Select "Private key"
3. Paste: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
4. Click "Import"
5. Rename to "Hardhat Buyer"

## Step 4: Test Purchase Flow

### Create Test Users in ArtChain

1. **Seller Account:**
   - Switch MetaMask to "Hardhat Seller" (Account #0)
   - Go to http://localhost:3000
   - Sign up with email: `seller@test.com`, password: `seller123`
   - Connect wallet when prompted
   - Upload an artwork and set it for sale (e.g., 0.1 ETH)
   - Wait for admin approval (login as admin to approve)

2. **Buyer Account:**
   - Switch MetaMask to "Hardhat Buyer" (Account #1)
   - Log out and sign up with email: `buyer@test.com`, password: `buyer123`
   - Connect wallet when prompted

### Make a Purchase

1. As the Buyer, go to Marketplace
2. Find the seller's artwork
3. Click on it to open purchase modal
4. Confirm the transaction in MetaMask
5. The ETH will transfer from Buyer to Seller
6. Artwork ownership transfers to Buyer

## Test Accounts Reference

| Account | Address | Private Key |
|---------|---------|-------------|
| #0 | 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 | 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 |
| #1 | 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 | 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d |
| #2 | 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC | 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a |
| #3 | 0x90F79bf6EB2c4f870365E785982E1f101E93b906 | 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6 |
| #4 | 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65 | 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a |

## Troubleshooting

### "Nonce too high" Error
If you get nonce errors after restarting Hardhat:
1. In MetaMask, go to Settings → Advanced
2. Click "Clear activity tab data"
3. Restart MetaMask

### Transaction Stuck
1. Check the Hardhat terminal for errors
2. Make sure MetaMask is connected to "Hardhat Local" network
3. Verify the account has sufficient ETH

### Contract Not Found
1. Re-deploy the contract: `npx hardhat run scripts/deploy.js --network localhost`
2. Update `contractConfig.js` with the new address if different

## Important Notes

- **Test ETH only** - Hardhat accounts have fake ETH that has no real value
- **Data resets** - When you restart `npx hardhat node`, all blockchain data is cleared
- **Admin cannot purchase** - The admin account is designed for management only
- **Users only** - Purchases work between regular users with connected wallets
