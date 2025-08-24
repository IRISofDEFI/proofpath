# 🏆 ProofPath - 90-Day Challenge Tracker

A web application for tracking 90-day challenges with NFT rewards on the BASE blockchain.

## ✨ Features

- **Goal Setting**: Define SMART goals for 30, 60, and 90-day milestones
- **Daily Tracking**: Upload daily proofs (images/links) to track progress
- **Calendar Dashboard**: Visual 90-day calendar with color-coded progress
- **NFT Rewards**: Mint Bronze, Silver, and Gold NFT badges on BASE blockchain
- **Admin Verification**: Manual milestone proof verification to prevent abuse
- **Mobile Responsive**: Optimized for mobile and desktop use

## 🛠️ Tech Stack

- **Frontend**: React.js, Tailwind CSS, React Calendar
- **Backend**: Firebase (Auth, Firestore, Storage, Cloud Messaging)
- **Blockchain**: BASE Testnet/Mainnet, OpenZeppelin, WalletConnect
- **Deployment**: Vercel

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Create a `.env` file:
```env
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
PRIVATE_KEY=your_wallet_private_key
```

### 3. Deploy Smart Contract
```bash
npm run deploy:testnet
```

### 4. Start Development
```bash
npm start
```

## 📱 Usage

1. **Sign Up/Login** with email/password or wallet
2. **Set Goals** for 30, 60, and 90-day milestones
3. **Upload Daily Proofs** (images or links)
4. **Monitor Progress** with calendar and stats
5. **Submit Milestones** when reaching goals
6. **Mint NFTs** after admin approval

## 🔧 Configuration

Update Firebase config in `src/firebase.js` and contract address in `src/web3.js` after deployment.

## 🚀 Deploy to Vercel

```bash
npm run build
vercel --prod
```

## 📄 License

MIT License
