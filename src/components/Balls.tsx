const ballClass = (n: number) => "c" + Math.min(5, Math.ceil(n / 10));

/** match 가 있으면 맞지 않은 번호는 흐리게 */
export default function Balls({ numbers, match, small }: { numbers: number[]; match?: number[]; small?: boolean }) {
  return (
    <span className={small ? "balls small" : "balls"}>
      {numbers.map((n) => (
        <span
          key={n}
          className={`ball ${ballClass(n)}${match && !match.includes(n) ? " miss" : ""}`}
          aria-label={match?.includes(n) ? `${n} 일치` : undefined}
        >
          {n}
        </span>
      ))}
    </span>
  );
}
