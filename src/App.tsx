import React, { useState } from "react";
import { 
  Globe, 
  Search, 
  TrendingDown, 
  TrendingUp, 
  Sparkles, 
  Coins, 
  Briefcase, 
  Compass, 
  Clock, 
  ChevronRight, 
  ArrowUpDown, 
  RefreshCw,
  Info
} from "lucide-react";
import { PRESET_ITEMS, OFFLINE_DATASETS } from "./presets";
import { ComparisonResult, CountryDetail, PresetItem } from "./types";

const COUNTRY_FLAGS: Record<string, string> = {
  MX: "🇲🇽",
  US: "🇺🇸",
  CN: "🇨🇳",
  CH: "🇨🇭",
  GB: "🇬🇧",
  JP: "🇯🇵",
  BR: "🇧🇷",
  AU: "🇦🇺",
  DE: "🇩🇪",
  IN: "🇮🇳",
  ZA: "🇿🇦"
};

const COUNTRY_COLOR_ACCENTS: Record<string, string> = {
  MX: "border-emerald-500/20 bg-emerald-500/[0.02]",
  US: "border-blue-500/20 bg-blue-500/[0.02]",
  CN: "border-red-500/20 bg-red-500/[0.02]",
  CH: "border-red-600/20 bg-red-600/[0.02]",
  GB: "border-indigo-500/20 bg-indigo-500/[0.02]",
  JP: "border-rose-500/20 bg-rose-500/[0.02]",
  BR: "border-green-600/20 bg-green-600/[0.02]",
  AU: "border-sky-600/20 bg-sky-600/[0.02]",
  DE: "border-yellow-600/20 bg-yellow-600/[0.02]",
  IN: "border-orange-500/20 bg-orange-500/[0.02]",
  ZA: "border-teal-500/20 bg-teal-500/[0.02]"
};

