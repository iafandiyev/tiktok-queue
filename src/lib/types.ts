export interface QueueItem {
  id: string;
  number: number;
  link: string;
  date: string; // e.g. "12.06.2026"
  time: string; // e.g. "12:05"
  status: 'Gözləyir' | 'İşlənir' | 'Tamamlandı';
  timestamp: number; // For sorting
}

export interface Batch {
  id: string; // Batch ID e.g. "BATCH-1718200000"
  date: string;
  time: string;
  links: string[];
  itemCount: number;
  timestamp: number;
}

export interface AdminLog {
  id: string;
  action: string; // e.g., "Status Dəyişdirildi", "Silindi", "Mahnılar Yükləndi Sıfırlaması"
  details: string;
  timestamp: string; // e.g. "12.06.2026 - 12:05:30"
  epoch: number;
}

export interface Stats {
  totalLinks: number;
  todayLinks: number;
  lastActivity: string;
}
