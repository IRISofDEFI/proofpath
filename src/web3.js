import { ethers } from 'ethers';
import WalletConnectProvider from '@walletconnect/web3-provider';

// BASE testnet configuration
export const BASE_TESTNET = {
    chainId: 84531,
    chainName: 'Base Goerli Testnet',
    nativeCurrency: {
        name: 'ETH',
        symbol: 'ETH',
        decimals: 18,
    },
    rpcUrls: ['https://goerli.base.org'],
    blockExplorerUrls: ['https://goerli.basescan.org'],
};

// NFT Contract ABI (simplified ERC-721)
export const NFT_ABI = [
    "function mint(uint256 tokenId) external",
    "function ownerOf(uint256 tokenId) external view returns (address)",
    "function tokenURI(uint256 tokenId) external view returns (string)",
    "function totalSupply() external view returns (uint256)",
    "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
];

// NFT Contract Address (deploy this contract first)
export const NFT_CONTRACT_ADDRESS = "0x..."; // Replace with your deployed contract address

// Token IDs for different milestones
export const TOKEN_IDS = {
    BRONZE_30_DAYS: 1,
    SILVER_60_DAYS: 2,
    GOLD_90_DAYS: 3,
};

// Initialize WalletConnect provider
export const getWalletConnectProvider = () => {
    return new WalletConnectProvider({
        rpc: {
            [BASE_TESTNET.chainId]: BASE_TESTNET.rpcUrls[0],
        },
    });
};

// Connect to wallet
export const connectWallet = async () => {
    try {
        const provider = getWalletConnectProvider();
        await provider.enable();

        const ethersProvider = new ethers.BrowserProvider(provider);
        const signer = await ethersProvider.getSigner();
        const address = await signer.getAddress();

        // Switch to BASE testnet
        await switchToBaseTestnet(ethersProvider);

        return { provider: ethersProvider, signer, address };
    } catch (error) {
        console.error('Error connecting wallet:', error);
        throw error;
    }
};

// Switch to BASE testnet
export const switchToBaseTestnet = async (provider) => {
    try {
        await provider.send('wallet_switchEthereumChain', [
            { chainId: `0x${BASE_TESTNET.chainId.toString(16)}` }
        ]);
    } catch (switchError) {
        // If the network doesn't exist, add it
        if (switchError.code === 4902) {
            await provider.send('wallet_addEthereumChain', [
                {
                    chainId: `0x${BASE_TESTNET.chainId.toString(16)}`,
                    chainName: BASE_TESTNET.chainName,
                    nativeCurrency: BASE_TESTNET.nativeCurrency,
                    rpcUrls: BASE_TESTNET.rpcUrls,
                    blockExplorerUrls: BASE_TESTNET.blockExplorerUrls,
                },
            ]);
        } else {
            throw switchError;
        }
    }
};

// Get NFT contract instance
export const getNFTContract = (signer) => {
    return new ethers.Contract(NFT_CONTRACT_ADDRESS, NFT_ABI, signer);
};

// Mint NFT function
export const mintNFT = async (signer, tokenId) => {
    try {
        const contract = getNFTContract(signer);
        const tx = await contract.mint(tokenId);
        const receipt = await tx.wait();
        return receipt;
    } catch (error) {
        console.error('Error minting NFT:', error);
        throw error;
    }
};

// Check if user owns an NFT
export const checkNFTOwnership = async (provider, address, tokenId) => {
    try {
        const contract = new ethers.Contract(NFT_CONTRACT_ADDRESS, NFT_ABI, provider);
        const owner = await contract.ownerOf(tokenId);
        return owner.toLowerCase() === address.toLowerCase();
    } catch (error) {
        console.error('Error checking NFT ownership:', error);
        return false;
    }
};
