import { useState } from "react";
import {
  Bell,
  CalendarClock,
  CircleCheck,
  Pencil,
  Plus,
  ReceiptText,
  Repeat2,
  X,
} from "lucide-react";
import { Modal, money, Stats } from "@/demos/shared";
import { Confirm, Pager, type Screen, useFilter } from "./controls";
import { type Crm, displayDate, type Invoice, status, totals } from "./rules";
import ui from "./crm.module.css";

export function company(data: Crm, id: number) {
  return data.contacts.find((c) => c.id === id)!.name;
}
export function FinanceStats({
  data,
  customer = false,
}: {
  data: Crm;
  customer?: boolean;
}) {
  const active = data.invoices.filter(
    (i) => !i.canceled && (!customer || i.contact === 1),
  );
  const { open, received, queued } = totals(active);
  const unpaid = active.filter((i) => !i.paid);
  const overdue = unpaid.filter((i) => i.due < data.today);
  return (
    <Stats
      items={[
        {
          label: "Em aberto",
          value: money(open),
          hint: unpaid.length + " pendentes",
        },
        {
          label: customer ? "Total pago" : "Recebido",
          value: money(received),
          hint: active.length - unpaid.length + " quitadas",
        },
        {
          label: "Em atraso",
          value: money(totals(overdue).open),
          hint: overdue.length + " em atraso",
        },
        {
          label: "Lembretes na fila",
          value: queued,
          hint: "Hoje e próximos dias",
        },
      ]}
    />
  );
}
function BillForm({
  data,
  run,
  bill,
  onClose,
}: Screen & { bill?: Invoice; onClose: () => void }) {
  const [error, fail] = useState("");
  return (
    <Modal
      title={bill ? "Editar fatura #" + bill.id : "Nova fatura"}
      onClose={onClose}
    >
      <form
        className="demo-stack"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const amount = String(form.get("amount")).replace(",", ".");
          const result = run({
            type: "bill",
            id: bill?.id,
            contact: bill?.contact ?? Number(form.get("contact")),
            amount: /^\d{1,6}(\.\d{1,2})?$/.test(amount)
              ? Math.round(Number(amount) * 100)
              : 0,
            due: String(form.get("due")),
            recurring: form.has("recurring"),
          });
          if (result) fail(result);
          else onClose();
        }}
      >
        <label>
          Empresa
          <select name="contact" defaultValue={bill?.contact} disabled={!!bill}>
            {data.contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Valor em reais
          <input
            inputMode="decimal"
            name="amount"
            autoComplete="off"
            required
            maxLength={9}
            defaultValue={
              bill ? (bill.amount / 100).toFixed(2).replace(".", ",") : "180,00"
            }
          />
        </label>
        <label>
          Vencimento
          <input
            type="date"
            name="due"
            defaultValue={bill?.due || data.today}
            required
            min="1000-01-01"
            max="2999-12-31"
          />
        </label>
        {!bill && (
          <label className="demo-row">
            <input type="checkbox" name="recurring" />
            Repetir no mês seguinte
          </label>
        )}
        <p className="demo-muted">
          {bill
            ? "A alteração vale apenas para este período."
            : "A simulação de recorrência cobre dois meses. Cada fatura tem sua própria baixa."}
        </p>
        {error && (
          <p role="alert" className={ui.error}>
            {error}
          </p>
        )}
        <button className="demo-btn primary">Salvar fatura</button>
      </form>
    </Modal>
  );
}

