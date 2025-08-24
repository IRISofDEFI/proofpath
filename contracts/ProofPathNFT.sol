// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title ProofPathNFT
 * @dev ERC-721 contract for ProofPath milestone badges
 * Bronze (30 days), Silver (60 days), Gold (90 days)
 */
contract ProofPathNFT is ERC721, Ownable {
    using Counters for Counters.Counter;
    
    Counters.Counter private _tokenIds;
    
    // Token IDs for different milestones
    uint256 public constant BRONZE_30_DAYS = 1;
    uint256 public constant SILVER_60_DAYS = 2;
    uint256 public constant GOLD_90_DAYS = 3;
    
    // Mapping to track which addresses can mint specific tokens
    mapping(address => mapping(uint256 => bool)) public approvedMinters;
    
    // Base URI for token metadata
    string private _baseTokenURI;
    
    // Events
    event MinterApproved(address indexed minter, uint256 indexed tokenId);
    event MinterRevoked(address indexed minter, uint256 indexed tokenId);
    event NFTMinted(address indexed to, uint256 indexed tokenId, uint256 milestone);
    
    constructor() ERC721("ProofPath Badges", "PPB") Ownable(msg.sender) {
        _baseTokenURI = "https://proofpath.com/api/metadata/";
    }
    
    /**
     * @dev Approve an address to mint a specific token
     * @param minter Address to approve
     * @param tokenId Token ID to approve for minting
     */
    function approveMinter(address minter, uint256 tokenId) external onlyOwner {
        require(tokenId >= 1 && tokenId <= 3, "Invalid token ID");
        approvedMinters[minter][tokenId] = true;
        emit MinterApproved(minter, tokenId);
    }
    
    /**
     * @dev Revoke minting approval for an address
     * @param minter Address to revoke approval from
     * @param tokenId Token ID to revoke approval for
     */
    function revokeMinter(address minter, uint256 tokenId) external onlyOwner {
        approvedMinters[minter][tokenId] = false;
        emit MinterRevoked(minter, tokenId);
    }
    
    /**
     * @dev Mint an NFT badge (only approved addresses)
     * @param tokenId Token ID to mint (1=Bronze, 2=Silver, 3=Gold)
     */
    function mint(uint256 tokenId) external {
        require(tokenId >= 1 && tokenId <= 3, "Invalid token ID");
        require(approvedMinters[msg.sender][tokenId], "Not approved to mint this token");
        require(!_exists(tokenId), "Token already exists");
        
        _mint(msg.sender, tokenId);
        
        // Determine milestone based on token ID
        uint256 milestone;
        if (tokenId == BRONZE_30_DAYS) milestone = 30;
        else if (tokenId == SILVER_60_DAYS) milestone = 60;
        else if (tokenId == GOLD_90_DAYS) milestone = 90;
        
        emit NFTMinted(msg.sender, tokenId, milestone);
    }
    
    /**
     * @dev Batch approve multiple addresses for minting
     * @param minters Array of addresses to approve
     * @param tokenId Token ID to approve for all addresses
     */
    function batchApproveMinters(address[] calldata minters, uint256 tokenId) external onlyOwner {
        require(tokenId >= 1 && tokenId <= 3, "Invalid token ID");
        
        for (uint256 i = 0; i < minters.length; i++) {
            approvedMinters[minters[i]][tokenId] = true;
            emit MinterApproved(minters[i], tokenId);
        }
    }
    
    /**
     * @dev Check if an address is approved to mint a specific token
     * @param minter Address to check
     * @param tokenId Token ID to check
     * @return bool True if approved
     */
    function isApprovedMinter(address minter, uint256 tokenId) external view returns (bool) {
        return approvedMinters[minter][tokenId];
    }
    
    /**
     * @dev Get the milestone for a token ID
     * @param tokenId Token ID
     * @return uint256 Milestone (30, 60, or 90)
     */
    function getMilestone(uint256 tokenId) external pure returns (uint256) {
        require(tokenId >= 1 && tokenId <= 3, "Invalid token ID");
        
        if (tokenId == BRONZE_30_DAYS) return 30;
        if (tokenId == SILVER_60_DAYS) return 60;
        if (tokenId == GOLD_90_DAYS) return 90;
        
        return 0;
    }
    
    /**
     * @dev Set the base URI for token metadata
     * @param baseURI New base URI
     */
    function setBaseURI(string memory baseURI) external onlyOwner {
        _baseTokenURI = baseURI;
    }
    
    /**
     * @dev Get the base URI for token metadata
     * @return string Base URI
     */
    function baseURI() external view returns (string memory) {
        return _baseTokenURI;
    }
    
    /**
     * @dev Override _baseURI function
     */
    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }
    
    /**
     * @dev Get token URI for a specific token
     * @param tokenId Token ID
     * @return string Token URI
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "Token does not exist");
        return string(abi.encodePacked(_baseURI(), _toString(tokenId)));
    }
    
    /**
     * @dev Convert uint256 to string
     * @param value Number to convert
     * @return string String representation
     */
    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }
        
        uint256 temp = value;
        uint256 digits;
        
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        
        bytes memory buffer = new bytes(digits);
        
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        
        return string(buffer);
    }
    
    /**
     * @dev Override _exists to check if token exists
     * @param tokenId Token ID to check
     * @return bool True if token exists
     */
    function _exists(uint256 tokenId) internal view returns (bool) {
        return _ownerOf(tokenId) != address(0);
    }
}
