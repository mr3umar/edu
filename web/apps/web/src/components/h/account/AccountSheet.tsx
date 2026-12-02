import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { BatteryMedium, Check, KeyRound, Pencil, Plus, X } from 'lucide-react';
import { BALANCE_WORDS } from '@edu-ai/core/lib/balanceWords';
import { signOut } from '@edu-ai/core/api/auth';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { APP_THEMES } from '@edu-ai/core/lib/appThemeChoice';
import { TASHKEEL_WORDS, setHideTashkeel, useHideTashkeel } from '@edu-ai/core/lib/tashkeel';
import { ARABIC_FONTS, ARABIC_FONT_WORDS, arabicFontFaces, getArabicFonts, saveArabicFonts, type ArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useCurrentUser } from '@edu-ai/core/hooks/useCurrentUser';
import { useSwitchProfile } from '../../../hooks/useSwitchProfile';
import { getAppLang, setAppLang, type AppLang } from '../../../lib/appLanguage';
import { setAppTheme, useAppTheme } from '../../../lib/appTheme';
import { cn } from '../../../lib/utils';
import { showMessage } from '../../ui/message-dialog';
import { Segmented } from '../Chip';
import { Sheet } from '../Sheet';
import { Avatar } from './Avatar';
import { APP_STYLE_CHOICES, type AppStyleChoice } from '@edu-ai/core/lib/appStyleChoice';
import { useAppStyle, useAppStylePicked, useSetAppStyle } from '../../../lib/appStyle';
import { WelcomeScene } from '../../sailor/WelcomeScene';
import { useScheme } from '../useScheme';
import { BalanceSheet } from './BalanceSheet';

