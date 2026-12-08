import { getWorkIndexProjects } from "@/lib/content";
import { ArrowGlyph } from "@/components/site/Glyph";


const yearOf = (date: string) => date.slice(0, 4);

/** The work page: every project in a numbered list grouped by year, with a preview that follows the pointer. */
export default async function WorkIndex() {
  const projects = await getWorkIndexProjects();
  const projectNumber = (project: (typeof projects)[number]) => String(projects.indexOf(project) + 1).padStart(2, "0");
  const years = [...new Set(projects.map((p) => yearOf(p.date)))].sort().reverse();
  const span = years.length > 1 ? `${years[years.length - 1]}–${years[0]}` : years[0] ?? "—";
  const count = String(projects.length).padStart(2, "0");

  return (
    <section className="lwx" id="work" aria-labelledby="lwx-title" data-lwx="" data-ll-section-note="Cases with teeth">
      <header className="lwx-head">
        <h1 className="lwx-title" id="lwx-title">
          {`All projects – [${span}]`}
        </h1>
        <p className="lwx-count">
          <span className="lwx-hidden">{`${projects.length} projects`}</span>
          <span aria-hidden="true">{`[${count}]`}</span>
        </p>
      </header>
      <div className="lwx-labels" aria-hidden="true">
        <span className="lwx-labels__preview">Preview</span>
        <span className="lwx-labels__no">#</span>
        <span className="lwx-labels__title">Project title</span>
        <span className="lwx-labels__field">Field</span>
        <ArrowGlyph className="lwx-labels__go ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
      </div>
      <div className="lwx-body">
        {projects.length === 0 ? (
          <p className="lwx-empty">No published projects are assigned to this index yet.</p>
        ) : (
          <>
            <div className="lwx-preview" aria-hidden="true">
              <p className="lwx-preview__number" data-lwx-number="">
                01
              </p>
              <div className="lwx-preview__media">
                {projects.map((project, index) => {
                  const cover = project.listGallery[0];
                  return (
                    <img
                      key={project.slug}
                      className={`lwx-preview__image${index === 0 ? " is-active" : ""}`}
                      src={cover.src}
                      alt=""
                      width={cover.width}
                      height={cover.height}
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      data-lwx-slide=""
                    />
                  );
                })}
              </div>
            </div>
            <div className="lwx-years">
              {years.map((year) => (
                <section key={year} className="lwx-year" aria-labelledby={`lwx-year-${year}`}>
                  <h2 className="lwx-year__label" id={`lwx-year-${year}`}>
                    {`[${year}]`}
                  </h2>
                  <ol className="lwx-list">
                    {projects
                      .filter((project) => yearOf(project.date) === year)
                      .map((project) => {
                        const no = projectNumber(project);
                        const cover = project.listGallery[0];
                        return (
                          <li key={project.slug} className="lwx-list__item">
                            <a
                              className={`lwx-row${no === "01" ? " is-active" : ""}`}
                              href={project.slug}
                              data-lwx-row=""
                              data-cursor-hide=""
                              data-lwx-no={no}
                            >
                              <span className="lwx-row__thumb" aria-hidden="true">
                                <img
                                  src={cover.src}
                                  alt=""
                                  width={cover.width}
                                  height={cover.height}
                                  loading="lazy"
                                  decoding="async"
                                />
                              </span>
                              <span className="lwx-row__no">{`[${no}]`}</span>
                              <span className="lwx-row__title">{project.title}</span>
                              <span className="lwx-row__field">{`[${project.fields.join(", ")}]`}</span>
                              <ArrowGlyph className="lwx-row__arrow ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
                            </a>
                          </li>
                        );
                      })}
                  </ol>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
