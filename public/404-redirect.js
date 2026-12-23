const segments = window.location.pathname.split("/").filter(Boolean);
const repository = segments[0] || "";
const base = repository ? `/${repository}/` : "/";
const path = window.location.pathname.slice(Math.max(0, base.length - 1)) || "/";
const route = `${path}${window.location.search}${window.location.hash}`;
window.location.replace(`${base}?route=${encodeURIComponent(route)}`);
