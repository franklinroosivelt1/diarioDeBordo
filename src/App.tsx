import {useEffect, useState} from 'react';
import {DiarioDeBordo} from './types/diario';
import {
  createNewDiario,
  deleteDiario,
  getEmAndamentoDiarios,
  getFinalizadosDiarios,
  saveDiario,
} from './utils/storage';
import {BRASAO_AMBIENTAL_URL, HomeView} from './components/HomeView';
import {EmAndamentoListView} from './components/EmAndamentoListView';
import {DiarioEditorView} from './components/DiarioEditorView';
import {FinalizedView} from './components/FinalizedView';
import {HistoricoView} from './components/HistoricoView';
import {ShareExportModal} from './components/ShareExportModal';

type AppScreen = 'home' | 'em_andamento' | 'editor' | 'finalized' | 'historico';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [editorOrigin, setEditorOrigin] = useState<'novo' | 'em_andamento'>('novo');
  const [emAndamentoList, setEmAndamentoList] = useState<DiarioDeBordo[]>(() =>
    getEmAndamentoDiarios(),
  );
  const [finalizadosList, setFinalizadosList] = useState<DiarioDeBordo[]>(() =>
    getFinalizadosDiarios(),
  );
  const [activeDiario, setActiveDiario] = useState<DiarioDeBordo | null>(null);
  const [shareTarget, setShareTarget] = useState<DiarioDeBordo | null>(null);

  const refreshLists = () => {
    setEmAndamentoList(getEmAndamentoDiarios());
    setFinalizadosList(getFinalizadosDiarios());
  };

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (activeDiario && activeDiario.status === 'em_andamento') {
        saveDiario(activeDiario);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeDiario]);

  const handleNovoDiario = () => {
    const created = saveDiario(createNewDiario());
    refreshLists();
    setEditorOrigin('novo');
    setActiveDiario(created);
    setScreen('editor');
  };

  const handleAbrirEmAndamento = () => {
    refreshLists();
    setScreen('em_andamento');
  };

  const handleSelectDraft = (diario: DiarioDeBordo) => {
    setEditorOrigin('em_andamento');
    setActiveDiario(diario);
    setScreen('editor');
  };

  const handleUpdateActiveDiario = (updated: DiarioDeBordo) => {
    const saved = saveDiario(updated);
    setActiveDiario(saved);
    refreshLists();
  };

  const handleRenameDraft = (id: string, newName: string) => {
    const found = getEmAndamentoDiarios().find((d) => d.id === id);
    if (!found) return;
    const saved = saveDiario({...found, nomeOperacao: newName});
    if (activeDiario?.id === id) {
      setActiveDiario(saved);
    }
    refreshLists();
  };

  const handleDeleteDraft = (id: string) => {
    deleteDiario(id);
    refreshLists();
    if (activeDiario?.id === id) {
      setActiveDiario(null);
      setScreen('em_andamento');
    }
  };

  const handleFinalizarDiario = () => {
    if (!activeDiario) return;
    const finalized: DiarioDeBordo = {
      ...activeDiario,
      status: 'finalizado',
      finalizedAt: new Date().toISOString(),
    };
    const saved = saveDiario(finalized);
    setActiveDiario(saved);
    refreshLists();
    setScreen('finalized');
  };

  const handleRenameInHistory = (id: string, newName: string) => {
    const found = getFinalizadosDiarios().find((d) => d.id === id);
    if (!found) return;
    saveDiario({...found, nomeOperacao: newName});
    refreshLists();
  };

  const handleReopenFromHistory = (id: string) => {
    const found = getFinalizadosDiarios().find((d) => d.id === id);
    if (!found) return;
    const reopened = saveDiario({
      ...found,
      status: 'em_andamento',
      finalizedAt: undefined,
    });
    refreshLists();
    setEditorOrigin('em_andamento');
    setActiveDiario(reopened);
    setScreen('editor');
  };

  const handleDeleteFromHistory = (id: string) => {
    deleteDiario(id);
    refreshLists();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Barra Superior com Brasão + Título e Menu logo abaixo */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-lg"
          >
            <img
              src={BRASAO_AMBIENTAL_URL}
              alt="Brasão do Batalhão Ambiental"
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Diário de Bordo de Operações
            </span>
          </button>

          <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium text-slate-600 pl-0.5">
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'home' ? 'text-slate-900 underline underline-offset-4' : ''
              }`}
            >
              Início
            </button>
            <button
              type="button"
              onClick={handleAbrirEmAndamento}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'em_andamento' || screen === 'editor'
                  ? 'text-slate-900 underline underline-offset-4'
                  : ''
              }`}
            >
              Em Andamento
            </button>
            <button
              type="button"
              onClick={() => setScreen('historico')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'historico' ? 'text-slate-900 underline underline-offset-4' : ''
              }`}
            >
              Histórico
            </button>
          </nav>
        </div>
      </header>

      <div className="flex-1">
        {screen === 'home' && (
          <HomeView
            lastEmAndamento={emAndamentoList[0] || null}
            emAndamentoCount={emAndamentoList.length}
            finalizadosCount={finalizadosList.length}
            onNovoDiario={handleNovoDiario}
            onAbrirEmAndamento={handleAbrirEmAndamento}
            onAbrirHistorico={() => setScreen('historico')}
          />
        )}

        {screen === 'em_andamento' && (
          <EmAndamentoListView
            diarios={emAndamentoList}
            onSelectDiario={handleSelectDraft}
            onRename={handleRenameDraft}
            onDelete={handleDeleteDraft}
            onNovoDiario={handleNovoDiario}
          />
        )}

        {screen === 'editor' && activeDiario && (
          <DiarioEditorView
            key={activeDiario.id}
            diario={activeDiario}
            editorOrigin={editorOrigin}
            onChange={handleUpdateActiveDiario}
            onDeleteDraft={handleDeleteDraft}
            onOpenExport={() => setShareTarget(activeDiario)}
            onFinalizar={handleFinalizarDiario}
            onSalvar={() => {
              saveDiario(activeDiario);
              refreshLists();
              if (editorOrigin === 'novo') {
                setScreen('home');
              }
            }}
            onBackToList={() => {
              refreshLists();
              setScreen('em_andamento');
            }}
          />
        )}

        {screen === 'finalized' && activeDiario && (
          <FinalizedView
            diario={activeDiario}
            onOpenShare={() => setShareTarget(activeDiario)}
            onGoHistorico={() => setScreen('historico')}
            onGoHome={() => setScreen('home')}
          />
        )}

        {screen === 'historico' && (
          <HistoricoView
            diarios={finalizadosList}
            onRename={handleRenameInHistory}
            onReopen={handleReopenFromHistory}
            onDelete={handleDeleteFromHistory}
            onShare={(d) => setShareTarget(d)}
            onNovoDiario={handleNovoDiario}
          />
        )}
      </div>

      <ShareExportModal diario={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
}
