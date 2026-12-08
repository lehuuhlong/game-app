"use client";

/**
 * /settings: the signed-in player's account. Name and avatar, security (PIN, sign out every
 * other device), chat (whether friends may write, whether a note pops up when they do),
 * display (holiday effects on this device), interface language, and signing out. Each section is a ruled sheet.
 */

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth, LoginModal } from "@/components/auth";
import { PinField } from "@/components/auth/PinField";
import { FramedAvatar, useProgress } from "@/components/progress";
import { useFriends } from "@/components/friends";
import { chatToastsOn, setChatToasts } from "@/components/friends/chatPrefs";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { useSeasonal } from "@/components/seasonal";
import { playerHref } from "@/components/profile/records";
import { Squiggle } from "@/components/notebook/doodles";
import { resizeAvatar } from "@/lib/resizeAvatar";
import { useErrorText } from "@/i18n/errorText";
import { BTN_PRIMARY, BTN_SMALL, FOCUS, HEADING, INPUT } from "@/components/wall/ui";

const SHEET = "sheet relative rounded-[6px] p-5 sm:p-7";

function Section({ title, note, children, id }: { title: string; note?: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className={SHEET}>
      <h2 id={id} className={`${HEADING} text-[24px] leading-tight`}>
        {title}
      </h2>
      {note && <p className="mt-1 font-hand text-[15px] text-foreground-secondary">{note}</p>}
      <div className="mt-5 divide-y divide-dashed divide-border-hover">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-foreground">{label}</p>
        {hint && <p className="mt-0.5 text-[13.5px] leading-snug text-foreground-muted">{hint}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** An on/off switch; the knob slides (no colour swap alone). */
function Switch({ on, label, busy, onChange }: { on: boolean; label: string; busy?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={busy}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-[1.5px] transition-colors duration-200 disabled:opacity-60 ${FOCUS} ${
        on ? "border-accent bg-[rgb(255_219_51/0.55)]" : "border-border-hover bg-surface"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-[3px] h-[22px] w-[22px] rounded-full border-[1.5px] transition-transform duration-200 motion-reduce:transition-none ${
          on ? "translate-x-[24px] border-accent bg-accent" : "translate-x-0 border-border-hover bg-paper"
        }`}
      />
    </button>
  );
}

function Note({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p role={ok ? "status" : "alert"} className={`mt-2 font-hand text-[15px] font-bold ${ok ? "text-accent" : "text-pen"}`}>
      {children}
    </p>
  );
}

function AccountSection() {
  const { user, changeUsername, updateAvatar } = useAuth();
  const { progress } = useProgress();
  const t = useTranslations("settings.account");
  const errorText = useErrorText();
  const router = useRouter();
  const [name, setName] = useState(user?.username ?? "");
  const [busy, setBusy] = useState<"name" | "avatar" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameId = useId();
  const headId = useId();

  if (!user) return null;
  const trimmed = name.normalize("NFC").trim().replace(/\s+/g, " ");

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    if (trimmed === user.username) return;
    if (trimmed.length < 2 || trimmed.length > 20) {
      setMsg({ ok: false, text: errorText("Username must be 2–20 characters") });
      return;
    }
    setBusy("name");
    setMsg(null);
    const r = await changeUsername(trimmed);
    setBusy(null);
    if (r.error) setMsg({ ok: false, text: errorText(r.error) });
    else {
      setMsg({ ok: true, text: t("renamed", { name: trimmed }) });
      router.refresh();
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("avatar");
    setMsg(null);
    try {
      const r = await updateAvatar(await resizeAvatar(file));
      if (r.error) setMsg({ ok: false, text: errorText(r.error) });
      else {
        setMsg({ ok: true, text: t("avatarSaved") });
        window.dispatchEvent(new Event("userProfileUpdated"));
      }
    } catch (err) {
      setMsg({ ok: false, text: errorText(err instanceof Error ? err.message : "Could not update the avatar") });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section id={headId} title={t("title")}>
      <Row label={t("avatar")} hint={t("avatarHint")}>
        <FramedAvatar frameId={progress?.cosmetics.frame} avatarUrl={user.avatarUrl} username={user.username} size={52} />
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={onFile} />
        <button type="button" className={BTN_SMALL} disabled={busy !== null} onClick={() => fileRef.current?.click()}>
          {busy === "avatar" ? t("uploading") : t("changeAvatar")}
        </button>
      </Row>
      <form onSubmit={saveName}>
        <Row label={t("name")} hint={t("nameHint")}>
          <label htmlFor={nameId} className="sr-only">
            {t("name")}
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            autoComplete="off"
            spellCheck={false}
            className={`${INPUT} !h-10 w-full !text-[14px] sm:w-48`}
          />
          <button type="submit" className={BTN_SMALL} disabled={busy !== null || !trimmed || trimmed === user.username}>
            {busy === "name" ? t("saving") : t("saveName")}
          </button>
        </Row>
      </form>
      <Row label={t("look")} hint={t("lookHint")}>
        <Link href={playerHref(user.username)} className={BTN_SMALL}>
          {t("openProfile")}
        </Link>
      </Row>
      {msg && <Note ok={msg.ok}>{msg.text}</Note>}
    </Section>
  );
}

function SecuritySection() {
  const { user } = useAuth();
  const t = useTranslations("settings.security");
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  const headId = useId();

  useEffect(() => {
    if (asking) pinRef.current?.focus();
  }, [asking]);

  if (!user) return null;

  const signOutOthers = async (value = pin) => {
    if (value.length !== 4 || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setMsg({ ok: false, text: errorText((data?.error as string) ?? "Something went wrong") });
      else {
        setMsg({ ok: true, text: t("othersDone") });
        setAsking(false);
      }
    } catch {
      setMsg({ ok: false, text: errorText("Network error. Please try again.") });
    } finally {
      setBusy(false);
      setPin("");
    }
  };

  return (
    <Section id={headId} title={t("title")} note={t("note")}>
      <Row label={t("pin")} hint={user.hasPin ? t("pinSet") : t("pinMissing")}>
        <button type="button" className={user.hasPin ? BTN_SMALL : `${BTN_PRIMARY} h-9 min-h-9 px-3.5 text-[13px]`} onClick={() => window.dispatchEvent(new CustomEvent("openPinDialog"))}>
          {user.hasPin ? t("changePin") : t("setPin")}
        </button>
      </Row>
      {user.hasPin && (
        <div className="py-4 last:pb-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-foreground">{t("others")}</p>
              <p className="mt-0.5 text-[13.5px] leading-snug text-foreground-muted">{t("othersHint")}</p>
            </div>
            {!asking && (
              <button
                type="button"
                className={`${BTN_SMALL} shrink-0`}
                onClick={() => {
                  setMsg(null);
                  setAsking(true);
                }}
              >
                {t("othersButton")}
              </button>
            )}
          </div>
          {asking && (
            <form
              className="mt-4 max-w-xs space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void signOutOthers();
              }}
            >
              <PinField ref={pinRef} label={t("currentPin")} value={pin} onChange={setPin} onComplete={(v) => void signOutOthers(v)} error={Boolean(msg && !msg.ok)} />
              <div className="flex gap-2">
                <button type="submit" className={`${BTN_PRIMARY} h-9 min-h-9 px-3.5 text-[13px]`} disabled={busy || pin.length !== 4}>
                  {busy ? t("working") : t("confirm")}
                </button>
                <button type="button" className={BTN_SMALL} onClick={() => setAsking(false)}>
                  {t("cancel")}
                </button>
              </div>
            </form>
          )}
          {msg && <Note ok={msg.ok}>{msg.text}</Note>}
        </div>
      )}
    </Section>
  );
}

function ChatSection() {
  const { user } = useAuth();
  const { chatClosed, setChatClosed } = useFriends();
  const t = useTranslations("settings.chat");
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Read after mount: the preference lives in this browser.
  const [toasts, setToasts] = useState<boolean | null>(null);
  const headId = useId();

  useEffect(() => {
    // Reading the device preference after hydration is this effect's job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToasts(chatToastsOn());
  }, []);

  if (!user) return null;

  return (
    <Section id={headId} title={t("title")} note={t("note")}>
      <Row label={t("open")} hint={chatClosed ? t("closedHint") : t("openHint")}>
        <Switch
          on={!chatClosed}
          label={t("open")}
          busy={busy || !user.hasPin}
          onChange={async (on) => {
            setBusy(true);
            setError(null);
            const r = await setChatClosed(!on);
            setBusy(false);
            if (r.error) setError(r.error);
          }}
        />
      </Row>
      <Row label={t("toasts")} hint={t("toastsHint")}>
        <Switch
          on={toasts ?? true}
          label={t("toasts")}
          busy={toasts === null}
          onChange={(on) => {
            setChatToasts(on);
            setToasts(on);
          }}
        />
      </Row>
      <Row label={t("friends")} hint={t("friendsHint")}>
        <Link href="/friends" className={BTN_SMALL}>
          {t("openFriends")}
        </Link>
      </Row>
      {error && <Note ok={false}>{errorText(error)}</Note>}
    </Section>
  );
}

/** Device preferences for how the pages look; the seasonal layer stores them in this browser. */
function DisplaySection() {
  const { effects, setEffects } = useSeasonal();
  const t = useTranslations("settings.display");
  const headId = useId();

  return (
    <Section id={headId} title={t("title")} note={t("note")}>
      <Row label={t("effects")} hint={t("effectsHint")}>
        <Switch on={effects} label={t("effects")} onChange={setEffects} />
      </Row>
    </Section>
  );
}

export function SettingsPage() {
  const { user, isLoading, logout } = useAuth();
  const t = useTranslations("settings");
  const router = useRouter();
  const [login, setLogin] = useState(false);
  const langId = useId();
  const outId = useId();

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:pt-12">
        <h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
          {t("title")}
          <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
        </h1>
        <p className="mt-7 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">{t("intro")}</p>

        {user ? (
          <div className="mt-9 space-y-6">
            <AccountSection key={user.username} />
            <SecuritySection />
            <ChatSection />
            <DisplaySection />
            <section aria-labelledby={langId} className={SHEET}>
              <h2 id={langId} className={`${HEADING} text-[24px] leading-tight`}>
                {t("language.title")}
              </h2>
              <p className="mt-1 font-hand text-[15px] text-foreground-secondary">{t("language.note")}</p>
              <LanguageSwitcher variant="list" className="mt-3 max-w-sm" />
            </section>
            <section aria-labelledby={outId} className={`${SHEET} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
              <div>
                <h2 id={outId} className={`${HEADING} text-[24px] leading-tight`}>
                  {t("signOut.title")}
                </h2>
                <p className="mt-1 font-hand text-[15px] text-foreground-secondary">{t("signOut.note")}</p>
              </div>
              <button
                type="button"
                className={`btn-pen h-10 min-h-10 shrink-0 px-4 text-[13px] ${FOCUS}`}
                onClick={() => {
                  logout();
                  router.push("/");
                }}
              >
                {t("signOut.button")}
              </button>
            </section>
          </div>
        ) : isLoading ? (
          <p className="mt-9 font-hand text-[17px] text-foreground-muted motion-safe:animate-pulse">{t("loading")}</p>
        ) : (
          <div className="sticky-note taped relative mt-10 max-w-md px-6 pb-6 pt-7 [--note-rot:-1.5deg] [--tape-w:72px]">
            <p className="font-hand text-[20px] font-bold leading-snug">{t("signInTitle")}</p>
            <p className="mt-1 font-hand text-[16px] leading-snug opacity-80">{t("signInText")}</p>
            <button type="button" onClick={() => setLogin(true)} className={`${BTN_PRIMARY} mt-5`}>
              {t("signIn")}
            </button>
          </div>
        )}
        {login && <LoginModal onClose={() => setLogin(false)} onSuccess={() => setLogin(false)} />}
      </div>
    </div>
  );
}
