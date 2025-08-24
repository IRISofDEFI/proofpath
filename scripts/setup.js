const fs = require('fs');
const path = require('path');

console.log('🏆 ProofPath Setup Script');
console.log('========================\n');

// Check if .env file exists
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
    console.log('✅ .env file already exists');
} else {
    console.log('📝 Creating .env file...');

    const envTemplate = `# Firebase Configuration
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_FIREBASE_VAPID_KEY=your_vapid_key

# Smart Contract Deployment
PRIVATE_KEY=your_wallet_private_key
BASE_GOERLI_RPC_URL=https://goerli.base.org
BASE_MAINNET_RPC_URL=https://mainnet.base.org
BASESCAN_API_KEY=your_basescan_api_key
`;

    fs.writeFileSync(envPath, envTemplate);
    console.log('✅ .env file created');
}

console.log('\n📋 Setup Instructions:');
console.log('1. Update Firebase configuration in src/firebase.js');
console.log('2. Update admin email in src/contexts/AuthContext.js');
console.log('3. Deploy smart contract: npm run deploy:testnet');
console.log('4. Update contract address in src/web3.js');
console.log('5. Start development: npm start');
console.log('\n🎉 Setup complete!');
