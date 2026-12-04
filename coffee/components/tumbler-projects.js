import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { recentWorkMediaUrl } from "@/lib/recent-work-media";
import { getTumblerProjects } from "@/coffee/lib/tumbler-projects";
import { T } from "@/coffee/components/tumbler-text";

export async function TumblerProjects({ model }) {
  const projects = await getTumblerProjects(model);
  return <section className="section alt coffee-projects">
    <div className="container">
      <div className="section-head">
        <div><span className="eyebrow"><T>Recent work</T></span><h2><T>Made for cafés. Made their own.</T></h2><p><T>Real projects, matched to their tumblers.</T></p></div>
        <Link prefetch={false} className="text-link" href="/recent-work"><T>View all projects</T> <ArrowRight size={17} /></Link>
      </div>
      <div className={`coffee-projects-grid${projects.length === 4 ? " coffee-projects-grid-four" : projects.length === 2 ? " coffee-projects-grid-two" : projects.length === 1 ? " coffee-projects-grid-single" : ""}`}>
        {projects.map((project) => <article className="coffee-project-card" key={project.id}>
          <Link prefetch={false} className="coffee-project-photo" href={`/recent-work#${project.id}`}>
            <img src={recentWorkMediaUrl(project.image)} alt={`${project.name} finished custom tumbler`} width="800" height="1000" loading="lazy" />
          </Link>
          <div className="coffee-project-copy">
            {project.location ? <p className="eyebrow">{project.location}</p> : null}
            <h3><Link prefetch={false} href={`/recent-work#${project.id}`}>{project.name}</Link></h3>
            <p className="coffee-project-spec"><strong>{project.model}</strong>{project.size ? ` · ${project.size}` : ""}<span> · <T>{project.decoration}</T></span></p>
            <div className="coffee-project-actions">
              <Link prefetch={false} className="coffee-project-product" href={project.flask_product_path}><T>View this tumbler</T> <ArrowRight size={17} /></Link>
              <Link prefetch={false} className="coffee-project-story" href={`/recent-work#${project.id}`}><T>View project</T></Link>
            </div>
            {project.credit && project.creditUrl ? <p className="coffee-project-credit"><a href={project.creditUrl}>{project.credit}</a></p> : null}
          </div>
        </article>)}
      </div>
    </div>
  </section>;
}
