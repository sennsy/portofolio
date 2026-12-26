import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { MANIFESTO_LINES, PROJECTS } from './v1-config';

gsap.registerPlugin(ScrollTrigger);

export function V1ManifestoSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const lines = gsap.utils.toArray<HTMLElement>('.v1-manifesto-line-inner');
      if (!lines.length) return;
      gsap.fromTo(
        lines,
        { yPercent: 112, opacity: 0.08 },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'power3.out',
          stagger: 0.14,
          scrollTrigger: {
            trigger: section,
            start: 'top 82%',
            end: 'center 42%',
            scrub: 0.5,
          },
        }
      );
    }, section);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="v1-manifesto"
      className="v1-manifesto-section"
      aria-labelledby="v1-manifesto-label"
    >
      <div className="v1-manifesto-inner">
        <span id="v1-manifesto-label" className="v1-section-eyebrow">
          Manifesto
        </span>

        <div className="v1-manifesto-lines">
          {MANIFESTO_LINES.map((line, index) => (
            <span key={index} className="v1-manifesto-line-mask">
              <span className="v1-manifesto-line-inner">{line}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function V1CoffeeCodingSection() {
  return (
    <section
      id="v1-coffee-coding"
      className="v1-coffee-section"
      aria-labelledby="v1-coffee-label"
    >
      <div className="v1-coffee-inner">
        <span id="v1-coffee-label" className="v1-section-eyebrow">
          Coffee Coding
        </span>

        <div className="v1-coffee-header">
          <h2 className="v1-coffee-title">Arsip Web</h2>
          <p className="v1-coffee-sub">
            Ruang tempat ngoding dan kopi bertemu.
          </p>
        </div>

        <div className="v1-projects-grid">
          {PROJECTS.map((project) => (
            <a
              key={project.id}
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="v1-project-card"
              aria-label={`${project.title} — ${project.description}`}
            >
              <div className="v1-browser-frame" aria-hidden="true">
                <div className="v1-browser-bar">
                  <span className="v1-browser-dots">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="v1-browser-url">{project.displayUrl}</span>
                </div>

                <div className="v1-browser-canvas">
                  <div>
                    <span className="v1-mock-badge">{project.tag}</span>
                    <p className="v1-mock-wordmark">{project.title}</p>
                    <p className="v1-mock-caption">{project.subtitle}</p>
                  </div>
                  <div className="v1-mock-grid">
                    <div className="v1-mock-cell" />
                    <div className="v1-mock-cell" />
                    <div className="v1-mock-cell" />
                    <div className="v1-mock-cell" />
                  </div>
                </div>
              </div>

              <div className="v1-project-body">
                <div className="v1-project-top">
                  <h3 className="v1-project-title">{project.title}</h3>
                  <span className="v1-project-arrow">
                    Kunjungi
                    <ArrowUpRight size={15} strokeWidth={1.8} />
                  </span>
                </div>
                <p className="v1-project-desc">{project.description}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
