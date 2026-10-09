import type { UploadImageToConversation } from '../domain';
import type { DocumentLang } from '../lib/useDocumentLang';
import { ensureConversation } from './conversation';
import { ApiError } from './rest/apiError';
import { createConversationImageUpload } from './rest/services/uploads';
import { uploadBinary } from './rest/uploadHttp';

export type UploadImageOptions = {
  file: File;
  // For the conversation, if this upload is what starts it.
  language: DocumentLang;
  onProgress?: (fraction: number) => void;
};

// Uploads an image into the current tutor conversation (creating it first if
// nothing has been asked yet). Two steps, like uploadPdf:
// createConversationImageUpload registers it with the conversation and
// returns its uid, then the raw bytes go up with that uid and the file name
// in headers. The tutor picks it up from there. Resolves to the upload's uid
// and the conversation it went to.
export async function uploadImageToConversation({ file, language, onProgress }: UploadImageOptions): Promise<{ uploadUid: string; conversationUid: string; data: UploadImageToConversation['Data'] | undefined }> {
  const conversationUid = await ensureConversation(language);

  const created = await createConversationImageUpload({ fileName: file.name, conversationUid }, {});
  if (created.error) {
    throw new ApiError(created.error.code, created.error.description);
  }

  const result = await uploadBinary<{ data?: UploadImageToConversation['Data'] }>({
    path: '/api/uploadImageToConversation',
    file,
    headers: {
      'g-fileid': created.data.uid,
      'g-filename': encodeURIComponent(file.name),
    },
    onProgress,
  });

  if (result.error) {
    throw result.error;
  }

  return { uploadUid: created.data.uid, conversationUid, data: result.data?.data };
}
