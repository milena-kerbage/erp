import { useEffect, useId, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, ImageIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { NativeSelect, Notice } from '@/features/operations/components/ui';
import { LIMITES_FOTO, requestError } from '../api';
import { AJUSTES_INICIAIS, type AjustesFoto, type FormatoFoto, exportarFoto, renderizarFoto, temEdicao } from './ajustesFoto';

type AjusteNumerico = 'zoom' | 'horizontal' | 'vertical' | 'brilho' | 'contraste' | 'saturacao' | 'temperatura';

const FORMATOS: Array<[FormatoFoto, string]> = [
  ['original', 'Proporção original'], ['1:1', 'Quadrado (1:1)'], ['4:5', 'Retrato (4:5)'],
  ['3:2', 'Paisagem (3:2)'], ['16:9', 'Panorâmico (16:9)'],
];

export function EditorFoto({ arquivo, indice, total, onSalvar, onPular, onCancelar, onConflito }: {
  arquivo: File;
  indice: number;
  total: number;
  onSalvar: (foto: File, editada: boolean) => Promise<void>;
  onPular: () => void;
  onCancelar: () => void;
  onConflito: (erro: unknown) => boolean;
}) {
  const rotuloBase = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [imagem, setImagem] = useState<HTMLImageElement | null>(null);
  const [ajustes, setAjustes] = useState(AJUSTES_INICIAIS);
  const [comparar, setComparar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [falhaPrevia, setFalhaPrevia] = useState(false);
  const editada = temEdicao(ajustes);

  useEffect(() => {
    const endereco = URL.createObjectURL(arquivo);
    const foto = new Image();
    foto.onload = () => setImagem(foto);
    foto.onerror = () => {
      setFalhaPrevia(true);
      setErro('Não foi possível abrir a prévia desta foto. Separe outro arquivo ou tente enviar o original.');
    };
    foto.src = endereco;
    return () => {
      foto.onload = null;
      foto.onerror = null;
      URL.revokeObjectURL(endereco);
    };
  }, [arquivo]);

  useEffect(() => {
    if (!imagem || !canvas.current || falhaPrevia) return;
    const quadro = window.requestAnimationFrame(() => {
      if (!canvas.current) return;
      try { renderizarFoto(canvas.current, imagem, comparar ? AJUSTES_INICIAIS : ajustes, 750); }
      catch (falha) {
        setErro(requestError(falha));
        setFalhaPrevia(true);
      }
    });
    return () => window.cancelAnimationFrame(quadro);
  }, [ajustes, comparar, falhaPrevia, imagem]);

  const mudar = <K extends keyof AjustesFoto>(chave: K, valor: AjustesFoto[K]) => {
    setComparar(false);
    setAjustes(atual => ({ ...atual, [chave]: valor }));
  };

  async function salvar() {
    setOcupado(true);
    setErro('');
    try {
      const aplicarAjustes = Boolean(imagem && editada && !falhaPrevia);
      const pronta = imagem && aplicarAjustes ? await exportarFoto(imagem, arquivo, ajustes, LIMITES_FOTO.bytes) : arquivo;
      await onSalvar(pronta, aplicarAjustes);
    } catch (falha) {
      if (!onConflito(falha)) setErro(requestError(falha));
    } finally {
      setOcupado(false);
    }
  }

  function controle(chave: AjusteNumerico, rotulo: string, min: number, max: number) {
    const id = `${rotuloBase}-${chave}`;
    return <Controle key={chave}>
      <label htmlFor={id}>{rotulo}<output htmlFor={id}>{ajustes[chave]}{chave === 'zoom' ? '%' : ''}</output></label>
      <input id={id} type="range" min={min} max={max} value={ajustes[chave]} onChange={evento => mudar(chave, Number(evento.target.value))} />
    </Controle>;
  }

  return <Dialog open onClose={() => { if (!ocupado) onCancelar(); }} title="Ajustar foto do produto"
    description={`Foto ${indice} de ${total} · ${arquivo.name}`} width="53rem" height="45rem"
    footer={<>
      <Button variant="ghost" disabled={ocupado} onClick={onCancelar}>Cancelar fila</Button>
      <Button variant="secondary" disabled={ocupado} onClick={onPular}>Pular foto</Button>
      <Button loading={ocupado} disabled={!imagem && !falhaPrevia} onClick={() => void salvar()}>
        {editada && !falhaPrevia ? 'Aplicar e adicionar' : 'Adicionar original'}
      </Button>
    </>}>
    <Grade>
      <div>
        <Previa>
          {imagem && !falhaPrevia
            ? <canvas ref={canvas} role="img" aria-label={comparar ? 'Foto original' : 'Prévia da foto editada'} />
            : <div><ImageIcon size={30} aria-hidden /><p>{falhaPrevia ? 'Prévia indisponível' : 'Abrindo foto…'}</p></div>}
        </Previa>
        <Acoes>
          <Button size="sm" variant="secondary" disabled={!editada || ocupado || falhaPrevia} onClick={() => setComparar(!comparar)}>{comparar ? 'Ver ajustes' : 'Ver original'}</Button>
          <Button size="sm" variant="ghost" disabled={!editada || ocupado || falhaPrevia} onClick={() => { setAjustes(AJUSTES_INICIAIS); setComparar(false); }}>Restaurar ajustes</Button>
        </Acoes>
      </div>
      <Ajustes>
        <fieldset disabled={!imagem || ocupado || falhaPrevia}>
          <legend>Recorte e posição</legend>
          <label htmlFor={`${rotuloBase}-formato`}>Formato</label>
          <NativeSelect id={`${rotuloBase}-formato`} value={ajustes.formato} onChange={evento => mudar('formato', evento.target.value as FormatoFoto)}>
            {FORMATOS.map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
          </NativeSelect>
          {controle('zoom', 'Aproximar', 100, 300)}
          {controle('horizontal', 'Posição horizontal', -100, 100)}
          {controle('vertical', 'Posição vertical', -100, 100)}
          <Acoes>
            <Button size="sm" variant="secondary" icon={ArrowCounterClockwiseIcon} onClick={() => mudar('giro', (ajustes.giro + 270) % 360)}>Girar à esquerda</Button>
            <Button size="sm" variant="secondary" icon={ArrowClockwiseIcon} onClick={() => mudar('giro', (ajustes.giro + 90) % 360)}>Girar à direita</Button>
          </Acoes>
        </fieldset>
        <fieldset disabled={!imagem || ocupado || falhaPrevia}>
          <legend>Luz e cor</legend>
          {controle('brilho', 'Brilho', -50, 50)}
          {controle('contraste', 'Contraste', -50, 50)}
          {controle('saturacao', 'Saturação', -100, 70)}
          {controle('temperatura', 'Temperatura', -50, 50)}
        </fieldset>
      </Ajustes>
    </Grade>
    {erro && <Notice role="alert">{erro}</Notice>}
  </Dialog>;
}

const Grade = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing(4)};
  ${({ theme }) => theme.media.md} { grid-template-columns: 1fr; }
`;

const Previa = styled.div`
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 4 / 3;
  color: ${({ theme }) => theme.colors.text.muted};
  background: ${({ theme }) => theme.palette.neutral[100]};
  border-radius: ${({ theme }) => theme.radii.lg};
  overflow: hidden;

  & > div { text-align: center; }
  & > canvas { max-width: 100%; max-height: 100%; width: 100%; height: 100%; object-fit: contain; }
`;

const Acoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing(2)};
  margin-top: ${({ theme }) => theme.spacing(2)};
`;

const Ajustes = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.spacing(4)};
  min-width: 0;

  fieldset {
    display: grid;
    gap: ${({ theme }) => theme.spacing(2)};
    min-width: 0;
    border: 0;
    padding: 0;
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }

  legend {
    margin-bottom: ${({ theme }) => theme.spacing(2)};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

const Controle = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.spacing(1)};
  label { display: flex; justify-content: space-between; }
  output { color: ${({ theme }) => theme.colors.text.muted}; }
  input { width: 100%; }
`;
