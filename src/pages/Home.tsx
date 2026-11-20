import { DeskStill, type DeskStills } from '../components/DeskStill';
import { CONTACT } from '../components/Footer';
import { Picture } from '../components/Picture';
import { ProjectCard } from '../components/ProjectCard';
import { Prose } from '../components/Prose';
import { SectionIndex } from '../components/SectionIndex';
import { Timeline } from '../components/Timeline';
import type { Content, Picture as PictureData } from '../content/types';

/** The 960-wide WebP of a project's cover, shown on one of the desk's screens. */
const screenshot = (content: Content, slug: string) =>
  content.projects
    .find((p) => p.slug === slug)
    ?.cover?.webp?.split(', ')
    .find((s) => s.endsWith(' 960w'))
    ?.split(' ')[0];

export function Home({ content, portrait, desk }: { content: Content; portrait: PictureData; desk: DeskStills }) {
  const featured = content.projects.filter((p) => p.featured);
  // The desk shows once its stills exist, or in development so capture mode can draw them.
  const hasDesk = !!(desk.light && desk.dark) || import.meta.env.DEV;
  return (
    <>
      <section className={hasDesk ? 'hero hero-desk' : 'hero'} data-light>
        <div className="hero-text">
          <p className="eyebrow">Data scientist · Developer · Melbourne</p>
          <h1 className="display hero-title">
          Patrick
          <br />
          Adrianus
        </h1>
        <p className="lede">
          I build apps, data tools and research systems, and I keep experimenting with new technology.
        </p>
        <p className="actions">
          <a className="btn btn-solid" href="/projects">
            See the projects
          </a>
          <a className="btn" href={CONTACT.resume}>
            Resume (PDF)
          </a>
        </p>
        </div>
        {hasDesk && (
          <DeskStill
            stills={desk}
            screens={{
              monitor: screenshot(content, 'co2-gdp-explorer'),
              laptop: screenshot(content, 'interactive-portfolio'),
              ipad: screenshot(content, 'cliniwatch'),
            }}
          />
        )}
        <div className="horizon" aria-hidden="true" />
      </section>

      <SectionIndex
        items={[
          { href: '#about', label: 'About' },
          { href: '#projects', label: 'Projects', note: `${content.projects.length} entries` },
          { href: '#experience', label: 'Experience', note: `${content.experiences.length} entries` },
          { href: '#contact', label: 'Contact' },
        ]}
      />

      <section id="about" className="section">
        <h2 className="display reveal">About</h2>
        <div className="about">
          <Picture
            picture={portrait}
            alt="Patrick Adrianus standing with hands in pockets, wearing sunglasses and a cream jumper"
            sizes="(min-width: 60rem) 20rem, 60vw"
            className="about-portrait"
          />
          <Prose html={content.about.html} />
        </div>
      </section>

      <section id="projects" className="section">
        <h2 className="display reveal">Selected projects</h2>
        <div className="stack">
          {featured.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={i} />
          ))}
        </div>
        <p className="actions">
          <a className="btn" href="/projects">
            All {content.projects.length} projects
          </a>
        </p>
      </section>

      <section id="experience" className="section">
        <h2 className="display reveal">Experience</h2>
        <Timeline entries={content.experiences.slice(0, 3)} />
        <p className="actions">
          <a className="btn" href="/experience">
            Full timeline
          </a>
        </p>
      </section>

      <section id="contact" className="section contact" data-light>
        <h2 className="display reveal">Say hello</h2>
        <p className="lede">Questions, roles or project ideas are all welcome.</p>
        <p className="actions">
          <a className="btn btn-solid" href={`mailto:${CONTACT.email}`}>
            {CONTACT.email}
          </a>
          <a className="btn" href={CONTACT.linkedin} rel="noopener">
            LinkedIn
          </a>
          <a className="btn" href={CONTACT.github} rel="noopener">
            GitHub
          </a>
        </p>
      </section>
    </>
  );
}
