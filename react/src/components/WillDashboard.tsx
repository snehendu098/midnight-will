import { useState } from 'react';
import { useWallet } from '../midnight/wallet-context';
import { useProviders } from '../midnight/providers-context';
import { useWill } from '../midnight/will-context';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function WillDashboard() {
  const { connectedAPI } = useWallet();
  const { providers } = useProviders();
  const will = useWill();

  const [depositorId, setDepositorId] = useState('');
  const [beneficiaryId, setBeneficiaryId] = useState('');
  const [claimerId, setClaimerId] = useState('');

  if (!connectedAPI) {
    return <div className="dashboard-placeholder">Connect your wallet to get started.</div>;
  }

  if (!providers) {
    return <div className="dashboard-placeholder">Initializing providers...</div>;
  }

  return (
    <div className="will-dashboard">
      {/* Status Messages */}
      {will.error && <div className="error-msg">{will.error}</div>}
      {will.statusMsg && <div className="status-msg">{will.statusMsg}</div>}

      {/* Contract Connection */}
      {!will.controller ? (
        <section className="card">
          <h3>Connect to Contract</h3>
          <div className="input-group">
            <input
              type="text"
              placeholder="Contract address"
              value={will.contractAddress}
              onChange={(e) => will.setContractAddress(e.target.value)}
              disabled={will.isLoading}
            />
            <button
              className="btn-primary"
              onClick={will.joinContract}
              disabled={will.isLoading || !will.contractAddress.trim()}
            >
              Join
            </button>
          </div>
          <div className="divider">or</div>
          <button
            className="btn-primary full-width"
            onClick={will.deployContract}
            disabled={will.isLoading}
          >
            Deploy New Contract
          </button>
        </section>
      ) : (
        <>
          {/* Contract Info */}
          <section className="card">
            <h3>Contract State</h3>
            <div className="field">
              <label>Address</label>
              <code className="address">{will.contractAddress}</code>
            </div>
            {will.ledgerState ? (
              <>
                <div className="stats">
                  <div className="stat">
                    <span className="stat-value">{will.ledgerState.deposit_count.toString()}</span>
                    <span className="stat-label">Deposits</span>
                  </div>
                  <div className="stat">
                    <span className={`stat-value ${will.ledgerState.is_claimed ? 'claimed' : ''}`}>
                      {will.ledgerState.is_claimed ? 'Yes' : 'No'}
                    </span>
                    <span className="stat-label">Claimed</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{will.ledgerState.beneficiaries.length}</span>
                    <span className="stat-label">Beneficiaries</span>
                  </div>
                </div>
                {will.ledgerState.beneficiaries.length > 0 && (
                  <div className="field">
                    <label>Beneficiaries</label>
                    <ul className="beneficiary-list">
                      {will.ledgerState.beneficiaries.map((b, i) => (
                        <li key={i}><code>{bytesToHex(b)}</code></li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="status-msg">Loading contract state...</div>
            )}
          </section>

          {/* Create Will */}
          <section className="card">
            <h3>Create Will</h3>
            <div className="form-fields">
              <input
                type="text"
                placeholder="Depositor ID (hex, 32 bytes)"
                value={depositorId}
                onChange={(e) => setDepositorId(e.target.value)}
                disabled={will.isLoading}
              />
              <input
                type="text"
                placeholder="Beneficiary ID (hex, 32 bytes)"
                value={beneficiaryId}
                onChange={(e) => setBeneficiaryId(e.target.value)}
                disabled={will.isLoading}
              />
              <button
                className="btn-primary"
                onClick={() => will.createWill(depositorId, beneficiaryId)}
                disabled={will.isLoading || !depositorId || !beneficiaryId}
              >
                Create Will
              </button>
            </div>
          </section>

          {/* Claim */}
          <section className="card">
            <h3>Claim Will</h3>
            <div className="form-fields">
              <input
                type="text"
                placeholder="Claimer ID (hex, 32 bytes)"
                value={claimerId}
                onChange={(e) => setClaimerId(e.target.value)}
                disabled={will.isLoading}
              />
              <button
                className="btn-primary"
                onClick={() => will.claimWill(claimerId)}
                disabled={will.isLoading || !claimerId}
              >
                Claim
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
