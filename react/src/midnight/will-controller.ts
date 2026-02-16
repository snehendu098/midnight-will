import { type ContractAddress } from '@midnight-ntwrk/compact-runtime';
import * as Rx from 'rxjs';
import { Contract, ledger, type Ledger } from '@will-contract/managed/will/contract/index.js';
import { deployContract, findDeployedContract } from '@midnight-ntwrk/midnight-js-contracts';
import { CompiledContract } from '@midnight-ntwrk/compact-js';
import { type WillProviders, WillPrivateStateId, type WillPrivateState } from './providers-context';

const willCompiledContract = CompiledContract.make('will', Contract).pipe(
  CompiledContract.withVacantWitnesses,
  CompiledContract.withCompiledFileAssets(`${window.location.origin}/midnight/will`),
);

export interface WillLedgerState {
  beneficiaries: Uint8Array[];
  deposit_count: bigint;
  is_claimed: boolean;
}

function extractLedgerState(l: Ledger): WillLedgerState {
  return {
    beneficiaries: [...l.beneficiary],
    deposit_count: l.deposit_count,
    is_claimed: l.is_claimed,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDeployedContract = any;

export class WillContractController {
  readonly deployedContractAddress: ContractAddress;
  readonly state$: Rx.Observable<WillLedgerState>;

  private constructor(
    private readonly deployedContract: AnyDeployedContract,
    providers: WillProviders,
  ) {
    this.deployedContractAddress = deployedContract.deployTxData.public.contractAddress;
    this.state$ = providers.publicDataProvider
      .contractStateObservable(this.deployedContractAddress, { type: 'all' })
      .pipe(
        Rx.map((contractState) => extractLedgerState(ledger(contractState.data))),
        Rx.retry({ delay: 500 }),
      );
  }

  async createWill(depositorId: Uint8Array, beneficiaryId: Uint8Array): Promise<void> {
    await this.deployedContract.callTx.create_will(depositorId, beneficiaryId);
  }

  async claim(claimerId: Uint8Array): Promise<void> {
    await this.deployedContract.callTx.claim(claimerId);
  }

  static async deploy(providers: WillProviders): Promise<WillContractController> {
    const deployed = await deployContract(providers, {
      compiledContract: willCompiledContract,
      privateStateId: WillPrivateStateId,
      initialPrivateState: {} as WillPrivateState,
    });
    return new WillContractController(deployed, providers);
  }

  static async join(providers: WillProviders, contractAddress: ContractAddress): Promise<WillContractController> {
    const found = await findDeployedContract(providers, {
      contractAddress,
      compiledContract: willCompiledContract,
      privateStateId: WillPrivateStateId,
      initialPrivateState: {} as WillPrivateState,
    });
    return new WillContractController(found as AnyDeployedContract, providers);
  }
}
