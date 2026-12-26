import { formatPrice } from "@/lib/util/money";

const DIGITS = "0123456789";

/**
 * A price whose digits turn like a date wheel when the amount changes.
 * Screen readers get the plain formatted value; reduced motion swaps it.
 */
export function RollingPrice({ value, className = "" }: { value: number; className?: string }) {
  const text = formatPrice(value);
  const chars = [...text];

  return (
    <span className={"inline-block whitespace-nowrap tabular-nums " + className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex h-[1.2em] overflow-hidden leading-[1.2]">
        {chars.map((char, i) => {
          // Keyed from the right, so the units wheel stays the units wheel.
          const key = chars.length - i;
          if (!DIGITS.includes(char)) {
            return (
              <span key={key} className="whitespace-pre">
                {char}
              </span>
            );
          }
          return (
            <span
              key={key}
              className="flex flex-col transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{ transform: `translateY(${-Number(char) * 1.2}em)` }}
            >
              {[...DIGITS].map((d) => (
                <span key={d} className="h-[1.2em]">
                  {d}
                </span>
              ))}
            </span>
          );
        })}
      </span>
    </span>
  );
}
