"use client";

import { createContext, useContext, useEffect } from "react";

export const PageTaglineContext = createContext(null);

export function PageTaglineProvider({ children, value }) {
  return (
    <PageTaglineContext.Provider value={value}>
      {children}
    </PageTaglineContext.Provider>
  );
}

export function PageTagline({ children }) {
  const context = useContext(PageTaglineContext);
  const setTagline = context?.setTagline;

  useEffect(() => {
    if (!setTagline) return;

    setTagline(children || null);

    return () => {
      setTagline(null);
    };
  }, [children, setTagline]);

  return null;
}

export function PageTaglineDisplay() {
  const context = useContext(PageTaglineContext);

  if (!context?.tagline) return null;

  return (
    <section className="mb-10 mt-[120px] max-w-full pt-4 sm:mt-24 sm:pt-5">
      <p className="max-w-xs whitespace-pre-line text-base lg:text-xl font-semibold leading-snug text-neutral-950 ">
        {context.tagline}
      </p>
    </section>
  );
}

export default PageTagline;
