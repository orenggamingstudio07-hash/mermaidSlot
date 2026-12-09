import React, { useCallback, useEffect, useState } from 'react';
import LoginView from './components/LoginView';
import AdminLayout from './components/AdminLayout';
import OverviewAnalyticsPage from './pages/OverviewAnalyticsPage';
import RoundsRngPage from './pages/RoundsRngPage';
import ProfitControlPage from './pages/ProfitControlPage';
import JackpotControlPage from './pages/JackpotControlPage';
import PlayersPage from './pages/PlayersPage';
import SpinLedgerPage from './pages/SpinLedgerPage';
import AuditLogsPage from './pages/AuditLogsPage';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('gx_admin_token') || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activePage, setActivePage] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [form, setForm] = useState(null);
  const [jackpotInput, setJackpotInput] = useState('');
  const [seedInput, setSeedInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);

  const notify = useCallback((type, text) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 3500);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('gx_admin_token');
    setToken('');
    setDashboard(null);
    setForm(null);
  }, []);

  const syncFormFromDashboard = useCallback((data) => {
    setForm({
      gameActive: data.gameActive,
      targetProfitMarginPercent: Number(data.targetProfitMarginPercent),
      profitMode: data.profitMode,
      hitFrequencyPercent: Number(data.hitFrequencyPercent),
      featureTriggerChancePercent: Number(data.featureTriggerChancePercent),
      wildMultiplierChancePercent: Number(data.wildMultiplierChancePercent),
      maxWinMultiplierCap: Number(data.maxWinMultiplierCap),
      grandJackpotContributionPercent: Number(data.grandJackpotContributionPercent),
      grandJackpotTriggerChancePercent: Number(data.grandJackpotTriggerChancePercent),
      minBet: Number(data.minBet),
      maxBet: Number(data.maxBet),
      allowDemoTopup: Boolean(data.allowDemoTopup),
    });
    setJackpotInput(String(data.grandJackpotCurrent));
    setSeedInput(String(data.grandJackpotSeed));
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setDashboard(data);
      setForm((prev) => {
        if (prev) return prev;
        setJackpotInput(String(data.grandJackpotCurrent));
        setSeedInput(String(data.grandJackpotSeed));
        return {
          gameActive: data.gameActive,
          targetProfitMarginPercent: Number(data.targetProfitMarginPercent),
          profitMode: data.profitMode,
          hitFrequencyPercent: Number(data.hitFrequencyPercent),
          featureTriggerChancePercent: Number(data.featureTriggerChancePercent),
          wildMultiplierChancePercent: Number(data.wildMultiplierChancePercent),
          maxWinMultiplierCap: Number(data.maxWinMultiplierCap),
          grandJackpotContributionPercent: Number(data.grandJackpotContributionPercent),
          grandJackpotTriggerChancePercent: Number(data.grandJackpotTriggerChancePercent),
          minBet: Number(data.minBet),
          maxBet: Number(data.maxBet),
          allowDemoTopup: Boolean(data.allowDemoTopup),
        };
      });
    } catch {
      // Backend still starting
    }
  }, [token, logout]);

  useEffect(() => {
    if (!token) return undefined;
    fetchDashboard();
    const id = setInterval(fetchDashboard, 5000);
    return () => clearInterval(id);
  }, [token, fetchDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }
      localStorage.setItem('gx_admin_token', data.token);
      setToken(data.token);
    } catch (err) {
      setAuthError(err.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const saveConfig = async (overridePayload = null) => {
    const payload = overridePayload || form;
    if (!payload) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/profit-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update config');
      setDashboard(data);
      syncFormFromDashboard(data);
      notify('success', `Saved: Target House Profit ${data.targetProfitMarginPercent}% (${data.profitMode})`);
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset) => {
    if (!form) return;
    const next = {
      ...form,
      targetProfitMarginPercent: preset.targetProfitMarginPercent,
      profitMode: preset.profitMode,
      hitFrequencyPercent: preset.hitFrequencyPercent,
      featureTriggerChancePercent: preset.featureTriggerChancePercent,
      wildMultiplierChancePercent: preset.wildMultiplierChancePercent,
      maxWinMultiplierCap: preset.maxWinMultiplierCap,
    };
    setForm(next);
    saveConfig(next);
  };

  const toggleGameActive = () => {
    if (!form) return;
    saveConfig({ ...form, gameActive: !form.gameActive });
  };

  const adjustJackpot = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/jackpot/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          newGrandJackpotAmount: Number(jackpotInput),
          newGrandJackpotSeed: Number(seedInput),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Jackpot update failed');
      setDashboard(data);
      setJackpotInput(String(data.grandJackpotCurrent));
      setSeedInput(String(data.grandJackpotSeed));
      notify('success', 'Grand Jackpot pool updated');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const adjustPlayer = async (playerId, payload) => {
    try {
      const res = await fetch(`/api/admin/players/${encodeURIComponent(playerId)}/adjust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update player');
      setDashboard(data);
      notify('success', `Player ${playerId} updated`);
    } catch (err) {
      notify('error', err.message);
    }
  };

  const resetLedger = async () => {
    if (!window.confirm('Reset aggregate profit ledger stats? (Player balances will remain unchanged)')) {
      return;
    }
    try {
      const res = await fetch('/api/admin/ledger/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      setDashboard(data);
      notify('success', 'Aggregate ledger stats reset');
    } catch (err) {
      notify('error', err.message);
    }
  };

  if (!token) {
    return (
      <LoginView
        username={username}
        setUsername={setUsername}
        password={password}
        setPassword={setPassword}
        authError={authError}
        loggingIn={loggingIn}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <AdminLayout
      activePage={activePage}
      onNavigate={setActivePage}
      dashboard={dashboard}
      saving={saving}
      statusBanner={statusBanner}
      onToggleGame={toggleGameActive}
      onRefresh={fetchDashboard}
      onLogout={logout}
    >
      {activePage === 'overview' && (
        <OverviewAnalyticsPage dashboard={dashboard} onNavigate={setActivePage} />
      )}
      {activePage === 'rounds' && <RoundsRngPage token={token} dashboard={dashboard} />}
      {activePage === 'profit' && (
        <ProfitControlPage
          form={form}
          setForm={setForm}
          saving={saving}
          onSave={(e) => {
            e.preventDefault();
            saveConfig();
          }}
          onApplyPreset={applyPreset}
        />
      )}
      {activePage === 'jackpot' && (
        <JackpotControlPage
          dashboard={dashboard}
          form={form}
          setForm={setForm}
          jackpotInput={jackpotInput}
          setJackpotInput={setJackpotInput}
          seedInput={seedInput}
          setSeedInput={setSeedInput}
          saving={saving}
          onAdjustJackpot={adjustJackpot}
          onSaveContribution={(e) => {
            e.preventDefault();
            saveConfig();
          }}
          onResetLedger={resetLedger}
        />
      )}
      {activePage === 'players' && (
        <PlayersPage players={dashboard?.players || []} onAdjustPlayer={adjustPlayer} />
      )}
      {activePage === 'ledger' && <SpinLedgerPage token={token} />}
      {activePage === 'audit' && <AuditLogsPage token={token} />}
    </AdminLayout>
  );
}
