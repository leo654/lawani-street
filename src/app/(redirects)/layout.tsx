/** Old About addresses (/me, /team) that forward to the About section on the home page. */
export default function RedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="refresh" content="0; url=./#about" />
      </head>
      <body className="redirect-page">{children}</body>
    </html>
  );
}
