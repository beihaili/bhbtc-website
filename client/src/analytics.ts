const rawEndpoint = import.meta.env.VITE_ANALYTICS_ENDPOINT?.trim() ?? "";
const rawWebsiteId = import.meta.env.VITE_ANALYTICS_WEBSITE_ID?.trim() ?? "";
const scriptId = "umami-analytics";

function isPlaceholder(value: string): boolean {
  return (
    value.length === 0 ||
    value.includes("%VITE_") ||
    /^%[A-Z0-9_]+%$/.test(value)
  );
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

if (
  typeof document !== "undefined" &&
  !isPlaceholder(rawEndpoint) &&
  !isPlaceholder(rawWebsiteId) &&
  isValidHttpUrl(rawEndpoint) &&
  !document.getElementById(scriptId)
) {
  const script = document.createElement("script");
  script.id = scriptId;
  script.defer = true;
  script.src = `${rawEndpoint.replace(/\/$/, "")}/umami`;
  script.dataset.websiteId = rawWebsiteId;
  document.head.appendChild(script);
}
