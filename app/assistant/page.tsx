"use client";

import { ModuleHeader } from "@/components/ModuleHeader";
import { AssistantModule } from "@/components/modules/Assistant";

export default function AssistantPage() {
  return (
    <>
      <ModuleHeader slug="bengalassist" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <AssistantModule />
      </div>
    </>
  );
}
