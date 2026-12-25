import { base, url, whatsapp } from "@/content/brand";
import Info from "@/components/Info";
export const metadata = {
  title: "Termos de uso",
  alternates: { canonical: url + "/termos" },
};
export default function Page() {
  return (
    <Info title="Termos de uso">
      <p>
        25 de dezembro de 2026 · Este portfólio apresenta o trabalho da 4D Tech
        - Sistemas. Você pode experimentar os exemplos gratuitamente e sem
        compromisso.
      </p>
      <h2>O que é simulado</h2>
      <p>
        As empresas, transações, documentos e equipes dentro das demonstrações
        são fictícios. As senhas preenchidas permitem explorar perfis de
        exemplo. Os comprovantes e certificados não têm validade fiscal ou
        jurídica. O Pix demonstrativo não realiza pagamento. Não use os exemplos
        para gerir dados reais.
      </p>
      <h2>O que chega à equipe</h2>
      <p>
        Ao pedir um orçamento pelo formulário, você envia uma solicitação à
        equipe e autoriza uma confirmação automática pelo WhatsApp no número
        informado. Ao abrir um link do WhatsApp, você decide se vai enviar a
        mensagem. Quando oferecido, o teste de WhatsApp exige autorização
        específica para seu próprio número. É proibido cadastrar terceiros sem
        permissão ou tentar realizar disparos.
      </p>
      <h2>60 dias grátis para testar seu sistema</h2>
      <p>
        A conversa inicial, o orçamento e a apresentação são sem compromisso.
        Combinamos a primeira versão com você. A partir da liberação do acesso
        ao sistema personalizado, sua empresa pode usá-lo por 60 dias sem pagar
        nada. O tempo de desenvolvimento não consome dias de teste.
      </p>
      <p>
        Não existe renovação automática. Se você não contratar, o teste termina
        sem cobrança. Para continuar, você precisa aceitar a proposta com os
        valores e as condições de uso.
      </p>
      <h2>Como funciona a contratação</h2>
      <p>
        As demonstrações ilustram possibilidades. As funções, os prazos,
        valores, a hospedagem e o suporte do seu projeto dependem de proposta
        específica acordada entre as partes.
      </p>
      <p>
        Leia nosso <a href={base + "/privacidade"}>aviso de privacidade</a> ou{" "}
        <a href={whatsapp()}>converse com Rosano</a> em caso de dúvida.
      </p>
    </Info>
  );
}
