import ProjectArchive from "@/components/work/ProjectArchive";

/** "Featured work": the expanding project list on the home page. */
export default function FeaturedWork() {
  return (
    <section className="ll-work" id="work" aria-label="Featured work" data-ll-section-note="Cases with teeth">
      <div className="ll-work-intro">
        <p className="ll-label">[ Featured work ]</p>
      </div>
      <ProjectArchive />
    </section>
  );
}
