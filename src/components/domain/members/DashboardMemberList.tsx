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

/**
 * Bản SAO CHÉP của `components/domain/genealogy/members/DashboardMemberList` đã được gỡ
 * (CYCLE-AUTO-84): cả hai thư mục nhân đôi nhau (md5 trùng khớp), gây ra
 * anti-pattern Shotgun Surgery (AGENTS/GOAL §3.2) và ~2900 dòng trùng lặp.
 *
 * File này giữ nguyên đường dẫn import cũ rồi ỦY QUYỆN cho bản gốc đã refactor
 * (cây `genealogy/members/` là bản đang được app dùng). Không xóa file để
 * không phá import path (nguyên tắc "KHÔNG XÓA CODE" — GOAL §5.1).
 */

export { default } from "@/components/domain/genealogy/members/DashboardMemberList";
export * from "@/components/domain/genealogy/members/DashboardMemberList";
