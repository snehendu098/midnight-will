import { useWallet } from '../midnight/wallet-context';

export function WalletPanel() {
  const { wallet, availableWallets, isConnecting, error, connectWallet, disconnect, status } = useWallet();

  if (wallet?.connectedAPI) {
    const networkId = status?.status === 'connected' ? status.networkId : 'unknown';
    return (
      <div className="wallet-panel connected">
        <div className="wallet-info">
          <span className="badge connected">Connected</span>
          <span className="network">Network: {networkId}</span>
          {wallet.proofServerOnline && <span className="badge proof">Proof Server Online</span>}
        </div>
        <button className="btn-secondary" onClick={disconnect}>Disconnect</button>
      </div>
    );
  }

  return (
    <div className="wallet-panel">
      <h3>Connect Wallet</h3>
      {error && <div className="error-msg">{error}</div>}
      {isConnecting ? (
        <div className="status-msg">Connecting...</div>
      ) : availableWallets.length === 0 ? (
        <div className="info-msg">
          No Midnight wallets detected. Install the <strong>Lace</strong> browser extension.
        </div>
      ) : (
        <div className="wallet-list">
          {availableWallets.map((w) => (
            <button
              key={w._key}
              className="btn-primary"
              onClick={() => connectWallet(w._key, 'undeployed')}
            >
              {w.icon && <img src={w.icon} alt="" className="wallet-icon" />}
              Connect {w.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
