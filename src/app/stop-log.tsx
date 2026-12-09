"use client";

import { useCallback, useState } from "react";
import StopForm from "./stop-form";
import StopList from "./stop-list";
import StopSummary from "./stop-summary";

export default function StopLog() {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [dateRange, setDateRange] = useState<{
    fromDate: string;
    toDate: string;
  } | null>(null);

  function refreshStops(): void {
    setRefreshVersion((current) => current + 1);
  }

  const updateDateRange = useCallback((fromDate: string, toDate: string) => {
    setDateRange((current) =>
      current?.fromDate === fromDate && current.toDate === toDate
        ? current
        : { fromDate, toDate },
    );
  }, []);

  return (
    <>
      <StopForm onSaved={refreshStops} />
      <StopList
        refreshVersion={refreshVersion}
        onClosed={refreshStops}
        onDateRangeChange={updateDateRange}
      />
      <StopSummary refreshVersion={refreshVersion} dateRange={dateRange} />
    </>
  );
}
