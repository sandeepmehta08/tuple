/** An unterminated code fence while streaming. */
export function PendingBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <div className="code my-4">
      {lang ? (
        <div className="border-b border-st bg-sf-tertiary font-sans text-[13px]">
          <span className="code__title block">{lang}</span>
        </div>
      ) : null}
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
