const hre = require("hardhat");

async function main() {
    console.log("Deploying ProofPathNFT contract...");

    const ProofPathNFT = await hre.ethers.getContractFactory("ProofPathNFT");
    const proofPathNFT = await ProofPathNFT.deploy();

    await proofPathNFT.waitForDeployment();

    const address = await proofPathNFT.getAddress();
    console.log("ProofPathNFT deployed to:", address);

    // Verify the contract on BaseScan
    console.log("Waiting for block confirmations...");
    await proofPathNFT.deploymentTransaction().wait(6);

    console.log("Verifying contract...");
    try {
        await hre.run("verify:verify", {
            address: address,
            constructorArguments: [],
        });
        console.log("Contract verified on BaseScan!");
    } catch (error) {
        console.log("Verification failed:", error.message);
    }

    console.log("Deployment completed!");
    console.log("Contract address:", address);
    console.log("Network:", hre.network.name);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
