import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { WillContractController, type WillLedgerState } from './will-controller';
import { useProviders } from './providers-context';

interface WillState {
  contractAddress: string;
  setContractAddress: (addr: string) => void;
  controller: WillContractController | null;
  ledgerState: WillLedgerState | null;
  isLoading: boolean;
  error: string | null;
  statusMsg: string | null;
  joinContract: () => Promise<void>;
  deployContract: () => Promise<void>;
  createWill: (depositorId: string, beneficiaryId: string) => Promise<void>;
  claimWill: (claimerId: string) => Promise<void>;
}

const WillContext = createContext<WillState | undefined>(undefined);

export function WillProvider({ children }: { children: ReactNode }) {
  const { providers, flowMessage } = useProviders();
  const [contractAddress, setContractAddress] = useState('');
  const [controller, setController] = useState<WillContractController | null>(null);
  const [ledgerState, setLedgerState] = useState<WillLedgerState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const subRef = useRef<{ unsubscribe: () => void } | null>(null);

  // Subscribe to contract state
  useEffect(() => {
    if (!controller) return;
    subRef.current?.unsubscribe();
    const sub = controller.state$.subscribe({
      next: setLedgerState,
      error: (e) => setError(e instanceof Error ? e.message : 'State subscription error'),
    });
    subRef.current = sub;
    return () => sub.unsubscribe();
  }, [controller]);

  const joinContract = useCallback(async () => {
    if (!providers || !contractAddress.trim()) return;
    setIsLoading(true);
    setError(null);
    setStatusMsg('Joining contract...');
    try {
      const ctrl = await WillContractController.join(providers, contractAddress.trim());
      setController(ctrl);
      setStatusMsg(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to join contract');
      setStatusMsg(null);
    } finally {
      setIsLoading(false);
    }
  }, [providers, contractAddress]);

  const deployContractFn = useCallback(async () => {
    if (!providers) return;
    setIsLoading(true);
    setError(null);
    setStatusMsg('Deploying contract (this may take a few minutes)...');
    try {
      const ctrl = await WillContractController.deploy(providers);
      setController(ctrl);
      setContractAddress(ctrl.deployedContractAddress);
      setStatusMsg(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to deploy contract');
      setStatusMsg(null);
    } finally {
      setIsLoading(false);
    }
  }, [providers]);

  const createWill = useCallback(async (depositorId: string, beneficiaryId: string) => {
    if (!controller) return;
    setIsLoading(true);
    setError(null);
    setStatusMsg('Creating will...');
    try {
      await controller.createWill(hexToBytes32(depositorId), hexToBytes32(beneficiaryId));
      setStatusMsg('Will created successfully');
      setTimeout(() => setStatusMsg(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create will');
      setStatusMsg(null);
    } finally {
      setIsLoading(false);
    }
  }, [controller]);

  const claimWill = useCallback(async (claimerId: string) => {
    if (!controller) return;
    setIsLoading(true);
    setError(null);
    setStatusMsg('Claiming will...');
    try {
      await controller.claim(hexToBytes32(claimerId));
      setStatusMsg('Will claimed successfully');
      setTimeout(() => setStatusMsg(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to claim will');
      setStatusMsg(null);
    } finally {
      setIsLoading(false);
    }
  }, [controller]);

  const combinedStatus = flowMessage || statusMsg;

  return (
    <WillContext.Provider
      value={{
        contractAddress,
        setContractAddress,
        controller,
        ledgerState,
        isLoading,
        error,
        statusMsg: combinedStatus,
        joinContract,
        deployContract: deployContractFn,
        createWill,
        claimWill,
      }}
    >
      {children}
    </WillContext.Provider>
  );
}

export function useWill() {
  const ctx = useContext(WillContext);
  if (!ctx) throw new Error('useWill must be used within WillProvider');
  return ctx;
}

function hexToBytes32(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const padded = clean.padStart(64, '0');
  const arr = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    arr[i] = parseInt(padded.substr(i * 2, 2), 16);
  }
  return arr;
}