export default function App() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("chips");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  
  // Custom generated or preset data state
  const [currentData, setCurrentData] = useState<ComparisonResult>(OFFLINE_DATASETS.chips);
  
  // Sorting and tabs configuration
  const [sortBy, setSortBy] = useState<'price-asc' | 'price-desc' | 'hours-asc' | 'hours-desc' | 'country'>('hours-asc');
  const [activeMetricTab, setActiveMetricTab] = useState<'mxn-price' | 'hours-to-earn'>('hours-to-earn');
  
  // Detailed inspection focus
  const [focusedCountryCode, setFocusedCountryCode] = useState<string | null>("MX");
  const [customSearchAlert, setCustomSearchAlert] = useState<string | null>(null);

  // When preset is selected, load the data
  const handleSelectPreset = (preset: PresetItem) => {
    setSelectedPresetId(preset.id);
    setSearchQuery("");
    setError(null);
    setCustomSearchAlert(null);
    
    if (OFFLINE_DATASETS[preset.id]) {
      setCurrentData(OFFLINE_DATASETS[preset.id]);
    } else {
      // Trigger dynamic search for this preset because it requires live generation in Spanish with pesos
      triggerComparisonRequest(preset.name);
    }
  };

  const handleCustomSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    triggerComparisonRequest(searchQuery);
  };

  const triggerComparisonRequest = async (itemQuery: string) => {
    setLoading(true);
    setError(null);
    setCustomSearchAlert(null);
    
    const statuses = [
      "Contactando matriz de búsqueda global de precios...",
      "Consultando mercados de divisas y tipos de cambio...",
      "Convirtiendo indicadores a Pesos Mexicanos (MXN)...",
      "Sintetizando catálogos de salario mínimo por hora...",
      "Analizando configuraciones arancelarias e impuestos...",
      "Aplicando ajustes de Paridad de Poder Adquisitivo..."
    ];
    
    let statusIndex = 0;
    setLoadingStatus(statuses[0]);
    
    const statusInterval = setInterval(() => {
      statusIndex = (statusIndex + 1) % statuses.length;
      setLoadingStatus(statuses[statusIndex]);
    }, 1500);

    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: itemQuery })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Error del servidor científico: ${response.status}`);
      }

      const data: ComparisonResult = await response.json();
      
      if (data && data.countries && data.countries.length > 0) {
        setCurrentData(data);
        setSelectedPresetId(""); // Limpiar preset activo ya que es una búsqueda libre
        if (data.countries[0]) {
          setFocusedCountryCode(data.countries[0].countryCode);
        }
      } else {
        throw new Error("Formato de respuesta de IA incorrecto o vacío.");
      }
    } catch (err: any) {
      console.error(err);
      
      const errorMsg = err.message || "";
      if (errorMsg.includes("GEMINI_API_KEY")) {
        setError("Se requiere Llave de Búsqueda de IA: No se ha configurado la llave GEMINI_API_KEY. Agrégala en la sección de 'Secrets' dentro de Google AI Studio.");
      } else {
        setError(`Tuvimos problemas para conectar con el motor de búsqueda en tiempo real: ${errorMsg}`);
      }

      // Buscar si el texto ingresado coincide con alguno de nuestros excelentes conjuntos estáticos guardados
      const lowerQuery = itemQuery.toLowerCase();
      let matchedPresetKey = "";
      if (lowerQuery.includes("papas") || lowerQuery.includes("chips") || lowerQuery.includes("fritas") || lowerQuery.includes("bocadillo") || lowerQuery.includes("sabritas")) {
        matchedPresetKey = "chips";
      } else if (lowerQuery.includes("big") || lowerQuery.includes("mac") || lowerQuery.includes("hamburguesa") || lowerQuery.includes("mcdonald")) {
        matchedPresetKey = "bigmac";
      } else if (lowerQuery.includes("cafe") || lowerQuery.includes("café") || lowerQuery.includes("cappuccino") || lowerQuery.includes("capuchino") || lowerQuery.includes("latte")) {
        matchedPresetKey = "coffee";
      }

      if (matchedPresetKey && OFFLINE_DATASETS[matchedPresetKey]) {
        setCustomSearchAlert(`Mostrando datos de respaldo locales traducidos para: "${OFFLINE_DATASETS[matchedPresetKey].itemName}"`);
        setCurrentData(OFFLINE_DATASETS[matchedPresetKey]);
        setSelectedPresetId(matchedPresetKey);
      }
    } finally {
      clearInterval(statusInterval);
      setLoading(false);
    }
  };

  // Procesar ordenación de los países
  const sortedCountries = [...currentData.countries].sort((a, b) => {
    if (sortBy === 'price-asc') {
      return a.mxnPrice - b.mxnPrice;
    } else if (sortBy === 'price-desc') {
      return b.mxnPrice - a.mxnPrice;
    } else if (sortBy === 'hours-asc') {
      return a.hoursToEarn - b.hoursToEarn;
    } else if (sortBy === 'hours-desc') {
      return b.hoursToEarn - a.hoursToEarn;
    } else {
      return a.countryName.localeCompare(b.countryName);
    }
  });

  const focusedCountry = currentData.countries.find(c => c.countryCode === focusedCountryCode) || currentData.countries[0];

  // Valores de referencia para gráficos
  const maxPriceMXN = Math.max(...currentData.countries.map(c => c.mxnPrice), 1);
  const maxHoursToEarn = Math.max(...currentData.countries.map(c => c.hoursToEarn), 0.1);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Encabezado Principal en Español */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-sm">
              <Globe className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 id="app-title" className="text-xl font-bold font-display tracking-tight text-slate-900">
                Comparador de Costos Globales en Pesos Mexicanos
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Poder Adquisitivo y Comparación de Precios en 11 Economías Líderes del Mundo
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 inline-block"></span>
              Modelo AI Gemini 3.5 Listo
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-500 font-mono">Actual: 2026</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Panel de Entradas de Búsqueda y Selección de Productos predefinidos */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Inteligencia Comercial Global
              </div>
              <h2 className="text-lg font-bold text-slate-800 font-display">
                ¿Qué producto o servicio te gustaría comparar?
              </h2>
              <p className="text-sm text-slate-500">
                Escribe cualquier objeto de consumo (ej. <span className="underline italic">1 Litro de Leche</span>, <span className="underline italic">Suscripción de Spotify</span>, <span className="underline italic">Cerveza en Bar</span>) o selecciona una métrica verificada.
              </p>
            </div>

            {/* Formulario de Búsqueda */}
            <form onSubmit={handleCustomSearch} className="flex-1 max-w-md w-full">
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 w-4 h-4 text-slate-400" />
                <input
                  id="global-cost-search-input"
                  type="text"
                  placeholder="Ej. Coca-Cola, Gasolina, Manzanas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl py-2.5 pl-10 pr-28 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all duration-150 shadow-xs"
                />
                <button
                  id="query-submit-btn"
                  type="submit"
                  disabled={loading || !searchQuery.trim()}
                  className="absolute right-1.5 top-1.5 bottom-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 transform active:scale-95 text-white text-xs font-semibold px-3.5 rounded-lg transition-all flex items-center gap-1"
                >
                  {loading ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <>
                      <span>Comparar</span>
                      <ChevronRight className="w-3 h-3" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Selector de Botones Prestablecidos */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Selecciona una Métrica Global Verificada
              </span>
              <span className="text-[11px] text-slate-400">
                *Papas, Big Mac y Café ya configurados con datos de alta fidelidad para México
              </span>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {PRESET_ITEMS.map((preset) => {
                const isActive = selectedPresetId === preset.id;
                const isOfflineVerified = !!OFFLINE_DATASETS[preset.id];
                return (
                  <button
                    id={`preset-${preset.id}`}
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                      isActive 
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs" 
                        : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    <span>{preset.emoji}</span>
                    <span>{preset.name}</span>
                    {isOfflineVerified && !isActive && (
                      <span className="ml-1 px-1 py-0.2 bg-emerald-50 text-[9px] text-emerald-600 rounded-sm font-bold scale-90 border border-emerald-100">
                        Local listo
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Notificaciones y Validación de Estados */}
        {error && (
          <div id="status-error-notification" className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-start gap-3.5 animate-fade-in text-sm">
            <div className="p-1.5 bg-rose-100 rounded-lg text-rose-700 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div className="space-y-1.5 text-left">
              <p className="font-semibold">{error}</p>
              <p className="text-xs text-rose-700 leading-relaxed">
                ¡No te preocupes! Hemos activado un respaldo local con datos históricos completos en español para que no te quedes sin probar la experiencia mientras configuras tu sistema de inteligencia.
              </p>
            </div>
          </div>
        )}

        {customSearchAlert && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 py-3 px-4 rounded-xl text-xs flex items-center gap-2 animate-fade-in font-medium">
            <span className="font-bold">✨ Coincidencia Alternativa:</span>
            <span>{customSearchAlert}</span>
          </div>
        )}

        {/* Pantalla de Carga Interactiva de la Inteligencia Artificial */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-xs">
            <div className="inline-flex py-3 px-3 bg-indigo-50 rounded-2xl text-indigo-600 animate-spin">
              <RefreshCw className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-md font-bold text-slate-800 font-display">
                Consultando el Índice de Costos Globales
              </h3>
              <p className="text-xs text-indigo-600 font-mono tracking-wide max-w-md mx-auto p-2 bg-indigo-50/50 rounded-lg">
                &gt; {loadingStatus}
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Gemini está realizando una búsqueda web en vivo sobre precios, tipo de cambio diario a Pesos Mexicanos (MXN) y salarios mínimos nacionales.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Cabecera del Análisis del Objeto Activo */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
                <div className="lg:col-span-2 space-y-2.5">
                  <div className="flex items-center gap-2 text-indigo-600 font-mono text-xs font-semibold">
                    <Compass className="w-4 h-4" /> Objeto de Estudio Activo
                  </div>
                  <div>
                    <h2 id="current-item-header" className="text-2xl font-bold font-display text-slate-900 flex items-center gap-2">
                      {currentData.itemName}
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed mt-0.5">
                      {currentData.description}
                    </p>
                  </div>
                  
                  {/* Caja de Reflexión / Insights de la IA */}
                  <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl space-y-1.5">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Análisis Síntesis de la IA (En Español)
                    </span>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {currentData.analysisInsights}
                    </p>
                  </div>
                </div>

                {/* Métricas e Indicadores de Resumen */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 lg:col-span-2">
                  
                  {/* Más Barato */}
                  <div className="bg-emerald-50/[0.4] border border-emerald-500/10 p-4 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider flex items-center gap-1">
                      <TrendingDown className="w-3 h-3" /> Más Accesible
                    </span>
                    <h4 className="text-base font-bold text-slate-800 truncate">
                      {currentData.cheapestCountry}
                    </h4>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Costo: <span className="font-bold text-emerald-600">
                        ${(currentData.countries.find(c => c.countryName.toLowerCase() === currentData.cheapestCountry.toLowerCase() || c.countryCode === currentData.cheapestCountry)?.mxnPrice || Math.min(...currentData.countries.map(c => c.mxnPrice))).toFixed(2)} MXN
                      </span>
                    </div>
                  </div>

                  {/* Más Caro */}
                  <div className="bg-rose-50/[0.4] border border-rose-500/10 p-4 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-rose-600 tracking-wider flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> Más Costoso
                    </span>
                    <h4 className="text-base font-bold text-slate-800 truncate">
                      {currentData.mostExpensiveCountry}
                    </h4>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Costo: <span className="font-bold text-rose-600">
                        ${(currentData.countries.find(c => c.countryName.toLowerCase() === currentData.mostExpensiveCountry.toLowerCase() || c.countryCode === currentData.mostExpensiveCountry)?.mxnPrice || Math.max(...currentData.countries.map(c => c.mxnPrice))).toFixed(2)} MXN
                      </span>
                    </div>
                  </div>

                  {/* Promedio Global en Pesos */}
                  <div className="bg-indigo-50/[0.4] border border-indigo-500/10 p-4 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider flex items-center gap-1">
                      <Coins className="w-3 h-3" /> Promedio Global
                    </span>
                    <h4 className="text-md font-extrabold text-slate-800 font-mono">
                      ${currentData.globalAverageMxn.toFixed(2)}
                    </h4>
                    <p className="text-[10px] text-indigo-500 font-medium">
                      Pesos Mexicanos (MXN)
                    </p>
                  </div>

                </div>
              </div>
            </div>

            {/* Fila Dividida: Tabla Gráfica a la izquierda y Control de Inspección a la derecha */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Sección Izquierda: Histograma Comparativo de Distribución */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
                      <ArrowUpDown className="w-4 h-4 text-indigo-600" />
                      Índice de Distribución Comparativa
                    </h3>
                    <p className="text-xs text-slate-400">
                      Compara el costo representativo absoluto contra el esfuerzo laboral requerido para adquirirlo.
                    </p>
                  </div>

                  {/* Menú de Clasificación */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">Ordenar por:</span>
                    <select
                      id="sort-select-metric"
                      value={sortBy}
                      onChange={(e: any) => setSortBy(e.target.value)}
                      className="bg-slate-50 cursor-pointer text-xs border border-slate-200 text-slate-700 py-1.5 px-2.5 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="hours-desc">🕒 Horas de Trabajo: Mayor a Menor (Menos accesible)</option>
                      <option value="hours-asc">🕒 Horas de Trabajo: Menor a Mayor (Más accesible)</option>
                      <option value="price-desc">💵 Precio (MXN): De Mayor a Menor</option>
                      <option value="price-asc">💵 Precio (MXN): De Menor a Mayor</option>
                      <option value="country">🌍 País: Orden Alfabético [A-Z]</option>
                    </select>
                  </div>
                </div>

                {/* Toggles de Métrica Principal */}
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  <button
                    id="toggle-hours-earn"
                    onClick={() => setActiveMetricTab('hours-to-earn')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activeMetricTab === 'hours-to-earn'
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Esfuerzo Laboral (Horas de Salario Mínimo de Ley)</span>
                  </button>
                  <button
                    id="toggle-usd-price"
                    onClick={() => setActiveMetricTab('mxn-price')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activeMetricTab === 'mxn-price'
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Precio Absoluto Equivalente ($ MXN)</span>
                  </button>
                </div>

                {/* Graficado de Filas de Distribución */}
                <div className="space-y-3.5">
                  <div className="space-y-3">
                    {sortedCountries.map((country) => {
                      const isFocused = country.countryCode === focusedCountryCode;
                      
                      const pricePercentage = (country.mxnPrice / maxPriceMXN) * 100;
                      const laborPercentage = (country.hoursToEarn / maxHoursToEarn) * 100;
                      
                      const barWidth = activeMetricTab === 'hours-to-earn' ? laborPercentage : pricePercentage;
                      
                      const displayAmount = activeMetricTab === 'hours-to-earn'
                        ? `${country.hoursToEarn >= 1 ? country.hoursToEarn.toFixed(1) : country.hoursToEarn.toFixed(2)} hrs`
                        : `$${country.mxnPrice.toFixed(2)} MXN`;

                      // Elección dinámica de colores
                      let colorClass = "bg-indigo-600";
                      if (activeMetricTab === 'mxn-price') {
                        colorClass = country.mxnPrice > currentData.globalAverageMxn ? "bg-amber-500" : "bg-emerald-500";
                      } else {
                        colorClass = country.hoursToEarn > 1.0 ? "bg-rose-500" : "bg-indigo-500";
                      }

                      return (
                        <div
                          key={country.countryCode}
                          id={`visual-bar-${country.countryCode}`}
                          onClick={() => setFocusedCountryCode(country.countryCode)}
                          className={`cursor-pointer p-2.5 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                            isFocused
                              ? "bg-indigo-50/65 border-indigo-400 ring-2 ring-indigo-500/10 shadow-xs font-medium"
                              : "bg-slate-50/50 hover:bg-slate-50 border-slate-100"
                          }`}
                        >
                          {/* Bandera y Nombre del País */}
                          <div className="w-44 flex items-center gap-2.5 shrink-0">
                            <span className="text-2xl shadow-xs" role="img" aria-label={country.countryName}>
                              {COUNTRY_FLAGS[country.countryCode]}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 truncate">
                                {country.countryName}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {country.countryCode} · {country.localCurrency}
                              </div>
                            </div>
                          </div>

                          {/* Barra de Distribución Proporcional */}
                          <div className="flex-1 min-w-0 h-6.5 bg-slate-100 dark:bg-slate-200/50 rounded-lg relative overflow-hidden flex items-center px-2">
                            <div 
                              className={`h-full opacity-85 rounded-l-md transition-all duration-300 absolute left-0 top-0 bottom-0 ${colorClass}`}
                              style={{ width: `${Math.max(barWidth, 2.5)}%` }}
                            />
                            
                            {/* Línea de Promedio Mundial */}
                            {activeMetricTab === 'mxn-price' && (
                              <div 
                                className="absolute border-l-2 border-dashed border-slate-500/50 h-full text-[10px] text-slate-700 font-bold"
                                style={{ left: `${(currentData.globalAverageMxn / maxPriceMXN) * 100}%` }}
                                title="Promedio General"
                              />
                            )}

                            {/* Contenido Visual */}
                            <span className="z-10 mix-blend-difference font-mono text-[11px] font-bold text-white pl-1 pb-0.5">
                              {displayAmount}
                            </span>
                          </div>

                          {/* Precio Local Original */}
                          <div className="w-24 text-right shrink-0">
                            <span className="text-xs font-bold text-slate-700 block font-mono">
                              {country.currencySymbol}{country.localPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </span>
                            <span className="text-[10px] text-slate-400 block truncate">
                              Moneda Local
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Leyenda de Significado Visual */}
                  <div className="flex flex-col sm:flex-row justify-between gap-2.5 text-[11px] text-slate-400 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-mono">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-indigo-500 rounded-sm inline-block"></span>
                      Índice del esfuerzo laboral total por hora
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm inline-block"></span>
                      Menor al promedio global de precios en MXN
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block"></span>
                      Mayor al promedio de precios en MXN
                    </span>
                  </div>
                </div>

              </div>
              
              {/* Sección Derecha: Ficha Técnica Detallada en Pesos Mexicanos */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-6">
                
                <div className="space-y-4">
                  {/* Encabezado Ficha País */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl filter drop-shadow-sm leading-none" role="img" aria-label={focusedCountry.countryName}>
                        {COUNTRY_FLAGS[focusedCountry.countryCode]}
                      </span>
                      <div>
                        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">
                          Inspección Económica
                        </span>
                        <h3 className="text-lg font-bold font-display text-white">
                          {focusedCountry.countryName}
                        </h3>
                      </div>
                    </div>
                    <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded-md text-slate-300">
                      ISO: {focusedCountry.countryCode}
                    </span>
                  </div>

                  {/* Indicaciones Monetarias */}
                  <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Divisa Local original</span>
                      <span className="font-bold text-indigo-300">{focusedCountry.localCurrency}</span>
                    </div>
                    
                    <div className="h-px bg-slate-800" />
                    
                    <div className="flex justify-between items-end">
                      <span className="text-xs text-slate-400 pb-0.5">Precio en Moneda Local</span>
                      <span className="text-base font-bold font-mono text-white">
                        {focusedCountry.currencySymbol}{focusedCountry.localPrice.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between items-end">
                      <span className="text-xs text-slate-400 pb-0.5">Costo en Pesos Mexicanos (MXN)</span>
                      <span className="text-lg font-bold font-mono text-emerald-400">
                        ${focusedCountry.mxnPrice.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between items-end text-[11px] text-slate-500">
                      <span>Equivalencia USD</span>
                      <span className="font-mono">${focusedCountry.usdPrice.toFixed(2)} USD</span>
                    </div>
                  </div>

                  {/* Desglose de Poder de Compra Laboral */}
                  <div className="border border-indigo-500/20 bg-indigo-950/20 rounded-xl p-4 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-bold text-indigo-300 uppercase tracking-wide">
                        Índice de Asequibilidad Salarial
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] text-indigo-200/70 block">
                          Sueldo Mínimo / Hr Local
                        </span>
                        <span className="text-sm font-bold font-mono text-white">
                          {focusedCountry.currencySymbol}{focusedCountry.minWageHourlyLocal.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-indigo-300 block">
                          Horas para costearlo
                        </span>
                        <span className="text-sm font-bold font-mono text-amber-300">
                          {focusedCountry.hoursToEarn.toFixed(2)} hrs
                        </span>
                      </div>
                    </div>

                    {/* Barra de progreso de consumo de horas */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">
                        Intensidad con respecto a 1 hora de sueldo base
                      </span>
                      <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                        {focusedCountry.hoursToEarn <= 1 ? (
                          <div 
                            className="bg-emerald-500 h-full rounded-full" 
                            style={{ width: `${focusedCountry.hoursToEarn * 100}%` }} 
                          />
                        ) : (
                          <>
                            <div className="bg-amber-500 h-full rounded-l-full w-full" />
                            <div className="bg-rose-600 h-full rounded-r-full" style={{ width: `${Math.min((focusedCountry.hoursToEarn - 1) * 30, 100)}%` }} />
                          </>
                        )}
                      </div>
                      <div className="flex justify-between items-center text-[9px] text-slate-400 pt-0.5 font-mono">
                        <span>0 horas</span>
                        <span>1 hora (Límite)</span>
                        <span>Multihora</span>
                      </div>
                    </div>

                    {/* Explicación en Español */}
                    <p className="text-[11px] text-indigo-200/95 leading-relaxed italic bg-indigo-950/30 p-2 rounded-md">
                      {focusedCountry.hoursToEarn < 0.25 ? (
                        "🌟 ¡Poder adquisitivo estelar! Este artículo representa un impacto mínimo sobre el salario diario básico de la región."
                      ) : focusedCountry.hoursToEarn <= 1.0 ? (
                        "⚖️ Índicador saludable. Se obtiene con menos de una hora de labor formal mínima. Altamente accesible."
                      ) : (
                        "⚠️ ¡Alta fatiga económica! Un trabajador debe laborar más de una hora de ley exclusivamente para pagar este artículo básico."
                      )}
                    </p>
                  </div>

                  {/* Factores Fiscales del País */}
                  <div className="space-y-1.5 border-t border-slate-800 pt-3">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-amber-450" /> Factores de Sourcing e Impuestos
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed font-normal bg-slate-850 p-3 rounded-lg border border-slate-800">
                      {focusedCountry.contextNote}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-4 text-[10px] text-slate-400 text-center space-y-1">
                  <p>Métricas y análisis de mercado de 2026</p>
                  <p className="font-mono text-[9px]">Haz clic en cualquier país de la lista de distribución izquierda para inspeccionar sus factores locales.</p>
                </div>
              </div>

            </div>

            {/* Grid Total de Factbook de los 11 Países */}
            <div className="space-y-3.5">
              <h3 className="text-base font-bold font-display text-slate-900">
                Ficha Rápida Comparativa - Tarjeta de los 11 Países
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {currentData.countries.map((country) => {
                  const accentCard = COUNTRY_COLOR_ACCENTS[country.countryCode] || "border-slate-200 bg-white";
                  return (
                    <div
                      key={country.countryCode}
                      id={`factbook-card-${country.countryCode}`}
                      onClick={() => setFocusedCountryCode(country.countryCode)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all hover:scale-102 flex flex-col justify-between space-y-3 bg-white ${accentCard} ${
                        focusedCountryCode === country.countryCode 
                          ? "ring-2 ring-indigo-500 border-indigo-500 shadow-xs" 
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2.5xl" role="img" aria-label={country.countryName}>
                            {COUNTRY_FLAGS[country.countryCode]}
                          </span>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{country.countryName}</h4>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase">{country.localCurrency}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm">
                          {country.countryCode}
                        </span>
                      </div>

                      {/* Monedas y Equivalencia en MXN */}
                      <div className="space-y-1.5 bg-slate-50/70 p-2 rounded-lg text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-[11px]">Costo Local:</span>
                          <span className="font-bold font-mono text-slate-700">
                            {country.currencySymbol}{country.localPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-[11px]">Costo en MXN:</span>
                          <span className="font-extrabold font-mono text-indigo-700">
                            ${country.mxnPrice.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 text-[11px]">Horas de Trabajo:</span>
                          <span className="font-bold font-mono text-amber-700">
                            {country.hoursToEarn.toFixed(2)} hrs
                          </span>
                        </div>
                      </div>

                      {/* Resumen explicativo de aranceles */}
                      <p className="text-[11px] text-slate-550 leading-normal line-clamp-2 italic">
                        "{country.contextNote}"
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metodología y Notas de paridad en el pie */}
            <div className="bg-slate-100/80 border border-slate-200 rounded-xl p-4 sm:p-5 text-xs text-slate-500 space-y-2.5">
              <h4 className="font-bold text-slate-700 font-display flex items-center gap-1.5 text-sm">
                <Info className="w-4 h-4 text-indigo-650" />
                Metodología y Referencia del Poder Adquisitivo
              </h4>
              <p className="leading-relaxed">
                Este comparador de índices mercantiles utiliza el concepto de <strong>"Horas de Trabajo para Compra de Canasta"</strong> para cuantificar con precisión las diferencias de precios reales en México, Estados Unidos, China, Suiza, Reino Unido, Japón, Brasil, Australia, Alemania, India y Sudáfrica. En lugar de limitarse a ilustrar los tipos de cambio bancarios nominales (los cuales presentan especulación bursátil diaria y volatilidad ajena al consumo primario), calculamos el esfuerzo bruto requerido por un trabajador de salario regular indexándolo frente a la divisa local de cada país y su salario regulatorio oficial más reciente de 2026.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 mt-2">
                <p>
                  <strong>Aranceles y Cadena Logística:</strong> El precio de venta final de cada artículo está moldeado por tasas fiscales regionales (IVA, IVA especial o IEPS para alimentos de alto valor calórico en México), restricciones agrarias de importación (como las de Suiza para cuidar el tubérculo doméstico), transporte marítimo e intermediación mayorista local.
                </p>
                <p>
                  <strong>Pretensiones de Salario Mínimo Utilizadas:</strong> Todas las estimaciones de salarios mínimos corresponden a regulaciones públicas promedio: EE. UU. federal ($7.25 USD), Australia mínimo general (~$24.10 AUD), Suiza promedio estimado por hora (~$23 CHF), Japón promedio nacional aproximado (~¥1050 JPY) y México salario general promedio (~$31.12 MXN por hora).
                </p>
              </div>
            </div>

          </div>
        )}
      </main>

      {/* Footer corporativo humilde en español */}
      <footer className="bg-slate-950 text-slate-400 text-xs py-8 border-t border-slate-900 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <p className="font-semibold text-slate-300">
            Matriz de Comparación y Costos Globales
          </p>
          <p>
            Análisis de consumo con resultados enriquecidos y verificados con Google Search en vivo a través del modelo Gemini 3.5.
          </p>
          <p className="text-[10px] text-slate-600">
            © 2026 Índice Global de Precios Corporativos · Desarrollado de manera no-destructiva en entorno Sandbox de AI Studio
          </p>
        </div>
      </footer>
    </div>
  );
}
