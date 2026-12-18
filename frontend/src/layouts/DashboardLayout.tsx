import { useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const matches = useMatches();
  const currentMatch = [...matches].reverse().find((m) => (m.handle as { title?: string })?.title);
  const pageTitle = (currentMatch?.handle as { title?: string })?.title || 'CampusFix';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={pageTitle} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
