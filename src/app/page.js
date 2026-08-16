import Link from "next/link";

const FEATURES = [
  {
    title: "Asset directory",
    description:
      "Keep a complete, up-to-date catalog of every asset your organization owns.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
  },
  {
    title: "Allocation and transfers",
    description:
      "Assign assets to teams and people, and move them between owners with confidence.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12h13M11 5l7 7-7 7" />
      </svg>
    ),
  },
  {
    title: "Resource booking",
    description:
      "Reserve shared resources and avoid double-booking with a simple, shared schedule.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M3 9h18M9 14h6M12 14v4" />
      </svg>
    ),
  },
  {
    title: "Maintenance and audits",
    description:
      "Track maintenance requests and stay audit-ready with clear, organized records.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
];

const STEPS = [
  {
    title: "Set up your organization",
    description:
      "Create your account, add your departments, and invite the people who manage your assets.",
  },
  {
    title: "Register and allocate assets",
    description:
      "Build your asset directory, then assign assets to teams and people with full visibility.",
  },
  {
    title: "Track maintenance, bookings, and audits",
    description:
      "Manage requests, reservations, and audit cycles from a single, organized workspace.",
  },
];

export default function LandingPage() {
  return (
    <div className="land-page">
      <header className="land-header">
        <div className="land-container land-header-inner">
          <Link className="land-wordmark" href="/">
            Asset<span>Flow</span>
          </Link>

          <nav className="land-nav" aria-label="Primary">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
          </nav>

          <div className="land-header-actions">
            <Link className="land-btn land-btn-ghost" href="/login">
              Sign in
            </Link>
            <Link className="land-btn land-btn-primary" href="/signup">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="land-hero">
          <div className="land-hero-inner">
            <h1>Manage your organization&rsquo;s assets in one place</h1>
            <p>
              AssetFlow helps you register, allocate, book, and maintain every
              asset, so your teams always know what you own and who has it.
            </p>
            <div className="land-hero-actions">
              <Link className="land-btn land-btn-primary" href="/signup">
                Get started
              </Link>
              <Link className="land-btn land-btn-secondary" href="/login">
                Sign in
              </Link>
            </div>

            <div className="land-mockup" aria-hidden="true">
              <div className="land-mockup-bar">
                <span className="land-mockup-dot" />
                <span className="land-mockup-dot" />
                <span className="land-mockup-dot" />
              </div>
              <div className="land-mockup-body">
                <div className="land-mockup-side">
                  <span className="land-mockup-brand">AssetFlow</span>
                  <span className="land-mockup-nav active">Dashboard</span>
                  <span className="land-mockup-nav">Allocations</span>
                  <span className="land-mockup-nav">Maintenance</span>
                  <span className="land-mockup-nav">Bookings</span>
                </div>
                <div className="land-mockup-content">
                  <div>
                    <p className="land-mockup-heading">Today&rsquo;s overview</p>
                    <p className="land-mockup-sub">
                      A clear view of your organization&rsquo;s assets
                    </p>
                  </div>
                  <div className="land-mockup-stats">
                    <div className="land-mockup-stat">
                      <div className="land-mockup-stat-value">248</div>
                      <div className="land-mockup-stat-label">Total assets</div>
                    </div>
                    <div className="land-mockup-stat">
                      <div className="land-mockup-stat-value">134</div>
                      <div className="land-mockup-stat-label">Allocated</div>
                    </div>
                    <div className="land-mockup-stat">
                      <div className="land-mockup-stat-value">89</div>
                      <div className="land-mockup-stat-label">Available</div>
                    </div>
                    <div className="land-mockup-stat">
                      <div className="land-mockup-stat-value">18</div>
                      <div className="land-mockup-stat-label">Booked</div>
                    </div>
                  </div>
                  <div className="land-mockup-lines">
                    <span className="land-mockup-line" />
                    <span className="land-mockup-line accent" />
                    <span className="land-mockup-line short" />
                    <span className="land-mockup-line" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="land-section">
          <div className="land-container">
            <h2 className="land-section-title">
              Everything you need to manage assets
            </h2>
            <div className="land-features-grid">
              {FEATURES.map((feature) => (
                <div className="land-feature" key={feature.title}>
                  <div className="land-feature-icon">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="land-section land-section-alt">
          <div className="land-container">
            <h2 className="land-section-title">How it works</h2>
            <ol className="land-steps">
              {STEPS.map((step, index) => (
                <li className="land-step" key={step.title}>
                  <span className="land-step-num">Step {index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="land-cta">
          <div className="land-container">
            <h2>Ready to bring order to your assets?</h2>
            <p>Set up your organization in minutes.</p>
            <Link className="land-btn land-btn-primary" href="/signup">
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="land-footer">
        <div className="land-container land-footer-inner">
          <span className="land-wordmark">
            Asset<span>Flow</span>
          </span>
          <span className="land-footer-copy">
            © {new Date().getFullYear()} AssetFlow. All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}
