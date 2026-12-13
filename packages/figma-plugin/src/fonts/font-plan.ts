import type { DesignTree, Node } from "@markup2frame/schema/types";
import type { BuildWarning, FontPlan, FontResolution, RequestedFont } from "../types/index.ts";
import { fontKey, resolveFont } from "./resolve-font.ts";

export function planFonts(tree: DesignTree, availableFonts: readonly FontName[]): FontPlan {
  const resolutionByRequest = new Map<string, FontResolution>();
  const warnings: BuildWarning[] = [];

  for (const requested of requestedFonts(tree)) {
    if (resolutionByRequest.has(fontKey(requested))) {
      continue;
    }
    const resolution = resolveFont(requested, availableFonts);
    resolutionByRequest.set(fontKey(requested), resolution);
    if (resolution.isSubstitute) {
      warnings.push(substitutionWarning(requested, resolution.font));
    }
  }

  const fontsToLoad = new Map<string, FontName>();
  for (const { font } of resolutionByRequest.values()) {
    fontsToLoad.set(fontKey(font), font);
  }

  return {
    fontsToLoad: [...fontsToLoad.values()],
    warnings,
    resolve: (requested) =>
      resolutionByRequest.get(fontKey(requested))?.font ??
      resolveFont(requested, availableFonts).font,
  };
}

function requestedFonts(tree: DesignTree): RequestedFont[] {
  const fonts: RequestedFont[] = [];
  const visit = (node: Node): void => {
    if (node.type === "TEXT") {
      fonts.push(...node.runs.map((run) => run.font));
    } else if (node.type === "FRAME") {
      node.children.forEach(visit);
    }
  };
  tree.roots.forEach(visit);
  return fonts;
}

function substitutionWarning(requested: RequestedFont, used: FontName): BuildWarning {
  return {
    code: "FONT_FALLBACK",
    message: `"${requested.family} ${requested.style}" is not available in Figma, so "${used.family} ${used.style}" was used.`,
    nodeId: null,
  };
}
