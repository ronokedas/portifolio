import { useState } from "react";
import { MessageCircle, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { Bars, Modal, Stats } from "@/demos/shared";
import {
  companies,
  type Contact,
  type Crm,
  prompts,
  replies,
  stages,
} from "./rules";
import { Confirm, Pager, type Screen, useFilter } from "./controls";
import ui from "./crm.module.css";

export function pipeline(data: Crm) {
  return stages.map((label) => ({
    label,
    value: data.contacts.filter((c) => c.stage === label).length,
  }));
}
export function Funnel({ data, run }: Screen) {
  const [editing, edit] = useState<Contact | "new">();
  const [removing, remove] = useState<Contact>();
  const [error, fail] = useState("");
  const { controls, matches, sort, key } = useFilter();
  const filtered = data.contacts.filter((c) => matches(c.name, c.stage));
  if (sort === "alpha")
    filtered.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const target = editing === "new" ? undefined : editing;
  const valid = companies.filter(
    (name) =>
      !data.contacts.some((c) => c.name === name && c.id !== target?.id),
  );
  return (
    <>
      <Stats items={pipeline(data)} />
      <section className="demo-card demo-stack">
        <div className="demo-row">
          <h2>Funil de clientes</h2>
          <button
            className="demo-btn primary"
            disabled={data.contacts.length === companies.length}
            onClick={() => {
              fail("");
              edit("new");
            }}
          >
            <Plus size={17} />
            Novo contato
          </button>
        </div>
        {data.contacts.length === companies.length && (
          <p className="demo-muted">
            Todas as empresas fictícias já estão cadastradas.
          </p>
        )}
        {controls(stages)}
        <Pager items={filtered} key={key}>
          {(c) => (
            <div key={c.id} className={ui.entry}>
              <span className={ui.avatar}>
                {c.name.slice(0, 2).toUpperCase()}
              </span>
              <strong>{c.name}</strong>
              <select
                aria-label={"Etapa de " + c.name}
                value={c.stage}
                onChange={(e) =>
                  run({ type: "contact", ...c, stage: e.target.value })
                }
              >
                {stages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
              <button
                className="demo-btn"
                aria-label={"Editar " + c.name}
                onClick={() => {
                  fail("");
                  edit(c);
                }}
              >
                <Pencil size={15} />
              </button>
              <button
                className="demo-btn danger"
                aria-label={"Excluir " + c.name}
                onClick={() => remove(c)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </Pager>
      </section>
      {editing && (
        <Modal
          title={target ? "Editar contato" : "Novo contato"}
          onClose={() => edit(undefined)}
        >
          <form
            className="demo-stack"
            onSubmit={(event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              const result = run({
                type: "contact",
                id: target?.id,
                name: String(fields.get("name")),
                stage: String(fields.get("stage")),
              });
              if (result) fail(result);
              else edit(undefined);
            }}
          >
            <label>
              Empresa fictícia
              <select name="name" defaultValue={target?.name} required>
                {valid.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              Etapa
              <select name="stage" defaultValue={target?.stage}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {error && (
              <p role="alert" className={ui.error}>
                {error}
              </p>
            )}
            <button className="demo-btn primary">Salvar contato</button>
          </form>
        </Modal>
      )}
      {removing && (
        <Confirm
          title="Excluir contato?"
          description={"A empresa " + removing.name + " sairá do funil."}
          onClose={() => remove(undefined)}
          confirm={() => run({ type: "remove", id: removing.id })}
          button="Confirmar exclusão"
        />
      )}
    </>
  );
}

export function Conversation({ data, role, run }: Screen) {
  const [id, select] = useState(1);
  const [prompt, ask] = useState(0);
  const [reply, answer] = useState(0);
  const customer = role === "Cliente";
  const thread = data.messages.filter((m) => m.contact === id);
  return (
    <div className="demo-grid">
      <section className="demo-stack demo-card">
        <div className="demo-row">
          <h2>Conversa</h2>
          <span className="demo-badge">Simulação local</span>
        </div>
        {customer ? (
          <strong>
            {data.contacts.find((c) => c.id === 1)?.name} · Atendimento
          </strong>
        ) : (
          <label>
            Empresa
            <select value={id} onChange={(e) => select(Number(e.target.value))}>
              {data.contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div
          className={ui.thread}
          role="log"
          aria-label="Histórico de conversa"
        >
          {!thread.length ? (
            <p className="demo-empty">Nenhuma conversa com esta empresa.</p>
          ) : (
            thread.map((m, i) => (
              <div
                key={i}
                className={
                  (m.author === "Cliente") === customer ? ui.own : undefined
                }
              >
                <small>
                  {m.author} · {m.time}
                </small>
                <p>{m.text}</p>
              </div>
            ))
          )}
        </div>
      </section>
      <div className="demo-stack">
        {!customer && (
          <section className="demo-card demo-stack">
            <h2>Respostas rápidas</h2>
            <label>
              Escolha uma resposta
              <select
                value={reply}
                onChange={(e) => answer(Number(e.target.value))}
              >
                {replies.map((r, i) => (
                  <option key={r} value={i}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <p>{replies[reply]}</p>
            <button
              className="demo-btn primary"
              onClick={() =>
                run({
                  type: "chat",
                  contact: id,
                  choice: reply,
                  incoming: false,
                })
              }
            >
              <Send size={17} />
              Simular resposta
            </button>
          </section>
        )}
        <section className="demo-card demo-stack">
          <h2>
            {customer ? "Falar com a equipe" : "Simular mensagem do cliente"}
          </h2>
          <label>
            Pergunta
            <select
              value={prompt}
              onChange={(e) => ask(Number(e.target.value))}
            >
              {prompts.map((p, i) => (
                <option key={p} value={i}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <p>{prompts[prompt]}</p>
          <button
            className="demo-btn"
            onClick={() =>
              run({ type: "chat", contact: id, choice: prompt, incoming: true })
            }
          >
            <MessageCircle size={17} />
            Simular mensagem
          </button>
          <p className="demo-muted">
            O assistente segue as regras do administrador. As mensagens ficam
            nesta aba.
          </p>
        </section>
      </div>
    </div>
  );
}

export function Bot({ data, run, go }: Screen) {
  return (
    <div className="demo-grid">
      <section className="demo-card demo-stack">
        <h2>Regras do assistente</h2>
        <p className="demo-muted">
          Escolha o que responder a cada pergunta. A alteração vale para novas
          mensagens.
        </p>
        {prompts.map((label, i) => (
          <label key={label}>
            {label}
            <select
              value={data.bot[i]}
              onChange={(event) =>
                run({
                  type: "bot",
                  prompt: i,
                  reply: Number(event.target.value),
                })
              }
            >
              <option value={-1}>Encaminhar para a equipe</option>
              {replies.map((r, id) => (
                <option value={id} key={r}>
                  {r}
                </option>
              ))}
            </select>
            <span className="demo-muted">
              {replies[data.bot[i]] || "Sem resposta automática"}
            </span>
          </label>
        ))}
        <button className="demo-btn primary" onClick={() => go("Conversas")}>
          Testar em Conversas
        </button>
      </section>
      <section className="demo-card demo-stack">
        <h2>Mensagens por origem</h2>
        <Bars
          items={["Cliente", "Assistente", "Atendimento", "Administrador"].map(
            (label) => ({
              label,
              value: data.messages.filter((m) => m.author === label).length,
            }),
          )}
        />
      </section>
    </div>
  );
}
