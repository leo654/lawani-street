import SiteDocument from "@/components/site/SiteDocument";
import InlineScript from "@/components/site/InlineScript";
import { DECK_EMBED_SCRIPT } from "@/lib/inline-scripts";
import { pageMetadata, pageViewport } from "@/lib/content";

export const generateMetadata = () => pageMetadata("resume", "/pitchdeck");
export const generateViewport = () => pageViewport("resume");

export default function DeckLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteDocument
      lightTheme={false}
      deck
      head={<InlineScript html={DECK_EMBED_SCRIPT} />}
    >
      {children}
    </SiteDocument>
  );
}
