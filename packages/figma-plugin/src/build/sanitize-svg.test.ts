import { describe, expect, it } from "vitest";
import { sanitizeSvg } from "./sanitize-svg.ts";

describe("sanitizeSvg", () => {
  it("leaves a plain drawing untouched", () => {
    const drawing =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 8h10" stroke="rgb(37, 99, 235)"/></svg>';

    expect(sanitizeSvg(drawing)).toBe(drawing);
  });

  it("removes scripts and their content", () => {
    const sanitized = sanitizeSvg(
      '<svg><script type="text/javascript">alert(1)</script><rect/></svg>',
    );

    expect(sanitized).toBe("<svg><rect/></svg>");
  });

  it("removes a script that spans lines or closes itself", () => {
    expect(sanitizeSvg("<svg><SCRIPT>\nalert(1)\n</SCRIPT ><script href='x.js'/></svg>")).toBe(
      "<svg></svg>",
    );
  });

  it("removes embedded HTML", () => {
    const sanitized = sanitizeSvg(
      "<svg><foreignObject><div onclick='x()'>hi</div></foreignObject></svg>",
    );

    expect(sanitized).toBe("<svg></svg>");
  });

  it("removes event handlers, however they are quoted", () => {
    const sanitized = sanitizeSvg(
      `<svg onload="steal()"><rect onclick='steal()' onmouseover=steal() width="4"/></svg>`,
    );

    expect(sanitized).toBe('<svg><rect width="4"/></svg>');
  });

  it("removes links that point outside the drawing", () => {
    const sanitized = sanitizeSvg(
      '<svg><image href="https://evil.test/track.png"/><use xlink:href="file:///C:/secret.svg#a"/><a href="javascript:alert(1)">x</a></svg>',
    );

    expect(sanitized).toBe("<svg><image/><use/><a>x</a></svg>");
  });

  it("keeps references to the drawing's own parts and inline images", () => {
    const drawing =
      '<svg><use href="#shape"/><use xlink:href="#shape"/><image href="data:image/png;base64,AAAA"/></svg>';

    expect(sanitizeSvg(drawing)).toBe(drawing);
  });

  it("removes a script URL hidden in a style", () => {
    const sanitized = sanitizeSvg(`<svg><rect style="fill:url('javascript:alert(1)')"/></svg>`);

    expect(sanitized).not.toContain("javascript:");
  });
});
