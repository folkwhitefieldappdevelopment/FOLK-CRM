'use client';

import * as React from 'react';
import {
  Loader2,
  Calendar as CalendarIcon,
  Phone,
  Users,
  UserPlus,
  Percent,
  Clock,
  UserCheck,
  ChevronRight,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { DateRange } from 'react-date-range';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { AppSidebar } from '@/components/app-sidebar';
import { PageHeader } from '@/components/page-header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Pie,
  PieChart,
  Cell,
  Tooltip,
} from 'recharts';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from '@/lib/utils';
import { safeDate } from '@/utils/date';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { CallingReportDetail } from '@/lib/types';

const CustomProgress = React.forwardRef<
  React.ElementRef<typeof Progress>,
  React.ComponentPropsWithoutRef<typeof Progress> & {
    indicatorClassName?: string;
  }
>(({ className, value, indicatorClassName, ...props }, ref) => (
  <Progress
    ref={ref}
    className={cn('h-2', className)}
    value={value}
    indicatorClassName={indicatorClassName}
    {...props}
  />
));
CustomProgress.displayName = 'CustomProgress';

const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

const PRESETS = [
  { label: 'Today', getValue: () => ({ startDate: new Date(), endDate: new Date(), key: 'selection' }) },
  { label: '7D', getValue: () => ({ startDate: subDays(new Date(), 6), endDate: new Date(), key: 'selection' }) },
  { label: '30D', getValue: () => ({ startDate: subDays(new Date(), 29), endDate: new Date(), key: 'selection' }) },
  { label: 'MTD', getValue: () => ({ startDate: startOfMonth(new Date()), endDate: new Date(), key: 'selection' }) },
];