// The account (docs/profiles.md; the phone's app/account.tsx, the user's
// call 2026-10-30: one sheet on the web too, in place of the profile menu
// and page): the active profile at the top (its initial, name, and for the
// account its email and whether it's verified); the profiles to switch
// between (the active one checked) and Add profile; the appearance; the
// language (picking the other one reloads the page in it, as the phone's);
// in Arabic, the Arabic fonts' pairing (shows at once); the energy balance
// (its own sheet);
// Edit profile, Change password (the account only) and Sign out (asked
// first). Opened from home's avatar (AccountButton).
export function AccountSheet({ open, onOpenChange, lang, onBalance }: { open: boolean; onOpenChange: (open: boolean) => void; lang: AppLang; onBalance: () => void }) {
  const t = PROFILE_WORDS[lang];
  const navigate = useNavigate();
  // Refreshes the account (and its profiles) from the server while open.
  useCurrentUser();
  const { profiles, active, account } = useProfiles();
  const switchTo = useSwitchProfile();
  const theme = useAppTheme();
  const user = active?.user;
  const isMain = active?.isMain ?? true;
  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };
  const confirmSignOut = async () => {
    const choice = await showMessage({
      tone: 'danger',
      title: t.signOutConfirm,
      actions: [
        { id: 'cancel', label: t.cancel, variant: 'secondary' },
        { id: 'out', label: t.signOut, variant: 'danger' },
      ],
    });
    if (choice !== 'out') return;
    onOpenChange(false);
    signOut();
    navigate('/auth');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <div className="flex flex-col gap-5 px-5 pb-6 pt-5 sm:px-6 sm:pt-6">
        {/* The active profile. */}
        <div className="flex items-center gap-3.5">
          <Avatar entry={active} size={56} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Dialog.Title dir={textDirection(user?.name ?? '')} className="truncate text-[19px] font-semibold text-text">
              {user?.name || user?.email || (isMain ? t.mainAccount : t.unnamed)}
            </Dialog.Title>
            {isMain && !!user?.email && (
              <span className="flex flex-wrap items-center gap-2">
                <span dir="ltr" className="text-[13px] text-text-muted">{user.email}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', account?.emailVerified ? 'bg-live-tint text-live-ink' : 'bg-surface-2 text-text-muted')}>
                  {account?.emailVerified ? t.verified : t.unverified}
                </span>
              </span>
            )}
          </div>
          <Dialog.Close aria-label={t.cancel} className="-me-1.5 -mt-1 flex size-10 shrink-0 items-center justify-center self-start rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97">
            <X className="size-5" strokeWidth={2} />
          </Dialog.Close>
        </div>

        {/* The profiles: a tap switches (the active one does nothing). */}
        <Section title={t.profiles}>
          <div role="radiogroup">
            {profiles.map((entry, i) => {
              const isActive = entry.uid === active?.uid;
              return (
                <Row
                  key={entry.uid}
                  first={i === 0}
                  selected={isActive}
                  disabled={!entry.user}
                  role="radio"
                  onClick={() => !isActive && switchTo(entry.uid)}
                  start={<Avatar entry={entry} size={36} />}
                  end={isActive ? <Check className="size-[18px] text-text" strokeWidth={2.25} /> : undefined}
                >
                  {entry.user ? (
                    <span className="flex min-w-0 flex-col">
                      <span className={cn('truncate text-[15px] text-text', isActive ? 'font-semibold' : 'font-medium')}>
                        {entry.user.name || (entry.isMain ? t.mainAccount : t.unnamed)}
                      </span>
                      {entry.isMain && !!entry.user.name && <span className="text-xs text-text-muted">{t.mainAccount}</span>}
                    </span>
                  ) : (
                    <span className="block h-3 w-24 rounded-full bg-surface-3" />
                  )}
                </Row>
              );
            })}
          </div>
          <Row
            onClick={() => go('/profiles/new')}
            start={<span className="flex size-9 items-center justify-center rounded-full border border-dashed border-border-strong text-text-muted"><Plus className="size-4" strokeWidth={2.25} /></span>}
          >
            <span className="text-[15px] font-medium text-text">{t.addProfile}</span>
          </Row>
        </Section>

        {/* The appearance: at once. */}
        <Section title={t.theme} plain>
          <Segmented label={t.theme} value={theme} onChange={value => setAppTheme(value)} options={APP_THEMES.map(value => ({ value, label: t.themes[value] }))} />
        </Section>

        {/* The look, right after the appearance (the kids' theme, docs/kids-theme.md): per profile, at once. */}
        <Section title={t.style} plain>
          <StyleChoice lang={lang} />
        </Section>

        {/* The language: the other one reloads the page in it (its direction changes). */}
        <Section title={t.language} plain>
          <LanguageChoice lang={lang} label={t.language} names={t.languages} />
        </Section>

        {/* The Arabic fonts (in Arabic only: English is Readex Pro): each
            pairing a row drawn in its own faces; the change shows at once. */}
        {lang === 'ar' && <ArabicFontsSection />}

        <div className="overflow-hidden rounded-xl bg-surface-2">
          {/* The energy balance (shared by every profile): its own sheet in this one's place. */}
          <Row first onClick={() => { onOpenChange(false); onBalance(); }} start={<BatteryMedium className="size-[18px] text-text-muted" strokeWidth={2} />}>
            <span className="text-[15px] font-medium text-text">{BALANCE_WORDS[lang].balance}</span>
          </Row>
          <Row onClick={() => go('/profile/edit')} start={<Pencil className="size-[17px] text-text-muted" strokeWidth={2} />}>
            <span className="text-[15px] font-medium text-text">{t.editProfile}</span>
          </Row>
          {isMain && (
            <Row onClick={() => go('/profile/change-password')} start={<KeyRound className="size-[18px] text-text-muted" strokeWidth={2} />}>
              <span className="text-[15px] font-medium text-text">{t.changePassword}</span>
            </Row>
          )}
          <Row onClick={() => void confirmSignOut()} start={<span className="w-[17px]" />}>
            <span className="text-[15px] font-medium text-danger-ink">{t.signOut}</span>
          </Row>
        </div>
      </div>
    </Sheet>
  );
}

