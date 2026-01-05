# 🚀 x402 Paywall Demo - User-Friendly Walkthrough

Welcome! This guide will walk you through a demo application that shows how to create a **pay-to-unlock** system using cryptocurrency (USDC on Base blockchain). Think of it like a digital vending machine - you pay a small amount of USDC, and you get access to secret content!

![Unlock Secret Illustration](/home/dekanjbrown/.gemini/antigravity/brain/e5cc95f7-dfc3-4d1c-9348-22be90f18a82/unlock_secret_illustration_1764966159428.png)

## 📋 What You'll Learn

This demo shows **two ways** to unlock a secret:
1. 🌐 **Browser Flow** - Using MetaMask wallet (like a regular user)
2. 🤖 **Agent Flow** - Using a script (like an automated bot or service)

Both methods use the same payment system, proving that the x402 payment protocol works for humans and machines alike!

## 🎯 How It Works

![Payment Flow Diagram](/home/dekanjbrown/.gemini/antigravity/brain/e5cc95f7-dfc3-4d1c-9348-22be90f18a82/payment_flow_diagram_1764966145655.png)

The flow is simple:
1. **Request** - You ask for the secret
2. **Payment Required** - Server says "pay 0.0001 USDC first"
3. **Pay** - You send USDC on the Base blockchain
4. **Verify** - Server checks the blockchain to confirm your payment
5. **Unlock** - Server gives you the secret!

---

## 🛠️ Before You Start

### What You Need

> [!IMPORTANT]
> Make sure you have these ready before starting:

**For the Browser Flow:**
- ✅ MetaMask wallet installed in your browser
- ✅ A small amount of Base ETH (for gas fees, ~$0.10 worth)
- ✅ A small amount of Base USDC (for payment, ~$0.01 worth)
- ✅ Your MetaMask connected to the Base network

**For the Agent Flow:**
- ✅ A funded wallet private key (with Base ETH and USDC)
- ✅ Node.js installed on your computer

### Setup Steps

1. **Copy the environment file:**
   ```bash
   cd /home/dekanjbrown/Projects/playground/cohortx402
   cp .env.example .env
   ```

2. **Edit `.env` file** with your settings:
   - `SERVICE_RECIPIENT_ADDRESS` - Your wallet address (where payments go)
   - `PRICE_IN_USDC` - How much to charge (e.g., `0.0001`)
   - `LOCAL_FACILITATOR_API_KEY` - Any secret key (e.g., `my-secret-key-123`)
   - `AGENT_PRIVATE_KEY` - Private key for the agent script (keep this secret!)

3. **Install dependencies:**
   ```bash
   pnpm install
   ```

4. **Start the app:**
   ```bash
   pnpm dev
   ```
   
   The app will start at `http://localhost:3000` ✨

---

## 🌐 Part 1: Browser Flow (MetaMask)

This is the **user-friendly way** - just like buying something online, but with crypto!

### Step 1: Open the Secret Page

Navigate to: `http://localhost:3000/secret`

You'll see a page with a "Load Secret" button.

### Step 2: Connect Your Wallet

1. Click the **Connect Wallet** button in the header
2. MetaMask will pop up asking for permission
3. Approve the connection
4. Make sure you're on the **Base network** in MetaMask

### Step 3: Request Access

Click the **"Load Secret"** button.

**What happens:**
- The app asks the server for the secret
- Server responds with "402 Payment Required" 
- You'll see payment details:
  - **Scheme:** `evm-txhash`
  - **Amount:** `0.0001 USDC`
  - **Network:** Base

### Step 4: Pay with Your Wallet

Click **"Pay with Wallet"**.

**What happens:**
1. MetaMask opens asking you to confirm the transaction
2. You're sending 0.0001 USDC to the service address
3. After you confirm, the transaction is sent to the Base blockchain
4. The app waits for the transaction to complete

> [!TIP]
> The transaction usually takes 2-5 seconds on Base network!

### Step 5: Secret Unlocked! 🎉

Once the payment is verified on the blockchain:
- The server confirms your payment
- The secret message appears on your screen!
- You've successfully completed the x402 payment flow

**Behind the scenes:**
- Your browser sent the transaction hash to the server
- The server checked the Base blockchain
- It verified you sent the right amount to the right address
- Only then did it release the secret

---

## 🤖 Part 2: Agent Flow (Automated Script)

This is the **programmatic way** - perfect for bots, services, or automated systems.

### What's Different?

Instead of clicking buttons in a browser:
- A script handles everything automatically
- It uses a private key instead of MetaMask
- It can verify payments through special API endpoints

### Running the Agent Demo

**Make sure the app is still running** (`pnpm dev` in another terminal), then:

#### Option A: Using VS Code
1. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
2. Type "Tasks: Run Task"
3. Select **"Test Secret API (agent-client)"**

