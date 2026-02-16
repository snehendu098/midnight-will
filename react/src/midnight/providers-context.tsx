import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react';
import * as ledger from '@midnight-ntwrk/ledger-v7';
import type {
  MidnightProvider,
  WalletProvider as MidWalletProvider,
  UnboundTransaction,
  PrivateStateProvider,
  ZKConfigProvider,
  ProofProvider,
  PublicDataProvider,
  MidnightProviders,
} from '@midnight-ntwrk/midnight-js-types';
import { indexerPublicDataProvider } from '@midnight-ntwrk/midnight-js-indexer-public-data-provider';
import { FetchZkConfigProvider } from '@midnight-ntwrk/midnight-js-fetch-zk-config-provider';
import { httpClientProofProvider } from '@midnight-ntwrk/midnight-js-http-client-proof-provider';
import { fromHex, toHex } from '@midnight-ntwrk/compact-runtime';
import { useWallet } from './wallet-context';
import { inMemoryPrivateStateProvider } from './in-memory-private-state';

export type WillCircuits = 'create_will' | 'claim';
export type WillPrivateState = Record<string, never>;
export const WillPrivateStateId = 'willPrivateState';
export type WillProviders = MidnightProviders<WillCircuits, typeof WillPrivateStateId, WillPrivateState>;

interface ProvidersState {
  providers: WillProviders | undefined;
  flowMessage: string | undefined;
}

const ProvidersContext = createContext<ProvidersState | undefined>(undefined);

export function ProvidersProvider({ children }: { children: ReactNode }) {
  const { connectedAPI, serviceUriConfig, status } = useWallet();
  const [flowMessage, setFlowMessage] = useState<string | undefined>();

  const setMsg = useCallback((msg: string | undefined) => setFlowMessage(msg), []);

  const privateStateProvider: PrivateStateProvider<typeof WillPrivateStateId> = useMemo(
    () => inMemoryPrivateStateProvider<string, WillPrivateState>(),
    [status],
  );

  const publicDataProvider: PublicDataProvider | undefined = useMemo(
    () =>
      serviceUriConfig
        ? indexerPublicDataProvider(serviceUriConfig.indexerUri, serviceUriConfig.indexerWsUri)
        : undefined,
    [serviceUriConfig, status],
  );

  const zkConfigProvider: ZKConfigProvider<WillCircuits> | undefined = useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    return new FetchZkConfigProvider<WillCircuits>(
      `${window.location.origin}/midnight/will`,
      fetch.bind(window),
    );
  }, [status]);

  const proofProvider: ProofProvider = useMemo(
    () =>
      serviceUriConfig?.proverServerUri && zkConfigProvider
        ? wrapProofProvider(
            httpClientProofProvider(serviceUriConfig.proverServerUri.trim(), zkConfigProvider),
            setMsg,
          )
        : { proveTx: () => Promise.reject(new Error('Proof server not available')) },
    [serviceUriConfig, zkConfigProvider, setMsg, status],
  );

  const walletProvider: MidWalletProvider = useMemo(() => {
    if (!connectedAPI) {
      return {
        getCoinPublicKey: () => '' as unknown as ledger.CoinPublicKey,
        getEncryptionPublicKey: () => '' as unknown as ledger.EncPublicKey,
        balanceTx: () => Promise.reject(new Error('readonly')),
      };
    }
    return {
      getCoinPublicKey: () => '' as unknown as ledger.CoinPublicKey,
      getEncryptionPublicKey: () => '' as unknown as ledger.EncPublicKey,
      async balanceTx(tx: UnboundTransaction): Promise<ledger.FinalizedTransaction> {
        setMsg('Signing transaction with Lace wallet...');
        try {
          const serialized = toHex(tx.serialize());
          const received = await connectedAPI.balanceUnsealedTransaction(serialized);
          return ledger.Transaction.deserialize<ledger.SignatureEnabled, ledger.Proof, ledger.Binding>(
            'signature', 'proof', 'binding', fromHex(received.tx),
          );
        } finally {
          setMsg(undefined);
        }
      },
    };
  }, [connectedAPI, setMsg, status]);

  const midnightProvider: MidnightProvider = useMemo(() => {
    if (!connectedAPI) {
      return { submitTx: () => Promise.reject(new Error('readonly')) };
    }
    return {
      submitTx: async (tx: ledger.FinalizedTransaction): Promise<ledger.TransactionId> => {
        setMsg('Submitting transaction...');
        try {
          await connectedAPI.submitTransaction(toHex(tx.serialize()));
          return tx.identifiers()[0];
        } finally {
          setMsg(undefined);
        }
      },
    };
  }, [connectedAPI, setMsg, status]);

  const providers: WillProviders | undefined = useMemo(() => {
    if (!publicDataProvider || !zkConfigProvider) return undefined;
    return {
      privateStateProvider,
      publicDataProvider,
      zkConfigProvider,
      proofProvider,
      walletProvider,
      midnightProvider,
    };
  }, [privateStateProvider, publicDataProvider, zkConfigProvider, proofProvider, walletProvider, midnightProvider]);

  return (
    <ProvidersContext.Provider value={{ providers, flowMessage }}>
      {children}
    </ProvidersContext.Provider>
  );
}

export function useProviders() {
  const ctx = useContext(ProvidersContext);
  if (!ctx) throw new Error('useProviders must be used within ProvidersProvider');
  return ctx;
}

function wrapProofProvider(
  inner: ProofProvider,
  setMsg: (msg: string | undefined) => void,
): ProofProvider {
  return {
    proveTx(tx, config) {
      setMsg('Proving transaction...');
      return inner.proveTx(tx, config).finally(() => setMsg(undefined));
    },
  };
}
