import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LogIn, Lock, User, Shield } from 'lucide-react';
import {
  ENGINEERS,
  ADMIN_USER,
} from '@/data/users';
import { api } from '@/lib/api';

interface LoginPageProps {
  onLogin: (user: string, isAdmin: boolean) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'login' | 'setPassword'>('login');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const allUsers = [ADMIN_USER, ...ENGINEERS];

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name) {
      setError('Please select a user');
      return;
    }

    try {
      const data = await api.login(name, password);
      api.setToken(data.token);
      onLogin(data.name, data.isAdmin);
    } catch (err: any) {
      if (err.message?.includes('First login')) {
        setMode('setPassword');
      } else {
        setError(err.message || 'Login failed');
      }
    }
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!newPassword || newPassword.length !== 4 || !/^\d{4}$/.test(newPassword)) {
      setError('Password must be 4 digits');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const data = await api.setPassword(name, newPassword);
      api.setToken(data.token);
      onLogin(data.name, data.isAdmin);
    } catch (err: any) {
      setError(err.message || 'Failed to set password');
    }
  }

  const selectedIsAdmin = name === ADMIN_USER;

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-muted/30">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <LogIn className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-lg">WorkTime Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  Select User
                </Label>
                <Select value={name} onValueChange={(v) => { setName(v); setError(''); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose your name" />
                  </SelectTrigger>
                  <SelectContent>
                    {allUsers.map((u) => (
                      <SelectItem key={u} value={u}>
                        <span className="flex items-center gap-2">
                          {u === ADMIN_USER && <Shield className="h-3.5 w-3.5 text-primary" />}
                          {u}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  4-Digit Password
                </Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Enter 4-digit PIN"
                  value={password}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setPassword(val);
                    setError('');
                  }}
                />
              </div>

              {error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={!name}>
                Login
              </Button>

              {selectedIsAdmin && (
                <div className="text-center text-xs text-muted-foreground">
                  Admin default password: 3128
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div className="rounded-md bg-primary/10 px-3 py-2 text-sm">
                First login for <strong>{name}</strong>. Please set your 4-digit password.
              </div>

              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4-digit PIN"
                  value={newPassword}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setNewPassword(val);
                    setError('');
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Confirm Password</Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Repeat 4-digit PIN"
                  value={confirmPassword}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setConfirmPassword(val);
                    setError('');
                  }}
                />
              </div>

              {error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full">
                Set Password & Login
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full text-xs"
                onClick={() => { setMode('login'); setError(''); }}
              >
                Back to Login
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
