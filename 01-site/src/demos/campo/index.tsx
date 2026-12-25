"use client";
import { useRef, useState } from "react";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Plus,
  QrCode,
  UserRound,
  Wrench,
} from "lucide-react";
import {
  Bars,
  Modal,
  ModuleNav,
  Stats,
  useDemo,
  useDemoState,
} from "@/demos/shared";
import { dayAt, dateLabel } from "../vistoria/time";
import { Directory, Evidence, Scan, Timeline } from "../vistoria/widgets";
import ui from "../vistoria/operations.module.css";
import {
  BookingForm,
  EditForm,
  Signature,
  deviceLabel,
  type RecordForm,
  type ScheduleChoice,
} from "./forms";
import {
  apply,
  active,
  availableWindows,
  canView,
  clock,
  codeOf,
  fieldSeed,
  register,
  scanDevice,
  technicians,
  clients,
  type Action,
  type Registry,
  type Order,
} from "./rules";

const menus: Record<string, string[]> = {
  Gestor: ["Ordens de serviço", "Agenda", "Clientes", "Equipamentos", "Painel"],
  Atendente: ["Ordens de serviço", "Agenda", "Clientes", "Equipamentos"],
  Técnico: ["Ordens de serviço", "Agenda", "Equipamentos"],
  Cliente: ["Meus atendimentos", "Equipamentos"],
};
type Dialog =
  | {
      type: "book" | "edit" | "cancel" | "qr";
      device?: number;
      slot?: ScheduleChoice;
    }
  | RecordForm;