export function Bills(props: Screen & { agenda?: boolean }) {
  const { data, role, run, agenda } = props;
  const customer = role === "Cliente";
  const [form, open] = useState<Invoice | "new">();
  const [cancel, ask] = useState<Invoice>();
  const { matches, controls, sort, key } = useFilter();
  const rows = data.invoices.filter(
    (i) =>
      (!customer || i.contact === 1) &&
      (!agenda || i.reminders.length) &&
      matches(company(data, i.contact) + " #" + i.id, status(i, data.today)),
  );
  if (sort === "due" || (agenda && sort === "recent"))
    rows.sort((a, b) => a.due.localeCompare(b.due));
  if (sort === "alpha")
    rows.sort((a, b) =>
      company(data, a.contact).localeCompare(company(data, b.contact), "pt-BR"),
    );
  if (sort === "amount") rows.sort((a, b) => b.amount - a.amount);
  return (
    <>
      {!agenda && <FinanceStats data={data} customer={customer} />}
      <section className="demo-card demo-stack">
        <div className="demo-row">
          <h2>
            {agenda
              ? "Agenda de lembretes"
              : customer
                ? "Minhas faturas · " + company(data, 1)
                : "Faturas e recorrências"}
          </h2>
          {!agenda && !customer && (
            <button className="demo-btn primary" onClick={() => open("new")}>
              <Plus size={17} />
              Nova fatura
            </button>
          )}
        </div>
        {agenda && (
          <p className="demo-muted">
            A fila inclui os avisos pendentes de hoje, em atraso e futuros. A
            execução é simulada às 15h de Brasília.
          </p>
        )}
        {controls(
          [
            "Em aberto",
            "Em atraso",
            "Vence hoje",
            ...(!agenda ? ["Paga", "Cancelada"] : []),
          ],
          true,
        )}
        <Pager items={rows} key={key}>
          {(i) => (
            <article key={i.id} className={ui.entry}>
              <span className={ui.avatar}>
                {agenda ? <Bell size={18} /> : <ReceiptText size={18} />}
              </span>
              <div className={ui.billName}>
                <strong>{company(data, i.contact)}</strong>
                <p className="demo-muted">
                  #{i.id} · {displayDate(i.due)}
                  {agenda && " às 15h"}
                </p>
                {i.next && (
                  <small>
                    <Repeat2 size={13} /> Próxima #{i.next}
                  </small>
                )}
              </div>
              <strong>{money(i.amount)}</strong>
              <span
                className={
                  "demo-badge " +
                  (i.due < data.today && !i.paid && !i.canceled ? ui.late : "")
                }
              >
                {status(i, data.today)}
              </span>
              {!i.canceled && !customer && (
                <div className="demo-row">
                  {agenda ? (
                    <>
                      {i.due > data.today && (
                        <button
                          className="demo-btn"
                          onClick={() => run({ type: "due", id: i.id })}
                        >
                          <CalendarClock size={16} />
                          Vencer hoje
                        </button>
                      )}
                      <button
                        className="demo-btn"
                        onClick={() => run({ type: "run", id: i.id })}
                      >
                        Executar regra
                      </button>
                    </>
                  ) : (
                    <>
                      {!i.paid && !i.sent && (
                        <button
                          className="demo-btn"
                          aria-label={"Editar fatura " + i.id}
                          onClick={() => open(i)}
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      <button
                        className="demo-btn"
                        onClick={() =>
                          run({ type: i.paid ? "undo" : "pay", id: i.id })
                        }
                      >
                        <CircleCheck size={15} />
                        {i.paid ? "Desfazer baixa" : "Dar baixa"}
                      </button>
                      {!i.paid && (
                        <button
                          className="demo-btn danger"
                          aria-label={"Cancelar fatura " + i.id}
                          onClick={() => ask(i)}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </article>
          )}
        </Pager>
      </section>
      {form && (
        <BillForm
          {...props}
          bill={form === "new" ? undefined : form}
          onClose={() => open(undefined)}
        />
      )}
      {cancel && (
        <Confirm
          title={"Cancelar fatura #" + cancel.id + "?"}
          description={
            "O saldo de " +
            money(cancel.balance) +
            " sairá da carteira e o aviso será retirado da fila. A fatura ficará disponível para consulta."
          }
          onClose={() => ask(undefined)}
          button="Confirmar cancelamento"
          confirm={() => run({ type: "cancel", id: cancel.id })}
        />
      )}
    </>
  );
}
