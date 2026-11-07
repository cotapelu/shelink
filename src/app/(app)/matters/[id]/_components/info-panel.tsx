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
"use client";

import { useState } from "react";
import { matterCategoryLabel } from "@/lib/enums";
import { formatDate } from "@/lib/utils";
import type { MatterPayload, UserOption } from "./matter-detail-tabs";
import { TeamEditorDialog } from "./team-editor-dialog";
import { RelatedMattersField } from "./related-matters-field";
import { InfoRow, Pair, DelegationContracts } from "./info-panel-parts";
import { computeInfoPanelData, formatPeriod, KindRows, ClientNameLink, MonoId, OtherPartyRows, EditButton, ClaimCell, buildMatterMeta } from "./info-panel-data";

export { InfoRow, Pair } from "./info-panel-parts";

export function InfoPanel({
  matter,
  userOptions,
  contracts,
  canEditMatter,
  canManageRelatedMatters
}: {
  matter: MatterPayload;
  userOptions: UserOption[];
  /** v0.43 mục 1: hợp đồng ủy quyền = tệp tải lên ở giai đoạn tiếp nhận (duyệt), gắn với vụ án */
  contracts: { id: string; name: string }[];
  canEditMatter: boolean;
  canManageRelatedMatters: boolean;
}) {
  const [teamEditorOpen, setTeamEditorOpen] = useState(false);

  // Toàn bộ giá trị dẫn xuất gom ở hàm thuần (CYCLE-AUTO-74) để giảm complexity
  // của component và để test được phần mapping.
  const { lead, primaryClient, coLabel, clientIdNumber, otherParties, relatedMatters, kind } =
    computeInfoPanelData(matter);

  const period = (s: Date | null, e: Date | null) => formatPeriod(s, e, formatDate);

  const claimCell = <ClaimCell claimAmount={matter.claimAmount} />;

  return (
    <div className="h-full">
      {/* —— Thông tin vụ án: bảng rộng toàn phần, phân cột sáng-tối, mỗi hàng linh hoạt nhiều cột —— */}
      <section className="h-full rounded-lg border border-border bg-card">
        <header className="flex items-center justify-between border-b border-border px-4 py-2">
          <span className="text-[13px] font-medium">
            Thông tin cơ bản
            <span className="ml-1.5 font-mono text-[11px] font-normal tabular text-muted-foreground/70">
              ｜ {matter.firmCaseNo || matter.internalCode}
            </span>
          </span>
          {canEditMatter && <EditButton onClick={() => setTeamEditorOpen(true)} />}

        </header>
        <div className="overflow-hidden rounded-b-lg">
          {/* Hàng 1: thời gian tiếp nhận | loại vụ án */}
          <InfoRow>
            <Pair label="Thời gian tiếp nhận">
              {matter.intakeDate ? formatDate(matter.intakeDate) : "—"}
            </Pair>
            <Pair label="Loại vụ án">{matterCategoryLabel[matter.category]}</Pair>
          </InfoRow>
          {/* Hàng 2: phân nhánh theo loại —— tố tụng/trọng tài vs phi tố tụng/đặc biệt vs tư vấn */}
          <KindRows matter={matter} kind={kind} claimCell={claimCell} period={period} />
          {/* Hàng 3: luật sư chủ trì | nhân sự cộng tác */}
          <InfoRow>
            <Pair label="Luật sư chủ trì">{lead ? lead.user.name : "—"}</Pair>
            <Pair label="Nhân sự cộng tác">{coLabel}</Pair>
          </InfoRow>
          {/* Hàng 4: khách hàng | số giấy tờ */}
          <InfoRow>
            <Pair label="Khách hàng">
              <ClientNameLink client={primaryClient} />
            </Pair>
            <Pair label="Số giấy tờ">
              <MonoId value={clientIdNumber} />
            </Pair>
          </InfoRow>
          {/* Hàng 5: các bên khác của vụ án (mỗi người một hàng) */}
          <OtherPartyRows otherParties={otherParties} />
          {/* Hàng 6: hợp đồng ủy quyền */}
          <InfoRow>
            <Pair label="Hợp đồng ủy quyền" grow>
              <DelegationContracts contracts={contracts} />
            </Pair>
          </InfoRow>
          {/* Hàng 7: vụ án liên quan */}
          <InfoRow>
            <Pair label="Vụ án liên quan" grow>
              <RelatedMattersField
                matterId={matter.id}
                related={relatedMatters}
                canManage={canManageRelatedMatters}
              />
            </Pair>
          </InfoRow>
        </div>
      </section>

      {canEditMatter && <TeamEditorSection
          open={teamEditorOpen}
          onOpenChange={setTeamEditorOpen}
          matterId={matter.id}
          matterMeta={buildMatterMeta(matter)}

          currentOwnerId={matter.ownerId}
          currentMembers={matter.members.map((m) => ({
            userId: m.userId,
            role: m.role,
            name: m.user.name
          }))}
          userOptions={userOptions}
        />}
    </div>
  );
}

/** Dialog sửa đội ngũ — tách ra để InfoPanel giữ ≤120 dòng (CYCLE-AUTO-74) */
function TeamEditorSection(props: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  matterId: string;
  matterMeta: Record<string, unknown>;
  currentOwnerId: string;
  currentMembers: Array<{ userId: string; role: string; name: string }>;
  userOptions: UserOption[];
}) {
  return (
    <TeamEditorDialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      matterId={props.matterId}
      matterMeta={props.matterMeta as never}
      currentOwnerId={props.currentOwnerId ?? ""}
      currentMembers={props.currentMembers as never}
      userOptions={props.userOptions}
    />
  );
}
