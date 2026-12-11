import { z } from "zod";

const FORBIDDEN_NAME_CHARACTERS = /[<>:"/\\|?*]/;
const MAX_NAME_LENGTH = 100;

export const newWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the workspace a name.")
    .max(MAX_NAME_LENGTH, `Use at most ${MAX_NAME_LENGTH} characters.`)
    .refine((name) => !FORBIDDEN_NAME_CHARACTERS.test(name), {
      error: 'A name cannot contain < > : " / \\ | ? or *.',
    })
    .refine((name) => !name.startsWith(".") && !name.endsWith("."), {
      error: "A name cannot start or end with a dot.",
    }),
  html: z.string(),
});

export type NewWorkspaceValues = z.infer<typeof newWorkspaceSchema>;

export function pastedHtmlOrStarter(html: string): string | undefined {
  return html.trim() === "" ? undefined : html;
}
