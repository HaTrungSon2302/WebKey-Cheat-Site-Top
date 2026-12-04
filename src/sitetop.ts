export type SiteTopResult =
  | { ok: true; shortenedUrl: string }
  | { ok: false; message: string };

interface SiteTopApiResponse {
  status?: string;
  shortenedUrl?: string;
  message?: string;
}

export async function createSiteTopLink(targetUrl: string, apiToken: string): Promise<SiteTopResult> {
  const endpoint = `https://sitetop.net/api?url=${encodeURIComponent(targetUrl)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `SiteTop trả về mã lỗi HTTP ${response.status}. Vui lòng thử lại sau.`,
      };
    }

    const data = (await response.json()) as SiteTopApiResponse;
    if (data.status === "success" && typeof data.shortenedUrl === "string" && data.shortenedUrl.startsWith("http")) {
      return {
        ok: true,
        shortenedUrl: data.shortenedUrl,
      };
    }

    return {
      ok: false,
      message: data.message || "Không thể tạo link rút gọn từ SiteTop.",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi kết nối không xác định";
    return {
      ok: false,
      message: `Lỗi kết nối tới SiteTop: ${message}`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
