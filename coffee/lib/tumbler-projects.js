import { recentWork } from "../../lib/recent-work.js";
import projectDetails from "./tumbler-projects.json" with { type: "json" };

export function getTumblerProjectDetails(projectId) {
  return projectDetails.find((entry) => entry.id === projectId);
}

export function getTumblerProjects(model) {
  const projects = recentWork.flatMap((project) => {
    const details = getTumblerProjectDetails(project.id);
    return details ? [{ ...project, ...details }] : [];
  });
  const matching = model ? projects.filter((project) => project.model === model) : [];
  return matching.length ? matching : projects.slice(0, 3);
}
