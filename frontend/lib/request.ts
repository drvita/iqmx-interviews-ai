interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  responseType?: "json" | "arrayBuffer" | "blob" | "text";
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, responseType = "json", ...rest } = options;

  // Read environment variable on the server side
  const baseUrl = process.env.NEXT_API_URL || "http://localhost:8000";

  // Clean trailing and leading slashes to form correct URL.
  // Bypass /api/ prefix if requesting static files under media/
  const cleanPath = path.replace(/^\//, "");
  const isApi = !cleanPath.startsWith("media/");
  const urlPath = isApi ? `api/${cleanPath}` : cleanPath;
  let url = `${baseUrl.replace(/\/$/, "")}/${urlPath}`;

  // Process query parameters
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const defaultHeaders: Record<string, string> = {};
  const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;
  if (!isFormData && responseType === "json") {
    defaultHeaders["Content-Type"] = "application/json";
  }

  // Add authorization token and forward client headers if running on server side
  if (typeof window === "undefined") {
    try {
      const { cookies, headers: getHeaders } = await import("next/headers");
      const cookieStore = await cookies();
      const token = cookieStore.get("auth_token")?.value;
      if (token) {
        defaultHeaders["Authorization"] = `Bearer ${token}`;
      }

      const headersList = await getHeaders();
      const clientIp = headersList.get("x-forwarded-for") || headersList.get("x-real-ip");
      const userAgent = headersList.get("user-agent");

      if (clientIp) {
        defaultHeaders["X-Forwarded-For"] = clientIp;
      }
      if (userAgent) {
        defaultHeaders["User-Agent"] = userAgent;
      }
    } catch (e) {
      // Ignore or log error if cookies/headers API is unavailable
    }
  }

  const fetchOptions: RequestInit = {
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    ...rest,
  };

  try {
    // console.log("[DEBUG] fetch", url, fetchOptions);
    const res = await fetch(url, fetchOptions);

    if (!res.ok) {
      let errorData;
      try {
        errorData = await res.json();
      } catch {
        errorData = { message: res.statusText };
      }
      const errMsg = errorData.detail
        ? (typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail))
        : errorData.message || `Request failed with status ${res.status}`;
      // if (path.startsWith("auth/me")) {
      //   console.log("[DEBUG] default headers", defaultHeaders);
      //   console.log("[request] Error:", url, errMsg);
      // }
      throw new Error(errMsg);
    }

    if (res.status === 204) {
      return {} as T;
    }

    if (responseType === "arrayBuffer") {
      return await res.arrayBuffer() as unknown as T;
    }
    if (responseType === "blob") {
      return await res.blob() as unknown as T;
    }
    if (responseType === "text") {
      return await res.text() as unknown as T;
    }

    return await res.json() as T;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unexpected network error occurred.");
  }
}
