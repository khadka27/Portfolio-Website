"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function ScrollToTopButton() {
  const [scrolledPast, setScrolledPast] = useState(false);
  const [footerUpVisible, setFooterUpVisible] = useState(false);

  useEffect(() => {
    const sync = () => {
      const scrolled = window.scrollY > 520;
      setScrolledPast(scrolled);
      const footerUp = document.getElementById("footer-scroll-to-top");
      if (footerUp) {
        const rect = footerUp.getBoundingClientRect();
        const inView = rect.top < window.innerHeight && rect.bottom > 0;
        setFooterUpVisible(inView);
      } else {
        setFooterUpVisible(false);
      }
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  const visible = scrolledPast && !footerUpVisible;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          className="fixed bottom-20 right-4 z-40 md:bottom-6 md:right-6 grid h-11 w-11 place-items-center rounded-full bg-primary text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] active:scale-95 transition-colors duration-200 cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          initial={{ opacity: 0, y: 20, scale: 0.85 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.85 }}
          transition={{ duration: 0.2 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
        >
          <ArrowUp className="h-4.5 w-4.5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