export default function Campo({ role }: { role: string }) {
  const { setRole, toast, complete } = useDemo();
  const [state, save] = useDemoState(() => fieldSeed());
  const [today] = useState(() => dayAt(Date.now()));
  const [date, selectDate] = useState(today);
  const [professional, selectProfessional] = useState("");
  const [tab, selectTab] = useState("");
  const [selected, pick] = useState(241);
  const [query, search] = useState("");
  const [dialog, open] = useState<Dialog | undefined>(() => {
    const found = scanDevice(
      new URLSearchParams(window.location.search).get("equipamento"),
    );
    return found ? { type: "book", device: found.id } : undefined;
  });
  const [error, fail] = useState("");
  const detail = useRef<HTMLElement>(null);
  const canBook = role === "Gestor" || role === "Atendente";
  const canWork = role === "Gestor" || role === "Técnico";
  const customer = role === "Cliente",
    tech = role === "Técnico";
  const items = menus[role];
  const current = items.includes(tab) ? tab : items[0];
  const list = state.orders.filter((o) => canView(state, o, role));
  const row = list.find((o) => o.id === selected) ?? list[0];
  const account = (id: number) =>
    state.customers.find((c) => c.id === id)!.name;
  const device = (id: number) => state.devices.find((d) => d.id === id)!;
  const owner = (order: Order) => account(device(order.device).client);
  const hour = (order: Order) =>
    clock(order.start) + " – " + clock(order.start + order.duration);
  const planned = list.filter((o) => active(o));
  const show = (value?: Dialog) => {
    if (
      dialog?.type === "book" &&
      dialog.device &&
      window.location.search.includes("equipamento=")
    ) {
      const address = new URL(window.location.href);
      address.searchParams.delete("equipamento");
      window.history.replaceState(
        window.history.state,
        "",
        address.pathname + address.search + address.hash,
      );
    }
    fail("");
    open(value);
  };
  function choose(id: number) {
    fail("");
    pick(id);
    selectTab(items[0]);
    requestAnimationFrame(() => {
      detail.current?.focus({ preventScroll: true });
      if (
        window.matchMedia("(max-width:1120px)").matches ||
        current !== items[0]
      )
        detail.current?.scrollIntoView({ block: "start" });
    });
  }
  function run(action: Action) {
    try {
      const updated = apply(state, row?.id ?? 0, role, action, Date.now());
      save(updated);
      show();
      if (action.type === "book") choose(state.next);
      if (action.type === "close") complete();
      toast(
        updated.orders
          .find((o) => o.id === (action.type === "book" ? state.next : row?.id))
          ?.log.at(-1)?.text ?? "Ordem atualizada.",
      );
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "Não foi possível atualizar esta ordem.";
      fail(message);
      if (!dialog) toast(message);
    }
  }
  function submit(operation: Registry) {
    try {
      save(register(state, role, operation));
      show();
      search("");
      toast(
        operation.type.startsWith("remove")
          ? "Cadastro excluído."
          : "Cadastro salvo.",
      );
    } catch (e) {
      fail(e instanceof Error ? e.message : "Confira o cadastro.");
    }
  }

  const add = canBook ? (
    <button className="demo-btn primary" onClick={() => show({ type: "book" })}>
      <Plus size={16} aria-hidden />
      Nova OS
    </button>
  ) : null;
  const summary = (
    <Stats
      items={[
        {
          label: "Em atendimento",
          value: list.filter((o) => o.stage === "Em visita").length,
        },
        {
          label: "Pendentes hoje",
          value: planned.filter((o) => o.day === today).length,
          hint: planned.filter((o) => o.day < today).length + " em atraso",
        },
        {
          label: "Concluídas",
          value: list.filter((o) => o.stage === "Concluída").length,
        },
      ]}
    />
  );
  const names = tech ? [technicians[0]] : technicians;
  const showDate = tech ? technicians[0] : professional;
  const matches = (value: string) =>
    value
      .toLocaleLowerCase("pt-BR")
      .includes(query.trim().toLocaleLowerCase("pt-BR"));
  const filteredDevices = state.devices
    .filter((d) =>
      customer
        ? d.client === 1
        : tech
          ? list.some((o) => o.device === d.id)
          : true,
    )
    .filter((d) =>
      matches([deviceLabel(d), account(d.client), d.id].join(" ")),
    );
  const filteredClients = state.customers.filter((c) => matches(c.name));
  return (
    <div className="demo-stack">
      <ModuleNav
        items={items}
        active={current}
        onChange={(name) => {
          fail("");
          search("");
          selectTab(name);
        }}
      />
      {current === items[0] && (
        <>
          {summary}
          <div className={ui.pane}>
            <div className="demo-stack">
              <section
                className="demo-card demo-stack"
                aria-label="Detalhes da OS"
                tabIndex={-1}
                ref={detail}
              >
                {!row ? (
                  <p className="demo-empty">Não há ordens neste perfil.</p>
                ) : (
                  <>
                    <div className="demo-row">
                      <span className={ui.stamp}>
                        OS {row.id} · {row.service}
                      </span>
                      <span className="demo-badge">{row.stage}</span>
                    </div>
                    <h2>{owner(row)}</h2>
                    <div className={ui.split}>
                      <span>
                        <CalendarDays size={17} aria-hidden />{" "}
                        {dateLabel(row.day)}
                        <br />
                        <b>{hour(row)}</b>
                      </span>
                      <span>
                        <UserRound size={17} aria-hidden /> Profissional
                        <br />
                        <b>{row.tech}</b>
                      </span>
                    </div>
                    <div className="demo-row">
                      <Wrench size={17} aria-hidden />
                      <strong>{deviceLabel(device(row.device))}</strong>
                    </div>
                    {row.stage === "Em visita" && (
                      <>
                        {canWork ? (
                          <div className={ui.panel + " demo-stack"}>
                            <h3>Registro da visita</h3>
                            <div className={ui.buttons}>
                              {!row.photo && (
                                <button
                                  className="demo-btn"
                                  onClick={() => run({ type: "photo" })}
                                >
                                  <Camera size={16} aria-hidden />
                                  Anexar foto de exemplo
                                </button>
                              )}
                              {!row.updated && (
                                <button
                                  className="demo-btn"
                                  onClick={() => run({ type: "update" })}
                                >
                                  Registrar ajuste
                                </button>
                              )}
                            </div>
                            {row.updated && <strong>Ajuste realizado</strong>}
                            {row.photo && <Evidence />}
                            {row.signed ? (
                              <div className="demo-row">
                                <CheckCircle2 size={18} aria-hidden />
                                Assinatura de treino registrada
                                <button
                                  className="demo-btn"
                                  onClick={() => run({ type: "clear" })}
                                >
                                  Remover assinatura
                                </button>
                              </div>
                            ) : (
                              <Signature
                                key={row.id}
                                sign={() => run({ type: "sign" })}
                              />
                            )}
                          </div>
                        ) : (
                          <p className={ui.panel}>
                            {row.tech} está no local.{" "}
                            {row.updated
                              ? "O ajuste foi realizado."
                              : "Aguarde a atualização da equipe."}
                          </p>
                        )}
                        {!customer && (
                          <div className={ui.buttons}>
                            <button
                              className="demo-btn primary"
                              onClick={() => run({ type: "close" })}
                            >
                              Concluir visita
                            </button>
                            {!canWork && (
                              <button
                                className="demo-btn"
                                onClick={() => {
                                  fail("");
                                  setRole("Gestor");
                                }}
                              >
                                Trocar para Gestor
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                    {row.stage === "Concluída" && (
                      <div className={ui.panel + " demo-stack"}>
                        <h3>
                          <CheckCircle2 size={18} aria-hidden /> Visita
                          concluída
                        </h3>
                        <p>
                          Foto e assinatura de treino registradas.{" "}
                          {customer
                            ? "O atendimento já está no seu histórico."
                            : row.tech + " está livre neste horário."}
                        </p>
                        {row.photo && <Evidence />}
                        {!customer && device(row.device).client === 1 && (
                          <button
                            className="demo-btn"
                            onClick={() => {
                              pick(row.id);
                              setRole("Cliente");
                            }}
                          >
                            Ver como Cliente
                          </button>
                        )}
                      </div>
                    )}
                    {["Agendada", "Confirmada"].includes(row.stage) && (
                      <>
                        <div className={ui.buttons}>
                          {row.stage === "Agendada" && !tech && (
                            <button
                              className="demo-btn"
                              onClick={() => run({ type: "confirm" })}
                            >
                              Confirmar visita
                            </button>
                          )}
                          {canBook && !row.reminder && (
                            <button
                              className="demo-btn"
                              onClick={() => run({ type: "remind" })}
                            >
                              Simular lembrete
                            </button>
                          )}
                          {canWork && (
                            <button
                              className="demo-btn primary"
                              onClick={() => run({ type: "start" })}
                            >
                              Iniciar visita
                            </button>
                          )}
                        </div>
                        {row.reminder && (
                          <span className="demo-badge">
                            Lembrete simulado · nenhum envio
                          </span>
                        )}
                      </>
                    )}
                    {canBook && active(row) && (
                      <div className={ui.buttons}>
                        {row.stage !== "Em visita" && (
                          <button
                            className="demo-btn"
                            onClick={() => show({ type: "edit" })}
                          >
                            Editar / reagendar
                          </button>
                        )}
                        {(row.stage !== "Em visita" || role === "Gestor") && (
                          <button
                            className="demo-btn danger"
                            onClick={() => show({ type: "cancel" })}
                          >
                            Cancelar OS
                          </button>
                        )}
                      </div>
                    )}
                    {error && !dialog && (
                      <p role="alert" className={ui.notice}>
                        {error}
                      </p>
                    )}
                  </>
                )}
              </section>
              {row && <Timeline key={row.id} events={row.log} />}
            </div>
            <div className="demo-stack">
              <Directory
                key={role}
                name="OS"
                current={row?.id}
                rows={list.map((o) => ({
                  id: o.id,
                  label: owner(o),
                  detail:
                    "#" +
                    o.id +
                    " · " +
                    dateLabel(o.day) +
                    " · " +
                    clock(o.start) +
                    " · " +
                    o.tech,
                  stage: active(o) && o.day < today ? "Em atraso" : o.stage,
                }))}
                onPick={choose}
                extra={add}
              />
              {!customer && (
                <section className="demo-card demo-stack">
                  <h3>Horários ocupados hoje</h3>
                  <Bars
                    items={names.map((name) => ({
                      label: name,
                      value: planned.filter(
                        (o) => o.tech === name && o.day === today,
                      ).length,
                    }))}
                  />
                  <button
                    className="demo-btn"
                    onClick={() => {
                      selectDate(today);
                      selectTab("Agenda");
                    }}
                  >
                    Ver agenda
                  </button>
                </section>
              )}
            </div>
          </div>
        </>
      )}
      {current === "Agenda" && (
        <>
          <section className="demo-card demo-stack">
            <div className="demo-row">
              <h2>Agenda por profissional</h2>
              {add}
            </div>
            <div className={ui.split}>
              <label>
                Dia da agenda
                <input
                  type="date"
                  value={date}
                  onChange={(e) => selectDate(e.target.value)}
                />
              </label>
              {!tech && (
                <label>
                  Profissional
                  <select
                    value={professional}
                    onChange={(e) => selectProfessional(e.target.value)}
                  >
                    <option value="">Toda a equipe</option>
                    {names.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <p className="demo-muted">
              Visitas pendentes · horário de Brasília. A conclusão ou o
              cancelamento libera o horário.
            </p>
          </section>
          {names
            .filter((name) => !showDate || name === showDate)
            .map((name) => {
              const entries = planned
                .filter((o) => o.tech === name && o.day === date)
                .sort((a, b) => a.start - b.start);
              const free = availableWindows(list, date, name);
              return (
                <section key={name} className="demo-card demo-stack">
                  <h3>{name}</h3>
                  {entries.length ? (
                    entries.map((o) => (
                      <button
                        key={o.id}
                        className={ui.line}
                        onClick={() => choose(o.id)}
                      >
                        <span>
                          <strong>
                            {hour(o)} · {owner(o)}
                          </strong>
                          <small>
                            OS {o.id} · {o.service}
                          </small>
                        </span>
                        <span className="demo-badge">{o.stage}</span>
                      </button>
                    ))
                  ) : (
                    <p className="demo-empty">
                      {date ? "Agenda livre." : "Escolha uma data."}
                    </p>
                  )}
                  {date >= today && free.length > 0 && (
                    <div className={ui.buttons}>
                      <strong>Horários livres</strong>
                      {free.map(({ start, end }) =>
                        canBook ? (
                          <button
                            key={start}
                            className="demo-btn"
                            aria-label={
                              "Agendar com " + name + " às " + clock(start)
                            }
                            onClick={() =>
                              show({
                                type: "book",
                                slot: {
                                  tech: name,
                                  day: date,
                                  start,
                                  duration: Math.min(60, end - start),
                                },
                              })
                            }
                          >
                            <Plus size={15} aria-hidden />
                            {clock(start)} – {clock(end)}
                          </button>
                        ) : (
                          <span key={start} className="demo-badge">
                            {clock(start)} – {clock(end)}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                </section>
              );
            })}
        </>
      )}
      {current === "Painel" && (
        <>
          {summary}
          <div className="demo-grid">
            <section className="demo-card demo-stack">
              <h2>Visitas por situação</h2>
              <Bars
                items={[
                  "Agendada",
                  "Confirmada",
                  "Em visita",
                  "Concluída",
                  "Cancelada",
                ].map((stage) => ({
                  label: stage,
                  value: list.filter((o) => o.stage === stage).length,
                }))}
              />
            </section>
            <section className="demo-card demo-stack">
              <h2>Minutos em agenda</h2>
              <Bars
                items={names.map((name) => ({
                  label: name,
                  value: planned
                    .filter((o) => o.tech === name)
                    .reduce((sum, o) => sum + o.duration, 0),
                }))}
              />
            </section>
          </div>
        </>
      )}
      {current === "Clientes" && (
        <>
          <section className="demo-card demo-stack">
            <div className="demo-row">
              <h2>Clientes</h2>
              {state.customers.length < clients.length ? (
                <button
                  className="demo-btn primary"
                  onClick={() => show({ type: "customer" })}
                >
                  Novo cliente
                </button>
              ) : (
                <span>Todos os clientes de exemplo cadastrados</span>
              )}
            </div>
            <input
              type="search"
              placeholder="Buscar cliente"
              aria-label="Buscar cliente"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {!filteredClients.length && (
              <p className="demo-empty">Nenhum cliente encontrado.</p>
            )}
            {filteredClients.map((c) => (
              <div key={c.id} className={ui.line}>
                <span>
                  <strong>{c.name}</strong>
                  <small>
                    {state.devices.filter((d) => d.client === c.id).length}{" "}
                    equipamentos ·{" "}
                    {
                      list.filter((o) => device(o.device).client === c.id)
                        .length
                    }{" "}
                    ordens
                  </small>
                </span>
                <div className={ui.buttons}>
                  <button
                    className="demo-btn"
                    onClick={() => {
                      search(c.name);
                      selectTab("Equipamentos");
                    }}
                  >
                    Ver equipamentos
                  </button>
                  {c.id >= 10 && (
                    <>
                      <button
                        className="demo-btn"
                        onClick={() => show({ type: "customer", id: c.id })}
                      >
                        Editar
                      </button>
                      <button
                        className="demo-btn danger"
                        onClick={() =>
                          show({ type: "removeCustomer", id: c.id })
                        }
                      >
                        Excluir
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      {current === "Equipamentos" && (
        <>
          <section className="demo-card demo-stack">
            <div className="demo-row">
              <h2>Equipamentos</h2>
              {canBook && (
                <button
                  className="demo-btn primary"
                  onClick={() => show({ type: "device" })}
                >
                  Novo equipamento
                </button>
              )}
            </div>
            <p className="demo-muted">
              Os QR dos cinco equipamentos de exemplo funcionam em outro
              aparelho. Novos cadastros ficam somente nesta aba.
            </p>
            <input
              type="search"
              aria-label="Buscar equipamento"
              placeholder="Buscar equipamento ou cliente"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {!filteredDevices.length && (
              <p className="demo-empty">Nenhum equipamento encontrado.</p>
            )}
          </section>
          <div className="demo-grid">
            {filteredDevices.map((d) => (
              <section key={d.id} className="demo-card demo-stack">
                <span className={ui.stamp}>
                  {account(d.client)} · #{d.id}
                </span>
                <h3>{deviceLabel(d)}</h3>
                <div className={ui.buttons}>
                  {d.id < 10 && (
                    <button
                      className="demo-btn"
                      onClick={() => show({ type: "qr", device: d.id })}
                    >
                      <QrCode size={16} aria-hidden />
                      Ver QR {codeOf(d.id)}
                    </button>
                  )}
                  {canBook && (
                    <button
                      className="demo-btn"
                      onClick={() => show({ type: "book", device: d.id })}
                    >
                      Nova OS
                    </button>
                  )}
                  {d.id >= 10 && canBook && (
                    <>
                      <button
                        className="demo-btn"
                        onClick={() => show({ type: "device", id: d.id })}
                      >
                        Editar
                      </button>
                      <button
                        className="demo-btn danger"
                        onClick={() => show({ type: "removeDevice", id: d.id })}
                      >
                        Excluir
                      </button>
                    </>
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
      {dialog &&
        (dialog.type === "book" || dialog.type === "edit") &&
        (canBook ? (
          <BookingForm
            error={error}
            close={() => show()}
            run={run}
            state={state}
            row={dialog.type === "edit" ? row : undefined}
            device={dialog.device}
            slot={dialog.slot}
          />
        ) : (
          <Modal title="Nova OS local" onClose={() => show()}>
            <p>
              O gestor ou atendente pode agendar a visita deste equipamento.
            </p>
            <button className="demo-btn" onClick={() => setRole("Gestor")}>
              Trocar para Gestor
            </button>
          </Modal>
        ))}
      {dialog?.type === "cancel" && (
        <Modal title="Cancelar OS" onClose={() => show()}>
          <p>
            Cancelar a OS {row.id} de {owner(row)}? O horário será liberado e o
            histórico ficará disponível.
          </p>
          {error && (
            <p role="alert" className={ui.notice}>
              {error}
            </p>
          )}
          <div className={ui.buttons}>
            <button
              className="demo-btn danger"
              onClick={() => run({ type: "cancel" })}
            >
              Confirmar cancelamento
            </button>
            <button className="demo-btn" onClick={() => show()}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
      {dialog?.type === "qr" && dialog.device && (
        <Modal
          title={deviceLabel(device(dialog.device))}
          onClose={() => show()}
        >
          <Scan
            path={"/chamado/" + codeOf(dialog.device)}
            label="Abrir chamado"
          />
          <p>
            O QR abre o equipamento fictício em qualquer aparelho. Uma nova OS
            pertence somente à sessão onde for salva.
          </p>
        </Modal>
      )}
      {dialog &&
        (dialog.type === "customer" ||
          dialog.type === "device" ||
          dialog.type === "removeCustomer" ||
          dialog.type === "removeDevice") && (
          <EditForm
            state={state}
            form={dialog}
            submit={submit}
            error={error}
            close={() => show()}
          />
        )}
    </div>
  );
}
