import type { UploadImageToConversation } from '../domain';
import type { DocumentLang } from '../lang';
import { ensureConversation } from './conversation';
import { requestSent } from '../lib/conversationEvents';
import { ApiError } from './rest/apiError';
import { createConversationImageUpload } from './rest/services/uploads';
import { uploadBinary } from './rest/uploadHttp';

export type UploadImageOptions = {
  // The image: a web File (its name its own), or on mobile a picked image's
  // Blob with its name.
  file: Blob;
  name?: string;
  // For the conversation, if this upload is what starts it.
  language: DocumentLang;
  onProgress?: (fraction: number) => void;
};

// Shared by the apps (the web's api/uploadImage re-exports it).
// Uploads an image into the current companion conversation (creating it first if
// nothing has been asked yet). Two steps, like uploadPdf:
// createConversationImageUpload registers it with the conversation and
// returns its uid, then the raw bytes go up with that uid and the file name
// in headers. The tutor picks it up from there. Resolves to the upload's uid
// and the conversation it went to.
export async function uploadImageToConversation({ file, name, language, onProgress }: UploadImageOptions): Promise<{ uploadUid: string; conversationUid: string; data: UploadImageToConversation['Data'] | undefined }> {
  const fileName = name ?? (file as File).name ?? 'image.jpg';
  const conversationUid = await ensureConversation(language);

  const created = await createConversationImageUpload({ fileName, conversationUid }, {});
  if (created.error) {
    throw new ApiError(created.error.code, created.error.description);
  }

  const result = await uploadBinary<{ data?: UploadImageToConversation['Data'] }>({
    path: '/api/uploadImageToConversation',
    file,
    headers: {
      'g-fileid': created.data.uid,
      'g-filename': encodeURIComponent(fileName),
    },
    onProgress,
  });

  if (result.error) {
    throw result.error;
  }

  return { uploadUid: created.data.uid, conversationUid, data: result.data?.data };
}

// An image sent to the companion, as every platform sends one: uploaded
// (its progress reported from 0 at each try; the platform clears it once
// this settles), counted as a new question once
// it's in (the chat reloads to have it; the companion answers it by itself);
// a failure asks the platform whether to try again (its message, its
// buttons). Resolves to the upload, or undefined if it was given up.
export async function sendImageToCompanion(
  options: UploadImageOptions & { askRetry: (err: unknown) => Promise<boolean> },
): Promise<Awaited<ReturnType<typeof uploadImageToConversation>> | undefined> {
  const { askRetry, onProgress, ...upload } = options;
  for (;;) {
    onProgress?.(0);
    try {
      const result = await uploadImageToConversation({ ...upload, onProgress });
      requestSent.emit();
      return result;
    } catch (err) {
      if (!(await askRetry(err))) return undefined;
    }
  }
}
