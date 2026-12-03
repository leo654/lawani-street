import type { Endpoint } from "payload";
import { publishContent, publishStatus } from "./git";

/** The project folder: `npm run dev` runs from it. */
const ROOT = process.cwd();

/** GET: what would be published. POST: publish it. Signed-in editors only. */
export const publishEndpoints: Endpoint[] = [
  {
    path: "/publish-site",
    method: "get",
    handler: async (req) => {
      if (!req.user) return Response.json({ message: "Sign in to publish." }, { status: 401 });
      return Response.json(await publishStatus(ROOT));
    },
  },
  {
    path: "/publish-site",
    method: "post",
    handler: async (req) => {
      if (!req.user) return Response.json({ ok: false, message: "Sign in to publish." }, { status: 401 });
      const result = await publishContent(ROOT);
      return Response.json(result, { status: result.ok ? 200 : 500 });
    },
  },
];
