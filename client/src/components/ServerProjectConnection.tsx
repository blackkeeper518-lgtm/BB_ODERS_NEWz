import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Database } from "lucide-react";

type Project = "main" | "tracking" | "parcel" | "vault" | "chat";

export function ServerProjectConnection({ project, title, description }: { project: Project; title: string; description: string }) {
  const query = trpc.projects.tables.useQuery({ project }, { staleTime: 300_000, retry: false });
  const results = query.data?.results ?? [];
  return <Card className="border-white/10 bg-black/20 text-white">
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-sm"><Database className="h-4 w-4 text-cyan-300" />{title}</CardTitle>
      <p className="text-xs leading-5 text-white/55">{description}</p>
      <p className="text-[10px] text-cyan-100/55">รายการนี้เป็น catalog ของ table ที่ห้องนี้ใช้ · ไม่ได้ตรวจ credential และไม่ยิงข้อมูลจาก Supabase</p>
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {results.map(item => <div key={item.table} className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.025] p-2.5">
          <div className="min-w-0"><p className="truncate font-mono text-[11px] text-white/85">{item.table}</p><p className="mt-1 text-[10px] text-white/45">{item.label}</p>
          </div>
        </div>)}
        {!query.isLoading && !query.isError && !results.length ? <p className="text-xs text-white/45">ยังไม่มีรายการ table ใน catalog</p> : null}
        {query.isError ? <p className="text-xs text-red-200">โหลด catalog ไม่สำเร็จ: {query.error.message}</p> : null}
      </div>
    </CardContent>
  </Card>;
}
