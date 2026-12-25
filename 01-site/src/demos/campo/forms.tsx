"use client";
import { useRef, useState, type PointerEvent } from "react";
import { PenLine } from "lucide-react";
import { Modal } from "@/demos/shared";
import { dayAt } from "../vistoria/time";
import ui from "../vistoria/operations.module.css";
import {
  buildings,
  clients,
  clock,
  equipment,
  services,
  slots,
  technicians,
  type Action,
  type Booking,
  type Device,
  type FieldState,
  type Order,
  type Registry,
} from "./rules";

type Dialog = { close: () => void; error: string };

export type ScheduleChoice = Pick<
  Booking,
  "tech" | "day" | "start" | "duration"
>;

export function BookingForm({
  state,
  row,
  device,
  slot,
  run,
  error,
  close,
}: Dialog & {
  state: FieldState;
  row?: Order;
  device?: number;
  slot?: ScheduleChoice;
  run: (action: Action) => void;
}) {
  const [date] = useState(() => dayAt(Date.now()));
  const [tomorrow] = useState(() => dayAt(Date.now(), 1));
  const suggested =
    slot &&
    state.devices.find(
      (d) =>
        !state.orders.some(
          (o) =>
            o.device === d.id &&
            o.day === slot.day &&
            o.stage !== "Cancelada" &&
            o.stage !== "Concluída" &&
            o.start < slot.start + slot.duration &&
            slot.start < o.start + o.duration,
        ),
    );
  return (
    <Modal title={row ? "Editar / reagendar" : "Nova OS"} onClose={close}>
      <form
        className="demo-stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const booking: Booking = {
            device: Number(form.get("device")),
            service: String(form.get("service")),
            tech: String(form.get("tech")),
            day: String(form.get("day")),
            start: Number(form.get("start")),
            duration: Number(form.get("duration")),
          };
          run({ type: row ? "edit" : "book", booking });
        }}
      >
        {device && (
          <p className={ui.panel}>
            Equipamento identificado. Esta OS será salva somente nesta sessão.
          </p>
        )}
        <label>
          Equipamento
          <select
            name="device"
            defaultValue={device ?? row?.device ?? suggested?.id}
          >
            {state.devices.map((d) => (
              <option key={d.id} value={d.id}>
                #{d.id} · {state.customers.find((c) => c.id === d.client)?.name}{" "}
                · {d.model} · {d.area}
              </option>
            ))}
          </select>
        </label>
        <label>
          Serviço
          <select name="service" defaultValue={row?.service}>
            {services.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className={ui.split}>
          <label>
            Profissional
            <select name="tech" defaultValue={row?.tech ?? slot?.tech}>
              {technicians.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Data da visita
            <input
              type="date"
              name="day"
              min={date}
              defaultValue={
                row
                  ? row.day < date
                    ? date
                    : row.day
                  : (slot?.day ?? tomorrow)
              }
              required
            />
          </label>
          <label>
            Horário
            <select
              name="start"
              defaultValue={row?.start ?? slot?.start ?? 600}
            >
              {slots.map((s) => (
                <option key={s} value={s}>
                  {clock(s)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Duração
            <select
              name="duration"
              defaultValue={row?.duration ?? slot?.duration ?? 60}
            >
              {[30, 60, 90, 120].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="demo-muted">
          Horário de Brasília · das 8h às 18h.{" "}
          {row && "Ao reagendar, confirme a nova visita com o cliente."}
        </p>
        {error && (
          <p role="alert" className={ui.notice}>
            {error}
          </p>
        )}
        <div className={ui.buttons}>
          <button className="demo-btn primary">
            {row ? "Salvar alterações" : "Salvar OS"}
          </button>
          <button className="demo-btn" type="button" onClick={close}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  );
}

export type RecordForm = {
  type: "customer" | "device" | "removeDevice" | "removeCustomer";
  id?: number;
};
export function EditForm({
  state,
  form,
  submit,
  error,
  close,
}: Dialog & {
  state: FieldState;
  form: RecordForm;
  submit: (operation: Registry) => void;
}) {
  const { type, id } = form;
  const device = state.devices.find((d) => d.id === id);
  const customer = state.customers.find((c) => c.id === id);
  const removal = type === "removeDevice" || type === "removeCustomer";
  const name =
    type === "customer" || type === "removeCustomer"
      ? "cliente"
      : "equipamento";
  const title = (removal ? "Excluir " : id ? "Editar " : "Novo ") + name;
  return (
    <Modal title={title} onClose={close}>
      <form
        className="demo-stack"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          if (type === "customer")
            submit({ type, id, name: String(data.get("name")) });
          else if (type === "device")
            submit({
              type,
              id,
              client: Number(data.get("client")),
              model: String(data.get("model")),
              area: String(data.get("area")),
            });
          else if (id) submit({ type, id });
        }}
      >
        {removal ? (
          <p>
            Excluir {customer?.name ?? device?.model} (#{id})? Essa ação só
            afeta esta demonstração.
          </p>
        ) : type === "customer" ? (
          <label>
            Nome fictício
            <select name="name" defaultValue={customer?.name} required>
              {clients
                .filter(
                  (s) =>
                    !state.customers.some((c) => c.name === s && c.id !== id),
                )
                .map((s) => (
                  <option key={s}>{s}</option>
                ))}
            </select>
          </label>
        ) : (
          <>
            <label>
              Cliente
              <select name="client" defaultValue={device?.client}>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Modelo
              <select name="model" defaultValue={device?.model}>
                {equipment.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Local
              <select name="area" defaultValue={device?.area}>
                {buildings.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {error && (
          <p role="alert" className={ui.notice}>
            {error}
          </p>
        )}
        <div className={ui.buttons}>
          <button className={"demo-btn " + (removal ? "danger" : "primary")}>
            {removal ? "Confirmar exclusão" : "Salvar " + name}
          </button>
          <button className="demo-btn" type="button" onClick={close}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Signature({ sign }: { sign: () => void }) {
  const [path, draw] = useState("");
  const drawing = useRef<number | null>(null);
  function point(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      Math.round(((e.clientX - r.left) * 360) / r.width) +
      " " +
      Math.round(((e.clientY - r.top) * 100) / r.height)
    );
  }
  return (
    <div className="demo-stack">
      <p className="demo-muted">
        Desenhe um traço inventado ou use o botão de treino. Nunca use sua
        assinatura real. O desenho será descartado.
      </p>
      <svg
        viewBox="0 0 360 100"
        preserveAspectRatio="none"
        className={ui.pad}
        aria-label="Área opcional para desenhar um traço inventado"
        role="img"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          drawing.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          draw(path + "M" + point(e));
        }}
        onPointerMove={(e) => {
          if (drawing.current === e.pointerId && path.length < 24000)
            draw(path + "L" + point(e));
        }}
        onLostPointerCapture={() => {
          drawing.current = null;
        }}
      >
        <path
          d={path}
          stroke="#123c67"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className={ui.buttons}>
        <button className="demo-btn" onClick={sign}>
          <PenLine size={16} aria-hidden />
          Usar assinatura de treino
        </button>
        {path.includes("L") && (
          <button className="demo-btn" onClick={sign}>
            Registrar traço
          </button>
        )}
        {path && (
          <button className="demo-btn" onClick={() => draw("")}>
            Limpar traço
          </button>
        )}
      </div>
    </div>
  );
}

export function deviceLabel(device: Device) {
  return device.model + " · " + device.area;
}
