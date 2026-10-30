import type { CreateConversationImageUpload, CreatePdfUpload } from '../../../domain';
import { createRestService } from '../createRestService';

// Each upload is registered first; the uid these return then goes with the
// file's bytes (see uploadPdf / uploadImageToConversation).
export const createPdfUpload = createRestService<CreatePdfUpload>('createPdfUpload', (params) => {

  return {
    method: 'POST',
    path: `/api/createPdfUpload`,
    body: {
      params
    }
  };
});

export const createConversationImageUpload = createRestService<CreateConversationImageUpload>('createConversationImageUpload', (params) => {

  return {
    method: 'POST',
    path: `/api/createConversationImageUpload`,
    body: {
      params
    }
  };
});
