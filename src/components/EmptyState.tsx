import type { ReactNode } from 'react'

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <section className="empty-state">
      <svg className="empty-art" viewBox="0 0 240 200" aria-hidden="true">
        <ellipse className="art-shadow" cx="120" cy="184" rx="78" ry="8" />
        {/* One receipt, torn down the middle */}
        <g transform="rotate(-8 80 170)">
          <path
            className="art-paper"
            d="M54 34 q0 -10 10 -10 H114 l-6 18 7 18 -7 18 7 18 -7 18 7 18 -5 24 -10 -8 -11 8 -11 -8 -11 8 -13 -8 Z"
          />
          <path className="art-line" d="M68 88 H96 M68 106 H88 M68 124 H96" />
          <circle className="art-face" cx="82" cy="54" r="15" />
          <path className="art-smile" d="M77 51 v1 M87 51 v1 M76 58 q6 6 12 0" />
        </g>
        <g transform="rotate(8 160 170)">
          <path
            className="art-paper"
            d="M186 34 q0 -10 -10 -10 H130 l-6 18 7 18 -7 18 7 18 -7 18 7 18 -5 24 10 -8 11 8 11 -8 11 8 14 -8 Z"
          />
          <path className="art-line" d="M144 88 H172 M152 106 H172 M144 124 H172" />
          <circle className="art-face art-face-alt" cx="158" cy="54" r="15" />
          <path className="art-smile" d="M153 51 v1 M163 51 v1 M152 58 q6 6 12 0" />
        </g>
      </svg>
      <h2>No groups yet</h2>
      <p>
        Trips, flatmates, Friday dinners: the groups you share costs with will
        show up here, along with who owes whom.
      </p>
      {children}
    </section>
  )
}

export default EmptyState
