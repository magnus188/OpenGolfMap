import Link from "next/link";
import Image from "next/image";

export function HomePreview() {
  return (
    <section className="landing-preview" aria-label="Garmin hole graphic preview">
      <div className="landing-preview-toolbar">
        <span>Garmin · Hole 5</span>
        <Link href="/course/augusta-national-golf-club">
          Open example <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className="landing-preview-canvas">
        <Image
          src="/home/augusta-hole-5-garmin.png"
          alt="Garmin-style rendered graphic of Augusta National Golf Club hole 5"
          width={1600}
          height={5788}
          priority
          className="landing-hole-image"
        />
      </div>
      <div className="landing-preview-meta">
        <div>
          <strong>Hole 5</strong>
          <span>Augusta National Golf Club</span>
        </div>
        <span>Rendered from course data</span>
      </div>
    </section>
  );
}
