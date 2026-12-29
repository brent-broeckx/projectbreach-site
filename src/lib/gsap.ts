import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, ScrollTrigger, useGSAP };
