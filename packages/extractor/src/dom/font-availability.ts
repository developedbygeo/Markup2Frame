const BASELINE_FAMILIES = ["monospace", "serif", "sans-serif"];
const SAMPLE_TEXT = "mmmmmmmmmmlli 0123456789 WQ@";
const SAMPLE_SIZE = "72px";

export function createFontAvailabilityCheck(): (family: string) => boolean {
  const drawing = document.createElement("canvas").getContext("2d");
  if (drawing === null) {
    return () => true;
  }

  const widthIn = (fontFamilies: string): number => {
    drawing.font = `${SAMPLE_SIZE} ${fontFamilies}`;
    return drawing.measureText(SAMPLE_TEXT).width;
  };
  const baselineWidths = BASELINE_FAMILIES.map((baseline) => widthIn(baseline));
  const knownAnswers = new Map<string, boolean>();

  return (family) => {
    const known = knownAnswers.get(family);
    if (known !== undefined) {
      return known;
    }

    const quotedFamily = `"${family.replace(/"/g, "")}"`;
    const changesTheText = BASELINE_FAMILIES.some(
      (baseline, index) => widthIn(`${quotedFamily}, ${baseline}`) !== baselineWidths[index],
    );
    knownAnswers.set(family, changesTheText);
    return changesTheText;
  };
}
