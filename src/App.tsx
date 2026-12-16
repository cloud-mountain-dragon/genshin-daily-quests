import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { TopBar } from './components/layout/TopBar';
import { BottomNav } from './components/layout/BottomNav';
import { ToastOverlay } from './components/common/ToastOverlay';
import { LedgerModal } from './components/modals/LedgerModal';
import { CommissionsTab } from './components/commissions/CommissionsTab';
import { DispatchTab } from './components/dispatch/DispatchTab';
import { WishTab } from './components/wish/WishTab';
import { WishAnimationOverlay } from './components/wish/WishAnimationOverlay';
import { GalleryTab } from './components/gallery/GalleryTab';
import { AdminTab } from './components/admin/AdminTab';
import { FourPointStar } from './components/icons/GenshinIcons';

const MainShell: React.FC = () => {
  const { ready, activeTab, wishSession, clearWishSession } = useApp();
  const [ledgerOpen, setLedgerOpen] = useState(false);

  if (!ready) {
    return (
      <div className="min-h-screen genshin-bg flex flex-col items-center justify-center text-[#F5EFE2] gap-3">
        <FourPointStar className="w-8 h-8 text-[#D3BC8E] animate-spin" />
        <p className="text-sm font-bold tracking-widest text-[#D3BC8E]">
          正在连接提瓦特冒险家协会…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen genshin-bg flex flex-col">
      <TopBar onOpenLedger={() => setLedgerOpen(true)} />
      <ToastOverlay />

      <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-5 pt-4 pb-28">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'commissions' && <CommissionsTab />}
            {activeTab === 'dispatch' && <DispatchTab />}
            {activeTab === 'wish' && <WishTab />}
            {activeTab === 'gallery' && <GalleryTab />}
            {activeTab === 'admin' && <AdminTab />}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav />

      <LedgerModal open={ledgerOpen} onClose={() => setLedgerOpen(false)} />
      <WishAnimationOverlay session={wishSession} onClose={clearWishSession} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
