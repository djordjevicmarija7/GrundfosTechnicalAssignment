"use client";

import { useState } from "react";
import StopForm from "./stop-form";
import StopList from "./stop-list";

export default function StopLog() {
  const [refreshVersion, setRefreshVersion] = useState(0);

  function refreshStops(): void {
    setRefreshVersion((current) => current + 1);
  }

  return (
    <>
      <StopForm onSaved={refreshStops} />
      <StopList refreshVersion={refreshVersion} onClosed={refreshStops} />
    </>
  );
}
