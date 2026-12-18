import { StoreProvider } from './state/store';
import { AppErrorBoundary, AppShell } from './components/AppShell/AppShell';

export function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </AppErrorBoundary>
  );
}

export default App;
