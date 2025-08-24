import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { connectWallet, mintNFT, checkNFTOwnership } from '../web3';
import { TOKEN_IDS } from '../web3';
import { toast } from 'react-toastify';

const Profile = () => {
    const { currentUser, userProfile, updateUserProfile, signout } = useAuth();
    const [walletConnected, setWalletConnected] = useState(false);
    const [nftOwnership, setNftOwnership] = useState({
        [TOKEN_IDS.BRONZE_30_DAYS]: false,
        [TOKEN_IDS.SILVER_60_DAYS]: false,
        [TOKEN_IDS.GOLD_90_DAYS]: false
    });
    const [minting, setMinting] = useState(false);

    // Check NFT ownership when wallet is connected
    useEffect(() => {
        const checkOwnership = async () => {
            if (userProfile?.walletAddress) {
                try {
                    const ownership = {};
                    for (const [key, tokenId] of Object.entries(TOKEN_IDS)) {
                        ownership[tokenId] = await checkNFTOwnership(null, userProfile.walletAddress, tokenId);
                    }
                    setNftOwnership(ownership);
                } catch (error) {
                    console.error('Error checking NFT ownership:', error);
                }
            }
        };

        checkOwnership();
    }, [userProfile?.walletAddress]);

    const handleWalletConnect = async () => {
        try {
            const { address } = await connectWallet();
            await updateUserProfile({ walletAddress: address });
            setWalletConnected(true);
            toast.success('Wallet connected successfully! 🦊');
        } catch (error) {
            toast.error('Failed to connect wallet: ' + error.message);
        }
    };

    const handleMintNFT = async (tokenId, milestone) => {
        if (!userProfile?.walletAddress) {
            toast.error('Please connect your wallet first');
            return;
        }

        setMinting(true);
        try {
            const { signer } = await connectWallet();
            await mintNFT(signer, tokenId);

            // Update ownership status
            setNftOwnership(prev => ({
                ...prev,
                [tokenId]: true
            }));

            toast.success(`${milestone} NFT minted successfully! 🎉`);
        } catch (error) {
            toast.error('Failed to mint NFT: ' + error.message);
        } finally {
            setMinting(false);
        }
    };

    const handleSignOut = async () => {
        try {
            await signout();
            toast.success('Signed out successfully');
        } catch (error) {
            toast.error('Error signing out: ' + error.message);
        }
    };

    const renderNFTBadge = (tokenId, milestone, color, emoji) => {
        const isOwned = nftOwnership[tokenId];
        const isGoalCompleted = userProfile?.goals?.[milestone]?.completed;

        return (
            <div className={`bg-white rounded-lg shadow p-6 border-2 ${isOwned ? 'border-green-500' : 'border-gray-200'
                }`}>
                <div className="text-center">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl mx-auto mb-4 ${isOwned ? 'bg-green-500' : color
                        }`}>
                        {emoji}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {milestone}-Day {isOwned ? 'NFT' : 'Goal'}
                    </h3>

                    {isOwned ? (
                        <div className="text-green-600 font-medium">✅ NFT Minted!</div>
                    ) : isGoalCompleted ? (
                        <button
                            onClick={() => handleMintNFT(tokenId, `${milestone}-Day`)}
                            disabled={minting || !userProfile?.walletAddress}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {minting ? 'Minting...' : 'Mint NFT'}
                        </button>
                    ) : (
                        <div className="text-gray-500">Goal not completed yet</div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            Profile 👤
                        </h1>
                        <p className="text-gray-600">
                            Manage your account and view your achievements
                        </p>
                    </div>
                    <button
                        onClick={handleSignOut}
                        className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                    >
                        Sign Out
                    </button>
                </div>
            </div>

            {/* User Info */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                        <p className="text-gray-900">{userProfile?.displayName || 'Not set'}</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <p className="text-gray-900">{userProfile?.email}</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Member Since</label>
                        <p className="text-gray-900">
                            {userProfile?.createdAt ?
                                new Date(userProfile.createdAt.toDate()).toLocaleDateString() :
                                'Unknown'
                            }
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Wallet Address</label>
                        {userProfile?.walletAddress ? (
                            <p className="text-gray-900 font-mono text-sm">
                                {userProfile.walletAddress.slice(0, 6)}...{userProfile.walletAddress.slice(-4)}
                            </p>
                        ) : (
                            <button
                                onClick={handleWalletConnect}
                                className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
                            >
                                Connect Wallet
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Goals Summary */}
            {userProfile?.goals && (
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Goals</h2>
                    <div className="space-y-4">
                        {[30, 60, 90].map(milestone => {
                            const goal = userProfile.goals[milestone];
                            if (!goal?.description) return null;

                            return (
                                <div key={milestone} className="border border-gray-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="font-medium text-gray-900">
                                            {milestone}-Day Goal
                                        </h3>
                                        {goal.completed ? (
                                            <span className="text-green-600 text-sm font-medium">✅ Completed</span>
                                        ) : (
                                            <span className="text-gray-500 text-sm">In Progress</span>
                                        )}
                                    </div>
                                    <p className="text-gray-700 mb-2">{goal.description}</p>
                                    <p className="text-sm text-gray-500">
                                        <strong>Proof required:</strong> {goal.proofType}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* NFT Badges */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">NFT Badges</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {renderNFTBadge(TOKEN_IDS.BRONZE_30_DAYS, 30, 'bg-yellow-500', '🥉')}
                    {renderNFTBadge(TOKEN_IDS.SILVER_60_DAYS, 60, 'bg-gray-400', '🥈')}
                    {renderNFTBadge(TOKEN_IDS.GOLD_90_DAYS, 90, 'bg-yellow-600', '🥇')}
                </div>

                {!userProfile?.walletAddress && (
                    <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-yellow-800 text-sm">
                            💡 Connect your wallet to mint NFT badges when you complete your goals!
                        </p>
                    </div>
                )}
            </div>

            {/* Stats */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Stats</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{userProfile?.streak || 0}</div>
                        <div className="text-sm text-gray-600">Day Streak</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{userProfile?.completedDays || 0}</div>
                        <div className="text-sm text-gray-600">Days Completed</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">{userProfile?.totalDays || 0}</div>
                        <div className="text-sm text-gray-600">Total Days</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                            {userProfile?.nfts?.length || 0}
                        </div>
                        <div className="text-sm text-gray-600">NFTs Earned</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
