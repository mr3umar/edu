import { getConversationLite } from './rest/services/conversations';
import { ApiError } from './rest/apiError';
import { API_BASE_URL } from './rest/http';

// An image the user sent in the conversation, for the image viewer.
export type ChatImage = {
  key: string;
  // The upload it came from; missing for one still uploading (shown from the
  // device meanwhile).
  uploadUid?: string;
  url: string;
  text?: string;
};

// Upload urls may come relative to the API's host.
export const resolveUploadUrl = (url: string) =>
  url.startsWith('/') && API_BASE_URL ? `${API_BASE_URL}${url}` : url;

// The images in the conversation, oldest first.
export async function loadConversationImages(conversationUid: string): Promise<ChatImage[]> {
  const result = await getConversationLite({ conversationUid }, {});
  if (result.error) {
    throw new ApiError(result.error.code, result.error.description);
  }
  return (result.data?.messages ?? []).flatMap(message =>
    message.type === 'user-uploaded-image' && message.userUpload?.type === 'image' && message.userUpload.url
      ? [{ key: message.uid, uploadUid: message.userUpload.uid, url: resolveUploadUrl(message.userUpload.url), text: message.userText }]
      : [],
  );
}
