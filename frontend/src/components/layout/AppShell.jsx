import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main">
        <Outlet />
      </div>
    </div>
  );
}

export default AppShell;
