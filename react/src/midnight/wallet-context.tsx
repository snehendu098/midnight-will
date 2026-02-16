import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { ConnectedAPI, Configuration, ConnectionStatus, InitialAPI } from '@midnight-ntwrk/dapp-connector-api';
import { MidnightBrowserWallet } from './wallet-controller';

interface WalletState {
  wallet: MidnightBrowserWallet | null;
  connectedAPI: ConnectedAPI | undefined;
  serviceUriConfig: Configuration | undefined;
  status: ConnectionStatus | undefined;
  availableWallets: (InitialAPI & { _key: string })[];
  isConnecting: boolean;
  error: string | null;
  connectWallet: (walletKey: string, networkID: string) => Promise<void>;
  disconnect: () => void;
}

const WalletContext = createContext<WalletState | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<MidnightBrowserWallet | null>(null);
  const [availableWallets, setAvailableWallets] = useState<(InitialAPI & { _key: string })[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detect available wallets
  useEffect(() => {
    const detect = () => setAvailableWallets(MidnightBrowserWallet.getAvailableWallets());
    detect();
    const timer = setInterval(detect, 2000);
    return () => clearInterval(timer);
  }, []);

  // Auto-reconnect
  useEffect(() => {
    const { walletKey, networkID } = MidnightBrowserWallet.getSavedConnection();
    if (walletKey && networkID && !wallet) {
      connectWallet(walletKey, networkID);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectWallet = useCallback(async (walletKey: string, networkID: string) => {
    setIsConnecting(true);
    setError(null);
    try {
      const w = await MidnightBrowserWallet.connectToWallet(walletKey, networkID);
      setWallet(w);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to connect wallet');
      MidnightBrowserWallet.clearConnection();
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    wallet?.disconnect();
    setWallet(null);
    setError(null);
  }, [wallet]);

  return (
    <WalletContext.Provider
      value={{
        wallet,
        connectedAPI: wallet?.connectedAPI,
        serviceUriConfig: wallet?.serviceUriConfig,
        status: wallet?.status,
        availableWallets,
        isConnecting,
        error,
        connectWallet,
        disconnect,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
