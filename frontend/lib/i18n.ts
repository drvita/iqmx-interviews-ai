import { cookies, headers } from "next/headers";
import es from "@/dictionaries/es.json";

const dictionaries: Record<string, Record<string, string>> = {
  es,
};

export async function getLanguage(): Promise<string> {
  try {
    const cookieStore = await cookies();
    const cookieLang = cookieStore.get("lang")?.value;
    if (cookieLang === "es" || cookieLang === "en") {
      return cookieLang;
    }
  } catch (e) {
    // Handle cases where cookies() is called outside request context (e.g. static generation)
  }

  try {
    const headersList = await headers();
    const acceptLang = headersList.get("accept-language");
    if (acceptLang?.toLowerCase().startsWith("es")) {
      return "es";
    }
  } catch (e) {
    // Handle cases where headers() is called outside request context
  }

  return "en";
}

export async function getTranslator() {
  const lang = await getLanguage();
  const t = (key: string): string => {
    if (lang === "es") {
      return dictionaries.es[key] || key;
    }
    return key;
  };
  return { t, lang };
}
