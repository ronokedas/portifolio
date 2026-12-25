import { BadgeCheck, FileWarning } from "lucide-react";
import { database } from "@/server/db";
import { verify } from "@/app/api/certificado/signature";
import { Readout, type QrPageProps } from "@/demos/vistoria/readout";
import { moment } from "@/demos/vistoria/time";
import { sites, services } from "@/demos/vistoria/rules";

export const metadata = {
  title: "Consultar certificado de exemplo",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Validate({ params }: QrPageProps) {
  const { codigo } = await params;
  const link = { path: "/demos/vistoria", action: "Experimentar vistorias" };
  if (codigo === "DEMO-01")
    return (
      <Readout
        {...link}
        title="Vistoria aprovada"
        icon={BadgeCheck}
        eyebrow="Demonstração sem validade"
        details={[
          ["Certificado", "DEMO-01 · versão 1"],
          ["Empresa fictícia", sites[0]],
          ["Ordem de serviço", "101 · " + services[0].name],
          ["Aprovação", "Administrador"],
        ]}
      >
        <p>
          Este cenário fixo ilustra a consulta de um certificado por QR. A
          página não acompanha as mudanças da sua sessão nem comprova uma
          vistoria real.
        </p>
      </Readout>
    );
  const result = codigo.startsWith("V1.")
    ? verify(codigo, database().secret)
    : ({ status: "invalid" } as const);
  if (result.status !== "valid")
    return (
      <Readout
        {...link}
        title={
          result.status === "expired"
            ? "Código expirado"
            : "Certificado não encontrado"
        }
        icon={FileWarning}
        eyebrow="Demonstração sem validade"
      >
        <p>
          {result.status === "expired"
            ? "A referência de exemplo podia ser consultada por uma hora."
            : "Confira o código ou abra novamente o QR gerado na demonstração."}
        </p>
      </Readout>
    );
  return (
    <Readout
      {...link}
      icon={BadgeCheck}
      eyebrow="Demonstração sem validade"
      title="Emissão de exemplo confirmada"
      details={[
        ["Referência", result.id.slice(0, 12)],
        ["Tipo", "Certificado de vistoria"],
        ["Emitido em", moment(result.start)],
        ["Consulta até", moment(result.end)],
      ]}
    >
      <p>
        A consulta confirma somente a emissão de uma referência fictícia. Dados
        do laudo, imagens e assinaturas não são enviados ao servidor. Horários
        de Brasília.
      </p>
    </Readout>
  );
}
