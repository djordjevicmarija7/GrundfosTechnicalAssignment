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

      <section className="overview" aria-label="App sections">
        <article className="overview-card">
          <h2>Log a stop</h2>
          <p>Record a stop for Line 1, Line 2, or Line 3.</p>
        </article>
        <article className="overview-card">
          <h2>See the stops</h2>
          <p>Review and filter the latest line stops.</p>
        </article>
        <article className="overview-card">
          <h2>See the summary</h2>
          <p>Compare downtime by line and cause.</p>
        </article>
      </section>
    </main>
  );
}
