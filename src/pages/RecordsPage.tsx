import { useState, useMemo, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2, CalendarDays, Clock } from 'lucide-react';
import { ENGINEERS } from '@/data/users';
import { getDayTypeLabel, isWorkday } from '@/data/holidays';
import type { WorkRecord } from '@/types/worktime';

interface RecordsPageProps {
  currentUser: string;
  isAdmin: boolean;
  records: WorkRecord[];
  onDelete: (id: string) => Promise<boolean>;
  onRefresh: () => void;
}

export default function RecordsPage({ currentUser, isAdmin, records, onDelete, onRefresh }: RecordsPageProps) {
  const [filterDate, setFilterDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [filterEngineer, setFilterEngineer] = useState(isAdmin ? '' : currentUser);

  useEffect(() => {
    onRefresh();
  }, [filterEngineer]);

  const visibleRecords = useMemo(() => {
    let filtered = records;
    if (filterEngineer) {
      filtered = filtered.filter((r) => r.engineer === filterEngineer);
    } else if (!isAdmin) {
      filtered = filtered.filter((r) => r.engineer === currentUser);
    }
    return filtered;
  }, [records, filterEngineer, isAdmin, currentUser]);

  const filtered = visibleRecords.filter((r) => r.date === filterDate);
  const totalMinutes = filtered.reduce((sum, r) => sum + r.durationMinutes, 0);
  const totalText = `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;

  const dateGroups = visibleRecords.reduce<Record<string, WorkRecord[]>>((acc, r) => {
    if (!acc[r.date]) acc[r.date] = [];
    acc[r.date].push(r);
    return acc;
  }, {});
  const sortedDates = Object.keys(dateGroups).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-4 p-4 pb-24">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold">Records</h1>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Filter</span>
            <div className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />{totalText}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 mb-3">
            <Input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
            {isAdmin && (
              <Select value={filterEngineer} onValueChange={setFilterEngineer}>
                <SelectTrigger><SelectValue placeholder="All Engineers" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Engineers</SelectItem>
                  {ENGINEERS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No records for this date.</div>
          ) : (
            <div className="space-y-2">
              {filtered.map((r) => (
                <div key={r.id} className="flex items-start justify-between rounded-lg border p-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="text-xs">{r.level1}</Badge>
                      <Badge variant="outline" className="text-xs">{r.level2}</Badge>
                      <Badge variant="outline" className="text-xs">{r.level3}</Badge>
                      {r.isOvertime && <Badge variant="destructive" className="text-[10px] h-5">OT</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {r.startTime} – {r.endTime} · {Math.floor(r.durationMinutes / 60)}h {r.durationMinutes % 60}m
                    </div>
                    {isAdmin && <div className="text-xs font-medium text-primary">{r.engineer}</div>}
                    {r.note && <div className="text-xs text-muted-foreground truncate">{r.note}</div>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive" onClick={() => onDelete(r.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {sortedDates.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sortedDates.slice(0, 10).map((date) => {
              const dayRecords = dateGroups[date];
              const dayTotal = dayRecords.reduce((s, r) => s + r.durationMinutes, 0);
              const dayLabel = getDayTypeLabel(date);
              return (
                <button key={date} onClick={() => setFilterDate(date)} className="flex w-full items-center justify-between rounded-lg border p-3 text-left hover:bg-accent transition-colors">
                  <div>
                    <div className="text-sm font-medium flex items-center gap-2">
                      {format(parseISO(date), 'MMM dd, yyyy')}
                      <span className="text-xs text-muted-foreground">({format(parseISO(date), 'EEE')})</span>
                      <Badge variant={isWorkday(date) ? 'secondary' : 'destructive'} className="text-[10px] h-4">{dayLabel}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">{dayRecords.length} records</div>
                  </div>
                  <div className="text-sm font-semibold">{Math.floor(dayTotal / 60)}h {dayTotal % 60}m</div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
