import type { VectorPiece } from "./special-project-engine";

export type SvgPreviewBox = {
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type AnalyzedSvgResult = {
  pieces: VectorPiece[];
  previewBoxes: SvgPreviewBox[];
  totalWidthMm: number;
  totalHeightMm: number;
  averagePieceWidthMm: number;
  averagePieceHeightMm: number;
  totalPerimeterMm: number;
  usedPhysicalUnits: boolean;
  isSingleJoinedBlock: boolean;
};

type Box = { left: number; right: number; top: number; bottom: number };

const UNIT_TO_MM: Record<string, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  pt: 25.4 / 72,
  pc: 25.4 / 6,
};

export function parseSvgLengthToMm(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = value.trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/i);
  if (!match) return null;
  const num = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!Number.isFinite(num) || num <= 0) return null;
  const factor = UNIT_TO_MM[unit];
  return factor ? num * factor : null;
}

const PARAM_COUNTS: Record<string, number> = {
  M: 2, L: 2, T: 2,
  H: 1, V: 1,
  S: 4, Q: 4,
  C: 6,
  A: 7,
  Z: 0,
};

/**
 * Splits a compound SVG path `d` attribute into standalone subpaths, converting
 * each subpath's initial `m` (relative moveto) into an absolute `M` so every
 * subpath can be measured independently with `getBoundingClientRect()` and `getTotalLength()`.
 */
export function splitSvgPathSubpaths(d: string): string[] {
  const tokenRegex = /([a-zA-Z])|([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/g;
  const tokens: Array<{ type: "cmd"; value: string } | { type: "num"; value: number; raw: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(d)) !== null) {
    if (match[1]) tokens.push({ type: "cmd", value: match[1] });
    else if (match[2]) tokens.push({ type: "num", value: Number(match[2]), raw: match[2] });
  }

  const subpaths: string[] = [];
  let currentParts: string[] = [];
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let idx = 0;

  // Read `count` numbers for a command, splitting compact arc flags (e.g. `01` -> `0`, `1`).
  const readArcParams = (): number[] | null => {
    const out: number[] = [];
    while (out.length < 7 && idx < tokens.length && tokens[idx].type === "num") {
      const tok = tokens[idx] as { type: "num"; value: number; raw: string };
      // In SVG arc command, params 3 and 4 (0-indexed) are single-bit flags (`0` or `1`)
      if ((out.length === 3 || out.length === 4) && /^[01]{2,}$/.test(tok.raw)) {
        const digits = tok.raw.split("");
        idx += 1;
        let dIdx = 0;
        while (dIdx < digits.length && (out.length === 3 || out.length === 4)) {
          out.push(Number(digits[dIdx]));
          dIdx += 1;
        }
        if (dIdx < digits.length) {
          const rest = digits.slice(dIdx).join("");
          tokens.splice(idx, 0, { type: "num", value: Number(rest), raw: rest });
        }
      } else {
        out.push(tok.value);
        idx += 1;
      }
    }
    return out.length === 7 ? out : null;
  };

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (tok.type !== "cmd") {
      idx += 1;
      continue;
    }
    const cmd = tok.value;
    idx += 1;
    const upper = cmd.toUpperCase();

    if (upper === "Z") {
      currentParts.push(cmd);
      curX = startX;
      curY = startY;
      continue;
    }

    const paramCount = PARAM_COUNTS[upper];
    if (!paramCount) continue;

    let firstIteration = true;
    while (idx < tokens.length && tokens[idx].type === "num") {
      const activeCmd = firstIteration ? cmd : cmd === "M" ? "L" : cmd === "m" ? "l" : cmd;
      const activeUpper = activeCmd.toUpperCase();
      const isRel = activeCmd !== activeUpper;

      let nums: number[] | null = null;
      if (activeUpper === "A") {
        nums = readArcParams();
      } else {
        const batch: number[] = [];
        for (let k = 0; k < paramCount && idx < tokens.length && tokens[idx].type === "num"; k += 1) {
          batch.push((tokens[idx] as { type: "num"; value: number }).value);
          idx += 1;
        }
        if (batch.length === paramCount) nums = batch;
      }
      if (!nums) break;

      if (activeUpper === "M") {
        if (currentParts.length > 0) {
          subpaths.push(currentParts.join(" "));
          currentParts = [];
        }
        if (isRel) {
          curX += nums[0];
          curY += nums[1];
        } else {
          curX = nums[0];
          curY = nums[1];
        }
        startX = curX;
        startY = curY;
        currentParts.push(`M ${curX} ${curY}`);
      } else {
        if (currentParts.length === 0) {
          currentParts.push(`M ${curX} ${curY}`);
        }
        if (activeUpper === "L" || activeUpper === "T") {
          curX = isRel ? curX + nums[0] : nums[0];
          curY = isRel ? curY + nums[1] : nums[1];
        } else if (activeUpper === "H") {
          curX = isRel ? curX + nums[0] : nums[0];
        } else if (activeUpper === "V") {
          curY = isRel ? curY + nums[0] : nums[0];
        } else if (activeUpper === "C") {
          curX = isRel ? curX + nums[4] : nums[4];
          curY = isRel ? curY + nums[5] : nums[5];
        } else if (activeUpper === "S" || activeUpper === "Q") {
          curX = isRel ? curX + nums[2] : nums[2];
          curY = isRel ? curY + nums[3] : nums[3];
        } else if (activeUpper === "A") {
          curX = isRel ? curX + nums[5] : nums[5];
          curY = isRel ? curY + nums[6] : nums[6];
        }
        currentParts.push(`${activeCmd} ${nums.join(" ")}`);
      }
      firstIteration = false;
    }
  }

  if (currentParts.length > 0) {
    subpaths.push(currentParts.join(" "));
  }
  return subpaths.length ? subpaths : [d];
}

