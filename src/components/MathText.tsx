import katex from "katex";

/**
 * Renders question, option and explanation text with math typeset by KaTeX.
 *
 * Math is written in LaTeX between delimiters:
 *   inline:  $...$   or  \( ... \)
 *   display: $$...$$ or  \[ ... \]
 * A literal dollar sign is written \$. An inline $...$ only counts as math when
 * the opening $ is not followed by a space and the closing $ is not preceded by
 * a space nor followed by a digit (so "$5 and $10" stays plain text).
 *
 * Text without any delimiter is returned unchanged, so plain questions render
 * exactly as before. Works in server and client components (no hooks).
 */

type Segment =
  | { kind: "text"; value: string }
  | { kind: "math"; value: string; display: boolean };

const HAS_MATH = /\$|\\\(|\\\[/;

export function splitMath(input: string): Segment[] {
  const out: Segment[] = [];
  let text = "";
  const pushText = () => {
    if (text) out.push({ kind: "text", value: text });
    text = "";
  };
  const pushMath = (value: string, display: boolean) => {
    pushText();
    out.push({ kind: "math", value, display });
  };

  let i = 0;
  const n = input.length;
  while (i < n) {
    const ch = input[i];
    const next = input[i + 1];

    if (ch === "\\" && next === "$") {
      text += "$";
      i += 2;
      continue;
    }

    if (ch === "\\" && (next === "(" || next === "[")) {
      const close = next === "(" ? "\\)" : "\\]";
      const end = input.indexOf(close, i + 2);
      if (end > i + 2) {
        pushMath(input.slice(i + 2, end), next === "[");
        i = end + 2;
        continue;
      }
    }

    if (ch === "$" && next === "$") {
      const end = input.indexOf("$$", i + 2);
      if (end > i + 2) {
        pushMath(input.slice(i + 2, end), true);
        i = end + 2;
        continue;
      }
      text += "$$";
      i += 2;
      continue;
    }

    if (ch === "$" && next !== undefined && !/\s/.test(next)) {
      let j = i + 1;
      let end = -1;
      while (j < n) {
        if (input[j] === "\\") {
          j += 2;
          continue;
        }
        if (input[j] === "$") {
          const before = input[j - 1];
          const after = input[j + 1];
          if (!/\s/.test(before) && !(after !== undefined && /\d/.test(after))) {
            end = j;
          }
          break;
        }
        j += 1;
      }
      if (end > i + 1) {
        pushMath(input.slice(i + 1, end), false);
        i = end + 1;
        continue;
      }
    }

    text += ch;
    i += 1;
  }
  pushText();
  return out;
}

function renderMath(value: string, display: boolean): string {
  // Inline math is set in display style so fractions, limits and integrals stay
  // readable at MCQ size instead of shrinking to script size.
  return katex.renderToString(display ? value : `\\displaystyle ${value}`, {
    displayMode: display,
    throwOnError: false,
    strict: "ignore",
    output: "html",
  });
}

export function MathText({
  text,
  className,
}: {
  text: string | null | undefined;
  className?: string;
}) {
  if (!text) return null;
  if (!HAS_MATH.test(text)) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }
  const parts = splitMath(text);
  const nodes = parts.map((p, idx) =>
    p.kind === "text" ? (
      <span key={idx}>{p.value}</span>
    ) : (
      <span
        key={idx}
        className={p.display ? "math-display" : "math-inline"}
        dangerouslySetInnerHTML={{ __html: renderMath(p.value, p.display) }}
      />
    ),
  );
  return className ? <span className={className}>{nodes}</span> : <>{nodes}</>;
}
