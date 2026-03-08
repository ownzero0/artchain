const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("ArtChainModule", (m) => {
  const artChain = m.contract("ArtChain", []);

  return { artChain };
});