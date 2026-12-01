import {
  AbastecimentoRow,
  AlteracaoRotaRow,
  DeslocamentoRow,
  DiarioDeBordo,
  OcorrenciaRow,
} from '../types/diario';
import {generateId, getCurrentMonthPT, getTodayBR} from './formatters';

const STORAGE_KEY = 'diario_bordo_operacoes_v1';

export function createEmptyDeslocamento(previous?: DeslocamentoRow): DeslocamentoRow {
  return {
    id: generateId(),
    condutor: previous?.condutor || '',
    data: getTodayBR(),
    destino: '',
    saidaHora: '',
    saidaKm: previous?.chegadaKm || '',
    chegadaHora: '',
    chegadaKm: '',
    setorSolicitante: previous?.setorSolicitante || 'BPA',
    assinaturaResponsavel: '',
  };
}

export function createEmptyAbastecimento(lastKm?: string): AbastecimentoRow {
  return {
    id: generateId(),
    posto: '',
    municipio: '',
    data: getTodayBR(),
    horario: '',
    hodometro: lastKm || '',
    tipoCombustivel: 'DIESEL S-10',
    quantidadeLitros: '',
    valor: '',
  };
}

export function createEmptyAlteracaoRota(): AlteracaoRotaRow {
  return {
    id: generateId(),
    data: getTodayBR(),
    novaRota: '',
    passageiro: '',
    justificativa: '',
    assinaturaPassageiro: '',
  };
}

export function createEmptyOcorrencia(): OcorrenciaRow {
  return {
    id: generateId(),
    data: getTodayBR(),
    fato: '',
  };
}

export function createNewDiario(): DiarioDeBordo {
  const now = new Date();
  const iso = now.toISOString();
  const monthPT = getCurrentMonthPT();
  const year = String(now.getFullYear());

  return {
    id: generateId(),
    nomeOperacao: `DIÁRIO DE BORDO - ${monthPT} ${year}`,
    status: 'em_andamento',
    nomeOrgao: 'BATALHÃO DE POLICIAMENTO AMBIENTAL',
    mes: monthPT,
    ano: year,
    modeloVeiculo: '',
    placa: '',
    deslocamentos: [createEmptyDeslocamento()],
    abastecimentos: [],
    alteracoesRota: [],
    ocorrencias: [],
    assinaturaMotoristaOcorrencia: '',
    createdAt: iso,
    updatedAt: iso,
  };
}

export function getAllDiarios(): DiarioDeBordo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function writeAllDiarios(diarios: DiarioDeBordo[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(diarios));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function saveDiario(diario: DiarioDeBordo): DiarioDeBordo {
  const updated: DiarioDeBordo = {
    ...diario,
    updatedAt: new Date().toISOString(),
  };
  const all = getAllDiarios();
  const idx = all.findIndex((item) => item.id === updated.id);
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeAllDiarios(all);
  return updated;
}

export function deleteDiario(id: string): void {
  const filtered = getAllDiarios().filter((item) => item.id !== id);
  writeAllDiarios(filtered);
}

export function getEmAndamentoDiarios(): DiarioDeBordo[] {
  return getAllDiarios()
    .filter((d) => d.status === 'em_andamento')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getLastEmAndamentoDiario(): DiarioDeBordo | null {
  const list = getEmAndamentoDiarios();
  return list.length > 0 ? list[0] : null;
}

export function getFinalizadosDiarios(): DiarioDeBordo[] {
  return getAllDiarios()
    .filter((d) => d.status === 'finalizado')
    .sort((a, b) => {
      const timeA = new Date(a.finalizedAt || a.updatedAt).getTime();
      const timeB = new Date(b.finalizedAt || b.updatedAt).getTime();
      return timeB - timeA;
    });
}
