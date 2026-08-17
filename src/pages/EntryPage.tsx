import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Clock } from 'lucide-react';
import {
  LEVEL1_CATEGORIES,
  LEVEL2_CATEGORIES,
  LEAVE_LEVEL2_CATEGORIES,
  LEVEL3_CATEGORIES,
  LEAVE_LEVEL3_CATEGORIES,
} from '@/data/categories';
import { ENGINEERS } from '@/data/users';
import { getDayTypeLabel, isWorkday } from '@/data/holidays';
import type { WorkRecord } from '@/types/worktime';

interface EntryPageProps {
  currentUser: string;
  isAdmin: boolean;
  onAdd: (record: Omit<WorkRecord, 'id' | 'createdAt' | 'isOvertime'>) => Promise<boolean>;
}

function roundTo5Min(timeStr: string): string {
  const [h, m] = timeStr.split(':').map(Number);
  const roundedMin = Math.round(m / 5) * 5;
  const finalH = roundedMin === 60 ? h + 1 : h;
  const finalM = roundedMin === 60 ? 0 : roundedMin;
  return `${String(finalH % 24).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
}

function calculateDuration(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return Math.round(diff / 5) * 5;
}

export default function EntryPage({ currentUser, isAdmin, onAdd }: EntryPageProps) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const now = new Date();
  const defaultStart = roundTo5Min(format(new Date(now.getTime() - 60 * 60 * 1000), 'HH:mm'));
  const defaultEnd = roundTo5Min(format(now, 'HH:mm'));

  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState(defaultStart);
  const [endTime, setEndTime] = useState(defaultEnd);
  const [engineer, setEngineer] = useState(isAdmin ? '' : currentUser);
  const [level1, setLevel1] = useState('');
  const [level2, setLevel2] = useState('');
  const [level3, setLevel3] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  const isLeave = level1 === 'Leave';
  const level2Options = isLeave ? LEAVE_LEVEL2_CATEGORIES : LEVEL2_CATEGORIES;
  const level3Options = isLeave ? LEAVE_LEVEL3_CATEGORIES : LEVEL3_CATEGORIES;
  const level3Label = isLeave ? 'Leave Period' : 'Category';
  const level3Placeholder = isLeave ? 'Select period' : 'Select category';

  const dayType = getDayTypeLabel(date);
  const isOvertimeDay = !isWorkday(date);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!level1 || !level2 || !level3 || !engineer) return;

    const duration = calculateDuration(startTime, endTime);
    if (duration <= 0) return;

    const ok = await onAdd({
      date,
      startTime,
      endTime,
      durationMinutes: duration,
      engineer,
      level1,
      level2,
      level3,
      note,
    });

    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      setLevel1('');
      setLevel2('');
      setLevel3('');
      setNote('');
    }
  }

  const duration = calculateDuration(startTime, endTime);
  const durationText = `${Math.floor(duration / 60)}h ${duration % 60}m`;

  return (
    <div className="space-y-4 p-4 pb-24">
      <div className="flex items-center gap-2">
        <Clock className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-bold">New Entry</h1>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Record Work Time</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Day Type</Label>
                <div className="flex h-9 items-center gap-2">
                  <Badge variant={isOvertimeDay ? 'destructive' : 'secondary'} className="text-xs">
                    {dayType}
                  </Badge>
                  {isOvertimeDay && <span className="text-[10px] text-destructive font-medium">Overtime</span>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start">Start</Label>
                <Input id="start" type="time" step={300} value={startTime} onChange={(e) => setStartTime(roundTo5Min(e.target.value))} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end">End</Label>
                <Input id="end" type="time" step={300} value={endTime} onChange={(e) => setEndTime(roundTo5Min(e.target.value))} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Duration (5min units)</Label>
              <div className="flex h-9 items-center rounded-md border border-input bg-muted px-3 text-sm font-medium">
                {durationText}
              </div>
            </div>

            {isAdmin && (
              <div className="space-y-1.5">
                <Label>Engineer</Label>
                <Select value={engineer} onValueChange={setEngineer}>
                  <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                  <SelectContent>
                    {ENGINEERS.map((e) => (
                      <SelectItem key={e} value={e}>{e}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Location (Level 1)</Label>
              <Select value={level1} onValueChange={(v) => { setLevel1(v); setLevel2(''); setLevel3(''); }}>
                <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                <SelectContent>
                  {LEVEL1_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{isLeave ? 'Leave Type' : 'Work Type'} (Level 2)</Label>
              <Select value={level2} onValueChange={setLevel2}>
                <SelectTrigger><SelectValue placeholder={isLeave ? 'Select leave type' : 'Select work type'} /></SelectTrigger>
                <SelectContent>
                  {level2Options.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{level3Label} (Level 3)</Label>
              <Select value={level3} onValueChange={setLevel3}>
                <SelectTrigger><SelectValue placeholder={level3Placeholder} /></SelectTrigger>
                <SelectContent>
                  {level3Options.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note">Note (Optional)</Label>
              <Textarea id="note" placeholder="Add any details..." value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
            </div>

            <Button type="submit" className="w-full" disabled={!level1 || !level2 || !level3 || !engineer}>
              <Plus className="mr-1 h-4 w-4" />
              {saved ? 'Saved!' : 'Add Record'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
