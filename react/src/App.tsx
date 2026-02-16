import './App.css';
import { WalletProvider } from './midnight/wallet-context';
import { ProvidersProvider } from './midnight/providers-context';
import { WillProvider } from './midnight/will-context';
import { WalletPanel } from './components/WalletPanel';
import { WillDashboard } from './components/WillDashboard';

function App() {
  return (
    <WalletProvider>
      <ProvidersProvider>
        <WillProvider>
          <div className="app">
            <header className="app-header">
              <h1>Midnight Will DApp</h1>
              <WalletPanel />
            </header>
            <main className="app-main">
              <WillDashboard />
            </main>
          </div>
        </WillProvider>
      </ProvidersProvider>
    </WalletProvider>
  );
}

export default App;
