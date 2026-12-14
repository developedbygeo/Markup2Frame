const PRESENTATION_PROPERTIES = [
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stop-color",
  "stop-opacity",
  "opacity",
];
const PIXEL_UNIT_AFTER_NUMBER = /(\d)px/g;

export function serializeSvgWithComputedStyles(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const originals = [svg, ...svg.querySelectorAll("*")];
  const copies = [copy, ...copy.querySelectorAll("*")];

  originals.forEach((original, index) => {
    const style = getComputedStyle(original);
    for (const property of PRESENTATION_PROPERTIES) {
      const value = style.getPropertyValue(property);
      if (value !== "") {
        copies[index]?.setAttribute(property, withoutPixelUnits(value));
      }
    }
  });

  return new XMLSerializer().serializeToString(copy);
}

export function withoutPixelUnits(cssValue: string): string {
  return cssValue.replace(PIXEL_UNIT_AFTER_NUMBER, "$1");
}
