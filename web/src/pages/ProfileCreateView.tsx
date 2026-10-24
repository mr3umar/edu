import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { ProfileForm } from '../components/ProfileForm';
import { createProfile } from '../api/profiles';
import { useSwitchProfile } from '../hooks/useSwitchProfile';

const COPY = {
  ar: {
    title: 'إضافة ملف شخصي',
    subtitle: 'لكل ملف شخصي كتبه ومحادثاته الخاصة، تحت حسابك نفسه.',
    create: 'إنشاء الملف الشخصي',
  },
  en: {
    title: 'Add profile',
    subtitle: 'Each profile keeps its own books and conversations, under your account.',
    create: 'Create profile',
  },
} as const;

export default function ProfileCreateView() {
  const navigate = useNavigate();
  const switchTo = useSwitchProfile();
  const t = COPY[document.documentElement.lang === 'en' ? 'en' : 'ar'];

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={() => navigate(-1)} />

      <main className="mx-auto w-full max-w-[440px] flex-1 px-6 py-10">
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
