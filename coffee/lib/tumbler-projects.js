import { getRecentWork } from "../../lib/product-content.js";

export async function getTumblerProjectDetails(projectId) {
  return (await getRecentWork()).find((entry) => entry.id === projectId);
}

export async function getTumblerProjects(model) {
  const projects = (await getRecentWork()).filter(project => project.model && project.flask_product_path);
  const matching = model ? projects.filter((project) => project.model === model) : [];
  return matching.length ? matching : projects.slice(0, 3);
}
