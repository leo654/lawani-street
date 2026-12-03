/** The TYOL logo drawing itself line by line; clicking replays it (see the case study styles). */
export default function TyolLogo() {
  return (
    <button className="tyol-logo-stage" type="button" aria-label="Replay TYOL logo animation">
      <svg
        className="tyol-logo-animation"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="1.2 -135.35 840 840"
        role="img"
        aria-label="TYOL logo"
      >
        <rect className="bg" x="-200" y="-300" width="1300" height="1300" />
        <line className="g g--01" pathLength="1" x1="186" y1="63.7" x2="656" y2="63.7" />
        <line className="g g--02" pathLength="1" x1="186" y1="245.1" x2="656" y2="245.1" />
        <line className="g g--03" pathLength="1" x1="186" y1="355.5" x2="656" y2="355.5" />
        <line className="g g--04" pathLength="1" x1="186" y1="505.6" x2="656" y2="505.6" />
        <line className="g g--05" pathLength="1" x1="234" y1="28.7" x2="234" y2="533.6" />
        <line className="g g--06" pathLength="1" x1="608.4" y1="28.7" x2="608.4" y2="533.6" />
        <line className="g g--07" pathLength="1" x1="421.2" y1="-8.3" x2="421.2" y2="300" />
        <line className="g g--08" pathLength="1" x1="366" y1="370" x2="366" y2="505.6" />
        <line className="g g--09" pathLength="1" x1="476.4" y1="355.5" x2="476.4" y2="505.6" />
        <line className="g g--10" pathLength="1" x1="332.7" y1="30" x2="466.3" y2="300" />
        <line className="g g--11" pathLength="1" x1="509.7" y1="30" x2="376.1" y2="300" />
        <polygon
          className="logo"
          pathLength="1"
          points="493,63.7 421.2,208.8 349.4,63.7 226.3,63.7 316.1,245.1 234,245.1 234,355.5 403.3,355.5 366,385.3 366,505.6 476.4,505.6 476.4,355.5 608.4,355.5 608.4,245.1 526.3,245.1 616.1,63.7"
        />
      </svg>
    </button>
  );
}
