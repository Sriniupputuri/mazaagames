import type { Metadata } from "next";
import Link from "next/link";
import GuideNav from "./GuideNav";
import { AFTER, SECTIONS, STEPS } from "./content";

export const metadata: Metadata = {
  title: "Guidelines",
  description: "What your HTML5 game needs to be published on Mazaa Games.",
};

const CARD = { background: "var(--p-card)", border: "1px solid var(--p-card-border)" };
const H2 = "text-2xl font-extrabold tracking-tight";

export default function GuidelinesPage() {
  return (
    <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12">
      <GuideNav />

      <div className="mt-4 lg:mt-0 space-y-14">
        <header>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Developer guidelines</h1>
          <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: "var(--p-text-2)" }}>
            What your game needs to be published on Mazaa Games. The rules apply to new games and to updates.
            Each rule has a number, so you and the moderators can refer to it in messages.
          </p>
        </header>

        <section id="how-it-works" className="scroll-mt-32 lg:scroll-mt-24">
          <h2 className={H2}>How it works</h2>
          <ol className="mt-5 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl p-5" style={CARD}>
                <p className="font-bold">
                  <span className="dev-mono mr-2" style={{ color: "var(--dev-accent)" }}>{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--p-text-3)" }}>{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-sm leading-relaxed" style={{ color: "var(--p-text-2)" }}>
            Rules marked <Blocks />{" "}
            are checked by the portal: you can&apos;t submit the game until they pass.
            Rules marked <Tip />{" "}
            are advice. A moderator looks at all the others.
          </p>
        </section>

        {SECTIONS.map((section, s) => (
          <section key={section.id} id={section.id} className="scroll-mt-32 lg:scroll-mt-24">
            <h2 className={H2}>{s + 1}. {section.title}</h2>
            <p className="mt-1.5" style={{ color: "var(--p-text-3)" }}>{section.intro}</p>
            {section.groups.map((group, g) => (
              <div key={group.title} className="mt-6">
                <h3 className="font-bold">{s + 1}.{g + 1} {group.title}</h3>
                <ul className="mt-3 rounded-2xl divide-y divide-[var(--p-card-border)]" style={CARD}>
                  {group.rules.map((rule, r) => (
                    <li key={rule.text} className="flex gap-4 px-4 sm:px-5 py-3.5 text-[15px] leading-relaxed">
                      <span className="dev-mono shrink-0 w-11 text-[13px] leading-[1.7rem] font-bold" style={{ color: "var(--dev-accent)" }}>
                        {s + 1}.{g + 1}.{r + 1}
                      </span>
                      <span style={{ color: "var(--p-text-2)" }}>{rule.text} {rule.blocks && <Blocks />}{rule.tip && <Tip />}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}

        <section id="after" className="scroll-mt-32 lg:scroll-mt-24">
          <h2 className={H2}>After you submit</h2>
          <dl className="mt-5 space-y-4">
            {AFTER.map((a) => (
              <div key={a.title}>
                <dt className="font-bold">{a.title}</dt>
                <dd className="mt-1 leading-relaxed" style={{ color: "var(--p-text-2)" }}>{a.body}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/" className="inline-flex items-center h-12 px-7 rounded-full text-sm font-bold" style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
              Go to My Games
            </Link>
            <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
              Questions? Email <a href="mailto:hello@mazaagames.com" className="underline" style={{ color: "var(--dev-accent)" }}>hello@mazaagames.com</a>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function Tip() {
  return (
    <span className="inline-block px-2 rounded-md text-xs font-bold leading-5 whitespace-nowrap" style={{ color: "var(--p-blue)", background: "rgba(96,165,250,0.18)" }}>
      Recommended
    </span>
  );
}

function Blocks() {
  return (
    <span className="inline-block px-2 rounded-md text-xs font-bold leading-5 whitespace-nowrap" style={{ color: "var(--p-red)", background: "rgba(248,113,113,0.18)" }}>
      Required to submit
    </span>
  );
}
