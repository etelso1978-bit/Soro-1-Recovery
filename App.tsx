
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { 
  PlusCircle, 
  RotateCcw, 
  TrendingUp, 
  History, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Settings,
  Calculator,
  Wallet,
  Target,
  Trophy,
  ArrowUpRight,
  TrendingDown
} from 'lucide-react';
import { Operation, OperationResult, StrategyConfig } from './types';
import StatsCard from './components/StatsCard';

// Configuração padrão movida para fora para garantir estabilidade de referência
const DEFAULT_CONFIG: StrategyConfig = {
  initialBank: 1000.00,
  goalPercentage: 10,
  initialEntry: 10.00,
  payoutPercentage: 92
};

const App: React.FC = () => {
  const [config, setConfig] = useState<StrategyConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<Operation[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [currentLevel, setCurrentLevel] = useState<1 | 2>(1);
  const [showGoalReached, setShowGoalReached] = useState(false);
  const [hasDismissedGoal, setHasDismissedGoal] = useState(false);
  
  // Perdas acumuladas no ciclo atual de recuperação
  const [sessionLosses, setSessionLosses] = useState(0);

  // Constantes matemáticas baseadas no payout atual
  const p = useMemo(() => config.payoutPercentage / 100, [config.payoutPercentage]);
  const targetProfit = useMemo(() => config.initialEntry * p, [config.initialEntry, p]);
  const financialGoal = useMemo(() => (config.initialBank * config.goalPercentage) / 100, [config.initialBank, config.goalPercentage]);
  
  // Multiplicador para o Soro 1 (Duas mãos seguidas para recuperar perdas + lucro alvo)
  const soroMultiplier = useMemo(() => (2 * p) + (p * p), [p]);

  // Cálculo do Lucro Líquido Real baseado no histórico da sessão
  const netProfit = useMemo(() => {
    return history.reduce((acc, op) => {
      if (op.result === 'WIN') {
        return acc + (op.entryValue * (op.payout / 100));
      } else {
        return acc - op.entryValue;
      }
    }, 0);
  }, [history]);

  const currentBank = useMemo(() => config.initialBank + netProfit, [config.initialBank, netProfit]);
  const progressPercentage = useMemo(() => Math.min(Math.max((netProfit / financialGoal) * 100, 0), 100), [netProfit, financialGoal]);

  // CÁLCULO DINÂMICO DO VALOR DA ENTRADA
  const currentStake = useMemo(() => {
    if (sessionLosses <= 0) {
      return config.initialEntry;
    }

    if (currentLevel === 1) {
      const x = (sessionLosses + targetProfit) / soroMultiplier;
      return parseFloat(Math.max(x, 2.0).toFixed(2));
    }

    const lastOp = history[history.length - 1];
    if (!lastOp || lastOp.result === 'LOSS') return config.initialEntry;
    
    const previousX = lastOp.entryValue;
    const soroEntry = previousX + (previousX * p);
    return parseFloat(soroEntry.toFixed(2));
  }, [sessionLosses, currentLevel, config.initialEntry, targetProfit, soroMultiplier, p, history]);

  // Detector de Meta Atingida
  useEffect(() => {
    if (netProfit >= financialGoal && !showGoalReached && !hasDismissedGoal && isLive) {
      setShowGoalReached(true);
    }
  }, [netProfit, financialGoal, showGoalReached, hasDismissedGoal, isLive]);

  const handleStart = () => {
    setIsLive(true);
    setHistory([]);
    setSessionLosses(0);
    setCurrentLevel(1);
    setShowGoalReached(false);
    setHasDismissedGoal(false);
  };

  // Botão Reset Geral CORRIGIDO
  const handleReset = useCallback(() => {
    const confirmMessage = 'Atenção: Isso resetará TUDO para os valores originais (Banca R$ 1.000,00). Deseja continuar?';
    if (window.confirm(confirmMessage)) {
      // Força o reset de todos os estados dependentes
      setIsLive(false);
      setHistory([]);
      setSessionLosses(0);
      setCurrentLevel(1);
      setShowGoalReached(false);
      setHasDismissedGoal(false);
      // Restaura a configuração inicial de fábrica
      setConfig({ ...DEFAULT_CONFIG });
    }
  }, []);

  const handleContinue = () => {
    setShowGoalReached(false);
    setHasDismissedGoal(true);
  };

  const handleStopNow = useCallback(() => {
    const finalBankValue = parseFloat(currentBank.toFixed(2));
    
    setConfig(prev => ({
      ...prev,
      initialBank: finalBankValue
    }));

    setIsLive(false);
    setHistory([]);
    setSessionLosses(0);
    setCurrentLevel(1);
    setShowGoalReached(false);
    setHasDismissedGoal(false);
  }, [currentBank]);

  const addOperation = useCallback((result: OperationResult) => {
    const entry = currentStake;
    
    const newOp: Operation = {
      id: Math.random().toString(36).substr(2, 9),
      order: history.length + 1,
      entryValue: entry,
      result: result,
      level: currentLevel,
      payout: config.payoutPercentage,
      accumulatedLoss: result === 'LOSS' ? sessionLosses + entry : sessionLosses,
      timestamp: new Date()
    };

    setHistory(prev => [...prev, newOp]);

    if (result === 'WIN') {
      if (sessionLosses > 0) {
        if (currentLevel === 1) {
          setCurrentLevel(2);
        } else {
          setSessionLosses(0);
          setCurrentLevel(1);
        }
      } else {
        setCurrentLevel(1);
      }
    } else {
      setSessionLosses(prev => prev + entry);
      setCurrentLevel(1);
    }
  }, [currentStake, currentLevel, config.payoutPercentage, sessionLosses, history.length]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 pb-32">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
              <Calculator className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Soro 1 <span className="text-blue-500">Recovery</span></h1>
              <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Calculadora Operacional</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isLive && (
              <button 
                onClick={handleStopNow}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 transition-colors text-xs font-bold border border-rose-500/30 text-rose-400"
              >
                Parar Sessão
              </button>
            )}
            <button 
              onClick={handleReset} 
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors text-xs font-medium border border-slate-700 group cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5 group-hover:rotate-[-120deg] transition-transform duration-500" /> Reset Geral
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
            <div className="bg-slate-800/50 px-5 py-3 border-b border-slate-700 flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-400" />
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">Configuração Inicial</h2>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Banca Atual (R$)</label>
                  <input 
                    type="number" 
                    disabled={isLive}
                    value={config.initialBank}
                    onChange={(e) => setConfig(prev => ({ ...prev, initialBank: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all disabled:opacity-50 mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Meta (%)</label>
                  <input 
                    type="number" 
                    disabled={isLive}
                    value={config.goalPercentage}
                    onChange={(e) => setConfig(prev => ({ ...prev, goalPercentage: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all disabled:opacity-50 mono text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Entrada 1 (R$)</label>
                  <input 
                    type="number" 
                    disabled={isLive}
                    value={config.initialEntry}
                    onChange={(e) => setConfig(prev => ({ ...prev, initialEntry: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all disabled:opacity-50 mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Payout (%)</label>
                  <input 
                    type="number" 
                    value={config.payoutPercentage}
                    onChange={(e) => setConfig(prev => ({ ...prev, payoutPercentage: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all mono text-sm"
                  />
                </div>
              </div>
              
              {!isLive ? (
                <button onClick={handleStart} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl shadow-lg transition-all uppercase tracking-widest text-sm cursor-pointer active:scale-[0.98]">
                  Iniciar Operações
                </button>
              ) : (
                <button 
                  onClick={handleStopNow} 
                  className="w-full bg-slate-800 hover:bg-slate-700 text-rose-400 font-black py-4 rounded-xl border border-slate-700 transition-all uppercase tracking-widest text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <XCircle className="w-4 h-4" /> Parar e Consolidar Saldo
                </button>
              )}
            </div>
          </section>

          <section className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl space-y-4">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-purple-400" />
                  <h3 className="text-xs font-black uppercase text-slate-300">Progresso Meta</h3>
                </div>
                <span className="text-[10px] font-black text-purple-400">{progressPercentage.toFixed(1)}%</span>
             </div>
             <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: `${progressPercentage}%` }} />
             </div>
             <div className="flex justify-between items-end pt-2">
                <div className="space-y-1">
                   <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">Ganhos da Sessão</span>
                   <div className={`text-xl font-black mono ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                      R$ {netProfit.toFixed(2)}
                   </div>
                </div>
                <div className="text-right space-y-1">
                   <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">Banca Base</span>
                   <div className="text-sm font-black mono text-slate-400">R$ {config.initialBank.toFixed(2)}</div>
                </div>
             </div>
          </section>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatsCard label="Saldo Projetado" value={`R$ ${currentBank.toFixed(2)}`} variant="default" />
            <StatsCard label="Loss em Recuperação" value={`R$ ${sessionLosses.toFixed(2)}`} variant={sessionLosses > 0 ? "danger" : "default"} subValue="Pendente" />
            <StatsCard label="Estado Estratégico" value={sessionLosses > 0 ? (currentLevel === 1 ? "RECU. M1" : "SORO REC. M2") : "NORMAL"} variant={sessionLosses > 0 ? "warning" : "success"} />
          </div>

          {showGoalReached && (
            <div className="bg-emerald-600 p-8 rounded-3xl shadow-2xl text-center space-y-4 border-4 border-emerald-400 animate-in zoom-in duration-500 relative z-20 overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
               <Trophy className="w-16 h-16 text-yellow-300 mx-auto animate-bounce drop-shadow-xl" />
               <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Meta Atingida!</h2>
               <p className="text-emerald-50 font-bold italic">Seu saldo atual consolidado seria de R$ {currentBank.toFixed(2)}</p>
               <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4 relative z-10">
                  <button 
                    onClick={handleContinue} 
                    className="px-8 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-black text-xs uppercase transition-all shadow-lg border border-emerald-500/50 cursor-pointer"
                  >
                    Continuar Operando
                  </button>
                  <button 
                    onClick={handleStopNow} 
                    className="px-8 py-3 bg-white text-emerald-700 hover:bg-slate-100 rounded-xl font-black text-xs uppercase transition-all shadow-xl cursor-pointer"
                  >
                    PARAR AGORA (Salvar Lucro)
                  </button>
               </div>
            </div>
          )}

          {isLive && !showGoalReached && (
            <div className={`p-10 rounded-3xl border-2 shadow-2xl text-center space-y-8 relative transition-all duration-500 ${sessionLosses > 0 ? 'bg-amber-500/5 border-amber-500/20' : 'bg-slate-900 border-blue-500/20'}`}>
              <div className="absolute top-6 left-6 flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${sessionLosses > 0 ? 'bg-amber-500 animate-pulse' : 'bg-blue-500'}`} />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  {sessionLosses > 0 ? `MODO RECUPERAÇÃO - MÃO ${currentLevel}` : 'ENTRADA BASE'}
                </span>
              </div>
              
              <div className="space-y-1">
                <h2 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Próxima Entrada</h2>
                <div className="text-7xl font-black text-white mono py-2 tracking-tighter">
                  R$ {currentStake.toFixed(2)}
                </div>
                {sessionLosses > 0 && currentLevel === 2 && (
                   <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-500 rounded-full border border-amber-500/20 text-[10px] font-black uppercase">
                      <ArrowUpRight className="w-3 h-3" /> Soro p/ Finalizar Recuperação
                   </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-8">
                <button onClick={() => addOperation('WIN')} className="flex flex-col items-center gap-3 p-8 rounded-3xl bg-emerald-600/10 border-2 border-emerald-500/30 hover:bg-emerald-600/20 transition-all group active:scale-95 cursor-pointer">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 group-hover:scale-110 transition-transform" />
                  <span className="font-black text-emerald-400 uppercase text-xs">Vencer (Win)</span>
                </button>
                <button onClick={() => addOperation('LOSS')} className="flex flex-col items-center gap-3 p-8 rounded-3xl bg-rose-600/10 border-2 border-rose-500/30 hover:bg-rose-600/20 transition-all group active:scale-95 cursor-pointer">
                  <XCircle className="w-12 h-12 text-rose-500 group-hover:scale-110 transition-transform" />
                  <span className="font-black text-rose-400 uppercase text-xs">Perder (Loss)</span>
                </button>
              </div>
            </div>
          )}

          <section className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="bg-slate-800/50 px-5 py-4 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-slate-400" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">Histórico da Sessão</h2>
              </div>
              <div className="flex gap-4">
                 <div className="flex items-center gap-1"><TrendingUp className="w-3 h-3 text-emerald-500"/> <span className="text-[10px] mono text-emerald-400 font-bold">{history.filter(h=>h.result==='WIN').length}</span></div>
                 <div className="flex items-center gap-1"><TrendingDown className="w-3 h-3 text-rose-500"/> <span className="text-[10px] mono text-rose-400 font-bold">{history.filter(h=>h.result==='LOSS').length}</span></div>
              </div>
            </div>
            
            <div className="max-h-[400px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-slate-900 shadow-sm z-10 border-b border-slate-800">
                  <tr className="bg-slate-950/50">
                    <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-500">Nº</th>
                    <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-500">Entrada</th>
                    <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-500">Modo</th>
                    <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-500">Lucro/Prej</th>
                    <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-500 text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {history.length === 0 ? (
                    <tr><td colSpan={5} className="p-12 text-center text-slate-600 text-xs italic">Aguardando início das operações na sessão atual.</td></tr>
                  ) : (
                    [...history].reverse().map((op) => (
                      <tr key={op.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4 text-xs text-slate-500 mono">#{op.order}</td>
                        <td className="px-6 py-4 text-xs font-bold mono">R$ {op.entryValue.toFixed(2)}</td>
                        <td className="px-6 py-4">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${op.accumulatedLoss > 0 ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500'}`}>
                            {op.level === 2 ? 'SORO REC' : (op.accumulatedLoss > 0 ? 'RECU. M1' : 'BASE')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs mono">
                          <span className={op.result === 'WIN' ? 'text-emerald-500' : 'text-rose-500'}>
                            {op.result === 'WIN' ? '+' : '-'} R$ {op.result === 'WIN' ? (op.entryValue * (op.payout/100)).toFixed(2) : op.entryValue.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`text-[10px] font-black uppercase ${op.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {op.result}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-2xl border-t border-slate-800 py-4 px-6 z-40">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-8">
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Saldo Atual Banca</span>
                <span className="text-lg font-black text-white mono">R$ {currentBank.toFixed(2)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Lucro da Sessão</span>
                <span className={`text-lg font-black mono ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {netProfit >= 0 ? '+' : ''} R$ {netProfit.toFixed(2)}
                </span>
              </div>
           </div>
           
           <div className="bg-slate-800/50 border border-slate-700 px-5 py-2 rounded-2xl flex items-center gap-4">
              <div className="text-right">
                 <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Alvo de Ganho</div>
                 <div className="text-xs font-black text-blue-400 mono">R$ {financialGoal.toFixed(2)}</div>
              </div>
              <div className="w-32 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                 <div className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] transition-all duration-700" style={{ width: `${progressPercentage}%` }} />
              </div>
              <span className="text-[10px] font-black text-blue-400 mono">{progressPercentage.toFixed(0)}%</span>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
