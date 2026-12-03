/**
 * Keep one-time inline scripts executable in the server HTML, but inert during client hydration.
 * This avoids React's warning that scripts rendered on the client never execute.
 */
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
