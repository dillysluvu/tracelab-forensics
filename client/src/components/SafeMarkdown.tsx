import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={i} className="md-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a key={i} href={linkMatch[2]} target="_blank" rel="noopener noreferrer">
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="md-code-block">
      <div className="code-chrome-bar">
        <span className="chrome-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <button type="button" className="code-copy-btn" onClick={handleCopy} aria-label="Sao chép lệnh">
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Đã chép' : 'Chép'}</span>
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function SafeMarkdown({ content }: { content: string }) {
  if (!content) return null;
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="md-wrap">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, '');
          return <CodeBlock key={idx} code={inner.trimEnd()} />;
        }

        const blocks = seg.split(/\n{2,}/).filter((b) => b.trim());
        return blocks.map((block, bIdx) => {
          const trimmed = block.trim();
          const lines = trimmed.split('\n');

          if (trimmed.startsWith('### ')) {
            return <h3 key={`${idx}-${bIdx}`}>{renderInline(trimmed.slice(4))}</h3>;
          }
          if (trimmed.startsWith('## ')) {
            return <h3 key={`${idx}-${bIdx}`}>{renderInline(trimmed.slice(3))}</h3>;
          }
          if (trimmed.startsWith('# ')) {
            return <h3 key={`${idx}-${bIdx}`}>{renderInline(trimmed.slice(2))}</h3>;
          }

          if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
            return (
              <ul key={`${idx}-${bIdx}`}>
                {lines.map((l, li) => (
                  <li key={li}>{renderInline(l.trim().replace(/^[-*]\s+/, ''))}</li>
                ))}
              </ul>
            );
          }

          if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
            return (
              <ol key={`${idx}-${bIdx}`}>
                {lines.map((l, li) => (
                  <li key={li}>{renderInline(l.trim().replace(/^\d+\.\s+/, ''))}</li>
                ))}
              </ol>
            );
          }

          return <p key={`${idx}-${bIdx}`}>{renderInline(trimmed)}</p>;
        });
      })}
    </div>
  );
}
