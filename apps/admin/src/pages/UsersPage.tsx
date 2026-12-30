import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { UserRole } from '@fitpro/constants';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import {
  Card,
  Input,
  NativeSelect,
  PageHeader,
  Skeleton,
  TabBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/primitives';

export function UsersPage() {
  const api = useAdminApi();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminUsers({
        role: roleFilter,
        q: debounced || undefined,
      });
      setUsers(res.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load users');
    } finally {
      setLoading(false);
    }
  }, [api, roleFilter, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = async (userId: string, nextRole: string) => {
    setUpdatingId(userId);
    try {
      await api.updateAdminUserRole(userId, nextRole);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role: nextRole } : u)));
      toast.success(`User role updated to ${nextRole}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not update role');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="All Users" description="Search accounts across FitPro and manage roles." />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <TabBar
            value={roleFilter}
            onChange={setRoleFilter}
            tabs={[
              { value: 'all', label: 'All' },
              { value: UserRole.ADMIN, label: 'Admins' },
              { value: UserRole.TRAINER, label: 'Trainers' },
              { value: UserRole.CLIENT, label: 'Clients' },
            ]}
          />
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="pl-8"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Account ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                    No users match this filter.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell className="font-medium text-foreground">{u.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div>{u.email || '—'}</div>
                      {u.phone && <div className="font-mono">{u.phone}</div>}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {String(u.clerkUserId || '').slice(0, 16)}
                      {String(u.clerkUserId || '').length > 16 ? '...' : ''}
                    </TableCell>
                    <TableCell>
                      <NativeSelect
                        value={u.role || UserRole.CLIENT}
                        disabled={updatingId === u._id}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="h-8 w-32"
                      >
                        <option value={UserRole.CLIENT}>Client</option>
                        <option value={UserRole.TRAINER}>Trainer</option>
                        <option value={UserRole.ADMIN}>Admin</option>
                      </NativeSelect>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
