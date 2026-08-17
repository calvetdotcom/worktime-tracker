import { useState, useEffect, useCallback } from 'react';
import { Plus, List, BarChart3, TrendingUp, Calendar, Shield, LogOut } from 'lucide-react';
import EntryPage from './pages/EntryPage';
import RecordsPage from './pages/RecordsPage';
import DailyReport from './pages/DailyReport';
import WeeklyReport from './pages/WeeklyReport';
import MonthlyReport from './pages/MonthlyReport';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';
import { useWorkRecords } from './hooks/useWorkRecords';
import { api } from './lib/api';

type Tab = 'entry' | 'records' | 'daily' | 'weekly' | 'monthly' | 'admin';

export default function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('entry');
  const { records, fetchRecords, addRecord, deleteRecord } = useWorkRecords();

  // Check for existing token on mount
  useEffect(() => {
    const token = api.getToken();
    if (token) {
      api.getMe()
        .then((data) => {
          setCurrentUser(data.name);
          setIsAdmin(data.isAdmin);
        })
        .catch(() => {
          api.setToken(null);
        })
        .finally(() => setAuthChecked(true));
    } else {
      setAuthChecked(true);
    }
  }, []);

  // Fetch records when user changes
  useEffect(() => {
    if (currentUser) {
      fetchRecords();
    }
  }, [currentUser]);

  const handleLogin = useCallback((user: string, admin: boolean) => {
    setCurrentUser(user);
    setIsAdmin(admin);
    setActiveTab('entry');
  }, []);

  const handleLogout = useCallback(() => {
    api.setToken(null);
    setCurrentUser(null);
    setIsAdmin(false);
    setActiveTab('entry');
  }, []);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const baseTabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'entry', label: 'Entry', icon: <Plus className="h-5 w-5" /> },
    { key: 'records', label: 'Records', icon: <List className="h-5 w-5" /> },
    { key: 'daily', label: 'Daily', icon: <BarChart3 className="h-5 w-5" /> },
    { key: 'weekly', label: 'Weekly', icon: <TrendingUp className="h-5 w-5" /> },
    { key: 'monthly', label: 'Monthly', icon: <Calendar className="h-5 w-5" /> },
  ];

  const tabs = isAdmin
    ? [...baseTabs, { key: 'admin' as Tab, label: 'Admin', icon: <Shield className="h-5 w-5" /> }]
    : baseTabs;

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto relative">
      <header className="shrink-0 border-b bg-background px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
            {currentUser.charAt(0)}
          </div>
          <div>
            <div className="text-sm font-medium leading-tight">{currentUser}</div>
            {isAdmin && <div className="text-[10px] text-primary font-medium">Admin</div>}
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </header>

      <main className="flex-1 overflow-y-auto">
        {activeTab === 'entry' && (
          <EntryPage currentUser={currentUser} isAdmin={isAdmin} onAdd={addRecord} />
        )}
        {activeTab === 'records' && (
          <RecordsPage currentUser={currentUser} isAdmin={isAdmin} records={records} onDelete={deleteRecord} onRefresh={fetchRecords} />
        )}
        {activeTab === 'daily' && (
          <DailyReport currentUser={currentUser} isAdmin={isAdmin} records={records} />
        )}
        {activeTab === 'weekly' && (
          <WeeklyReport currentUser={currentUser} isAdmin={isAdmin} records={records} />
        )}
        {activeTab === 'monthly' && (
          <MonthlyReport currentUser={currentUser} isAdmin={isAdmin} records={records} />
        )}
        {activeTab === 'admin' && isAdmin && (
          <AdminPage />
        )}
      </main>

      <nav className="shrink-0 border-t bg-background z-50">
        <div className="flex items-center justify-around py-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors ${
                activeTab === t.key
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon}
              <span className="text-[10px] font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
