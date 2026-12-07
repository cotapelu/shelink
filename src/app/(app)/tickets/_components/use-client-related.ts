"use client";

import { useEffect, useState } from "react";
import { getClientById } from "@/server/clients/actions";
import type { TicketFormOption, TicketMatterOption } from "./ticket-form-schema";

interface ClientRelated {
  contacts: TicketFormOption[];
  matters: TicketMatterOption[];
}

const EMPTY: ClientRelated = { contacts: [], matters: [] };

async function fetchClientRelated(clientId: string): Promise<ClientRelated> {
  const client = await getClientById(clientId);
  if (!client) return EMPTY;
  return {
    contacts: client.contacts.map((c) => ({ id: c.id, name: c.name })),
    matters: client.matters.map((m) => ({
      id: m.id,
      label: m.internalCode ? `${m.internalCode} — ${m.title}` : m.title
    }))
  };
}

/** Nạp liên hệ + dự án của khách hàng đang chọn (cho 2 select phụ thuộc). */
export function useClientRelated(clientId: string | undefined) {
  const [related, setRelated] = useState<ClientRelated>(EMPTY);
  const [loadingRelated, setLoadingRelated] = useState(false);

  useEffect(() => {
    if (!clientId) {
      setRelated(EMPTY);
      return;
    }
    let cancelled = false;
    setLoadingRelated(true);
    fetchClientRelated(clientId)
      .then((result) => {
        if (!cancelled) setRelated(result);
      })
      .catch(() => {
        if (!cancelled) setRelated(EMPTY);
      })
      .finally(() => {
        if (!cancelled) setLoadingRelated(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  return { ...related, loadingRelated };
}
