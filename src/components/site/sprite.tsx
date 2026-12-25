/** The character on the error pages. Decoration only: the heading beside it says what happened. */
export function Sprite({ name }: { name: "lost" | "knockout" }) {
  return (
    <div aria-hidden="true" className={`sprite sprite-${name}`}>
      {name === "knockout" &&
        [0, 1, 2].map((i) => <span key={i} className="sprite-star" style={{ "--turn": i / 3 } as React.CSSProperties} />)}
    </div>
  );
}
