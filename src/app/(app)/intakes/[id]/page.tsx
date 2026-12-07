/*
 * Copyright 2026 叶森 (Sen Ye) - Original work
 * Copyright 2026 COTAPELU - Modifications and additions
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * This file is part of a derivative work based on the original MIT-licensed project.
 * Original author: 叶森 (Sen Ye) - Copyright 2026
 */
import { notFound } from "next/navigation";
import { getIntakeById } from "@/server/intakes/actions";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { loadLatestCheck } from "./_components/load-latest-check";
import { ConflictSection } from "./_components/conflict-section";
import { IntakeHeader } from "./_components/intake-header";
import { PartiesSection } from "./_components/parties-section";

export default async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [intake, session] = await Promise.all([getIntakeById(id), getSession()]);
  if (!intake) notFound();

  const opposing = intake.parties.filter((p) => p.role === "OPPOSING_PARTY");
  const thirdParty = intake.parties.filter((p) => p.role === "THIRD_PARTY");
  const latestCheckRaw = intake.conflictChecks[0] ?? null;
  const createdBy = await prisma.user.findUnique({
    where: { id: intake.createdById },
    select: { id: true, name: true }
  });

  const latestCheck = await loadLatestCheck(latestCheckRaw, session);

  return (
    <div className="space-y-6">
      <IntakeHeader intake={intake} createdByName={createdBy?.name} />

      {/* Kiểm tra xung đột */}
      <ConflictSection
        intakeId={intake.id}
        intakeClientName={intake.client?.name}
        intakeClientIdNumber={intake.client?.idNumber ?? undefined}
        opposingParties={opposing.map((p) => ({
          name: p.name,
          idNumber: p.idNumber ?? undefined
        }))}
        thirdParties={thirdParty.map((p) => ({
          name: p.name,
          idNumber: p.idNumber ?? undefined
        }))}
        latestCheck={latestCheck}
        canEditConclusion={intake.status !== "CONVERTED" && intake.status !== "DECLINED"}
      />

      <PartiesSection client={intake.client} opposing={opposing} thirdParty={thirdParty} />
    </div>
  );
}

