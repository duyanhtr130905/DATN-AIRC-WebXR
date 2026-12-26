// The hosted Guest build needs Cloudflare Access cookies for its same-origin reads.
export const readCredentials: RequestCredentials =
  import.meta.env?.MODE === "guest-preview" ? "same-origin" : "omit";
