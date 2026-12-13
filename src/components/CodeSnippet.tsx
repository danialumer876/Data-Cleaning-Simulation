import { useState } from "react";

interface Props {
  code: string;
  language?: string;
}

interface Token {
  type: "comment" | "string" | "keyword" | "number" | "func" | "plain";
  text: string;
}

const PY_KEYWORDS = new Set(["import", "from", "for", "in", "if", "else", "def", "class", "return", "print", "True", "False", "None", "as", "not", "and", "or", "with", "lambda", "try", "except", "raise", "abs"]);
const SQL_KEYWORDS = new Set(["SELECT", "FROM", "WHERE", "UPDATE", "SET", "DELETE", "INSERT", "INTO", "VALUES", "JOIN", "ON", "AND", "OR", "NOT", "NULL", "IS", "AS", "ORDER", "BY", "GROUP", "HAVING", "LIMIT", "OFFSET", "DISTINCT", "UNION", "ALL", "IN", "EXISTS", "BETWEEN", "LIKE", "CASE", "WHEN", "THEN", "ELSE", "END", "WITH", "CREATE", "ALTER", "DROP", "TABLE", "INDEX", "VIEW", "WITHIN", "DESC", "ASC", "COALESCE", "NULLIF", "CAST", "TRY_CAST", "COUNT", "SUM", "AVG", "MIN", "MAX", "PERCENTILE_CONT", "LEAST", "GREATEST"]);

function tokenizeLine(line: string, lang: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let buf = "";
  const isSql = lang === "sql";
  const keywords = isSql ? SQL_KEYWORDS : PY_KEYWORDS;
  const flush = () => { if (buf) { tokens.push({ type: "plain", text: buf }); buf = ""; } };

  while (i < line.length) {
    if (isSql && line[i] === '-' && line[i + 1] === '-') {
      flush();
      tokens.push({ type: "comment", text: line.slice(i) });
      return tokens;
    }
    if (!isSql && line[i] === "#") {
      flush();
      tokens.push({ type: "comment", text: line.slice(i) });
      return tokens;
    }
    if (line[i] === '"' || line[i] === "'") {
      flush();
      const q = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== q) { if (line[j] === "\\") j++; j++; }
      j = Math.min(j + 1, line.length);
      tokens.push({ type: "string", text: line.slice(i, j) });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(line[i])) {
      flush();
      let j = i;
      while (j < line.length && /[\w]/.test(line[j])) j++;
      const word = line.slice(i, j);
      let k = j;
      while (k < line.length && line[k] === " ") k++;
      if (keywords.has(isSql ? word.toUpperCase() : word)) {
        tokens.push({ type: "keyword", text: word });
      } else if (line[k] === "(") {
        tokens.push({ type: "func", text: word });
      } else {
        tokens.push({ type: "plain", text: word });
      }
      i = j;
      continue;
    }
    if (/\d/.test(line[i])) {
      flush();
      let j = i;
      while (j < line.length && /[\d.]/.test(line[j])) j++;
      tokens.push({ type: "number", text: line.slice(i, j) });
      i = j;
      continue;
    }
    buf += line[i];
    i++;
  }
  flush();
  return tokens;
}

const CLASS_MAP: Record<Token["type"], string> = {
  comment: "cs-comment",
  string: "cs-string",
  keyword: "cs-keyword",
  number: "cs-number",
  func: "cs-func",
  plain: "",
};

function highlightCode(code: string, lang: string): JSX.Element[] {
  const lines = code.split("\n");
  return lines.map((line, i) => {
    const tokens = tokenizeLine(line, lang);
    return (
      <div key={i} className="cs-line">
        <span className="cs-line-num">{i + 1}</span>
        <span>
          {tokens.map((t, j) => {
            const cls = CLASS_MAP[t.type];
            return cls ? <span key={j} className={cls}>{t.text}</span> : <span key={j}>{t.text}</span>;
          })}
        </span>
      </div>
    );
  });
}

export default function CodeSnippet({ code, language }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="code-snippet">
      <div className="cs-header">
        <div className="cs-dots">
          <span className="cs-dot cs-dot-r" />
          <span className="cs-dot cs-dot-y" />
          <span className="cs-dot cs-dot-g" />
        </div>
        <span className="cs-lang">{language || "python"}</span>
        <button className="cs-copy" onClick={handleCopy}>
          {copied ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>
              Copied
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
              Copy
            </>
          )}
        </button>
      </div>
      <div className="cs-body">
        {highlightCode(code, language || "python")}
      </div>
    </div>
  );
}
