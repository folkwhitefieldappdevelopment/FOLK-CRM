'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/auth-context';
import { AppSidebar } from '@/components/app-sidebar';
import { PageHeader } from '@/components/page-header';
import { subDays, startOfDay, endOfDay } from 'date-fns';
import type { DashboardData } from '@/lib/types';
import { getDashboardStats } from '@/services/dashboard-service';
import DashboardClient from './DashboardClient';
import { DashboardSkeleton } from '@/components/skeleton-loaders';
import type { DateRange } from 'react-day-picker';

export default function DashboardPage() {
  const { appUser } = useAuth();
  
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefetching, setIsRefetching] = React.useState(false);

  const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
    from: subDays(new Date(), 29),
    to: new Date(),
  });

  // Local cache for date range results
  const cacheRef = React.useRef<Record<string, DashboardData>>({});

  React.useEffect(() => {
    if (!appUser?.id) return;
    
    // Only fetch if dateRange is fully selected (both from and to)
    // OR if dateRange is completely reset (undefined)
    if (dateRange && dateRange.from && !dateRange.to) {
      return;
    }
    
    let isMounted = true;

    const from = dateRange?.from ? startOfDay(dateRange.from) : undefined;
    const to = dateRange?.to ? endOfDay(dateRange.to) : undefined;
    const timezoneOffset = new Date().getTimezoneOffset();

    // Create a unique cache key based on the selected range
    const cacheKey = `${from?.toISOString()}_${to?.toISOString()}`;

    // Check cache first for instant load
    if (cacheRef.current[cacheKey]) {
      setData(cacheRef.current[cacheKey]);
      setIsLoading(false);
      setIsRefetching(false);
      return;
    }

    // Determine if we need a full skeleton or a subtle refetch indicator
    if (!data) {
      setIsLoading(true);
    } else {
      setIsRefetching(true);
    }

    const fetchData = async () => {
        try {
            const dashboardData = await getDashboardStats(appUser, { from, to, timezoneOffset });
            if (isMounted) {
              // Save to cache
              cacheRef.current[cacheKey] = dashboardData;
              setData(dashboardData);
            }
        } catch (err) {
            if (isMounted) {
              console.warn("Failed to fetch dashboard data:", err);
              // If we have old data, keep it. If not, set null to show error.
              if (!data) setData(null);
            }
        } finally {
            if (isMounted) {
              setIsLoading(false);
              setIsRefetching(false);
            }
        }
    };
    
    // Debounce the fetch to prevent rapid clicks from overwhelming the DB
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
      
    return () => {
        isMounted = false;
        clearTimeout(timer);
    }
  }, [appUser, dateRange, data]);

  // Only show skeleton on the very first load when we have no data
  if (!appUser || (isLoading && !data)) {
    return (
      <div className="flex h-screen w-full flex-col bg-background">
        <AppSidebar />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
            <PageHeader title="Dashboard" description="Loading outreach analytics..." />
            <main className="flex-1 p-4 sm:p-6 sm:pt-0">
                <DashboardSkeleton />
            </main>
        </div>
      </div>
    );
  }

  if (!data && !isLoading) {
     return (
        <div className="flex min-h-screen w-full flex-col bg-background">
         <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
            <p className="p-6 text-destructive">Failed to load dashboard data. Please try again in a moment.</p>
        </div>
      </div>
     )
  }

  return (
    <DashboardClient
      stats={data!.stats}
      callingAll={data!.callingReportAll}
      callingMy={data!.callingReportMy}
      isPrivileged={data!.isPrivileged}
      dateRange={dateRange}
      setDateRange={setDateRange}
      isRefetching={isRefetching}
    />
  );
}
