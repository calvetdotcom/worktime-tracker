import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { KeyRound, RotateCcw, Shield, Check } from 'lucide-react';
import { api } from '@/lib/api';

interface UserItem {
  name: string;
  password_hash: string | null;
  is_admin: number;
  created_at: number;
}

export default function AdminPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [justReset, setJustReset] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  async function loadUsers() {
    try {
      const data = await api.getUsers();
      setUsers(data);
      setLoaded(true);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }

  if (!loaded) {
    loadUsers();
  }

  async function handleReset(name: string) {
    try {
      await api.resetPassword(name);
      setJustReset(name);
      setTimeout(() => setJustReset(null), 2000);
      await loadUsers();
    } catch (err) {
      console.error('Failed to reset password:', err);
    }
  }

  const displayUsers = users.filter((u) => u.is_admin === 0);

  return (
    <div className="space-y-4 p-4 pb-24">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold">Admin Panel</h1>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            Password Management
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {displayUsers.map((user) => (
            <div
              key={user.name}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div>
                <div className="text-sm font-medium">{user.name}</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge
                    variant={user.password_hash === null ? 'destructive' : 'secondary'}
                    className="text-[10px] h-5"
                  >
                    {user.password_hash === null ? 'No PIN Set' : 'PIN Active'}
                  </Badge>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => handleReset(user.name)}
              >
                {justReset === user.name ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Reset
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset PIN
                  </>
                )}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
