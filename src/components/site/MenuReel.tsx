/** The small video card that appears with the open menu and links to the About section. */
export default function MenuReel({ label = "Meet the Lawani St studio" }: { label?: string }) {
  return (
    <a className="ll-menu-reel" href="./#about" aria-label={label} data-ll-menu-reel="">
      <span className="ll-menu-reel__media" aria-hidden="true">
        <video muted loop playsInline preload="none" data-ll-menu-reel-video="">
          <source src="assets/site/shared/video/stuff-DQVpiR1I.mp4" type="video/mp4" />
        </video>
      </span>
      <span className="ll-menu-reel__label">Lawani Street</span>
    </a>
  );
}
