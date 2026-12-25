import { Store, FileWarning } from "lucide-react";
import { Readout, type QrPageProps } from "@/demos/vistoria/readout";

export const metadata = {
  title: "Pix fictício — não pagável",
  robots: { index: false, follow: false },
};

export default async function Pix({ params }: QrPageProps) {
  const { codigo } = await params;
  if (codigo !== "DEMO-01")
    return (
      <Readout
        icon={FileWarning}
        eyebrow="Pix fictício — não pagável"
        title="Exemplo não encontrado"
        path="/demos/loja"
        action="Conhecer a loja"
      >
        <p>Confira o QR da loja demonstrativa.</p>
      </Readout>
    );
  return (
    <Readout
      icon={Store}
      eyebrow="Simulação com dados fictícios"
      title="Pix fictício — não pagável"
      path="/demos/loja"
      action="Simular uma compra na loja"
    >
      <p>
        Este QR abre apenas uma demonstração. Não contém chave Pix nem dados
        bancários. Nenhuma cobrança foi gerada.
      </p>
      <p>
        Para acompanhar o seu pedido, volte à aba da loja onde começou a compra
        e confirme a simulação. Em outro aparelho, você pode iniciar uma compra
        independente.
      </p>
    </Readout>
  );
}
