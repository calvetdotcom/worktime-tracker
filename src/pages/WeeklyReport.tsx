import { useState, useMemo } from 'react';
import { format, startOfWeek, endOfWeek, addDays, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, CalendarRange } from 'lucide-react';
import { ENGINEERS } from '@/data/users';
import { isWorkday } from '@/data/holidays';
import type { WorkRecord } from '@/types/worktime';

interface WeeklyReportProps {
  currentUser: string;
  isAdmin: boolean;
  records: WorkRecord[];
}

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#ca8a04', '#9333ea', '#0891b2', '#ea580c', '#db2777', '#4b5563'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function WeeklyReport({ currentUser, isAdmin, records }: WeeklyReportProps) {
  const [weekInput, setWeekInput] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [engineerFilter, setEngineerFilter] = useState(isAdmin ? '' : currentUser);

  const weekStart = useMemo(() => startOfWeek(parseISO(weekInput), { weekStartsOn: 1 }), [weekInput]);
  const weekEnd = useMemo(() => endOfWeek(parseISO(weekInput), { weekStartsOn: 1 }), [weekInput]);

  const weekRecords = useMemo(() => {
    const start = format(weekStart, 'yyyy-MM-dd');
    const end = format(weekEnd, 'yyyy-MM-dd');
    let filtered = records.filter((r) => r.date >= start && r.date <= end);
    if (engineerFilter) {
      filtered = filtered.filter((r) => r.engineer === engineerFilter);
    } else if (!isAdmin) {
      filtered = filtered.filter((r) => r.engineer === currentUser);
    }
    return filtered;
  }, [records, weekStart, weekEnd, engineerFilter, isAdmin, currentUser]);

  const totalMinutes = weekRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const weekDays = Array.from({ length: 7 }, (_, i) => format(addDays(weekStart, i), 'yyyy-MM-dd'));

  // Helper: calculate available hours for an engineer on a given day
  function getEngineerAvailableHours(dayAllRecords: WorkRecord[], engineerName: string): number {
    const leaveRecord = dayAllRecords.find(
      (r) => r.engineer === engineerName && r.level1 === 'Leave'
    );
    if (leaveRecord) {
      if (leaveRecord.level3 === 'AM' || leaveRecord.level3 === 'PM') return 4;
      if (leaveRecord.level3 === 'Full Day') return 0;
    }
    return 8;
  }

  // Calculate available minutes considering engineers on leave for All Engineers view
  let availableMinutes = 0;
  weekDays.forEach((day) => {
    const dayAllRecords = records.filter((r) => r.date === day);
    if (isWorkday(day)) {
      if (engineerFilter) {
        availableMinutes += getEngineerAvailableHours(dayAllRecords, engineerFilter) * 60;
      } else {
        ENGINEERS.forEach((eng) => {
          availableMinutes += getEngineerAvailableHours(dayAllRecords, eng) * 60;
        });
      }
    }
  });
  const overtimeMinutes = weekRecords.filter((r) => !isWorkday(r.date)).reduce((sum, r) => sum + r.durationMinutes, 0);
  availableMinutes += overtimeMinutes;

  const availableHours = (availableMinutes / 60).toFixed(1);
  const diffHours = ((totalMinutes - availableMinutes) / 60).toFixed(1);

  // Leave hours
  const leaveMinutes = weekRecords.filter((r) => r.level1 === 'Leave').reduce((sum, r) => sum + r.durationMinutes, 0);
  const leaveHours = (leaveMinutes / 60).toFixed(1);
  const overtimeHours = (overtimeMinutes / 60).toFixed(1);

  const dailyData = useMemo(() => {
    return weekDays.map((day, i) => {
      const dayRecordsFiltered = weekRecords.filter((r) => r.date === day);
      const dayMinutes = dayRecordsFiltered.reduce((s, r) => s + r.durationMinutes, 0);
      const dayAllRecords = records.filter((r) => r.date === day);
      let dayAvailable = 0;
      if (isWorkday(day)) {
        if (engineerFilter) {
          dayAvailable = getEngineerAvailableHours(dayAllRecords, engineerFilter);
        } else {
          ENGINEERS.forEach((eng) => {
            dayAvailable += getEngineerAvailableHours(dayAllRecords, eng);
          });
        }
      }
      if (!isWorkday(day)) {
        dayAvailable += dayMinutes / 60;
      }
      return { day: DAY_LABELS[i], actual: Number((dayMinutes / 60).toFixed(1)), available: Number(dayAvailable.toFixed(1)), fullDate: day };
    });
  }, [weekRecords, weekDays, records, engineerFilter]);

  const level1Data = useMemo(() => {
    const map: Record<string, number> = {};
    weekRecords.filter((r) => r.level1 !== 'Leave').forEach((r) => { map[r.level1] = (map[r.level1] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [weekRecords]);

  const level2Data = useMemo(() => {
    const map: Record<string, number> = {};
    weekRecords.forEach((r) => { map[r.level2] = (map[r.level2] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [weekRecords]);

  const level3Data = useMemo(() => {
    const map: Record<string, number> = {};
    weekRecords.filter((r) => r.level1 !== 'Leave').forEach((r) => { map[r.level3] = (map[r.level3] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [weekRecords]);

  const engineerData = useMemo(() => {
    const map: Record<string, number> = {};
    weekRecords.forEach((r) => { map[r.engineer] = (map[r.engineer] || 0) + r.durationMinutes; });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number((value / 60).toFixed(1)) }));
  }, [weekRecords]);

  return (
    <div className="space-y-4 p-4 pb-24">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold">Weekly Report</h1>
      </div>

      <div className="space-y-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Select a date in the week</Label>
          <Input type="date" value={weekInput} onChange={(e) => setWeekInput(e.target.value)} />
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <CalendarRange className="h-3 w-3" />
            {format(weekStart, 'MMM dd')} – {format(weekEnd, 'MMM dd, yyyy')}
          </div>
        </div>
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

      <div className="grid grid-cols-2 gap-3">
        <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Actual</div><div className="text-xl font-bold">{totalHours}h</div></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Records</div><div className="text-xl font-bold">{weekRecords.length}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Available vs Actual</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-3">
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Available</div><div className="text-lg font-bold text-primary">{availableHours}h</div></div>
            <div className="text-muted-foreground">vs</div>
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Actual</div><div className="text-lg font-bold">{totalHours}h</div></div>
            <div className="text-center flex-1"><div className="text-xs text-muted-foreground">Diff</div><div className={`text-lg font-bold ${Number(diffHours) >= 0 ? 'text-green-600' : 'text-destructive'}`}>{Number(diffHours) >= 0 ? '+' : ''}{diffHours}h</div></div>
          </div>
          <div className="h-4 w-full rounded-full bg-muted overflow-hidden flex">
            <div className="h-full bg-primary transition-all" style={{ width: `${Math.min((Number(totalHours) / Math.max(Number(availableHours), 1)) * 100, 100)}%` }} />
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

      {weekRecords.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No data for this week.</CardContent></Card>
      ) : (
        <>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Daily Actual vs Available</CardTitle></CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} /><YAxis unit="h" tick={{ fontSize: 12 }} /><Tooltip />
                    <Bar dataKey="available" fill="#94a3b8" radius={[4, 4, 0, 0]} name="Available" />
                    <Bar dataKey="actual" fill="#2563eb" radius={[4, 4, 0, 0]} name="Actual" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">By Category</CardTitle></CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={level3Data} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" unit="h" tick={{ fontSize: 11 }} /><YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: number) => `${v}h`} /><Bar dataKey="value" fill="#0891b2" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">By Location</CardTitle></CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={level1Data} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                      {level1Data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie><Tooltip formatter={(v: number) => `${v}h`} />
                  </PieChart>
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
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={level2Data} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" unit="h" tick={{ fontSize: 11 }} /><YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: number) => `${v}h`} /><Bar dataKey="value" fill="#16a34a" radius={[0, 4, 4, 0]} />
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
        </>
      )}
    </div>
  );
}
