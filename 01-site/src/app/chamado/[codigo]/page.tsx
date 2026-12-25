import { Wrench, FileWarning } from "lucide-react";
import { Readout, type QrPageProps } from "@/demos/vistoria/readout";
import { scanDevice, clients } from "@/demos/campo/rules";

export const metadata = {
  title: "Abrir chamado de exemplo",
  robots: { index: false, follow: false },
};

export default async function Ticket({ params }: QrPageProps) {
  const { codigo } = await params;
  const device = scanDevice(codigo);
  if (!device)
    return (
      <Readout
        title="Equipamento não encontrado"
        eyebrow="Chamado de exemplo"
        path="/demos/campo"
        action="Conhecer a agenda"
        icon={FileWarning}
      >
        <p>
          Confira o código ou abra a agenda para explorar os equipamentos
          fictícios.
        </p>
      </Readout>
    );
  return (
    <Readout
      title={device.model}
      eyebrow="Equipamento de demonstração"
      path={"/demos/campo?equipamento=" + codigo}
      action="Abrir nova OS local"
      icon={Wrench}
      details={[
        ["Identificação", codigo],
        ["Cliente", clients[device.client - 1]],
        ["Local", device.area],
      ]}
    >
      <p>
        Entre na demonstração com o acesso preenchido e salve uma ordem de
        serviço para este equipamento fictício.
      </p>
      <p>
        As sessões são independentes. O chamado fica nesta aba e nenhum técnico
        real será acionado.
      </p>
    </Readout>
  );
}
