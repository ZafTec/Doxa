"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { canOptimizeImage } from "@/lib/util/image";
import { PriceTicket } from "../price-ticket";
import { buttonVariants } from "../ui/button";

export type HeroWatch = {
  id: string;
  brand: string;
  name: string;
  price: number;
  deliveryFee: number;
  image: string;
  isDemo: boolean;
};

/**
 * The home hero: pick a real watch from the catalog and its photo, name and
 * whole price change together. Without JavaScript the first watch still shows.
 */
export function HeroTicket({
  watches,
  deliveryArea,
  payment,
}: {
  watches: HeroWatch[];
  deliveryArea: string;
  payment: string;
}) {
  const [index, setIndex] = useState(0);
  const watch = watches[index] ?? watches[0];
  const title = `${watch.brand} ${watch.name}`;

  return (
    <section className="w-full border-b border-border">
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col justify-center px-6 pt-10 md:px-12 lg:py-12 lg:pl-20">
          <h1 className="text-[clamp(2.5rem,1.4rem+3.4vw,4.25rem)] font-semibold leading-[1] tracking-[-0.025em] text-balance">
            The whole price, before you order.
          </h1>
        </div>

        <div className="relative mt-8 flex flex-col lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:border-l lg:border-border">
          <div className="relative aspect-square w-full overflow-hidden bg-muted sm:aspect-[4/3] lg:aspect-auto lg:min-h-[520px] lg:flex-1">
            {watches.map((w, i) => (
              <Image
                key={w.id}
                src={w.image}
                alt={i === index ? `${w.brand} ${w.name}` : ""}
                aria-hidden={i !== index}
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                className={
                  "object-cover transition-opacity duration-300 motion-reduce:transition-none " +
                  (i === index ? "opacity-100" : "opacity-0")
                }
                priority={i === 0}
                unoptimized={!canOptimizeImage(w.image)}
              />
            ))}
          </div>
          {watches.length > 1 && (
            <fieldset className="border-t border-border">
              <legend className="sr-only">Choose a watch to price</legend>
              <div className="flex">
                {watches.map((w, i) => (
                  <label
                    key={w.id}
                    className={
                      "relative h-20 flex-1 border-r border-border last:border-r-0 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent sm:h-24 " +
                      (i === index ? "" : "opacity-55 hover:opacity-100")
                    }
                  >
                    <input
                      type="radio"
                      name="hero-watch"
                      className="sr-only"
                      checked={i === index}
                      onChange={() => setIndex(i)}
                    />
                    <span className="sr-only">
                      {w.brand} {w.name}
                    </span>
                    <Image src={w.image} alt="" fill sizes="160px" className="object-cover" unoptimized={!canOptimizeImage(w.image)} />
                    {i === index && <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>

        <div className="flex flex-col px-6 py-8 md:px-12 lg:col-start-1 lg:pb-12 lg:pl-20 lg:pt-0">
          <p className="mb-1 text-lg font-semibold" aria-live="polite">
            {watch.name}
          </p>
          <p className="mb-5 text-sm text-muted-foreground">
            {watch.brand}
            {watch.isDemo ? " · Demo listing" : ""}
          </p>
          <PriceTicket
            watchLabel="Watch"
            watchAmount={watch.price}
            deliveryArea={deliveryArea}
            deliveryFee={watch.deliveryFee}
            note={[payment, "No account needed."].filter(Boolean).join(". ")}
          />
          <Link
            href={`/watches/${watch.id}`}
            transitionTypes={["nav-forward"]}
            aria-label={`View ${title}`}
            className={buttonVariants({ variant: "primary", size: "lg", className: "mt-6 w-full gap-2 sm:w-fit sm:px-10" })}
          >
            View this watch
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
