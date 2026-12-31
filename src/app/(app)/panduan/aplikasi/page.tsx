import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page";
import { Card, CardHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Panduan Aplikasi" };

const DEVICES: { name: string; browser: string; steps: ReactNode[] }[] = [
  { name: "Android", browser: "Buka lewat Google Chrome", steps: [
    <>Buka <b>serahin.suraise.com</b>, lalu login.</>,
    <>Ketuk ikon titik tiga di kanan atas.</>,
    <>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</>,
    <>Ketuk <b>Instal</b>.</>,
  ] },
  { name: "iPhone dan iPad", browser: "Buka lewat Safari", steps: [
    <>Buka <b>serahin.suraise.com</b>, lalu login.</>,
    <>Ketuk ikon <b>Bagikan</b>, kotak dengan panah ke atas.</>,
    <>Gulir ke bawah, lalu pilih <b>Tambah ke Layar Utama</b>.</>,
    <>Ketuk <b>Tambah</b>.</>,
  ] },
  { name: "Komputer", browser: "Buka lewat Chrome atau Edge", steps: [
    <>Buka <b>serahin.suraise.com</b>.</>,
    <>Klik ikon <b>Instal</b> di ujung kanan kolom alamat.</>,
    <>Klik <b>Instal</b>.</>,
  ] },
];

export default function PanduanAplikasiPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Panduan Aplikasi" description="Pasang Serahin di layar utama supaya bisa dibuka seperti aplikasi biasa, tanpa Play Store atau App Store." />
      <div className="grid items-start gap-5 lg:grid-cols-3">
        {DEVICES.map((device) => (
          <Card key={device.name}>
            <CardHeader title={device.name} subtitle={device.browser} />
            <ol className="space-y-3 p-4 sm:p-5">
              {device.steps.map((step, index) => (
                <li key={index} className="flex gap-3 text-sm leading-6 text-sand-700 [&_b]:text-sand-900">
                  <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sun-200 text-xs font-extrabold text-sand-900">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </div>
  );
}
