const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("Deploying ArtChain contract...");
  
  // Get the contract factory
  const ArtChain = await hre.ethers.getContractFactory("ArtChain");
  
  // Deploy the contract
  const artChain = await ArtChain.deploy();
  
  // Wait for deployment - ethers v6 syntax
  await artChain.waitForDeployment();
  
  // Get the deployed address - ethers v6 syntax
  const address = await artChain.getAddress();
  
  console.log("ArtChain deployed to:", address);
  
  // Save the contract address and ABI for frontend
  const contractData = {
    address: address,
    abi: JSON.parse(artChain.interface.formatJson())
  };
  
  // Create a config file for frontend
  if (!fs.existsSync('./frontend/src/contracts')) {
    fs.mkdirSync('./frontend/src/contracts', { recursive: true });
  }
  
  fs.writeFileSync(
    './frontend/src/contracts/contractConfig.js',
    `export const contractAddress = "${contractData.address}";\nexport const contractABI = ${JSON.stringify(contractData.abi, null, 2)};`
  );
  
  console.log("Contract configuration saved to frontend/src/contracts/contractConfig.js");
  
  // Verify contract on Etherscan (if not on localhost)
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("Waiting for block confirmations...");
    await artChain.deploymentTransaction().wait(6);
    
    console.log("Verifying contract on Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: address,
        constructorArguments: [],
      });
    } catch (error) {
      console.error("Error verifying contract:", error);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });