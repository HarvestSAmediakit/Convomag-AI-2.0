import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Safely parses JSON responses from the server.
 * If the response is not valid JSON (e.g. an HTML error page, a 404, or a server crash),
 * it returns a highly descriptive and human-friendly error instead of throwing "Unexpected token '<'".
 */
export async function safeReadJsonResponse(res: Response): Promise<any> {
  const contentType = res.headers.get("content-type") || "";
  let text = "";
  try {
    text = await res.text();
  } catch (err: any) {
    throw new Error(`Failed to read server response stream: ${err.message}`);
  }

  if (!contentType.includes("application/json")) {
    const trimmedText = text.trim();
    if (trimmedText.startsWith("<html") || trimmedText.startsWith("<!DOCTYPE") || trimmedText.includes("<head>")) {
      const titleMatch = text.match(/<title>([^<]*)<\/title>/i);
      const htmlTitle = titleMatch ? titleMatch[1].trim() : "Standard Web Page";
      
      // Provide actionable feedback based on common server outcomes
      let contextTip = "";
      if (res.status === 404) {
        contextTip = " - This endpoint does not exist. Check if server.ts contains the requested route.";
      } else if (res.status === 500) {
        contextTip = " - The backend server crashed. Please check the backend console/server logs.";
      } else if (res.status === 403 || res.status === 401) {
        contextTip = " - Unauthorized access. Ensure session keys/headers are configured.";
      }
      
      throw new Error(`Expected JSON but received HTML page [Status ${res.status}] ("${htmlTitle}")${contextTip}`);
    }
    
    const snippet = text.slice(0, 150).trim();
    throw new Error(`Expected JSON but received raw response [Status ${res.status}]: "${snippet || "(empty response)"}"`);
  }

  try {
    // Check for empty body
    if (!text.trim()) {
      return {};
    }
    return JSON.parse(text);
  } catch (err: any) {
    const snippet = text.slice(0, 150).replace(/[\r\n]+/g, " ").trim();
    throw new Error(`Malformed JSON response from server [Status ${res.status}]: "${snippet || "(empty)"}". Parsing failure: ${err.message}`);
  }
}

