import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { ProfileForm } from '../components/ProfileForm';
import { createProfile } from '@edu-ai/core/api/profiles';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { useSwitchProfile } from '../hooks/useSwitchProfile';

const COPY = {
  ar: { title: PROFILE_WORDS.ar.addTitle, subtitle: PROFILE_WORDS.ar.addSubtitle, create: PROFILE_WORDS.ar.create },
  en: { title: PROFILE_WORDS.en.addTitle, subtitle: PROFILE_WORDS.en.addSubtitle, create: PROFILE_WORDS.en.create },
} as const;

export default function ProfileCreateView() {
  const navigate = useNavigate();
  const switchTo = useSwitchProfile();
  const t = COPY[document.documentElement.lang === 'en' ? 'en' : 'ar'];

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={() => navigate(-1)} />

      <main className="mx-auto w-full max-w-[440px] flex-1 px-6 pb-16 pt-2">
        <p className="mb-5 text-[13.5px] leading-relaxed text-text-muted">{t.subtitle}</p>
        <ProfileForm
          requireAll
          submitLabel={t.create}
          onSubmit={async values => {
            // requireAll guarantees every field is set.
            const uid = await createProfile({
              name: values.name!,
              birthdYear: values.birthdYear!,
              gender: values.gender!,
            });
            switchTo(uid);
          }}
        />
      </main>
    </div>
  );
}