// The faces each pairing uses, as styles.css's (for its row's sample).
const FACE_FAMILY = {
  titles: { readex: "'AppReadex', sans-serif", plex: "'AppBody Arabic', 'AppReadex', sans-serif" },
  text: { plex: "'AppBody Arabic', 'AppReadex', sans-serif", naskh: "'AppNaskh Arabic', 'AppReadex', sans-serif" },
} as const;

function ArabicFontsSection() {
  const words = ARABIC_FONT_WORDS[getAppLang()];
  const [chosen, setChosen] = useState(getArabicFonts);
  const choose = (fonts: ArabicFonts) => {
    setChosen(fonts);
    saveArabicFonts(fonts);
    document.documentElement.setAttribute('data-arabic-font', fonts);
  };
  return (
    <Section title={words.title}>
      <div role="radiogroup">
        {ARABIC_FONTS.map((fonts, i) => {
          const faces = arabicFontFaces(fonts);
          const selected = fonts === chosen;
          return (
            <Row key={fonts} first={i === 0} selected={selected} role="radio" onClick={() => choose(fonts)} end={selected ? <Check className="size-[18px] text-text" strokeWidth={2.25} /> : undefined}>
              <span className="flex flex-col gap-1 py-1">
                <span className="text-xs font-medium text-text-muted">{words.names[fonts]}</span>
                <span className="text-[16px] text-text" style={{ fontFamily: FACE_FAMILY.titles[faces.titles] }}>{words.sampleTitle}</span>
                <span className="text-[14px] leading-6 text-text" style={{ fontFamily: FACE_FAMILY.text[faces.text] }}>{words.sampleText}</span>
              </span>
            </Row>
          );
        })}
      </div>
      <TashkeelRow />
    </Section>
  );
}

// Hide Arabic's marks in the conversation list and history (core lib/tashkeel; the user, 2026-11-30): a switch under
// the font. (Its own state shows as the switch, not the chosen row's tint.)
function TashkeelRow() {
  const words = TASHKEEL_WORDS[getAppLang()];
  const on = useHideTashkeel();
  return (
    <Row role="switch" selected={on} onClick={() => setHideTashkeel(!on)} end={
      <span aria-hidden="true" className={cn('relative h-6.5 w-11 shrink-0 rounded-full transition-colors duration-150', on ? 'bg-primary' : 'bg-border-strong')}>
        <span className={cn('absolute top-[3px] size-5 rounded-full bg-surface transition-[inset-inline-start] duration-150', on ? 'start-[21px]' : 'start-[3px]')} />
      </span>
    }>
      <span className="flex flex-col gap-px py-1">
        <span className="text-[15px] font-medium text-text">{words.title}</span>
        <span className="text-xs text-text-muted">{words.line}</span>
      </span>
    </Row>
  );
}

function LanguageChoice({ lang, label, names }: { lang: AppLang; label: string; names: Record<AppLang, string> }) {
  const [value, setValue] = useState(lang);
  return (
    <Segmented
      label={label}
      value={value}
      onChange={next => {
        if (next === getAppLang()) return;
        setValue(next);
        setAppLang(next);
        window.location.reload();
      }}
      options={(['ar', 'en'] as const).map(code => ({ value: code, label: <span lang={code}>{names[code]}</span> }))}
    />
  );
}

