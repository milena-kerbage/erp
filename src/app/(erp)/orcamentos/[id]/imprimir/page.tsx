import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dateLabel, money, quantity } from "@/features/operations/catalog";
import { requireSession } from "@/lib/auth/server";
import { ApiError, currentMember } from "@/lib/erp/access";
import { ERPError, quoteForPrinting } from "@/lib/erp/core";
import { EMPRESA } from "@/loja/lib/empresa";
import { PrintButton } from "./PrintButton";
import styles from "./quote.module.css";

export const metadata: Metadata = { title: "Imprimir orçamento" };

export default async function PrintQuote({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const { record, customerName } = await (async () => {
    try {
      await currentMember(session);
      return await quoteForPrinting(id);
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) notFound();
      if (error instanceof ERPError && [400, 404].includes(error.status)) notFound();
      throw error;
    }
  })();

  const items = record.items.map((item) => ({ ...item, cents: Math.round(item.quantity * item.unitPrice * 100) }));
  const subtotal = items.reduce((cents, item) => cents + item.cents, 0) / 100;

  return <main className={styles.screen}>
    <nav aria-label="Ações do orçamento" className={styles.actions}>
      <Link href="/orcamentos">Voltar aos orçamentos</Link>
      <PrintButton />
    </nav>
    <article aria-label="Proposta de orçamento" className={styles.sheet}>
      <header className={styles.header}>
        <Image src="/logotipo-horizontal-green.svg" alt={EMPRESA.nomeFantasia} width={192} height={48} unoptimized />
        <p>{EMPRESA.emailAtendimento}<br />WhatsApp {EMPRESA.whatsapp.exibicao}</p>
      </header>
      <p className={styles.eyebrow}>Orçamento</p>
      <h1>{record.title}</h1>
      <dl className={styles.details}>
        <div><dt>Cliente</dt><dd>{customerName}</dd></div>
        <div><dt>Emissão</dt><dd>{dateLabel(record.createdAt)}</dd></div>
        {record.validUntil && <div><dt>Válido até</dt><dd>{dateLabel(record.validUntil)}</dd></div>}
      </dl>
      <table className={styles.items}>
        <caption className={styles.visuallyHidden}>Peças e serviços</caption>
        <thead><tr><th scope="col">Peça ou serviço</th><th scope="col">Qtd.</th><th scope="col">Valor unitário</th><th scope="col">Valor</th></tr></thead>
        <tbody>{items.map((item, index) => <tr key={index}>
          <th scope="row">{item.description}</th>
          <td>{quantity(item.quantity)}</td>
          <td>{money(item.unitPrice)}</td>
          <td>{money(item.cents / 100)}</td>
        </tr>)}</tbody>
      </table>
      <dl className={styles.totals}>
        <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
        {record.discount > 0 && <div><dt>Desconto</dt><dd>−{money(record.discount)}</dd></div>}
        <div className={styles.total}><dt>Total</dt><dd>{money(record.total)}</dd></div>
      </dl>
      {record.description && <section className={styles.conditions}>
        <h2>Condições, prazos e observações</h2>
        <p>{record.description}</p>
      </section>}
    </article>
  </main>;
}
