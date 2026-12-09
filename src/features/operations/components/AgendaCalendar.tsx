"use client";

import { useState } from "react";
import styled from "@emotion/styled";
import { CaretLeftIcon, CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Actions, Card, Empty, ListItem, Pill, Stack } from "./ui";
import { dateLabel, type OperationRecord } from "../catalog";

const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza", dateStyle: "short" });
const monthFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
const headingFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", dateStyle: "full" });
const week = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const monthDate = (month: string, offset = 0) => {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1));
};
export const agendaToday = () => dayFormat.format(new Date());
export const agendaDay = (value: unknown) => {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dayFormat.format(date) : "";
};

const Heading = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  h2 { font-size: 1rem; text-transform: capitalize; }
`;
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.35rem;
  text-align: center;
  small { padding-block: 0.5rem; color: ${({ theme }) => theme.colors.text.muted}; }
`;
const Day = styled.button`
  display: grid;
  min-height: 3rem;
  border: 1px solid ${({ theme }) => theme.colors.border.subtle};
  border-radius: ${({ theme }) => theme.radii.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.text.primary};
  align-content: center;
  justify-items: center;
  cursor: pointer;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
  &[aria-current="date"] { font-weight: 700; }
  &[aria-pressed="true"] {
    border-color: currentColor;
    background: ${({ theme }) => theme.colors.background.surface};
    font-weight: 700;
  }
  &:hover { border-color: currentColor; }
  &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  span { color: ${({ theme }) => theme.colors.text.muted}; font-size: 0.7rem; }
`;

type Options = {
  records: OperationRecord[];
  weekStartsMonday: boolean;
  canCreate: boolean;
  onCreateTask: (day: string) => void;
  describe: (record: OperationRecord) => string;
  actions: (record: OperationRecord) => React.ReactNode;
};

export function AgendaCalendar({ records, weekStartsMonday, canCreate, onCreateTask, describe, actions }: Options) {
  const today = agendaToday();
  const [selected, setSelected] = useState(today);
  const month = selected.slice(0, 7);
  const start = monthDate(month);
  const next = monthDate(month, 1);
  const skip = (start.getUTCDay() + (weekStartsMonday ? 6 : 0)) % 7;
  const days = new Date(next.getTime() - 86_400_000).getUTCDate();
  const weekdays = weekStartsMonday ? [...week.slice(1), week[0]] : week;
  const byStart = records.map(record => ({ record, start: agendaDay(record.startAt), end: agendaDay(record.endAt) }));
  const eventsOn = (day: string) => byStart.filter(item => item.start && item.start <= day && day <= (item.end || item.start));
  const entries = eventsOn(selected);

  return <Card><Stack>
    <Heading>
      <h2>{monthFormat.format(start)}</h2>
      <Actions>
        <IconButton variant="ghost" size="sm" icon={CaretLeftIcon} label="Mês anterior" onClick={() => setSelected(isoDay(monthDate(month, -1)))} />
        <Button variant="secondary" size="sm" onClick={() => setSelected(today)}>Hoje</Button>
        <IconButton variant="ghost" size="sm" icon={CaretRightIcon} label="Próximo mês" onClick={() => setSelected(isoDay(next))} />
      </Actions>
    </Heading>
    <Grid aria-label="Calendário mensal">
      {weekdays.map(day => <small key={day}>{day}</small>)}
      {Array.from({ length: skip }, (_, i) => <span key={i} aria-hidden />)}
      {Array.from({ length: days }, (_, i) => {
        const key = `${month}-${String(i + 1).padStart(2, "0")}`;
        const count = eventsOn(key).length;
        return <Day key={key} type="button" aria-pressed={key === selected} aria-current={key === today ? "date" : undefined}
          aria-label={`${headingFormat.format(new Date(`${key}T00:00:00Z`))}, ${count} ${count === 1 ? "registro" : "registros"}`}
          onClick={() => setSelected(key)}>
          {i + 1}<span aria-hidden>{count > 0 ? count : ""}</span>
        </Day>;
      })}
    </Grid>
    <Heading>
      <h2>{headingFormat.format(new Date(`${selected}T00:00:00Z`))}</h2>
      <Button variant="secondary" size="sm" icon={PlusIcon} disabled={!canCreate} onClick={() => onCreateTask(selected)}>Nova tarefa neste dia</Button>
    </Heading>
    {entries.length === 0 && <Empty>Nenhum compromisso ou tarefa para este dia.</Empty>}
    {entries.map(({ record }) => <ListItem key={record.id}>
      <div>
        <h3>{String(record.title)} {record.kind === "task" && <Pill $tone="lavender">Tarefa</Pill>} {record.archivedAt && <Pill $tone="neutral">Arquivado</Pill>}</h3>
        <p>{record.kind === "task" ? "Prazo " : ""}{dateLabel(record.startAt, true)}{typeof record.endAt === "string" && record.endAt ? ` até ${dateLabel(record.endAt, true)}` : ""} · {describe(record)}</p>
      </div>
      {actions(record)}
    </ListItem>)}
  </Stack></Card>;
}
