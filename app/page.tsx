import Link from "next/link";
import { HomePreview } from "@/components/HomePreview";
import { SearchBox } from "@/components/SearchBox";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";

const demoHref = "/demo";

const mobileNavigationStyles = `
  .landing-docs-short { display: none; }

  @media (max-width: 600px) {
    .landing-nav-inner {
      grid-template-columns: minmax(0, 1fr) auto auto;
    }

    .landing-links {
      display: flex;
      justify-self: end;
      gap: 0;
    }

    .landing-links a {
      white-space: nowrap;
      font-size: 0.75rem;
    }

    .landing-links a + a,
    .landing-docs-long {
      display: none;
    }

    .landing-docs-short {
      display: inline;
    }

    .landing-demo-link {
      margin-left: 0.65rem;
    }
  }
`;

export default async function Home() {
  const osloCourse = await loadCourse("oslo-golfklubb-bogstad");
  const osloModel = osloCourse ? compile(osloCourse) : null;

  return (
    <main className="landing-page">
      <style>{mobileNavigationStyles}</style>
      <header className="landing-nav">
        <div className="landing-shell landing-nav-inner">
          <Link href="/" className="landing-logo">
            OpenGolfMap
          </Link>
          <nav className="landing-links" aria-label="Primary navigation">
            <Link href="/docs" aria-label="API documentation">
              <span className="landing-docs-long">API documentation</span>
              <span className="landing-docs-short">API docs</span>
            </Link>
            <a
              href="https://github.com/magnus188/Opengolf"
              target="_blank"
              rel="noreferrer"
            >
              View on GitHub
            </a>
          </nav>
          <Link href={demoHref} className="landing-demo-link">
            Open demo
          </Link>
        </div>
      </header>

      <div className="landing-shell">
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="landing-hero-copy">
            <h1 id="hero-title">
              <span>Golf course graphics,</span>
              <span>from OpenStreetMap.</span>
            </h1>
            <p>
              Search for a course, inspect a real hole map, and export clear
              graphics for your golf app, display, or cart.
            </p>
            <div className="landing-actions">
              <a
                href="#course-search"
                className="landing-button landing-button-primary"
              >
                Find a course
              </a>
              <Link href={demoHref} className="landing-button landing-button-secondary">
                Open demo
              </Link>
            </div>
          </div>

          {osloModel && <HomePreview model={osloModel} />}
        </section>

        <section id="course-search" className="landing-search" aria-labelledby="course-search-title">
          <div>
            <h2 id="course-search-title">Search a golf course</h2>
            <p>Find a course from OpenStreetMap and open its map.</p>
          </div>
          <div className="landing-search-control">
            <SearchBox />
          </div>
        </section>

        <section className="landing-info" aria-labelledby="about-title">
          <div>
            <p className="landing-eyebrow">Open source course graphics</p>
            <h2 id="about-title">One simple tool for golf maps.</h2>
            <p>
              OpenGolfMap turns OpenStreetMap golf data into downloadable hole
              maps and course graphics. The demo is the same course viewer you
              can use for your own searches.
            </p>
          </div>
          <div className="landing-info-actions">
            <Link href={demoHref}>View the demo <span aria-hidden="true">→</span></Link>
            <a
              href="https://github.com/magnus188/Opengolf"
              target="_blank"
              rel="noreferrer"
            >
              View on GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </div>

      <footer className="landing-footer">
        <div className="landing-shell landing-footer-inner">
          <span>OpenGolfMap</span>
          <span>Course data © OpenStreetMap contributors (ODbL).</span>
          <a href="https://magnus188.github.io/Opengolf/" target="_blank" rel="noreferrer">
            Project site
          </a>
        </div>
      </footer>
    </main>
  );
}
