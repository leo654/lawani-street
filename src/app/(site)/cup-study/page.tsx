import "@/styles/entries/cup-study.css";
import CupLab from "@/components/cup-study/CupLab";
import PageStylesheet from "@/components/site/PageStylesheet";

export const metadata = {
  title: "12 oz Cup Study | Lawani",
  description: "An interactive, dimension-led 3D study of a disposable hot coffee cup.",
};

export default function CupStudyPage() {
  return (
    <>
      <PageStylesheet entry="cup-study" />
      <CupLab />
    </>
  );
}
