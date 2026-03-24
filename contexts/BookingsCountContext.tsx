import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { bookingService } from '@/services/bookingService';
import type { Booking } from '@/services/bookingService';
import { useAuth } from '@/hooks/useAuth';

interface BookingsCountContextType {
  confirmedCount: number;
  /** Refresh count. Pass pre-fetched bookings to avoid a second API call. */
  refresh: (bookings?: Booking[]) => Promise<void>;
}

const BookingsCountContext = createContext<BookingsCountContextType>({
  confirmedCount: 0,
  refresh: async () => {},
});

export function BookingsCountProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [confirmedCount, setConfirmedCount] = useState(0);

  const refresh = useCallback(async (bookings?: Booking[]) => {
    if (!isAuthenticated) {
      setConfirmedCount(0);
      return;
    }
    if (bookings !== undefined) {
      const count = bookings.filter((b) => b.status === 'confirmed').length;
      setConfirmedCount(count);
      return;
    }
    try {
      const list = await bookingService.getAll();
      const count = list.filter((b) => b.status === 'confirmed').length;
      setConfirmedCount(count);
    } catch {
      setConfirmedCount(0);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <BookingsCountContext.Provider value={{ confirmedCount, refresh }}>
      {children}
    </BookingsCountContext.Provider>
  );
}

export function useBookingsCount() {
  return useContext(BookingsCountContext);
}
