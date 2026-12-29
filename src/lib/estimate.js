/** Opens the visitor's own mail app with the request filled in; nothing is stored here. */
export function estimateMailto(to, { firstName, lastName, email, details }) {
  const name = `${firstName} ${lastName}`.trim();
  const body = `Name: ${name}\nEmail: ${email}\n\n${details}`;
  return `mailto:${to}?subject=${encodeURIComponent(`Estimate request from ${name}`)}&body=${encodeURIComponent(body)}`;
}
