'use client';

import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { subDays, startOfDay, endOfDay } from 'date-fns';
import { db } from '@/lib/firebase';
import type { AppUser, Person, DashboardData, CallingReport, CallLog, CallingReportDetail } from '@/lib/types';
import { callStatuses } from '@/lib/types';
import { safeDate } from '@/utils/date';
import { ELIMINATED_STATUSES } from './people-service';

/**
 * Creates an empty calling report structure.
 */
function createEmptyReport(): CallingReport {
  return {
    totalCalls: 0,
    picked: 0,
    notPicked: 0,
    eliminated: 0,
    percentages: { picked: 0, notPicked: 0, eliminated: 0 },
    daily: {},
    byEnabler: {},
    subCategories: {},
    detailedBreakdown: {},
  };
}

/**
 * Generates a consistent YYYY-MM-DD key that respects the user's timezone offset.
 */
function getLocalDateKey(date: Date, timezoneOffset: number = 0): string {
  const adjusted = new Date(date.getTime() - (timezoneOffset * 60 * 1000));
  const y = adjusted.getUTCFullYear();
  const m = String(adjusted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(adjusted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Fetches and computes dashboard stats using the client-side SDK.
 */
export async function getDashboardStats(
  appUser: AppUser,
  options: { from?: Date; to?: Date; timezoneOffset?: number }
): Promise<DashboardData> {
  if (!appUser) {
    throw new Error("User information is required to fetch dashboard stats.");
  }

  const offset = options.timezoneOffset || 0;
  const from = options.from ? startOfDay(options.from) : startOfDay(subDays(new Date(), 29));
  const to = options.to ? endOfDay(options.to) : endOfDay(new Date());

  const peopleCollection = collection(db, 'people');
  const usersCollection = collection(db, 'users');
  const isAdmin = appUser.role.includes('Admin');
  const isGuide = appUser.role.includes('Folk Guide');
  const isPrivileged = isAdmin || isGuide;

  const eliminatedStatusesSet = new Set(ELIMINATED_STATUSES.map(s => s.toLowerCase()));

  const pickedStatuses = new Set([
    'a1 - coming', 'a3 - next week/upcoming week',
    'a4 - tentative', 'y2 - call me later', 'y3 - next month', 'z - already attended',
  ].map(s => s.toLowerCase()));

  const notPickedStatuses = new Set([
    'b - not answering', 'c - busy', 'e - switched off', 'f - not reachable',
  ].map(s => s.toLowerCase()));

  try {
    const usersSnap = await getDocs(query(usersCollection));
    const activeUserNames = new Set(usersSnap.docs.map(doc => doc.data().name as string));
    const userMap = new Map(usersSnap.docs.map(doc => [doc.data().name, doc.data()]));

    const subQueries: any[] = [];
    if (isAdmin) {
      subQueries.push(query(peopleCollection));
    } else if (isGuide) {
      subQueries.push(query(peopleCollection, where('folkGuideId', '==', appUser.id)));
    } else {
      subQueries.push(query(peopleCollection, where('enablerInTouchWith', '==', appUser.name)));
      subQueries.push(query(peopleCollection, where('coEnablerId', '==', appUser.id)));
    }

    const reportAll = createEmptyReport();
    const reportMy = createEmptyReport();
    
    const stats = {
      myContactsCount: 0,
      totalContactsCount: 0,
      myNewInRange: 0,
      allNewInRange: 0,
      byEnabler: {} as Record<string, number>,
      byYear: {} as Record<string, number>,
    };

    const processedIds = new Set<string>();
    const uniqueEntriesAll = new Set<string>();
    const uniqueEntriesMy = new Set<string>();

    for (const q of subQueries) {
      const snap = await getDocs(q);
      
      snap.docs.forEach(docSnap => {
        if (processedIds.has(docSnap.id)) return;
        processedIds.add(docSnap.id);

        const data = docSnap.data() as Person;
        if (data.isDeleted) return;

        const lastStatus = (data.lastCallStatus || '').toLowerCase();
        const isEliminated = eliminatedStatusesSet.has(lastStatus);

        const rawEnablerName = data.enablerInTouchWith || '';
        const enablerLoadName = activeUserNames.has(rawEnablerName) ? rawEnablerName : 'Unassigned';

        // SUMMARY CARD COUNTS: Exclude Eliminated contacts to match user's expected "Active" count
        if (!isEliminated) {
            stats.totalContactsCount++;
            const isMyContact = data.enablerInTouchWith === appUser.name || data.coEnablerId === appUser.id;
            if (isMyContact) stats.myContactsCount++;
            
            const createdDate = safeDate(data.createdAt);
            if (createdDate && createdDate >= from && createdDate <= to) {
              stats.allNewInRange++;
              if (isMyContact) stats.myNewInRange++;
            }
            stats.byEnabler[enablerLoadName] = (stats.byEnabler[enablerLoadName] || 0) + 1;
        }

        // YEAR EXTRACTION: Strictly using 3rd and 4th character of Folk ID
        const folkId = String(data.folkId || '');
        if (folkId.length >= 4) {
            const yearDigits = folkId.substring(2, 4);
            if (/^\d{2}$/.test(yearDigits)) {
                const yearMatch = `20${yearDigits}`;
                // Include eliminated in the year chart so they can still be found via navigation
                stats.byYear[yearMatch] = (stats.byYear[yearMatch] || 0) + 1;
            }
        }

        // Process call history for performance metrics
        const history: CallLog[] = data.callHistory || [];
        history.forEach(call => {
          const callDate = safeDate(call.calledAt);
          if (!callDate || callDate < from || callDate > to) return;

          const rawStatus = (call.status || '').trim();
          const lowerStatus = rawStatus.toLowerCase();
          
          const status = callStatuses.find(s => s.toLowerCase() === lowerStatus) || rawStatus;
          const dayKey = getLocalDateKey(callDate, offset);
          const event = (call.event || 'General Outreach').trim();
          const caller = (call.callerName || 'Unknown Caller').trim();

          let fgCode = 'N/A';
          const callerData = userMap.get(caller);
          if (callerData?.fgCode) {
              fgCode = callerData.fgCode;
          } else if (callerData?.reportsTo?.guideFgCode) {
              fgCode = callerData.reportsTo.guideFgCode;
          }

          let detailLabel = event;
          if (isAdmin) {
              detailLabel = `${event} - ${caller} (${fgCode})`;
          } else if (isGuide) {
              detailLabel = `${event} - ${caller}`;
          }

          const processMetric = (report: CallingReport, personId: string, tracker: Set<string>) => {
            const uniqueKey = `${personId}-${status}-${caller}-${event}-${dayKey}`;
            
            if (tracker.has(uniqueKey)) return;
            tracker.add(uniqueKey);

            report.totalCalls++;
            report.subCategories[status] = (report.subCategories[status] || 0) + 1;

            if (!report.detailedBreakdown[status]) report.detailedBreakdown[status] = {};
            if (!report.detailedBreakdown[status][detailLabel]) {
                report.detailedBreakdown[status][detailLabel] = { 
                    count: 0, 
                    event,
                    callerName: caller
                };
            }
            report.detailedBreakdown[status][detailLabel].count++;

            if (!report.daily[dayKey]) report.daily[dayKey] = { total: 0, picked: 0 };
            report.daily[dayKey].total++;

            if (!report.byEnabler[caller]) {
                report.byEnabler[caller] = { 
                    total: 0, 
                    picked: 0,
                    isCoEnabler: String(call.callerId).startsWith('co-')
                };
            }
            report.byEnabler[caller].total++;

            if (pickedStatuses.has(lowerStatus)) {
              report.picked++;
              report.daily[dayKey].picked++;
              report.byEnabler[caller].picked++;
            } else if (notPickedStatuses.has(lowerStatus)) {
              report.notPicked++;
            } else if (eliminatedStatusesSet.has(lowerStatus)) {
              report.eliminated++;
            }
          };

          processMetric(reportAll, docSnap.id, uniqueEntriesAll);
          
          const wasCaller = call.callerId === appUser.id || caller.toLowerCase() === appUser.name.toLowerCase();
          const isMyHistory = data.enablerInTouchWith === appUser.name || data.coEnablerId === appUser.id;
          if (wasCaller || isMyHistory || call.sessionCreatorId === appUser.id) {
            processMetric(reportMy, docSnap.id, uniqueEntriesMy);
          }
        });
      });
    }

    const finalize = (report: CallingReport) => {
      if (report.totalCalls > 0) {
        report.percentages = {
          picked: parseFloat(((report.picked / report.totalCalls) * 100).toFixed(1)),
          notPicked: parseFloat(((report.notPicked / report.totalCalls) * 100).toFixed(1)),
          eliminated: parseFloat(((report.eliminated / report.totalCalls) * 100).toFixed(1)),
        };
      }
    };

    finalize(reportAll);
    finalize(reportMy);

    return {
      stats,
      callingReportMy: reportMy,
      callingReportAll: reportAll,
      isPrivileged,
    };
  } catch (error) {
    console.error("Dashboard calculation failed:", error);
    throw error;
  }
}
