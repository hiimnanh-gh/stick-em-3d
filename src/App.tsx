import { AppShell } from './components/layout/AppShell';
import { AssemblyProvider } from './store';

export function App() {
  return (
    <AssemblyProvider>
      <AppShell />
    </AssemblyProvider>
  );
}

export default App;
