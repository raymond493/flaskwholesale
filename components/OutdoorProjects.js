import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { optimizedImageUrl, sanityImageSrcSet } from "@/coffee/lib/images";
import styles from "./OutdoorProjects.module.css";

function ProjectCard({ work, featured, portfolio }) {
  const href = `/outdoor-drinkware/${work.productSlug}`;
  const sizes = featured ? "(min-width: 1180px) 385px, (min-width: 760px) 32vw, (min-width: 500px) 40vw, calc(100vw - 48px)" : "(min-width: 1180px) 360px, (min-width: 760px) 32vw, (min-width: 500px) 43vw, calc(100vw - 48px)";
  return <article id={`work-${work.key}`} className={`${styles.card} ${featured ? styles.featured : ""}`}>
    <Link className={styles.photo} href={href} prefetch={false} tabIndex={-1} aria-label={`View ${work.model} used in ${work.title}`}>
      <img src={optimizedImageUrl(work.imageUrl, 640, 80)} srcSet={sanityImageSrcSet(work.imageUrl, 80)} sizes={sizes}
        width={work.width} height={work.height} alt={work.alt} loading="lazy" decoding="async"/>
    </Link>
    <div className={styles.caption}>
      {work.context && <p className={styles.context}>{work.context}</p>}
      <h3 className={styles.name}>{work.title}</h3>
      {portfolio && work.description && <p className={styles.description}>{work.description}</p>}
      <div className={styles.links}>
        <Link href={href} prefetch={false} className={styles.model} aria-label={`View ${work.model} bottle used in ${work.title}`}>View {work.model}<ArrowRight size={16} aria-hidden="true"/></Link>
        {portfolio && work.sourceUrl && <a className={styles.brand} href={work.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`${work.title} brand website (opens in a new tab)`}>Brand website<ArrowUpRight size={13} aria-hidden="true"/></a>}
      </div>
    </div>
  </article>;
}

export default function OutdoorProjects({ projects, portfolio = false }) {
  if (!projects?.length) return null;
  const portraitLead = projects.length === 4 && projects[0].height > projects[0].width;
  return <section id="outdoor-projects" aria-labelledby="outdoor-projects-heading" className={styles.section}>
    <div className={styles.inner}>
      <div className={styles.head}>
        <div><p className={styles.eyebrow}>{portfolio ? "Outdoor drinkware" : "Recent work"}</p>
          <h2 id="outdoor-projects-heading" className={styles.heading}>{portfolio ? "Outdoor bottle projects" : "Custom bottles in detail"}</h2>
          <p className={styles.intro}>{portfolio ? "See the finished artwork and explore the bottle behind each project." : "See how a logo or pattern looks on a finished bottle, then open the model used."}</p>
        </div>
        <Link prefetch={false} className={styles.more} href={portfolio ? "/outdoor-drinkware#outdoor-products" : "/recent-work#outdoor-projects"}>
          {portfolio ? "Shop outdoor bottles" : "All recent work"}<ArrowRight size={17} aria-hidden="true"/>
        </Link>
      </div>
      <div className={`${styles.grid} ${portraitLead ? styles.editorial : ""}`}>{projects.map((work,i)=>
        <ProjectCard key={work.key} work={work} featured={portraitLead && i===0} portfolio={portfolio}/>
      )}</div>
    </div>
  </section>;
}
