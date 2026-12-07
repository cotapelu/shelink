/*
 * Khối "Các bên" của trang chi tiết tiếp nhận: khách hàng / đối phương / người thứ ba.
 */
import Link from "next/link";
import { Users } from "lucide-react";
import { clientTypeLabel } from "@/lib/enums";
import type { ReactNode } from "react";

type Party = { id: string; name: string; idNumber: string | null };
type PartyClient = { id: string; name: string; type: string } | null;

export function PartiesSection({
  client,
  opposing,
  thirdParty
}: {
  client: PartyClient;
  opposing: Party[];
  thirdParty: Party[];
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
        <Users className="h-4 w-4 text-primary" />
        Các bên
      </h2>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Column title="Khách hàng" color="#5B8DEF">
          {client ? (
            <PartyCard name={client.name} sub={clientTypeLabel[client.type as keyof typeof clientTypeLabel] ?? client.type} href={`/clients/${client.id}`} />
          ) : (
            <Empty />
          )}
        </Column>
        <Column title="Bên đối phương" color="#FB923C">
          {opposing.length === 0
            ? <Empty />
            : opposing.map((p) => <PartyCard key={p.id} name={p.name} sub={p.idNumber ?? undefined} />)}
        </Column>
        <Column title="Người thứ ba" color="#9B7BF7">
          {thirdParty.length === 0
            ? <Empty />
            : thirdParty.map((p) => <PartyCard key={p.id} name={p.name} sub={p.idNumber ?? undefined} />)}
        </Column>
      </div>
    </section>
  );
}

function Column({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function PartyCard({ name, sub, href }: { name: string; sub?: string; href?: string }) {
  const inner = (
    <div className="rounded-md border border-border bg-background px-3 py-2">
      <div className="truncate text-sm font-medium">{name}</div>
      {sub && <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
  return href ? (
    <Link href={href} className="block transition-colors hover:opacity-80">
      {inner}
    </Link>
  ) : (
    inner
  );
}

function Empty() {
  return (
    <div className="rounded-md border border-dashed border-border py-2 text-center text-[11px] text-muted-foreground">
      —
    </div>
  );
}
