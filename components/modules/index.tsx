"use client";

import type { ComponentType } from "react";
import { AssistantModule } from "./Assistant";
import { SkillSwapModule, LostLinkModule, KachraCashModule, AcheNakiModule } from "./ItemBoards";
import { NeedRadarModule } from "./NeedRadar";
import { ProoflyModule } from "./Proofly";
import { CloneCraftModule } from "./CloneCraft";
import { TimeCapsuleModule } from "./TimeCapsule";
import { ReverseWorldModule } from "./ReverseWorld";
import { WhatIfModule, ParallelMeModule } from "./WhatIfTools";
import { DreamMapModule } from "./DreamMap";
import { ObjectIQModule } from "./ObjectIQ";
import { ThenAndNowModule } from "./ThenAndNow";
import { BillBachaoModule } from "./BillBachao";
import { ScamLensModule } from "./ScamLens";
import { RefundRadarModule } from "./RefundRadar";
import { LineFreeModule } from "./LineFree";
import { FormRakshakModule } from "./FormRakshak";
import { SmartHubModule } from "./SmartHub";

export const MODULE_COMPONENTS: Record<string, ComponentType> = {
  bengalassist: AssistantModule,
  skillswap: SkillSwapModule,
  proofly: ProoflyModule,
  needradar: NeedRadarModule,
  clonecraft: CloneCraftModule,
  timecapsule: TimeCapsuleModule,
  lostlink: LostLinkModule,
  reverseworld: ReverseWorldModule,
  whatif: WhatIfModule,
  dreammap: DreamMapModule,
  parallelme: ParallelMeModule,
  objectiq: ObjectIQModule,
  thenandnow: ThenAndNowModule,
  billbachao: BillBachaoModule,
  scamlens: ScamLensModule,
  refundradar: RefundRadarModule,
  achenaki: AcheNakiModule,
  linefree: LineFreeModule,
  kachracash: KachraCashModule,
  formrakshak: FormRakshakModule,
  smartservices: SmartHubModule,
};
