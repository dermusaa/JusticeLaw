import { useRef, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import CountUp from "../components/CountUp.jsx";
import { HeroArt } from "../components/Art.jsx";
import { apiEnabled } from "../api/client.js";
import { useSettings, useStore } from "../data/store.jsx";
import { PracticeGrid } from "./PracticeAreas.jsx";
import { LawyerGrid } from "./Lawyers.jsx";
import { CaseGrid } from "./CaseStudies.jsx";
import BookSection from "./Book.jsx";
import { SectionHead } from "../components/Layout.jsx";

gsap.registerPlugin(ScrollTrigger);

export const stats = [
  ["10+", "Years of Experience"],
  ["500+", "Cases Won"],
  ["98%", "Client Satisfaction"],
  ["24/7", "Legal Support"],
];

export default function Home() {
  const s = useSettings();
  const { data } = useStore();
  const figures = apiEnabled ? [
    [String(data.practiceAreas.length), "Practice Areas"],
    [String(data.lawyers.length), "Lawyer Profiles"],
    [String(data.caseStudies.length), "Case Studies"],
    [String(data.posts.length), "Legal Articles"],
  ] : stats;
  const heroRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const [l1 = "", l2 = "", l3 = ""] = s.heroTitle.split("|");
  const [w1, ...w2] = l2.split(" ");

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const tl = gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
        });

        tl.from(".hero-copy h1 > span", {
          y: 22,
          opacity: 0,
          duration: 0.85,
          stagger: 0.12,
          clearProps: "transform,opacity",
        })
          .from(
            ".hero-copy > p:not(.sr)",
            {
              y: 15,
              opacity: 0,
              duration: 0.65,
              clearProps: "transform,opacity",
            },
            "-=0.45",
          )
          .from(
            ".hero-btns > a",
            {
              y: 12,
              opacity: 0,
              duration: 0.55,
              stagger: 0.1,
              clearProps: "transform,opacity",
            },
            "-=0.35",
          )
          .from(
            ".stats > div",
            {
              y: 12,
              opacity: 0,
              duration: 0.55,
              stagger: 0.08,
              clearProps: "transform,opacity",
            },
            "-=0.25",
          );
      },
      heroRef,
    );

    return () => mm.revert();
  }, []);

  return (
    <>
      <section className="hero" ref={heroRef}>
        <div className="hero-art">
          <HeroArt />
        </div>

        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>
              <span>{l1}</span>

              <span className="g">
                <em>{w1}</em> {w2.join(" ")}
              </span>

              <span className="gold">{l3}</span>
            </h1>

            <p>{s.heroText}</p>

            <div className="hero-btns">
              <Link to="/book" className="btn btn-gold">
                Get Consultation
                <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>

              <Link to="/practice-areas" className="btn btn-outline">
                Our Services
              </Link>
            </div>

            <dl className="stats" aria-describedby="stats-note">
              {figures.map(([n, l]) => {
                const match = n.match(/^(\d+)([+%]?)$/);

                return (
                  <div key={l}>
                    <dt>
                      {match && !reducedMotion ? (
                        <>
                          <span className="sr">{n}</span>

                          <span aria-hidden="true">
                            <CountUp
                              from={0}
                              to={Number(match[1])}
                              direction="up"
                              duration={1.8}
                              delay={1.35}
                              startWhen={true}
                            />
                            {match[2]}
                          </span>
                        </>
                      ) : (
                        n
                      )}
                    </dt>

                    <dd>{l}</dd>
                  </div>
                );
              })}
            </dl>

            <p id="stats-note" className="sr">
              {apiEnabled ? "Published website content." : "Statistics are fictional demonstration content."}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead
            title="Our Practice Areas"
            sub="Comprehensive legal services to meet your needs"
          />

          <PracticeGrid />
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <SectionHead
            title="Our Lawyers"
            sub="Meet our team of experienced legal professionals"
          />

          <LawyerGrid />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead
            title="Case Studies"
            sub="A selection of our successful cases"
          />

          <CaseGrid />
        </div>
      </section>

      <section className="section alt flush">
        <BookSection />
      </section>
    </>
  );
}