export default function DashboardClient({
  stats,
  callingAll,
  callingMy,
  isPrivileged,
  dateRange,
  setDateRange,
  isRefetching,
}: any) {
  const router = useRouter();
  const [isPickerOpen, setIsPickerOpen] = React.useState(false);
  const [tempSelection, setTempSelection] = React.useState([
    {
      startDate: dateRange?.from || subDays(new Date(), 29),
      endDate: dateRange?.to || new Date(),
      key: 'selection',
    }
  ]);

  const [monthsToShow, setMonthsToShow] = React.useState(1);
  React.useEffect(() => {
    const handleResize = () => setMonthsToShow(window.innerWidth > 1024 ? 2 : 1);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!stats || !callingAll) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const dailyChartData = Object.entries(callingAll.daily)
    .map(([dateString, data]: [string, any]) => ({
      date: format(safeDate(dateString)!, 'MMM d'),
      total: data.total,
      picked: data.picked,
    }))
    .sort(
      (a, b) =>
        (safeDate(a.date)?.getTime() || 0) - (safeDate(b.date)?.getTime() || 0)
    );

  const enablerTableData = Object.entries(callingAll.byEnabler)
    .map(([name, data]: [string, any]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total);

  const { percentages, totalCalls, picked, notPicked } = callingAll;

  const enablerPieData = Object.entries(stats.byEnabler)
    .map(([name, value]) => ({ name, value: value as number }))
    .sort((a, b) => b.value - a.value);

  const yearChartData = Object.entries(stats.byYear)
    .map(([year, count]) => ({ year, count: count as number }))
    .sort((a, b) => a.year.localeCompare(b.year));

  const enablerChartConfig = enablerPieData.reduce((acc, entry, index) => {
    acc[entry.name] = {
      label: entry.name,
      color: CHART_COLORS[index % CHART_COLORS.length],
    };
    return acc;
  }, {} as any);

  const handleApply = () => {
    const { startDate, endDate } = tempSelection[0];
    if (startDate && endDate) {
      setDateRange({ from: startDate, to: endDate });
      setIsPickerOpen(false);
    }
  };

  const handlePresetSelect = (preset: any) => {
    setTempSelection([preset]);
    setDateRange({ from: preset.startDate, to: preset.endDate });
    setIsPickerOpen(false);
  };

  const renderStatusBreakdown = (report: any, title: string) => (
    <Card className="shadow-sm overflow-hidden border-none sm:border min-w-0">
      <CardHeader className="bg-muted/30 border-b py-2.5 px-4">
        <CardTitle className="text-[9px] font-black uppercase tracking-widest text-muted-foreground truncate">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0 overflow-hidden">
        <Accordion type="multiple" className="w-full">
          {Object.entries(report.subCategories)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([status, count]) => (
              <AccordionItem key={status} value={status} className="border-b last:border-0 px-2 overflow-hidden">
                <AccordionTrigger className="hover:no-underline py-2.5 px-2">
                  <div className="flex justify-between items-center w-full pr-4 min-w-0">
                    <span className="text-[11px] sm:text-sm font-bold capitalize text-left truncate mr-2">
                      {status}
                    </span>
                    <Badge variant="secondary" className="font-black bg-primary/10 text-primary shrink-0 text-[10px] h-5">
                      {count as number}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-3">
                  <div className="space-y-1 pl-2">
                    {Object.entries(report.detailedBreakdown[status] || {})
                      .map(([detailLabel, data]: [string, any]) => {
                        const d = data as CallingReportDetail;
                        const fromStr = dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : '';
                        const toStr = dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : '';
                        
                        return (
                          <Link
                            key={detailLabel}
                            href={`/contacts?callStatus=${encodeURIComponent(status)}&event=${encodeURIComponent(d.event)}&callerName=${encodeURIComponent(d.callerName)}&callDateFrom=${fromStr}&callDateTo=${toStr}`}
                            className="flex justify-between items-center p-2 rounded-md hover:bg-primary/5 transition-all group overflow-hidden"
                          >
                            <span className="text-[10px] sm:text-xs font-medium text-muted-foreground group-hover:text-primary flex items-center gap-1.5 truncate">
                              <ChevronRight className="h-3 w-3 opacity-50 shrink-0" />
                              <span className="truncate">{detailLabel}</span>
                            </span>
                            <span className="text-[10px] font-black text-foreground/70 shrink-0 ml-2">{d.count}</span>
                          </Link>
                        )
                      })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
        </Accordion>
        {Object.keys(report.subCategories).length === 0 && (
            <div className="p-8 text-center text-[10px] text-muted-foreground">
                No activity records found.
            </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-background overflow-hidden">
      <AppSidebar />
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14 max-w-full overflow-hidden">
        <PageHeader
          title="Dashboard"
          description="Analytics summary."
        >
          <div className="flex items-center gap-2">
            {isRefetching && (
              <RefreshCw className="h-4 w-4 animate-spin text-primary opacity-50" />
            )}
            <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant="outline"
                  size="sm"
                  className={cn(
                    'h-9 w-auto px-2.5 sm:px-4 justify-start text-left font-bold transition-all border-primary/20 rounded-full bg-card min-w-0 max-w-[120px] xs:max-w-none',
                    !dateRange && 'text-muted-foreground'
                  )}
                >
                  <div className="bg-primary/10 p-1 rounded-full mr-1.5 shrink-0">
                      <CalendarIcon className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
                  </div>
                  <span className="truncate text-[10px] sm:text-sm">
                      {dateRange?.from ? (
                      dateRange.to ? (
                          <>
                          {format(dateRange.from, 'LLL dd')} - {format(dateRange.to, 'LLL dd')}
                          </>
                      ) : (
                          format(dateRange.from, 'LLL dd')
                      )
                      ) : (
                      <span>Dates</span>
                      )}
                  </span>
                  <ChevronDown className="h-3 w-3 ml-1 sm:ml-2 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                className="w-[calc(100vw-2rem)] sm:w-auto p-0 border-none shadow-2xl rounded-2xl bg-background/95 backdrop-blur-xl overflow-hidden flex flex-col" 
                align="end"
                sideOffset={12}
                style={{ maxHeight: '85vh' }}
              >
                <div className="px-4 pt-4 sm:px-6 border-b border-border/50 shrink-0">
                  <div className="flex items-center justify-between mb-3">
                      <h3 className="font-black text-sm sm:text-lg uppercase tracking-tight">Select Dates</h3>
                      <Badge variant="outline" className="font-bold border-primary/20 text-primary text-[10px] px-2 py-0.5">
                          {tempSelection[0].startDate && tempSelection[0].endDate ? 'Ready' : 'Incomplete'}
                      </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold pb-3">
                      <div className={cn(
                          "flex-1 p-1.5 rounded-xl border text-center",
                          tempSelection[0].startDate ? "bg-primary/5 border-primary/20 text-primary" : "bg-muted/50 border-dashed text-muted-foreground"
                      )}>
                          <div className="text-[8px] uppercase opacity-60 mb-0.5">Start</div>
                          {tempSelection[0].startDate ? format(tempSelection[0].startDate, 'MMM dd') : '...'}
                      </div>
                      <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                      <div className={cn(
                          "flex-1 p-1.5 rounded-xl border text-center",
                          tempSelection[0].endDate ? "bg-primary/5 border-primary/20 text-primary" : "bg-muted/50 border-dashed text-muted-foreground"
                      )}>
                          <div className="text-[8px] uppercase opacity-60 mb-0.5">End</div>
                          {tempSelection[0].endDate ? format(tempSelection[0].endDate, 'MMM dd') : '...'}
                      </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-date-range px-1 py-1">
                  <div className="flex justify-center min-w-0 overflow-x-hidden">
                    <DateRange
                      editableDateInputs={true}
                      onChange={(item: any) => setTempSelection([item.selection])}
                      moveRangeOnFirstSelection={false}
                      ranges={tempSelection}
                      months={monthsToShow}
                      direction={monthsToShow > 1 ? "horizontal" : "vertical"}
                      className="border-none"
                      rangeColors={['hsl(var(--primary))']}
                      showMonthAndYearPickers={true}
                      weekdayDisplayFormat="EEEEE"
                    />
                  </div>
                </div>

                <div className="p-4 border-t border-border/50 bg-background/50 shrink-0 space-y-3">
                  <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
                      {PRESETS.map((preset) => (
                        <Button 
                          key={preset.label}
                          variant="secondary" 
                          size="sm" 
                          onClick={() => handlePresetSelect(preset.getValue())}
                          className="h-7 px-3 text-[9px] uppercase font-black tracking-widest rounded-full shrink-0 border border-border/50"
                        >
                          {preset.label}
                        </Button>
                      ))}
                  </div>
                  <div className="flex gap-2">
                      <Button 
                          variant="ghost" 
                          className="flex-1 rounded-xl font-bold h-9 text-xs"
                          onClick={() => {
                              setTempSelection([{ startDate: subDays(new Date(), 29), endDate: new Date(), key: 'selection' }]);
                              setDateRange(undefined);
                              setIsPickerOpen(false);
                          }}
                      >
                          Reset
                      </Button>
                      <Button 
                          className="flex-2 rounded-xl font-black h-9 px-6 shadow-lg shadow-primary/20 text-xs"
                          onClick={handleApply}
                          disabled={!tempSelection[0].startDate || !tempSelection[0].endDate}
                      >
                          Apply Filter
                      </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </PageHeader>
        <main className="flex-1 grid auto-rows-max gap-4 p-4 sm:px-6 sm:py-0 md:gap-8 overflow-x-hidden max-w-full">
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-4 min-w-0">
              <Card className="border-l-4 border-l-primary shadow-sm rounded-xl overflow-hidden bg-card min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 pt-3">
                  <CardTitle className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground truncate">
                    Assigned
                  </CardTitle>
                  <UserCheck className="h-3 w-3 sm:h-4 sm:w-4 text-primary opacity-70 shrink-0" />
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="text-xl sm:text-3xl font-black text-primary/90 truncate">
                    {stats.myContactsCount}
                  </div>
                </CardContent>
              </Card>

              {isPrivileged && (
                <Card className="border-l-4 border-l-primary shadow-sm rounded-xl overflow-hidden bg-card min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 pt-3">
                    <CardTitle className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground truncate">
                      Total
                    </CardTitle>
                    <Users className="h-3 w-3 sm:h-4 sm:w-4 text-primary opacity-70 shrink-0" />
                  </CardHeader>
                  <CardContent className="px-3 pb-3">
                    <div className="text-xl sm:text-3xl font-black text-primary/90 truncate">
                      {stats.totalContactsCount}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card className="border-l-4 border-l-accent shadow-sm rounded-xl overflow-hidden bg-card min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 pt-3">
                  <CardTitle className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground truncate">
                    My New
                  </CardTitle>
                  <UserPlus className="h-3 w-3 sm:h-4 sm:w-4 text-accent shrink-0" />
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="text-xl sm:text-3xl font-black text-accent-foreground/80 truncate">
                    +{stats.myNewInRange}
                  </div>
                </CardContent>
              </Card>

              {isPrivileged && (
                <Card className="border-l-4 border-l-accent shadow-sm rounded-xl overflow-hidden bg-card min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 pt-3">
                    <CardTitle className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground truncate">
                      All New
                    </CardTitle>
                    <UserPlus className="h-3 w-3 sm:h-4 sm:w-4 text-accent shrink-0" />
                  </CardHeader>
                  <CardContent className="px-3 pb-3">
                    <div className="text-xl sm:text-3xl font-black text-accent-foreground/80 truncate">
                      +{stats.allNewInRange}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 min-w-0">
              {renderStatusBreakdown(callingMy, "Call Status (Mine)")}
              {isPrivileged && renderStatusBreakdown(callingAll, "Call Status (All)")}
              
              <Card className="xl:col-span-1 shadow-sm border-none sm:border rounded-xl min-w-0">
                <CardHeader className="bg-muted/30 border-b py-2.5 px-4">
                  <CardTitle className="text-[9px] font-black uppercase tracking-widest text-muted-foreground truncate">Enabler Load</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-6 overflow-hidden">
                  <ChartContainer config={enablerChartConfig} className="h-[250px] sm:h-[300px] w-full">
                    <PieChart>
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                      />
                      <Pie
                        data={enablerPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={50}
                        outerRadius={80}
                        strokeWidth={4}
                      >
                        {enablerPieData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <ChartLegend
                        content={<ChartLegendContent nameKey="name" />}
                        className="flex-wrap text-[10px]"
                      />
                    </PieChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
            
            <div className="grid gap-4 grid-cols-1 xl:grid-cols-3 min-w-0">
              {/* Registration Years Chart */}
              <Card className="shadow-sm overflow-hidden rounded-xl border-none sm:border min-w-0">
                <CardHeader className="bg-muted/30 border-b py-2.5 px-4 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-[9px] font-black uppercase tracking-widest text-muted-foreground truncate">Contacts by Year</CardTitle>
                    <CardDescription className="text-[8px] uppercase font-bold text-muted-foreground/60">Based on Folk ID</CardDescription>
                  </div>
                  <TrendingUp className="h-3 w-3 text-primary opacity-50" />
                </CardHeader>
                <CardContent className="pt-6 overflow-hidden">
                  <ChartContainer config={{}} className="h-[200px] w-full">
                    <RechartsBarChart data={yearChartData}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
                      <XAxis
                        dataKey="year"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        fontSize={10}
                        fontWeight="bold"
                      />
                      <YAxis fontSize={9} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: 'hsl(var(--primary))', opacity: 0.05}} content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="count"
                        name="Total Boys"
                        fill="hsl(var(--chart-3))"
                        radius={[4, 4, 0, 0]}
                        barSize={32}
                        className="cursor-pointer"
                        onClick={(data) => {
                          if (data && data.year) {
                            router.push(`/contacts?folkIdYear=${data.year}`);
                          }
                        }}
                      />
                    </RechartsBarChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              {/* Call Summary Totals */}
              <div className="xl:col-span-2 grid gap-3 grid-cols-1 sm:grid-cols-3">
                <Card className="shadow-sm border-t-4 border-t-primary rounded-xl min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-4 pt-3">
                    <CardTitle className="text-[8px] sm:text-[9px] font-black uppercase text-muted-foreground tracking-widest truncate">
                      Total Calls
                    </CardTitle>
                    <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                  </CardHeader>
                  <CardContent className="px-4 pb-3">
                    <div className="text-2xl sm:text-3xl font-black tracking-tight truncate">{totalCalls}</div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm border-t-4 border-t-green-500 rounded-xl min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-4 pt-3">
                    <CardTitle className="text-[8px] sm:text-[9px] font-black uppercase text-muted-foreground tracking-widest truncate">
                      Answered
                    </CardTitle>
                    <Percent className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-1.5">
                    <div className="text-2xl sm:text-3xl font-black text-green-600 tracking-tight truncate">
                      {picked}{' '}
                      <span className="text-xs sm:text-sm font-bold text-muted-foreground/60">
                        ({percentages.picked}%)
                      </span>
                    </div>
                    <CustomProgress value={percentages.picked} indicatorClassName="bg-green-500" />
                  </CardContent>
                </Card>
                <Card className="shadow-sm border-t-4 border-t-yellow-500 rounded-xl min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-4 pt-3">
                    <CardTitle className="text-[8px] sm:text-[9px] font-black uppercase text-muted-foreground tracking-widest truncate">
                      Unanswered
                    </CardTitle>
                    <Percent className="h-3.5 w-3.5 text-yellow-500 shrink-0" />
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-1.5">
                    <div className="text-2xl sm:text-3xl font-black text-yellow-600 tracking-tight truncate">
                      {notPicked}{' '}
                      <span className="text-xs sm:text-sm font-bold text-muted-foreground/60">
                        ({percentages.notPicked}%)
                      </span>
                    </div>
                    <CustomProgress value={percentages.notPicked} indicatorClassName="bg-yellow-500" />
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="grid gap-4 grid-cols-1 xl:grid-cols-3 mb-8 min-w-0 overflow-hidden">
              <Card className="xl:col-span-2 shadow-sm rounded-xl overflow-hidden border-none sm:border min-w-0">
              <CardHeader className="bg-muted/30 border-b py-2.5 px-4">
                <CardTitle className="text-[9px] font-black uppercase tracking-widest text-muted-foreground truncate">Activity Trend</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 overflow-hidden">
                <ChartContainer config={{}} className="h-[250px] sm:h-[300px] w-full">
                  <RechartsBarChart data={dailyChartData}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.4} />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={9}
                      fontWeight="bold"
                    />
                    <YAxis fontSize={9} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{fill: 'hsl(var(--primary))', opacity: 0.05}} content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="picked"
                      name="Answered"
                      fill="hsl(var(--chart-2))"
                      radius={[2, 2, 0, 0]}
                      barSize={16}
                    />
                    <Bar
                      dataKey="total"
                      name="Total"
                      fill="hsl(var(--chart-1))"
                      radius={[2, 2, 0, 0]}
                      barSize={16}
                    />
                  </RechartsBarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm overflow-hidden rounded-xl border-none sm:border min-w-0">
              <CardHeader className="bg-muted/30 border-b py-2.5 px-4">
                <CardTitle className="text-[9px] font-black uppercase tracking-widest text-muted-foreground truncate">Enabler Activity</CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/10">
                    <TableRow>
                      <TableHead className="pl-4 h-8 text-[8px] uppercase font-black tracking-wider">Enabler</TableHead>
                      <TableHead className="text-right h-8 text-[8px] uppercase font-black tracking-wider">Total</TableHead>
                      <TableHead className="text-right pr-4 h-8 text-[8px] uppercase font-black tracking-wider">Picked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {enablerTableData.map((e: any) => (
                      <TableRow key={e.name} className="hover:bg-primary/5 transition-colors border-b last:border-0 overflow-hidden">
                        <TableCell className="pl-4 py-2 min-w-0">
                            <div className="flex flex-col min-w-0">
                                <span className="font-bold text-[11px] sm:text-sm truncate max-w-[100px] sm:max-w-none">{e.name}</span>
                                {e.isCoEnabler && (
                                    <Badge variant="secondary" className="w-fit h-3.5 text-[7px] px-1 font-black uppercase bg-amber-100 text-amber-700 border-amber-200 mt-0.5">
                                        Co
                                    </Badge>
                                )}
                            </div>
                        </TableCell>
                        <TableCell className="text-right py-2 text-[11px] sm:text-sm font-medium shrink-0">{e.total}</TableCell>
                        <TableCell className="text-right pr-4 py-2 shrink-0">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-bold text-[9px] h-5">
                                {e.picked}
                            </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            </div>
        </main>
      </div>
    </div>
  );
}
