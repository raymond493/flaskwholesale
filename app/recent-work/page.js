import Link from "next/link";
import {recentWorkMediaUrl} from "@/lib/recent-work-media";
import ProjectFilm from "@/components/ProjectFilm";
import { ArrowRight } from "lucide-react";
import { getProductContent } from "@/lib/product-content";
export const metadata={title:"Recent Work",description:"Explore custom coffee tumblers and the café identities behind them. FlaskWholesale customer projects.",alternates:{canonical:"/recent-work"}};
function ProjectHeader({ work }) {
  const details = work.model ? work : undefined;
  return <header className="rw-project-header">
    <div>
      <h2>{work.name}</h2>
      {work.location ? <p className="rw-location">{work.location}</p> : null}
      <p className="rw-project-description">{work.description}</p>
    </div>
    {details ? <div className="rw-project-details">
      <dl className="rw-project-specs">
        <div>
          <dt>Model</dt>
          <dd className="rw-project-model">{details.model}</dd>
          {details.size ? <dd className="rw-project-size">{details.size}</dd> : null}
        </div>
        <div>
          <dt>Decoration</dt>
          <dd>{details.decoration}</dd>
        </div>
      </dl>
      <Link prefetch={false} className="rw-project-product-link" href={details.flask_product_path} aria-label={`View this tumbler: ${work.name}, ${details.model}`}>
        View this tumbler <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div> : null}
  </header>;
}

export default async function RecentWorkPage(){const content=await getProductContent();const recentWork=content.projects || [];const hero=content.featuredVideos?.[0];return <div className="rw-page"><section className="container rw-hero"><div><span className="eyebrow">FlaskWholesale · Recent work</span><h1>Made for cafés.<br/>Made their own.</h1><p>A look at the custom cups we’ve been making. Real products. Individual identities. Ready for everyday coffee.</p><a className="button" href="#projects">Explore recent work ↓</a></div><figure className="rw-hero-film"><div>{hero ? <ProjectFilm name={hero.name} poster={hero.poster} src={hero.src}/> : null}</div><figcaption>{hero?.caption}</figcaption></figure></section><section id="projects" className="container rw-projects"><div className="section-head"><div><span className="eyebrow">From their counter to your daily routine</span><h2>A little of the café.<br/>A cup to take with you.</h2></div></div>{recentWork.map(work=><article className="rw-project" id={work.id} key={work.id}><ProjectHeader work={work}/><div className={work.brandImage ? "rw-pair" : "rw-single"}>{work.brandImage?<figure className="rw-store"><img src={recentWorkMediaUrl(work.brandImage)} alt={`${work.name} café storefront`} width="900" height="900" loading="lazy"/><figcaption>The café</figcaption></figure>:null}<figure className="rw-product">{work.video?<ProjectFilm name={work.name} poster={recentWorkMediaUrl(work.image)} src={recentWorkMediaUrl(work.video)}/>:<img src={recentWorkMediaUrl(work.image)} alt={`${work.name} finished custom tumbler`} width="900" height="900" loading="lazy"/>}<figcaption>The finished cup</figcaption></figure></div>{work.extraImage?<figure className="rw-extra"><img src={recentWorkMediaUrl(work.extraImage)} alt={`${work.name} custom mug at the café`} width="1200" height="900" loading="lazy"/></figure>:null}<footer><div><p>{work.location}</p>{work.credit?<a href={work.creditUrl} target="_blank" rel="noopener noreferrer">{work.credit}</a>:null}</div><Link prefetch={false} className="text-link" href="/contact-us">Discuss a similar project →</Link></footer></article>)}</section><section className="section"><div className="container cta"><div><h2>Your next signature cup.</h2><p>Find a shape, choose a finish, and make it part of your brand.</p></div><Link prefetch={false} className="button light" href="/contact-us">Discuss your project →</Link></div></section></div>;}
