// Accept current Sanity CDN media while preserving existing relative case URLs.
export const recentWorkMediaUrl = value => /^https?:\/\//.test(value || "") ? value : `/recent-work/${value}`;
