export interface WorkRecord {
  id: string;
  engineer: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number; // 5分钟为单位
  level1: string;
  level2: string;
  level3: string;
  note: string;
  isOvertime: boolean;
  createdAt: number;
}
