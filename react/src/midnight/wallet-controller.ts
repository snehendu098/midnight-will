import {
  ConnectedAPI,
  InitialAPI,
  Configuration,
  ConnectionStatus,
} from '@midnight-ntwrk/dapp-connector-api';
import { setNetworkId } from '@midnight-ntwrk/midnight-js-network-id';

declare global {
  interface Window {
    midnight?: { [key: string]: InitialAPI };
  }
}

export class MidnightBrowserWallet {
  private constructor(
    public initialAPI: InitialAPI | undefined,
    public connectedAPI: ConnectedAPI | undefined,
    public serviceUriConfig: Configuration | undefined,
    public status: ConnectionStatus | undefined,
    public proofServerOnline: boolean = false,
  ) {}

  static getAvailableWallets(): (InitialAPI & { _key: string })[] {
    if (typeof window === 'undefined' || !window.midnight) return [];
    const wallets: (InitialAPI & { _key: string })[] = [];
    for (const key in window.midnight) {
      try {
        const w = window.midnight[key];
        if (w?.name && w?.apiVersion) {
          wallets.push({
            name: w.name,
            apiVersion: w.apiVersion,
            connect: w.connect,
            icon: w.icon,
            rdns: w.rdns,
            _key: key, // actual window.midnight key for lookup
          });
        }
      } catch (_) { /* skip */ }
    }
    return wallets;
  }

  static getSavedConnection(): { walletKey: string | null; networkID: string | null } {
    return {
      walletKey: localStorage.getItem('wallet-key-connected'),
      networkID: localStorage.getItem('network-id'),
    };
  }

  static saveConnection(walletKey: string, networkID: string): void {
    localStorage.setItem('wallet-key-connected', walletKey);
    localStorage.setItem('network-id', networkID);
  }

  static clearConnection(): void {
    localStorage.removeItem('wallet-key-connected');
    localStorage.removeItem('network-id');
  }

  /** @param walletKey - the actual key in window.midnight (e.g. "mnLace") */
  static async connectToWallet(walletKey: string, networkID: string): Promise<MidnightBrowserWallet> {
    const initialAPI = await waitForWalletAPI(walletKey);
    const connectedAPI = await initialAPI.connect(networkID);
    if (!connectedAPI) throw new Error('Connected API is undefined');

    const serviceUriConfig = await connectedAPI.getConfiguration();
    const status = await connectedAPI.getConnectionStatus();

    let proofServerOnline = false;
    try {
      if (serviceUriConfig.proverServerUri) {
        const res = await fetch(serviceUriConfig.proverServerUri);
        proofServerOnline = res.ok;
      }
    } catch (_) { /* offline */ }

    const nid = status.status === 'connected' ? status.networkId : null;
    if (!nid) throw new Error('Network ID is null');
    MidnightBrowserWallet.saveConnection(walletKey, nid);
    setNetworkId(nid);

    return new MidnightBrowserWallet(initialAPI, connectedAPI, serviceUriConfig, status, proofServerOnline);
  }

  disconnect(): void {
    MidnightBrowserWallet.clearConnection();
    this.initialAPI = undefined;
    this.connectedAPI = undefined;
    this.serviceUriConfig = undefined;
    this.status = undefined;
  }

  async refresh(): Promise<void> {
    if (!this.connectedAPI) return;
    this.serviceUriConfig = await this.connectedAPI.getConfiguration();
    this.status = await this.connectedAPI.getConnectionStatus();
  }
}

async function waitForWalletAPI(rdns: string, timeoutMs = 3000): Promise<InitialAPI> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const api = window.midnight?.[rdns];
    if (api) return api;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Could not find wallet initial API');
}
