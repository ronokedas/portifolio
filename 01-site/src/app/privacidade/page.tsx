import { address, url, whatsapp } from "@/content/brand";
import { Stop } from "@/components/actions";
import Info from "@/components/Info";
export const metadata = {
  title: "Privacidade e preferências",
  alternates: { canonical: url + "/privacidade" },
};
export default function Page() {
  return (
    <Info title="Privacidade e preferências">
      <p>
        Esta página explica como a 4D Tech - Sistemas, de Ananindeua, trata seus
        dados no portfólio. Versão 1 · 25 de dezembro de 2026.
      </p>
      <h2>Quem cuida dos dados</h2>
      <p>
        A 4D Tech - Sistemas é a controladora. Você pode falar com Rosano Silva
        de Souza pelo{" "}
        <a href={whatsapp("Quero tratar de uma questão de privacidade.")}>
          WhatsApp (91) 98934-0275
        </a>
        . Nosso endereço é {address}.
      </p>
      <h2>Explorar sem se cadastrar</h2>
      <p>
        Os exemplos usam dados fictícios e ficam na sessão do navegador. Evite
        inserir informações pessoais nas demos. Restaurar a demonstração apaga
        as mudanças locais daquele exemplo. Para conferir um certificado de
        teste em outro dispositivo, o serviço emite uma referência temporária,
        sem incluir nomes ou arquivos pessoais.
      </p>
      <p>
        Para melhorar o site, contamos visitas, ações nas demonstrações e
        cliques por dia e origem, sem criar um perfil de navegação. Respeitamos
        o sinal Do Not Track. As contagens não contêm nomes ou telefones. Usamos
        identificadores protegidos e temporários de rede para limitar abuso e
        proteger a operação, com base no interesse legítimo de segurança. Não
        usamos pixels de publicidade.
      </p>
      <h2>Orçamento e teste de mensagem</h2>
      <p>
        Para preparar o orçamento solicitado por você, registramos seu nome,
        telefone, categoria, descrição, origem, data e hora. A base é a
        realização de procedimentos preliminares à contratação a seu pedido. O
        retorno inclui uma confirmação automática pelo WhatsApp no número
        autorizado, com primeiro nome, número do pedido, tipo de projeto e temas
        das sugestões selecionadas. A descrição livre fica no painel privado. As
        perguntas ajudam a entender o negócio. Para responder diretamente ao
        Rosano, abra o link comercial e revise o texto antes de enviar. O
        atendimento é restrito ao assunto informado. Evite incluir informações
        sigilosas.
      </p>
      <p>
        No teste de WhatsApp, o envio de uma única mensagem ao seu próprio
        celular depende de consentimento. Registramos nome opcional, telefone,
        origem, demonstração, data, hora, versão do aviso e resultado técnico. O
        pedido fica no painel privado e, se os avisos estiverem ativos, Rosano
        recebe uma notificação. Não enviamos publicidade.
      </p>
      <h2>Compartilhamento e conservação</h2>
      <p>
        Os pedidos ficam em servidor de acesso restrito. Fornecedores de
        infraestrutura processam dados necessários à hospedagem e à proteção do
        serviço. O WhatsApp processa as conversas que você iniciar e os envios
        solicitados, segundo a{" "}
        <a href="https://www.whatsapp.com/legal/privacy-policy">
          política de privacidade da plataforma
        </a>
        , o que pode envolver tratamento no exterior. Links para Google e GitHub
        levam a serviços com políticas próprias.
      </p>
      <p>
        Excluímos pedidos de teste após 30 dias e orçamentos sem movimentação
        após 90 dias. Registros de auditoria do painel expiram em 90 dias. Podem
        incidir prazos legais específicos. Conservamos um identificador
        protegido do telefone bloqueado enquanto necessário para respeitar a
        preferência. Cópias restritas de segurança seguem o ciclo de descarte e
        uma restauração precisa respeitar bloqueios e exclusões.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Para consultar, corrigir ou excluir dados, pedir portabilidade ou
        informações de compartilhamento, contestar o tratamento ou revogar um
        consentimento, procure Rosano pelo contato acima. O atendimento é
        gratuito e pode exigir confirmação de identidade. Você também pode
        recorrer à ANPD.
      </p>
      <p>
        O bloqueio abaixo impede novos testes e retornos de orçamento pelo site.
        Para pedir a reversão ou a eliminação dos registros anteriores, fale com
        Rosano.
      </p>
      <Stop />
    </Info>
  );
}
