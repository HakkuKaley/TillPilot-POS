import { money } from "./model";

// Static illustration only. Sign-in never requests private store data.
export function SampleReceipt() {
  const lines = [
    ["Basmati rice", 2, 18500],
    ["Himalayan tea", 1, 24500],
    ["Mustard oil", 1, 32500],
  ] as const;
  const total = lines.reduce((n, [, qty, price]) => n + qty * price, 0);
  return (
    <div className="paper-stage" aria-hidden="true">
      <div className="paper-slip">
        <svg
          viewBox="0 0 248 104"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M4 68 34 40 47 49 83 13 111 40 153 3 200 53 210 41 244 73M63 33 78 29 84 36 91 25 102 32M128 25 144 21 149 32 158 17 173 24M5 99H243" />
          <path fill="var(--paper)" d="M54 50V99H194V50Z" />
          <path d="M62 99V61H100V99M104 99V61H143V99M148 99V61H186V99M63 73H99M63 85H99M149 73H185M149 85H185M123 61V99M115 81V85M130 81V85" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <path
              key={i}
              fill={i % 2 ? "currentColor" : "var(--paper)"}
              d={
                "M" + (54 + i * 14) + " 36h14l" + (i - 4) + " 16q-7.5 10-15 0Z"
              }
            />
          ))}
          <path d="M52 36H196V28H52Z" fill="var(--paper)" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={
                "M" +
                (66 + i * 6) +
                " 72v-7h3v7m79 0v-5h4v5m-86 12v-6h4v6m76 0v-6h4v6"
              }
            />
          ))}
          <path d="M30 98V72m0 10-7-8m7 13 9-9M218 98V72m0 10-7-8m7 13 9-9" />
          <path d="M17 75c-2-21 26-21 26 0s-26 19-26 0Zm188 0c-2-21 26-21 26 0s-26 19-26 0Z" />
        </svg>
        <h2>Sajha Mart</h2>
        <p>Lalitpur · Nepal</p>
        <div className="paper-lines">
          {lines.map(([name, qty, price]) => (
            <div className="row" key={name}>
              <span>
                {qty} × {name}
              </span>
              <span>{money(price * qty)}</span>
            </div>
          ))}
        </div>
        <div className="receipt-total row">
          Total <b>{money(total)}</b>
        </div>
        <div className="barcode">
          {Array.from("TillPilot POS Nepal").map((c, i) => (
            <span
              key={i}
              style={{
                width: 1 + (c.charCodeAt(0) % 4),
                marginRight: 1 + (i % 3),
              }}
            />
          ))}
        </div>
        <p>Sample receipt</p>
      </div>
    </div>
  );
}
