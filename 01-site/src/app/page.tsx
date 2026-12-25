import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Code2,
  Globe2,
  Star,
  Laptop,
  Workflow,
  Bot,
  Smartphone,
  Layers3,
  Package,
  FileText,
  ChartColumnBig,
  Users,
  Plus,
  MapPin,
  GitFork,
  CalendarCheck,
  MessageSquareText,
  ShoppingBag,
  ClipboardCheck,
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";
import {
  Nav,
  Chat,
  ZapIcon,
  HeroDemo,
  FloatingContact,
  ContactForm,
} from "@/components/actions";
import { base, url, git, address, maps } from "@/content/brand";
import { products } from "@/content/products";
import "./home.css";

export const metadata = { alternates: { canonical: url } };
const serviceList: [LucideIcon, string, string][] = [
  [
    FileText,
    "Notas e financeiro",
    "Ligue faturamento, vencimentos e conciliação.",
  ],
  [Package, "Estoque", "Saiba quando comprar e o que está parado."],
  [Users, "RH e ponto", "Organize escalas e acompanhe a jornada da equipe."],
  [
    ChartColumnBig,
    "Painéis e alertas",
    "Veja indicadores no momento em que mudam.",
  ],
  [
    Smartphone,
    "Aplicativos Android",
    "Leve as tarefas da equipe para o celular.",
  ],
  [Bot, "Automação com IA", "Faça a triagem de pedidos e encaminhe exceções."],
  [
    Workflow,
    "Integração de sistemas",
    "Evite digitar a mesma informação em dois lugares.",
  ],
  [
    Layers3,
    "Modernização",
    "Atualize o sistema antigo sem perder o histórico.",
  ],
];
const steps = [
  [
    "Conte o que precisa",
    "Escolha um tipo de sistema e monte o pedido com as sugestões. O orçamento é gratuito e sem compromisso.",
  ],
  [
    "Converse com Rosano",
    "Pelo WhatsApp, vamos entender seu ramo, quem usa o sistema e quais tarefas dão mais trabalho.",
  ],
  [
    "Combine o que será feito",
    "Definimos juntos o que a primeira versão precisa resolver, o prazo e quanto custará se você quiser continuar.",
  ],
  [
    "Veja seu sistema em ação",
    "Criamos uma versão sob medida e mostramos como realizar as tarefas que você descreveu.",
  ],
  [
    "Teste grátis por 60 dias",
    "O prazo começa quando liberamos seu acesso. Use o sistema com a equipe e compare o resultado com a rotina anterior.",
  ],
  [
    "Decida com calma",
    "Se fizer sentido, você aprova a contratação. Se preferir parar, o teste termina sem cobrança e sem renovação automática.",
  ],
];
const faq = [
  [
    "Quando começam os 60 dias grátis?",
    "Quando a versão personalizada estiver disponível para sua empresa usar. A conversa, o desenvolvimento e a apresentação não descontam dias do seu teste.",
  ],
  [
    "E se eu decidir não contratar?",
    "Você não paga nada pelo teste. Não há renovação automática. Só há cobrança se você aceitar a proposta para continuar.",
  ],
  [
    "O que posso avaliar nesses 60 dias?",
    "Escolha uma tarefa que hoje dá trabalho. Por exemplo, compare quantas cobranças sua equipe precisa conferir à mão antes e depois de usar o sistema. Observe também se ficou mais fácil encontrar erros e atender clientes.",
  ],
  [
    "Quanto custa desenvolver meu sistema?",
    "O orçamento é sob medida. O número de perfis, as integrações e o que precisa estar pronto na primeira versão fazem diferença. Conte como trabalha hoje e vamos definir um escopo.",
  ],
  [
    "Quanto tempo leva para ficar pronto?",
    "Depois de mapear as funções e as dependências, propomos um cronograma por etapas. Você pode validar as telas e os fluxos ao longo do desenvolvimento.",
  ],
  [
    "Já tenho um sistema. Vocês conseguem melhorá-lo?",
    "Sim. Avaliamos o código, as integrações e os dados disponíveis para indicar o que pode ser mantido e o que precisa mudar. Não envie senhas ou dados de clientes pelo formulário.",
  ],
  [
    "Como ficam a hospedagem e a manutenção?",
    "Podemos cuidar da publicação, da hospedagem e do suporte. Especificamos na proposta o que está incluído, os custos recorrentes e como solicitar mudanças.",
  ],
  [
    "Vocês atendem fora do Pará?",
    "Sim. Atendemos empresas de todo o Brasil por chamada de vídeo e WhatsApp, direto com quem desenvolve.",
  ],
  [
    "Quais são as formas de pagamento?",
    "As condições são definidas na proposta do seu projeto, antes da contratação. As demonstrações deste portfólio não cobram nada.",
  ],
];
const icons = [
  LayoutDashboard,
  ClipboardCheck,
  MessageSquareText,
  CalendarCheck,
  ShoppingBag,
];
const org = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "4D Tech - Sistemas",
  url,
  image: url + "/compartilhar.png",
  logo: url + "/marca-escura.svg",
  telephone: "+5591989340275",
  address: {
    "@type": "PostalAddress",
    streetAddress: "R. Pres. Costa e Silva - Cidade Nova",
    addressLocality: "Ananindeua",
    addressRegion: "PA",
    postalCode: "67130-545",
    addressCountry: "BR",
  },
  areaServed: "Brasil",
  sameAs: [git, maps],
};
function GoogleStars() {
  return (
    <span className="google-stars" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <Star key={n} />
      ))}
      <span className="partial-star">
        <Star />
        <span>
          <Star />
        </span>
      </span>
    </span>
  );
}

