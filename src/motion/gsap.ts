/**
 * GSAP with the plugins the site uses, registered once. Import GSAP from here (not from "gsap")
 * so every component shares the same registered instance.
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Flip);

export { Flip, gsap, ScrollTrigger, SplitText, useGSAP };
