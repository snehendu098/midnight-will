# Midnight Will DApp

A fullstack Midnight Network DApp for creating and claiming digital wills using zero-knowledge proofs.

## Deployed Contract

```
0200a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0
```

## Screenshots

### Wallet Connected — Join or Deploy
![Connect to contract](docs/connect-contract.png)

### Contract State — Dashboard
![Contract dashboard](docs/contract-dashboard.png)

## Structure

```
will-contract/    Compact smart contract (will.compact)
react/            Vite + React frontend
```

## Setup

```bash
# Install deps
cd will-contract && bun install
cd ../react && bun install

# Copy contract artifacts
cd react && bun run copy-contract-keys

# Dev
bun run dev
```

## Requirements

- [Lace wallet](https://www.lace.io/) browser extension configured for Midnight
- Midnight proof server + indexer + node running