export default function Portfolio() {
  return (
    <div className="portfolio" id="inicio">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }}
      />
      <a href="#conteudo" className="skip">
        Pular para o conteúdo
      </a>
      <Nav />
      <main id="conteudo">
        <div className="hero" id="teste">
          <div className="mesh" aria-hidden="true" />
          <div className="wrap intro">
            <div className="promise">
              <div className="kicker">
                <span /> SOFTWARE SOB MEDIDA
              </div>
              <h1>
                Seu negócio.
                <br />
                <em>Seu sistema.</em>
              </h1>
              <p>
                Conte o que dá trabalho na sua empresa. Criamos um sistema sob
                medida e mostramos como ele funciona na sua rotina.
              </p>
              <div className="trial">
                <strong>Teste grátis por 60 dias</strong>
                <span>Sem compromisso. Você só paga se decidir contratar.</span>
              </div>
              <div className="herobuttons">
                <a href="#orcamento" className="btn green">
                  Quero meu sistema <ArrowRight size={18} />
                </a>
                <a href="#demos" className="btn blue">
                  <Play size={17} fill="currentColor" /> Ver demonstrações
                </a>
              </div>
              <div className="direct">
                <Code2 size={17} /> Fale direto com quem desenvolve.
              </div>
            </div>
            <HeroDemo />
          </div>
        </div>
        <div className="proof">
          <div className="wrap">
            <div>
              <Code2 />
              <div>
                <b>+10 anos</b>
                <small>de programação</small>
              </div>
            </div>
            <a href={maps} target="_blank" rel="noreferrer">
              <div>
                <b className="google-grade">
                  4,7 de 5 <GoogleStars />
                </b>
                <small>Avaliações no Google</small>
              </div>
            </a>
            <a href={git} target="_blank" rel="noreferrer">
              <GitFork />
              <div>
                <b>Desde 2017</b>
                <small>no GitHub de Rosano</small>
              </div>
            </a>
            <div>
              <Globe2 />
              <div>
                <b>Todo o Brasil</b>
                <small>atendimento online</small>
              </div>
            </div>
          </div>
        </div>
        <section className="block demos" id="demos">
          <div className="wrap">
            <div className="label">DEMONSTRAÇÕES</div>
            <div className="duo">
              <h2>Experimente por dentro.</h2>
              <p>
                Escolha um sistema e entre com um clique. Os dados são fictícios
                e você pode restaurá-los quando quiser.
              </p>
            </div>
            <div className="gallery">
              {products.map((p, i) => {
                const Icon = icons[i];
                return (
                  <article key={p.slug} className={"product p" + i}>
                    <a href={base + "/demos/" + p.slug}>
                      <div className="display">
                        <img
                          loading="lazy"
                          width="932"
                          height="586"
                          src={base + "/" + p.slug + ".webp"}
                          alt={"Painel de " + p.name}
                        />
                      </div>
                      <div className="desc">
                        <span className="kind">
                          <Icon size={16} />
                          {p.tag}
                        </span>
                        <h3>{p.name}</h3>
                        <p>{p.task}</p>
                        <small>
                          {p.features.join("  ·  ")}{" "}
                          <span> / Web · TypeScript</span>
                        </small>
                        <span className="actionlink">
                          Entrar na demonstração <ArrowRight size={18} />
                        </span>
                      </div>
                    </a>
                  </article>
                );
              })}
              <aside className="sixth">
                <Workflow size={37} />
                <h3>Seu processo é diferente?</h3>
                <p>
                  Mostre como a equipe trabalha hoje. Vamos pensar no sistema
                  que faz sentido para vocês.
                </p>
                <a className="btn paper" href="#orcamento">
                  Pedir orçamento <ArrowUpRight size={18} />
                </a>
              </aside>
            </div>
          </div>
        </section>
        <section className="block more" id="servicos">
          <div className="wrap">
            <div className="label">SERVIÇOS</div>
            <h2>Também criamos</h2>
            <div className="services">
              {serviceList.map(([Icon, title, copy]) => (
                <Chat
                  key={title}
                  kind="service"
                  subject={"Quero conversar sobre " + title.toLowerCase() + "."}
                >
                  <Icon />
                  <div>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                  <ArrowUpRight size={19} />
                </Chat>
              ))}
            </div>
          </div>
        </section>
        <section className="block process" id="processo">
          <div className="wrap split">
            <div>
              <div className="label">COMO TRABALHAMOS</div>
              <h2>Da sua ideia aos 60 dias de teste.</h2>
              <p>
                Antes de contratar, sua equipe pode usar o sistema e conferir se
                ele realmente resolve o problema.
              </p>
              <a className="actionlink" href="#orcamento">
                Pedir uma apresentação <ArrowRight size={18} />
              </a>
            </div>
            <ol>
              {steps.map(([step, detail], i) => (
                <li key={step}>
                  <span>0{i + 1}</span>
                  <div>
                    <h3>{step}</h3>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="block dark" id="sobre">
          <div className="wrap">
            <div className="label">NA PRÁTICA</div>
            <h2>O que já colocamos em operação</h2>
            <div className="stories">
              <article>
                <MessageSquareText />
                <h3>Cobranças recorrentes</h3>
                <p>
                  Em um sistema com mais de 120 clientes cadastrados, reunimos
                  vencimentos, lembretes por WhatsApp e acompanhamento pelo
                  Android.
                </p>
              </article>
              <article>
                <ClipboardCheck />
                <h3>Vistorias documentadas</h3>
                <p>
                  Ligamos proposta, agenda, checklist e aprovação ao financeiro.
                  O cliente pode conferir o documento por QR Code.
                </p>
              </article>
              <article>
                <Laptop />
                <h3>Monitoramento e alertas</h3>
                <p>
                  Conectamos indicadores em tempo real a regras de alerta. O
                  sistema avisa a equipe pelo WhatsApp quando é preciso agir.
                </p>
              </article>
            </div>
            <div className="team">
              <img
                loading="lazy"
                width="150"
                height="150"
                alt="Monograma 4D"
                src={base + "/icon-512.png"}
              />
              <div>
                <div className="label">QUEM SOMOS</div>
                <h2>Uma equipe em família, no Pará.</h2>
                <p>
                  Sou Rosano Silva de Souza, programador há mais de dez anos.
                  Minha esposa é formada em Engenharia de Software e trabalhamos
                  juntos na 4D Tech. De Ananindeua, atendemos empresas de todo o
                  Brasil, do desenho das primeiras telas ao suporte depois da
                  publicação.
                </p>
                <a
                  href={git}
                  target="_blank"
                  rel="noreferrer"
                  className="actionlink"
                >
                  Conheça meu GitHub <ArrowUpRight size={17} />
                </a>
              </div>
            </div>
          </div>
        </section>
        <section className="block reviews" id="avaliacoes">
          <div className="wrap split">
            <div>
              <div className="label">AVALIAÇÕES</div>
              <h2>O que dizem nossos clientes</h2>
              <p>Confira os relatos completos na ficha da 4D Tech no Google.</p>
              <a
                className="actionlink"
                href={maps}
                target="_blank"
                rel="noreferrer"
              >
                Ver avaliações no Google <ArrowUpRight size={18} />
              </a>
            </div>
            <div className="score">
              <strong>
                4,7 <span>/ 5</span>
              </strong>
              <GoogleStars />
              <p>Nota no Google em 25/12/2026</p>
              <small>
                <MapPin size={16} />
                {address}
              </small>
              <p>Horário no perfil · Aberto 24 horas</p>
              <a href={maps} target="_blank" rel="noreferrer">
                Como chegar ↗
              </a>
            </div>
          </div>
        </section>
        <section className="block faq" id="duvidas">
          <div className="wrap split">
            <div>
              <div className="label">DÚVIDAS</div>
              <h2>Antes de começar</h2>
            </div>
            <div>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus size={20} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="block budget" id="orcamento">
          <div className="wrap split">
            <div>
              <div className="label">ORÇAMENTO SOB MEDIDA</div>
              <h2>Qual tarefa você quer simplificar?</h2>
              <p>
                Monte seu pedido com alguns toques. Vamos enviar perguntas pelo
                WhatsApp para entender o seu negócio e preparar uma apresentação
                personalizada.
              </p>
              <p className="budget-trial">
                <strong>60 dias de uso gratuito.</strong> O teste começa quando
                liberamos seu acesso. Sem compromisso e sem cobrança automática.
              </p>
              <Chat origin="orcamento">
                <ZapIcon /> Falar no WhatsApp
              </Chat>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <div className="footcols">
            <div>
              <img
                className="mark"
                src={base + "/marca.svg"}
                alt="4D Tech - Sistemas"
                width="166"
                height="38"
              />
              <p>Atendimento online para todo o Brasil.</p>
              <a href={maps} target="_blank" rel="noreferrer">
                {address}
              </a>
            </div>
            <div>
              <a href="#teste">Experimentar o sistema ↑</a>
              <a href={git} target="_blank" rel="noreferrer">
                GitHub de Rosano ↗
              </a>
              <a href={maps} target="_blank" rel="noreferrer">
                Já é cliente? Avalie no Google ↗
              </a>
            </div>
            <Chat kind="qr-link" origin="rodape">
              <img
                width="100"
                height="100"
                loading="lazy"
                src={base + "/contato.svg"}
                alt="QR Code de contato"
              />
              <span>
                WhatsApp
                <br />
                <b>(91) 98934-0275</b>
              </span>
            </Chat>
          </div>
          <div className="legal">
            <small>© 4D Tech - Sistemas · Ananindeua, PA</small>
            <a href={base + "/privacidade"}>Privacidade</a>
            <a href={base + "/termos"}>Termos de uso</a>
          </div>
        </div>
      </footer>
      <FloatingContact />
    </div>
  );
}
