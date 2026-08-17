import { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { ENGINEERS } from '@/data/users';
import { getDayTypeLabel, isWorkday } from '@/data/holidays';
import type { WorkRecord } from '@/types/worktime';

interface DailyReportProps {
  currentUser: string;
  isAdmin: boolean;
  records: WorkRecord[];
}

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#ca8a04', '#9333ea', '#0891b2', '#ea580c', '#db2777', '#4b5563'];

export default function DailyReport({ currentUser, isAdmin, records }: DailyReportProps) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [engineerFilter, setEngineerFilter] = useState(isAdmin ? '' : currentUser);

  const dayRecords = useMemo(() => {
    let filtered = records.filter((r) => r.date === date);
    if (engineerFilter) {
      filtered = filtered.filter((r) => r.engineer === engineerFilter);
    } else if (!isAdmin) {
      filtered = filtered.filter((r) => r.engineer === currentUser);
    }
    return filtered;
  }, [records, date, engineerFilter, isAdmin, currentUser]);

  const totalMinutes = dayRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const isWork = isWorkday(date);

  // Calculate available hours per engineer based on Leave level3
  const allDayRecords = records.filter((r) => r.date === date);

  function getEngineerAvailableHours(engineerName: string): number {
    const leaveRecord = allDayRecords.find(
      (r) => r.engineer === engineerName && r.level1 === 'Leave'
    );
    if (leaveRecord) {
      if (leaveRecord.level3 === 'AM' || leaveRecord.level3 === 'PM') return 4;
      if (leaveRecord.level3 === 'Full Day') return 0;
    }
    return 8;
  }

  let availableHours = 0;
  if (isWork) {
    if (engineerFilter) {
      availableHours = getEngineerAvailableHours(engineerFilter);
    } else {
      ENGINEERS.forEach((eng) => {
        availableHours += getEngineerAvailableHours(eng);
      });
    }
  }
  // On non-workdays, add overtime hours to available
  if (!isWork) {
    const overtimeMinutes = allDayRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
    availableHours += overtimeMinutes / 60;
  }

  const actualHours = totalMinutes / 60;
  const diffHours = actualHours - availableHours;

  // Overtime = work on non-workdays
  const overtimeMinutes = dayRecords.filter((r) => !isWorkday(r.date)).reduce((sum, r) => sum + r.durationMinutes, 0);
  const overtimeHours = (overtimeMinutes / 60).toFixed(1);

  // Leave hours
  const leaveMinutes = dayRecords.filter((r) => r.level1 === 'Leave').reduce((sum, r) => sum + r.durationMinutes, 0);
  const leaveHours = (leaveMinutes / 60).toFixed(1);

  const level1Data = useMemo(() => {
    const map: Record<string, number> = {};
    dayRecords.filter((r) => r.level1 !== 'Leave').forEach((r) => { map[r.level1] = (map[r.level1] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [dayRecords]);

  const level2Data = useMemo(() => {
    const map: Record<string, number> = {};
    dayRecords.forEach((r) => { map[r.level2] = (map[r.level2] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [dayRecords]);

  const level3Data = useMemo(() => {
    const map: Record<string, number> = {};
    dayRecords.filter((r) => r.level1 !== 'Leave').forEach((r) => { map[r.level3] = (map[r.level3] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [dayRecords]);

  const engineerData = useMemo(() => {
    const map: Record<string, number> = {};
    dayRecords.forEach((r) => { map[r.engineer] = (map[r.engineer] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [dayRecords]);

  const timeline = useMemo(() => {
    return dayRecords.slice().sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((r) => ({ time: r.startTime, hours: Number((r.durationMinutes / 60).toFixed(1)), label: `${r.level1} · ${r.level2}`, engineer: r.engineer }));
  }, [dayRecords]);

  const dayLabel = getDayTypeLabel(date);

  return (
    <div className="space-y-4 p-4 pb-24">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold">Daily Report</h1>
      </div>

      <div className="space-y-2">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        {isAdmin && (
          <Select value={engineerFilter} onValueChange={setEngineerFilter}>
            <SelectTrigger><SelectValue placeholder="All Engineers" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Engineers</SelectItem>
              {ENGINEERS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Badge variant={isWork ? 'secondary' : 'destructive'}>{dayLabel}</Badge>
        {isWork ? <span className="text-xs text-muted-foreground">Workday: 8h available</span> : <span className="text-xs text-destructive">Overtime day</span>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Actual Hours</div><div className="text-2xl font-bold">{totalHours}h</div></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Records</div><div className="text-2xl font-bold">{dayRecords.length}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Available vs Actual</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-3">
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Available</div><div className="text-xl font-bold text-primary">{availableHours}h</div></div>
            <div className="text-muted-foreground">vs</div>
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Actual</div><div className="text-xl font-bold">{actualHours.toFixed(1)}h</div></div>
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Diff</div><div className={`text-xl font-bold ${diffHours >= 0 ? 'text-green-600' : 'text-destructive'}`}>{diffHours >= 0 ? '+' : ''}{diffHours.toFixed(1)}h</div></div>
          </div>
          <div className="h-4 w-full rounded-full bg-muted overflow-hidden flex">
            <div className="h-full bg-primary transition-all" style={{ width: `${Math.min((actualHours / Math.max(availableHours, 1)) * 100, 100)}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-amber-50 border border-amber-200 py-2">
              <div className="text-xs text-muted-foreground">Overtime</div>
              <div className="text-lg font-bold text-amber-700">{overtimeHours}h</div>
            </div>
            <div className="rounded-lg bg-rose-50 border border-rose-200 py-2">
              <div className="text-xs text-muted-foreground">Leave</div>
              <div className="text-lg font-bold text-rose-700">{leaveHours}h</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {dayRecords.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No data for this date.</CardContent></Card>
      ) : (
        <>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">By Category</CardTitle></CardHeader>
            <CardContent>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={level3Data} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" unit="h" /><YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => `${v}h`} /><Bar dataKey="value" fill="#0891b2" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">By Location</CardTitle></CardHeader>
            <CardContent>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={level1Data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {level1Data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie><Tooltip formatter={(v: number) => `${v}h`} /></PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {level1Data.map((d, i) => <div key={d.name} className="flex items-center gap-1 text-xs"><div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />{d.name}: {d.value}h</div>)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">By Work Type</CardTitle></CardHeader>
            <CardContent>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={level2Data} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" unit="h" /><YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => `${v}h`} /><Bar dataKey="value" fill="#2563eb" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {isAdmin && engineerData.length > 1 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">By Engineer</CardTitle></CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={engineerData} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" unit="h" /><YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => `${v}h`} /><Bar dataKey="value" fill="#9333ea" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Timeline</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {timeline.map((t, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="text-xs font-mono text-muted-foreground w-14 shrink-0">{t.time}</div>
                  <div className="flex-1"><div className="h-6 rounded-md bg-primary/80 flex items-center px-2 text-xs text-white" style={{ width: `${Math.min((t.hours / 8) * 100, 100)}%` }}>{t.hours}h</div></div>
                  <div className="text-xs text-muted-foreground truncate max-w-[100px]">{t.label}</div>
                  {isAdmin && <div className="text-[10px] text-primary truncate max-w-[80px]">{t.engineer}</div>}
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