#### Option B: Using Terminal
```bash
node scripts/agent-client.mjs
```

### What the Agent Does

The script automatically:

1. **🔍 Discovers Requirements**
   - Calls `GET /api/secret`
   - Receives payment requirements (just like the browser)

2. **💳 Sends Payment**
   - Uses the private key from `.env`
   - Sends 0.0001 USDC on Base blockchain
   - Gets a transaction hash

3. **✅ Verifies Payment**
   - Calls `POST /api/payments/verify` with the transaction hash
   - Server checks the blockchain
   - Returns `{ "isValid": true }`

4. **🔐 Settles Payment**
   - Calls `POST /api/payments/settle`
   - Marks the payment as complete

5. **🎁 Unlocks Secret**
   - Calls `GET /api/secret` again with payment proof
   - Receives the secret message!

### Expected Output

You should see something like:
```
Initial status: 402
Payment requirements: { scheme: 'evm-txhash', amount: '0.0001', ... }
Sending payment transaction...
Transaction hash: 0x1234...
Verify status: 200 { isValid: true }
Settle status: 200 { success: true }
Retry status: 200
Secret unlocked: {"data":"Super secret message behind x402 paywall"}
```

---

## 🎓 What This Demonstrates

### Unified Payment Model
Both the browser and agent use the **same payment system**:
- Same payment requirements format
- Same verification process
- Same blockchain transactions

### Real On-Chain Verification
The secret is only released when:
- ✅ A real USDC transfer is confirmed on Base blockchain
- ✅ The amount matches the requirement
- ✅ The recipient address is correct
- ✅ The transaction was successful

### Two Clients, One Protocol
- 👤 **Human users** with MetaMask
- 🤖 **Automated agents** with private keys
- Both work seamlessly with the same backend!

---

## 🔧 Troubleshooting

### Browser Flow Issues

**Problem: "Wrong Network" error**
- Solution: Switch to Base network in MetaMask
- Click the network dropdown → Select "Base"

**Problem: Transaction fails**
- Check you have enough Base ETH for gas fees
- Check you have enough USDC for the payment
- Try increasing gas limit in MetaMask

**Problem: Secret doesn't unlock**
- Wait a few seconds for blockchain confirmation
- Check the browser console for errors
- Verify the transaction on [BaseScan](https://basescan.org)

### Agent Flow Issues

**Problem: "Insufficient funds" error**
- Check the wallet has Base ETH for gas
- Check the wallet has USDC for payment
- Verify addresses in `.env` are correct

**Problem: "Invalid API key" error**
- Check `LOCAL_FACILITATOR_API_KEY` in `.env`
- Make sure it matches on both client and server

**Problem: Script can't find `.env`**
- Make sure `.env` is in the project root
- Check file permissions
- Try running from the project root directory

---

## 🎯 Next Steps

Now that you've seen the demo, you can:

1. **Customize the price** - Change `PRICE_IN_USDC` in `.env`
2. **Change the secret** - Edit the response in `app/api/secret/route.ts`
3. **Add more paywalled content** - Create new API routes using the same pattern
4. **Integrate with your app** - Use this as a template for your own paywall system

### Want to Learn More?

Check out these other docs:
- [demo-happy-path.md](file:///home/dekanjbrown/Projects/playground/cohortx402/docs/demo-happy-path.md) - Technical deep dive
- [x402-integration-notes.md](file:///home/dekanjbrown/Projects/playground/cohortx402/docs/x402-integration-notes.md) - Integration details
- [README.md](file:///home/dekanjbrown/Projects/playground/cohortx402/README.md) - Project overview

---

## 💡 Key Concepts Explained

### What is x402?
x402 is a protocol for HTTP payment-required responses. Just like HTTP 404 means "not found", HTTP 402 means "payment required". This demo implements a modern version using blockchain payments.

### What is Base?
Base is a Layer 2 blockchain (built on Ethereum) that offers:
- ⚡ Fast transactions (2-5 seconds)
- 💰 Low fees (pennies instead of dollars)
- 🔒 Ethereum-level security

### What is USDC?
USDC is a stablecoin - a cryptocurrency that's always worth $1 USD. This makes it perfect for payments because the price doesn't fluctuate like Bitcoin or Ethereum.

### Why Use Blockchain for Payments?
- ✅ **Verifiable** - Anyone can check the blockchain
- ✅ **Irreversible** - No chargebacks
- ✅ **Global** - Works anywhere in the world
- ✅ **Programmable** - Can be automated by scripts
- ✅ **Transparent** - All transactions are public

---

## 🎉 Congratulations!

You've successfully completed the x402 paywall demo! You now understand:
- ✅ How blockchain-based paywalls work
- ✅ How to integrate MetaMask for user payments
- ✅ How to automate payments with scripts
- ✅ How to verify on-chain transactions

Happy building! 🚀
