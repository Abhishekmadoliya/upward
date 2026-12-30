import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/primitives';

export function OverviewPage() {
  const api = useAdminApi();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Awaited<ReturnType<typeof api.getAdminOverview>>['data'] | null
  >(null);

  useEffect(() => {
    api
      .getAdminOverview()
      .then((res) => setData(res.data ?? null))
      .catch((err: any) => toast.error(err?.message || 'Could not load admin overview'))
      .finally(() => setLoading(false));
  }, [api]);

  const stats = data?.stats;
  const mediaCoverage = data?.mediaCoverage || [];
  const recentUsers = data?.recentUsers || [];

  const routeMap: Record<string, string> = {
    '/admin/foods': '/foods',
    '/admin/exercises': '/exercises',
    '/admin/diets?tab=recipes': '/diets?tab=recipes',
    '/admin/diets?tab=plans': '/diets?tab=plans',
    '/admin/workouts?tab=plans': '/workouts?tab=plans',
    '/admin/workouts?tab=classes': '/workouts?tab=classes',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Overview"
        description="Monitor users, trainers, clients, and image/video coverage across the FitPro catalog."
        actions={
          stats ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground">
              {stats.cloudinaryConfigured ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  Cloudinary uploads enabled
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                  URL mode (Cloudinary env not set)
                </>
              )}
            </span>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[96px] w-full rounded-none" />
          ))
        ) : (
          <>
            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Total users</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.totalUsers ?? 0}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {stats?.totalAdmins ?? 0} admin(s)
              </div>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Trainers</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.totalTrainers ?? 0}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {stats?.trainerProfilesCount ?? 0} public profiles
              </div>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Coached clients</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.coachedClients ?? 0}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">Assigned to a trainer</div>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Solo clients</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.soloClients ?? 0}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">Self-guided accounts</div>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span
                  className={
                    (stats?.totalMissingImages ?? 0) > 0
                      ? 'h-1.5 w-1.5 rounded-full bg-warning'
                      : 'h-1.5 w-1.5 rounded-full bg-success'
                  }
                />
                Missing images
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">
                {stats?.totalMissingImages ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">Across catalog tables</div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-7">
          <CardHeader>
            <CardTitle>Catalog media coverage</CardTitle>
            <p className="text-xs text-muted-foreground">
              Add images and videos for foods, exercises, recipes, plans, and guided classes
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Module</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Images</TableHead>
                  <TableHead className="text-right">Videos</TableHead>
                  <TableHead className="text-right">Missing img</TableHead>
                  <TableHead className="text-right">Manage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                      Loading coverage...
                    </TableCell>
                  </TableRow>
                ) : (
                  mediaCoverage.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="font-medium text-foreground">{row.label}</TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {row.total}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-success">
                        {row.withImage}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-primary">
                        {row.withVideo}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {row.missingImage > 0 ? (
                          <span className="text-warning">{row.missingImage}</span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link to={routeMap[row.href] || '/'}>
                          <Button variant="outline" size="sm" className="h-7 px-2.5">
                            Open
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="overflow-hidden lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent users</CardTitle>
              <p className="text-xs text-muted-foreground">Latest accounts on the platform</p>
            </div>
            <Link to="/users">
              <Button variant="outline" size="sm" className="h-7 px-2.5">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                      Loading users...
                    </TableCell>
                  </TableRow>
                ) : (
                  recentUsers.map((u) => (
                    <TableRow key={u._id}>
                      <TableCell>
                        <div className="font-medium text-foreground">{u.name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {u.email || u.phone || '—'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] font-medium capitalize">
                          {u.role || 'unassigned'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
