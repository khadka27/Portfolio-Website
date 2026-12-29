import type { ReactNode } from "react";
import type { IDELanguage } from "./ide-data";

type TokenTone = "plain" | "kw" | "str" | "key" | "cmt" | "punct" | "num";

interface Token {
  text: string;
  tone: TokenTone;
}

const TONE_CLASS: Record<TokenTone, string> = {
  plain: "text-[#24272D] dark:text-[#E8E5DF]",
  kw: "text-[#A83B0C] dark:text-[#FF955C] font-medium",
  str: "text-[#1E6A3A] dark:text-[#98D39E]",
  key: "text-[#1A5893] dark:text-[#86BDF2]",
  cmt: "text-[#6D717A] dark:text-[#7E8696] italic",
  punct: "text-[#696D75] dark:text-[#9097A5]",
  num: "text-[#8A4E0B] dark:text-[#E9BE7A]",
};

function tokenizeMarkdown(line: string): Token[] {
  if (/^#{1,3}\s/.test(line)) {
    return [{ text: line, tone: "kw" }];
  }
  if (/^-\s+/.test(line)) {
    return [
      { text: "- ", tone: "kw" },
      { text: line.slice(2), tone: "plain" },
    ];
  }
  return [{ text: line, tone: "plain" }];
}

function tokenizeJson(line: string): Token[] {
  const tokens: Token[] = [];
  const regex = /("(?:\\.|[^"\\])*")(\s*:)?|(\b(?:true|false|null)\b)|(-?\d+(?:\.\d+)?)|([{}[\],:])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), tone: "plain" });
    }
    if (match[1]) {
      if (match[2]) {
        tokens.push({ text: match[1], tone: "key" });
        tokens.push({ text: match[2], tone: "punct" });
      } else {
        tokens.push({ text: match[1], tone: "str" });
      }
    } else if (match[3]) {
      tokens.push({ text: match[3], tone: "kw" });
    } else if (match[4]) {
      tokens.push({ text: match[4], tone: "num" });
    } else if (match[5]) {
      tokens.push({ text: match[5], tone: "punct" });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), tone: "plain" });
  }
  return tokens;
}

function tokenizeTypeScript(line: string): Token[] {
  const commentIdx = line.indexOf("//");
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

  const tokens: Token[] = [];
  const regex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(interface|export|const|let|return|function|type|import|from|string|number|boolean)\b|(\b[A-Z][A-Za-z0-9_]*\b)|([A-Za-z_][A-Za-z0-9_]*(?=\s*:))|([{}[\](),;:.=])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(codePart)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: codePart.slice(lastIndex, match.index), tone: "plain" });
    }
    if (match[1]) {
      tokens.push({ text: match[1], tone: "str" });
    } else if (match[2]) {
      tokens.push({ text: match[2], tone: "kw" });
    } else if (match[3]) {
      tokens.push({ text: match[3], tone: "key" });
    } else if (match[4]) {
      tokens.push({ text: match[4], tone: "key" });
    } else if (match[5]) {
      tokens.push({ text: match[5], tone: "punct" });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < codePart.length) {
    tokens.push({ text: codePart.slice(lastIndex), tone: "plain" });
  }
  if (commentPart) {
    tokens.push({ text: commentPart, tone: "cmt" });
  }
  return tokens;
}

function tokenizeBash(line: string): Token[] {
  if (/^\s*#/.test(line)) {
    return [{ text: line, tone: "cmt" }];
  }
  const tokens: Token[] = [];
  const regex = /("(?:\\.|[^"\\])*")|\b(set|echo|npx|pnpm|tsc|build)\b|(--?[a-zA-Z0-9-]+)|([|&;])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), tone: "plain" });
    }
    if (match[1]) {
      tokens.push({ text: match[1], tone: "str" });
    } else if (match[2]) {
      tokens.push({ text: match[2], tone: "kw" });
    } else if (match[3]) {
      tokens.push({ text: match[3], tone: "key" });
    } else if (match[4]) {
      tokens.push({ text: match[4], tone: "punct" });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), tone: "plain" });
  }
  return tokens;
}

export function renderCodeLine(line: string, language: IDELanguage): ReactNode {
  if (!line) return "\u00A0";

  const tokens =
    language === "json"
      ? tokenizeJson(line)
      : language === "typescript"
      ? tokenizeTypeScript(line)
      : language === "bash"
      ? tokenizeBash(line)
      : tokenizeMarkdown(line);

  return tokens.map((tok, index) => (
    <span key={index} className={TONE_CLASS[tok.tone]}>
      {tok.text}
    </span>
  ));
}
