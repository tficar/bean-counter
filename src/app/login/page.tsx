import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in — Bean Counter" };

export default async function LoginPage(props: PageProps<"/login">) {
  const params = await props.searchParams;
  const next = typeof params.next === "string" ? params.next : "/";
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <main className="mx-auto flex w-full max-w-sm grow flex-col justify-center px-5 pb-24 pt-16">
      <div className="settle">
        <p className="text-[10.5px] uppercase tracking-[0.34em] text-caramel">St. Petersburg</p>
        <h1 className="font-display mt-2.5 text-[2.9rem] leading-[0.92] text-milk">
          Bean
          <br />
          <span className="text-caramel">Counter</span>
        </h1>
        <p className="font-display mt-3.5 text-[1.05rem] italic text-cream/80">
          Coffee shops, rated six ways.
        </p>
      </div>

      <div className="settle mt-9" style={{ "--i": 1 } as React.CSSProperties}>
        <LoginForm next={next} />
      </div>

      {error && (
        <p className="settle mt-4 text-[12.5px] text-burnt" style={{ "--i": 2 } as React.CSSProperties}>
          {error === "missing_code" ? "That link didn't work. Try another." : error}
        </p>
      )}

      <p className="settle mt-8 text-[12px] leading-relaxed text-faint" style={{ "--i": 3 } as React.CSSProperties}>
        No passwords. We email you a link that signs you in.
      </p>
    </main>
  );
}
