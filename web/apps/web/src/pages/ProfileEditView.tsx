import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProfileForm } from '../components/ProfileForm';
import { useEditProfile } from '@edu-ai/core/hooks/useEditProfile';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';

const COPY = {
  ar: { title: PROFILE_WORDS.ar.editTitle, save: PROFILE_WORDS.ar.save },
  en: { title: PROFILE_WORDS.en.editTitle, save: PROFILE_WORDS.en.save },
} as const;

// Edits the active profile: the account itself (updateMyInfo), or one of its
// additional profiles (updateUser).
export default function ProfileEditView() {
  const navigate = useNavigate();
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = COPY[lang];
  const done = () => navigate('/');
  // Loading and saving the active profile (core's, shared with the mobile app).
  const { user, email, formKey, waiting, loadError, save } = useEditProfile({ lang, onDone: done });

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={done} />

      {loadError ? (
        <main className="flex flex-1 items-center justify-center px-6 text-center text-[13.5px] text-danger-ink">{loadError}</main>
      ) : waiting ? (
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-text-faint" />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-[440px] flex-1 px-6 pb-16 pt-2">
          <ProfileForm
            // Re-seed when switching between profiles.
            key={formKey}
            initial={{ name: user?.name, birthdYear: user?.birthdYear, gender: user?.gender }}
            email={email}
            submitLabel={t.save}
            onSubmit={save}
          />
        </main>
      )}
    </div>
  );
}
