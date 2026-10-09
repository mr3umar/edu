import { createPdfUpload } from './rest/services/uploads';
import { ApiError } from './rest/apiError';
import { uploadBinary } from './rest/uploadHttp';

export type UploadPdfOptions = {
  file: File;
  onProgress?: (fraction: number) => void;
};

// Two steps: createPdfUpload registers the upload and returns its uid, then
// the raw file goes to /api/uploadPdf as application/octet-stream — same
// host/auth as listMyBooks (see rest/http.ts), with the upload's uid and the
// file name in headers since the body is pure bytes rather than a JSON
// envelope.
export async function uploadPdf({ file, onProgress }: UploadPdfOptions): Promise<unknown> {
  const created = await createPdfUpload({ fileName: file.name }, {});
  if (created.error) {
    throw new ApiError(created.error.code, created.error.description);
  }

  const result = await uploadBinary({
    path: '/api/uploadPdf',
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

  return result.data;
}
