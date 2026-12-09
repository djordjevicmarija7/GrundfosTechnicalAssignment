import StopForm from "./stop-form";

export default function Home() {
  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="eyebrow">Production overview</p>
        <h1>Line Stop Log</h1>
        <p className="intro">
          Record assembly line downtime and see where time is being lost.
        </p>
      </header>

      <StopForm />
    </main>
  );
}
