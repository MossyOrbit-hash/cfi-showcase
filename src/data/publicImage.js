export function publicImage(path) {
  return path?.startsWith("/uploads/") ? import.meta.env.BASE_URL + path.slice(1) : path;
}
