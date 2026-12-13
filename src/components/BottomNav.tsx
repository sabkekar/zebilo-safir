import React from 'react';
import { ClipboardList, History, User } from 'lucide-react';

export type MainTab = 'missions' | 'history' | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
}

const TABS: Array<{
  id: MainTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'missions', label: 'مأموریت‌ها', Icon: ClipboardList },
  { id: 'history', label: 'تاریخچه', Icon: History },
  { id: 'profile', label: 'حساب من', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
}) => {
  return (
    <nav
      aria-label="منوی اصلی"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#D4E6D9]"
      style={{ paddingBottom: 'var(--safir-safe-bottom)' }}
    >
      <div className="max-w-lg mx-auto grid grid-cols-3 items-center px-2 py-1.5 gap-1">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`min-h-[52px] rounded-[14px] flex flex-col items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7B33] ${
                isActive
                  ? 'bg-[#EFF7F1] text-[#0F7B33]'
                  : 'text-[#55665A] hover:text-[#14261A]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
