import { ApiError } from './rest/apiError';
import { uploadBinary } from './rest/uploadHttp';
import { createPdfUpload } from './rest/services/uploads';

// A book (a PDF) into the library, for every platform (moved from the web's
// api/uploadPdf). Two steps: createPdfUpload registers the upload and returns
// its uid, then the raw file goes to /api/uploadPdf as application/octet-stream
// (same host and auth as listMyBooks, see rest/http.ts), with the upload's uid
// and the file's name in headers since the body is pure bytes. The file is a
// Blob with its name beside it (a web File has its own; React Native sends a
// Blob, as api/uploadImage).
export type UploadPdfOptions = {
  file: Blob;
  name?: string;
  onProgress?: (fraction: number) => void;
};

export async function uploadPdf({ file, name, onProgress }: UploadPdfOptions): Promise<unknown> {
  const fileName = name ?? (file as File).name ?? 'book.pdf';
  const created = await createPdfUpload({ fileName }, {});
  if (created.error) {
    throw new ApiError(created.error.code, created.error.description);
  }
  const result = await uploadBinary({
    path: '/api/uploadPdf',
    file,
    headers: {
      'g-fileid': created.data.uid,
      'g-filename': encodeURIComponent(fileName),
    },
    onProgress,
  });
  if (result.error) throw result.error;
  return result.data;
}
