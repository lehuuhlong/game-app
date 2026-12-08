/**
 * The Daily Challenge / Weekly Tournament page while its state loads: the same head, rules
 * sheet and board in pencil-grey blocks, so the page keeps its shape and nothing jumps when
 * the real one arrives. `withPrizes` adds the Weekly prize note beside the rules.
 */

const BAR = "block rounded bg-border/70";

export function ChallengeSkeleton({ label, withPrizes = false }: { label: string; withPrizes?: boolean }) {
  return (
    <div className="relative overflow-x-clip" aria-busy="true">
      <p className="sr-only" role="status">
        {label}
      </p>
      <div
        aria-hidden="true"
        className="mx-auto flex max-w-4xl flex-col gap-10 px-4 pb-20 pt-8 motion-safe:animate-pulse sm:gap-12 sm:pt-12"
      >
        {/* Head: title, date line, the game's note */}
        <div>
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <span className={`${BAR} h-[clamp(2.4rem,5vw,3.4rem)] w-[min(18rem,75%)]`} />
              <span className={`${BAR} mt-6 h-4 w-44`} />
            </div>
            <span className="mt-2 block w-[6.5rem] shrink-0 rotate-[3deg] rounded-[3px] bg-border/50 p-1.5 sm:mt-0 sm:w-56">
              <span className="block aspect-[16/10] w-full rounded-[2px] bg-paper/70" />
            </span>
          </div>
          <span className={`${BAR} mt-5 h-3.5 w-full max-w-xl`} />
          <span className={`${BAR} mt-2 h-3.5 w-4/5 max-w-md`} />
          <div className="mt-5 flex gap-8">
            <span className={`${BAR} h-6 w-28`} />
            <span className={`${BAR} h-6 w-32`} />
          </div>
        </div>

        {/* Rules sheet (+ prizes) */}
        <div className={withPrizes ? "grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start" : ""}>
          <div className="sheet relative rounded-[4px]">
            <div className="border-b border-[color:var(--rule-major)] py-3.5 pl-[3.9rem] pr-4 sm:pl-[4.4rem]">
              <span className={`${BAR} h-4 w-36`} />
            </div>
            {["w-[90%]", "w-[70%]", "w-[80%]"].map((w, i) => (
              <div
                key={i}
                className="grid grid-cols-[3.1rem_minmax(0,1fr)] items-center border-b border-[color:var(--rule-major)] py-3.5 pr-4 last:border-b-0 sm:grid-cols-[3.6rem_minmax(0,1fr)] sm:pr-6"
              >
                <span className={`${BAR} ml-auto mr-3 h-4 w-3`} />
                <span className={`${BAR} ml-3 h-3.5 ${w}`} />
              </div>
            ))}
            <div className="py-4 pl-[3.9rem] pr-4 sm:pl-[4.4rem]">
              <span className="block h-11 w-40 rounded-full bg-border/70" />
            </div>
          </div>
          {withPrizes && <span className="block h-64 rotate-[1.5deg] rounded-[3px] bg-border/50" />}
        </div>

        {/* Board */}
        <div>
          <div className="mb-5 flex items-end justify-between gap-4">
            <span className={`${BAR} h-7 w-40`} />
            <span className={`${BAR} h-4 w-24`} />
          </div>
          <div className="sheet relative rounded-[4px]">
            {Array.from({ length: 5 }, (_, i) => (
              <div
                key={i}
                className="grid grid-cols-[3.1rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-[color:var(--rule-major)] py-3.5 pr-3 last:border-b-0 sm:grid-cols-[3.6rem_minmax(0,1fr)_auto] sm:gap-x-4 sm:pr-5"
              >
                <span className={`${BAR} ml-auto mr-3 h-4 w-4`} />
                <span className={`${BAR} h-3.5 w-[min(10rem,60%)]`} />
                <span className={`${BAR} h-3.5 w-16`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
