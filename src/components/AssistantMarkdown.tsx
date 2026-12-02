import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);
  return parts.map((part, index) => {
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return <strong key={index} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index} className="rounded bg-slate-200 px-1 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function isTableDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

/** 제한된 Markdown 렌더러: HTML을 해석하지 않고 모델 답변의 일반 서식만 표시합니다. */
export default function AssistantMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];

  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (i + 1 < lines.length && line.includes("|") && isTableDivider(lines[i + 1])) {
      const headers = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]));
      blocks.push(
        <div key={`table-${i}`} className="my-3 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-slate-200/70"><tr>{headers.map((cell, j) => <th key={j} className="border-b border-slate-200 px-3 py-2 font-semibold">{inline(cell)}</th>)}</tr></thead>
            <tbody>{rows.map((row, j) => <tr key={j} className="odd:bg-white even:bg-slate-50">{headers.map((_, k) => <td key={k} className="border-b border-slate-100 px-3 py-2 align-top">{inline(row[k] ?? "")}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const className = level === 1 ? "mt-4 mb-2 text-lg font-bold text-slate-900" : level === 2 ? "mt-3 mb-1.5 text-base font-bold text-slate-900" : "mt-3 mb-1 text-sm font-semibold text-slate-900";
      blocks.push(<div key={i} className={className}>{inline(heading[2])}</div>);
      i++;
      continue;
    }

    if (/^\s*[-*_]{3,}\s*$/.test(line)) {
      blocks.push(<hr key={i} className="my-3 border-slate-300" />);
      i++;
      continue;
    }

    const listMatch = line.match(/^\s*(?:([-*+])|\d+[.)])\s+(.+)$/);
    if (listMatch) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length) {
        const item = lines[i].match(/^\s*(?:([-*+])|\d+[.)])\s+(.+)$/);
        if (!item || /^\s*\d/.test(lines[i]) !== ordered) break;
        items.push(item[2]);
        i++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List key={`list-${i}`} className={`my-2 space-y-1 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>{items.map((item, j) => <li key={j} className="pl-1">{inline(item)}</li>)}</List>);
      continue;
    }

    const paragraph = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,3})\s+/.test(lines[i]) && !/^\s*(?:[-*+]|\d+[.)])\s+/.test(lines[i]) && !(i + 1 < lines.length && lines[i].includes("|") && isTableDivider(lines[i + 1]))) {
      paragraph.push(lines[i++].trim());
    }
    blocks.push(<p key={`p-${i}`} className="my-2 leading-6">{paragraph.map((part, j) => <span key={j}>{j > 0 && <br />}{inline(part)}</span>)}</p>);
  }

  return <div className="break-words">{blocks}</div>;
}
