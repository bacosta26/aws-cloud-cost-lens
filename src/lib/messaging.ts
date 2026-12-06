import { MessageRequest, MessageResponse } from "@/types";

/**
 * Send a message to the background service worker and await its response.
 */
export async function sendMessage(
  request: MessageRequest
): Promise<MessageResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(request, (response: MessageResponse) => {
      if (chrome.runtime.lastError) {
        resolve({
          success: false,
          error: chrome.runtime.lastError.message ?? "Unknown error",
        });
      } else {
        resolve(response);
      }
    });
  });
}
