import React, { Suspense } from "react";
import { listPartnersAction } from "./actions";
import PartnersContainer from "./components/PartnersContainer";
import PartnersSkeleton from "./components/PartnersSkeleton";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PartnersAdminPage() {
  const { t } = await getTranslator();

  const initialPartners = await listPartnersAction({
    limit: 100,
    skip: 0,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {t("Partners Administration")}
        </h2>
        <p className="text-sm text-zinc-400">
          {t("Create, edit, and manage partner companies.")}
        </p>
      </div>

      <Suspense fallback={<PartnersSkeleton />}>
        <PartnersContainer initialPartners={initialPartners} />
      </Suspense>
    </div>
  );
}
