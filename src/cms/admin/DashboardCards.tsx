// The editor's dashboard: Payload's own cards (same groups, order, permissions, "+" buttons and lock badges as its
// built-in "collections" widget), each with one line saying what is inside. Registered in payload.config.ts as the
// "site-sections" dashboard widget.
import { Button, Locked } from "@payloadcms/ui";
import { getGlobalData, getNavGroups, getVisibleEntities } from "@payloadcms/ui/shared";
import Link from "next/link";
import { EntityType, getAccessResults, type WidgetServerProps } from "payload";
import { formatAdminURL } from "payload/shared";

/** One line under each card, by collection or global slug. A slug missing here shows its card without a line. */
const NOTES: Record<string, string> = {
  projects: "Case studies: story, pictures, tags and their order.",
  media: "Every picture and video the site uses.",
  home: "Opening, homepage work, expertise, clients, about and selected work.",
  resume: "The deck: résumé, what I do, my vibe, thoughts, let’s talk.",
  contact: "Heading, the form’s choices and the email line.",
  privacy: "The privacy page text.",
  users: "Who can sign in to this editor.",
  settings: "Header and links, footer, page not found, search and sharing.",
  branding: "Header logo, contact portrait and accent colour.",
};

type Label = string | Record<string, string> | ((args: { t: unknown }) => string) | undefined;

export async function DashboardCards({ req }: WidgetServerProps) {
  const { i18n, payload, user } = req;
  const adminRoute = payload.config.routes.admin;
  const text = (label: Label): string => {
    if (typeof label === "string") return label;
    if (typeof label === "function") return label({ t: i18n.t });
    if (label) return label[i18n.language] ?? Object.values(label)[0] ?? "";
    return "";
  };

  const permissions = await getAccessResults({ req });
  const groups = getNavGroups(permissions, getVisibleEntities({ req }), payload.config, i18n);
  const globalData = await getGlobalData(req);

  return (
    <div className="collections">
      <div className="collections__wrap">
        {groups.map(({ entities, label: groupLabel }) => (
          <div className="collections__group" key={groupLabel}>
            <h2 className="collections__label">{groupLabel}</h2>
            <ul className="collections__card-list">
              {entities.map(({ slug, type, label }) => {
                const title = text(label as Label);
                const isCollection = type === EntityType.collection;
                const href = formatAdminURL({ adminRoute, path: isCollection ? `/collections/${slug}` : `/globals/${slug}` });
                const openLabel = isCollection ? `Show all ${title}` : `Edit ${title}`;

                // Another person editing a global shows their badge, as on Payload's own dashboard.
                let actions: React.ReactNode = null;
                const lock = isCollection ? undefined : globalData.find((global) => global.slug === slug);
                const lockExpired = lock ? Date.now() > new Date(lock.data._lastEditedAt).getTime() + (lock.lockDuration ?? 0) * 1000 : true;
                const editor = lock?.data._userEditing;
                const editorId = typeof editor === "object" && editor ? editor.id : editor;
                if (lock?.data._isLocked && !lockExpired && editorId !== user?.id && typeof editor === "object" && editor) {
                  actions = <Locked className="collections__locked" user={editor} />;
                } else if (isCollection && permissions?.collections?.[slug]?.create) {
                  actions = (
                    <Button
                      aria-label={`Create new ${title}`}
                      buttonStyle="icon-label"
                      el="link"
                      icon="plus"
                      iconStyle="with-border"
                      round
                      to={formatAdminURL({ adminRoute, path: `/collections/${slug}/create` })}
                    />
                  );
                }

                return (
                  <li key={slug}>
                    <div className={`card card-${slug} card--has-onclick ll-dash-card`} id={`card-${slug}`}>
                      <div className="ll-dash-card__text">
                        <h3 className="card__title">{title}</h3>
                        {NOTES[slug] ? <p className="ll-dash-card__note">{NOTES[slug]}</p> : null}
                      </div>
                      {actions ? <div className="card__actions">{actions}</div> : null}
                      <Link aria-label={openLabel} className="card__click" href={href} prefetch={false} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