/**
 * Groups 2D bounding boxes (in mm) into individual letters/elements:
 * 1. Merges any two boxes overlapping in 2D (counters/holes inside O, A, B, P, R, etc. and touching strokes).
 * 2. Merges small diacritics / dots (i, j, á, ç, ã, ô) positioned closely above/below a base letter.
 */
export function groupBoxesIntoElements(rawBoxes: Box[], overlapTolMm = 0.5): Box[] {
  const boxes = rawBoxes
    .filter((b) => b.right - b.left >= 0.4 || b.bottom - b.top >= 0.4)
    .map((b) => ({ ...b }));
  if (boxes.length <= 1) return boxes;

  const overlaps2D = (a: Box, b: Box) =>
    a.left <= b.right + overlapTolMm &&
    a.right >= b.left - overlapTolMm &&
    a.top <= b.bottom + overlapTolMm &&
    a.bottom >= b.top - overlapTolMm;

  const mergeBox = (a: Box, b: Box): Box => ({
    left: Math.min(a.left, b.left),
    right: Math.max(a.right, b.right),
    top: Math.min(a.top, b.top),
    bottom: Math.max(a.bottom, b.bottom),
  });

  // Pass 1: transitive closure of 2D overlapping boxes
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        if (overlaps2D(boxes[i], boxes[j])) {
          boxes[i] = mergeBox(boxes[i], boxes[j]);
          boxes.splice(j, 1);
          merged = true;
          break;
        }
      }
      if (merged) break;
    }
  }

  // Pass 2: attach small diacritics/dots (`i`, `j`, `ç`, accents) to their base letter
  let attached = true;
  while (attached) {
    attached = false;
    for (let i = 0; i < boxes.length; i += 1) {
      const small = boxes[i];
      const sw = small.right - small.left;
      const sh = small.bottom - small.top;
      const smallArea = sw * sh;
      const smallCenterX = (small.left + small.right) / 2;

      let bestIdx = -1;
      let bestGap = Number.POSITIVE_INFINITY;

      for (let j = 0; j < boxes.length; j += 1) {
        if (i === j) continue;
        const base = boxes[j];
        const bw = base.right - base.left;
        const bh = base.bottom - base.top;
        const baseArea = bw * bh;

        if (baseArea <= smallArea * 2.2) continue;
        if (sh > bh * 0.48 || sw > bw * 1.25) continue;

        const marginX = Math.max(2, bw * 0.2);
        const insideX = smallCenterX >= base.left - marginX && smallCenterX <= base.right + marginX;
        if (!insideX) continue;

        const gapAbove = base.top - small.bottom;
        const gapBelow = small.top - base.bottom;
        const vGap = gapAbove >= -overlapTolMm ? gapAbove : gapBelow >= -overlapTolMm ? gapBelow : Number.POSITIVE_INFINITY;
        const maxGap = Math.max(3, bh * 0.45);
        if (vGap <= maxGap && vGap < bestGap) {
          bestGap = vGap;
          bestIdx = j;
        }
      }

      if (bestIdx >= 0) {
        boxes[bestIdx] = mergeBox(boxes[bestIdx], small);
        boxes.splice(i, 1);
        attached = true;
        break;
      }
    }
  }

  // Sort reading order: top-to-bottom by line, then left-to-right
  const avgH = boxes.reduce((sum, b) => sum + (b.bottom - b.top), 0) / Math.max(boxes.length, 1);
  const lineThreshold = Math.max(10, avgH * 0.6);
  boxes.sort((a, b) => {
    const midA = (a.top + a.bottom) / 2;
    const midB = (b.top + b.bottom) / 2;
    if (Math.abs(midA - midB) > lineThreshold) return midA - midB;
    return a.left - b.left;
  });

  return boxes;
}