// The look: the standard one, the kids' theme «البحّار» or its painted «البحّار ٢», each a card with a
// small preview of it (in the theme shown now); the chosen one checked, on a
// tint (never a ring: CLAUDE.md).
function StyleChoice({ lang }: { lang: AppLang }) {
  const t = PROFILE_WORDS[lang];
  const style = useAppStylePicked();
  const choose = useSetAppStyle();
  const dark = useScheme() === 'dark';
  return (
    <div role="radiogroup" aria-label={t.style} className="grid grid-cols-2 gap-3">
      {APP_STYLE_CHOICES.map(value => {
        const on = value === style;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(value)}
            className={cn('relative overflow-hidden rounded-[16px] text-start transition-transform duration-100 active:scale-[0.98]', on ? 'bg-surface-3' : 'bg-surface-2')}
          >
            <span className="block h-26 overflow-hidden">{value === 'standard' ? <StandardPreview dark={dark} /> : <SailorPreview painted={value === 'sailorV2'} />}</span>
            {on && (
              <span className="absolute start-2 top-2 flex size-6.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-4" strokeWidth={2.6} aria-hidden />
              </span>
            )}
            <span className={cn('block px-3 py-2.5 text-[15px] text-text', on ? 'font-semibold' : 'font-normal')}>{t.styles[value as AppStyleChoice]}</span>
          </button>
        );
      })}
    </div>
  );
}

// The standard look in small: a title, a card and two tiles, in its own colours.
function StandardPreview({ dark }: { dark: boolean }) {
  const [bg, card, ink, line] = dark ? ['#0F1012', '#1A1B1F', '#ECEDF0', '#2A2C31'] : ['#F3F4F8', '#FFFFFF', '#12141C', '#E3E5EC'];
  return (
    <span aria-hidden className="flex h-full flex-col gap-1.5 p-2.5" style={{ background: bg }}>
      <span className="block h-2 w-[45%] rounded-full" style={{ background: ink }} />
      <span className="flex flex-col gap-1.5 rounded-[10px] p-2" style={{ background: card }}>
        <span className="block h-1.5 w-[60%] rounded-full" style={{ background: line }} />
        <span className="block h-1.5 w-[85%] rounded-full" style={{ background: line }} />
      </span>
      <span className="flex gap-1.5"><span className="h-7 flex-1 rounded-[10px]" style={{ background: card }} /><span className="h-7 flex-1 rounded-[10px]" style={{ background: card }} /></span>
    </span>
  );
}

// The Sailor look in small: its welcome scene (day or night, as now); `painted`: Sailor 2's.
function SailorPreview({ painted }: { painted: boolean }) {
  return <WelcomeScene width={300} still painted={painted} className="-mt-6" />;
}

function Section({ title, children, plain = false }: { title: string; children: ReactNode; plain?: boolean }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="px-1 text-[13px] font-medium text-text-muted">{title}</h3>
      {plain ? children : <div className="overflow-hidden rounded-xl bg-surface-2">{children}</div>}
    </section>
  );
}

// A row of a list: what starts it, its content, what ends it; a hairline
// above all but the first. `selected`: the active profile's.
function Row({ start, end, children, onClick, first = false, selected = false, disabled = false, role }: {
  start?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
  onClick: () => void;
  first?: boolean;
  selected?: boolean;
  disabled?: boolean;
  role?: 'radio' | 'switch';
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? selected : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-start transition-colors duration-100 active:bg-surface-3',
        !first && 'border-t border-border',
        selected && role !== 'switch' && 'bg-surface-3',
        '[@media(hover:hover)]:hover:bg-surface-3',
      )}
    >
      {start}
      <span className="min-w-0 flex-1">{children}</span>
      {end}
    </button>
  );
}

// Home's avatar: opens the account sheet.
export function AccountButton({ lang }: { lang: AppLang }) {
  const [open, setOpen] = useState(false);
  const [balance, setBalance] = useState(false);
  const { active } = useProfiles();
  // The kids' theme's is the boards' 48.
  const sailor = useAppStyle() === 'sailor';
  return (
    <>
      <button type="button" aria-label={PROFILE_WORDS[lang].menuLabel} onClick={() => setOpen(true)} className="rounded-full transition-transform duration-100 active:scale-97">
        <Avatar entry={active} size={sailor ? 48 : 44} />
      </button>
      <AccountSheet open={open} onOpenChange={setOpen} lang={lang} onBalance={() => setBalance(true)} />
      <BalanceSheet open={balance} onOpenChange={setBalance} lang={lang} />
    </>
  );
}
