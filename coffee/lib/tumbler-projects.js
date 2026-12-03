import { recentWork } from "../../lib/recent-work.js";
import projectDetails from "./tumbler-projects.json" with { type: "json" };

export function getTumblerProjects(model) {
  const projects = recentWork.flatMap((project) => {
    const details = projectDetails.find((entry) => entry.id === project.id);
    return details ? [{ ...project, ...details }] : [];
  });
  const matching = model ? projects.filter((project) => project.model === model) : [];
  return matching.length ? matching : projects.slice(0, 3);
}