/**
 * Parses and measures an SVG file in the browser DOM:
 * - Splits CorelDRAW/Illustrator compound `<path>` elements into individual subpaths.
 * - Ignores `<defs>`, `<clipPath>`, `<mask>`, `<symbol>`, `<pattern>`, `<marker>`.
 * - Uses the SVG's own physical units (`mm`, `cm`, `m`, `in`, `pt`, `pc`) when present,
 *   or scales the artwork's actual content bounds proportionally to `fallbackWidthMm` / `fallbackHeightMm`.
 * - Computes exact perimeter in mm (respecting ancestor transforms via `getCTM()`).
 */
export function analyzeSvgVectorInBrowser(
  svgText: string,
  fallbackWidthMm: number,
  fallbackHeightMm: number,
): AnalyzedSvgResult {
  const documentSvg = new DOMParser().parseFromString(svgText, "image/svg+xml");
  if (documentSvg.querySelector("parsererror")) {
    throw new Error("O arquivo SVG não pôde ser interpretado.");
  }

  documentSvg.querySelectorAll("script,style,foreignObject,iframe,object,embed,link,image").forEach((node) => node.remove());
  documentSvg.querySelectorAll("*").forEach((node) =>
    [...node.attributes].forEach((attribute) => {
      if (
        /^on/i.test(attribute.name) ||
        (/^(href|xlink:href)$/i.test(attribute.name) && /^(https?:|data:|javascript:)/i.test(attribute.value)) ||
        /url\(\s*(https?:|data:|javascript:)/i.test(attribute.value)
      ) {
        node.removeAttribute(attribute.name);
      }
    }),
  );

  const svg = documentSvg.documentElement as unknown as SVGSVGElement;
  const physicalWidthMm = parseSvgLengthToMm(svg.getAttribute("width"));
  const physicalHeightMm = parseSvgLengthToMm(svg.getAttribute("height"));
  const viewBoxAttr = svg.getAttribute("viewBox");
  let vbWidth = 0;
  let vbHeight = 0;
  if (viewBoxAttr) {
    const parts = viewBoxAttr.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      vbWidth = parts[2];
      vbHeight = parts[3];
    }
  }

  const hasPhysicalUnits = Boolean(physicalWidthMm && physicalHeightMm);
  if (!hasPhysicalUnits && fallbackWidthMm <= 0 && fallbackHeightMm <= 0) {
    throw new Error("Este SVG não possui medidas em mm/cm. Informe primeiro a largura ou altura final do projeto para escalar o vetor.");
  }

  const aspectRatio = vbWidth && vbHeight
    ? vbHeight / vbWidth
    : physicalWidthMm && physicalHeightMm
      ? physicalHeightMm / physicalWidthMm
      : 1;
  const renderWidthPx = 1000;
  const renderHeightPx = Math.max(10, Math.min(2000, renderWidthPx * aspectRatio));
  svg.setAttribute("width", String(renderWidthPx));
  svg.setAttribute("height", String(renderHeightPx));
  if (!viewBoxAttr && physicalWidthMm && physicalHeightMm) {
    const pxPerMm = 96 / 25.4;
    svg.setAttribute("viewBox", `0 0 ${physicalWidthMm * pxPerMm} ${physicalHeightMm * pxPerMm}`);
  }

  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-12000px;top:0;opacity:0;pointer-events:none;z-index:-1";
  holder.appendChild(document.importNode(svg, true));
  document.body.appendChild(holder);

  try {
    const renderedSvg = holder.querySelector("svg");
    if (!renderedSvg) throw new Error("Elemento SVG raiz não encontrado.");
    const rootRect = renderedSvg.getBoundingClientRect();
    if (!rootRect.width || !rootRect.height) throw new Error("Não foi possível medir a área do SVG.");

    const candidateNodes = [...renderedSvg.querySelectorAll<SVGGraphicsElement>("path,rect,circle,ellipse,polygon,polyline,text")]
      .filter((node) => {
        if (node.closest("defs,clipPath,mask,symbol,pattern,marker")) return false;
        if (node.tagName.toLowerCase() === "rect") {
          const style = window.getComputedStyle(node);
          const fill = (node.getAttribute("fill") ?? style.fill ?? "").trim().toLowerCase();
          const stroke = (node.getAttribute("stroke") ?? style.stroke ?? "").trim().toLowerCase();
          if ((fill === "none" || fill === "transparent") && (!stroke || stroke === "none" || stroke === "transparent")) {
            return false;
          }
        }
        return true;
      });

    const rawPxBoxes: Box[] = [];
    let totalPerimeterPx = 0;

    const measureNode = (node: SVGGraphicsElement) => {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0.05 && rect.height <= 0.05) return;
      rawPxBoxes.push({
        left: rect.left - rootRect.left,
        right: rect.right - rootRect.left,
        top: rect.top - rootRect.top,
        bottom: rect.bottom - rootRect.top,
      });
      if ("getTotalLength" in node && typeof (node as unknown as SVGGeometryElement).getTotalLength === "function") {
        try {
          const len = (node as unknown as SVGGeometryElement).getTotalLength();
          if (Number.isFinite(len) && len > 0) {
            const ctm = node.getCTM();
            const scaleFromCtm = ctm
              ? (Math.hypot(ctm.a, ctm.b) + Math.hypot(ctm.c, ctm.d)) / 2
              : 1;
            totalPerimeterPx += len * scaleFromCtm;
          }
        } catch {
          // ignore non-renderable geometry
        }
      }
    };

    for (const node of candidateNodes) {
      if (node.tagName.toLowerCase() === "path") {
        const d = node.getAttribute("d") || "";
        const subpaths = splitSvgPathSubpaths(d);
        if (subpaths.length <= 1) {
          measureNode(node);
        } else {
          const parent = node.parentNode;
          for (const sub of subpaths) {
            const clone = node.cloneNode(false) as SVGPathElement;
            clone.setAttribute("d", sub);
            parent?.insertBefore(clone, node);
            measureNode(clone);
            clone.remove();
          }
        }
      } else {
        measureNode(node);
      }
    }

    if (!rawPxBoxes.length) {
      throw new Error("Nenhuma forma mensurável foi encontrada. Converta os textos em curvas antes de exportar o SVG.");
    }

    // Content bounds in rendered pixels (excludes empty page margins!)
    const contentLeft = Math.min(...rawPxBoxes.map((b) => b.left));
    const contentRight = Math.max(...rawPxBoxes.map((b) => b.right));
    const contentTop = Math.min(...rawPxBoxes.map((b) => b.top));
    const contentBottom = Math.max(...rawPxBoxes.map((b) => b.bottom));
    const contentWidthPx = Math.max(contentRight - contentLeft, 0.001);
    const contentHeightPx = Math.max(contentBottom - contentTop, 0.001);

    let mmPerPxX: number;
    let mmPerPxY: number;

    if (hasPhysicalUnits && physicalWidthMm && physicalHeightMm) {
      mmPerPxX = physicalWidthMm / rootRect.width;
      mmPerPxY = physicalHeightMm / rootRect.height;
    } else if (fallbackWidthMm > 0 && fallbackHeightMm > 0) {
      // Scale uniformly to preserve true artwork aspect ratio inside user's dimensions
      const ratioW = fallbackWidthMm / contentWidthPx;
      const ratioH = fallbackHeightMm / contentHeightPx;
      // If user's aspect matches closely (within 15%), map exact; otherwise scale uniformly by width
      const aspectDiff = Math.abs(ratioW - ratioH) / Math.max(ratioW, ratioH);
      if (aspectDiff <= 0.15) {
        mmPerPxX = ratioW;
        mmPerPxY = ratioH;
      } else {
        mmPerPxX = ratioW;
        mmPerPxY = ratioW;
      }
    } else if (fallbackWidthMm > 0) {
      mmPerPxX = fallbackWidthMm / contentWidthPx;
      mmPerPxY = mmPerPxX;
    } else {
      mmPerPxY = fallbackHeightMm / contentHeightPx;
      mmPerPxX = mmPerPxY;
    }

    const mmBoxes: Box[] = rawPxBoxes.map((b) => ({
      left: (b.left - contentLeft) * mmPerPxX,
      right: (b.right - contentLeft) * mmPerPxX,
      top: (b.top - contentTop) * mmPerPxY,
      bottom: (b.bottom - contentTop) * mmPerPxY,
    }));

    const grouped = groupBoxesIntoElements(mmBoxes);
    const pieces: VectorPiece[] = grouped.map((box, index) => ({
      label: `Elemento ${index + 1}`,
      widthMm: Number((box.right - box.left).toFixed(1)),
      heightMm: Number((box.bottom - box.top).toFixed(1)),
      quantity: 1,
    }));
    const previewBoxes: SvgPreviewBox[] = grouped.map((box, index) => ({
      label: String(index + 1),
      left: Number(box.left.toFixed(1)),
      top: Number(box.top.toFixed(1)),
      width: Number((box.right - box.left).toFixed(1)),
      height: Number((box.bottom - box.top).toFixed(1)),
    }));

    const totalWidthMm = Number((contentWidthPx * mmPerPxX).toFixed(1));
    const totalHeightMm = Number((contentHeightPx * mmPerPxY).toFixed(1));
    const averagePieceWidthMm = Number(
      (pieces.reduce((sum, item) => sum + item.widthMm, 0) / Math.max(pieces.length, 1)).toFixed(1),
    );
    const averagePieceHeightMm = Number(
      (pieces.reduce((sum, item) => sum + item.heightMm, 0) / Math.max(pieces.length, 1)).toFixed(1),
    );
    const meanMmPerPx = (mmPerPxX + mmPerPxY) / 2;
    const totalPerimeterMm = Number((totalPerimeterPx * meanMmPerPx).toFixed(1));
    const isSingleJoinedBlock = pieces.length === 1 && totalWidthMm > totalHeightMm * 2.2;

    return {
      pieces,
      previewBoxes,
      totalWidthMm,
      totalHeightMm,
      averagePieceWidthMm,
      averagePieceHeightMm,
      totalPerimeterMm,
      usedPhysicalUnits: hasPhysicalUnits,
      isSingleJoinedBlock,
    };
  } finally {
    holder.remove();
  }
}
