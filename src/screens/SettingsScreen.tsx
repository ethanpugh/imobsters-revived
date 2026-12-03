import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Download, Trash2, Upload } from 'lucide-react';
import { exportSaveJson } from '../db/saveDb';
import { useGameStore, type ViewMode } from '../store/gameStore';
import { copySaveToClipboard, exportSaveToDevice } from '../utils/saveExport';

export function SettingsScreen() {
  const {
    game,
    viewMode,
    setViewMode,
    audioMuted,
    setAudioMuted,
    musicEnabled,
    setMusicEnabled,
    musicTrack,
    setMusicTrack,
    importSaveString,
    resetProfile,
    simulateOneHour,
    simulateRivalEvent,
    openSplash,
  } = useGameStore();

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const buildSaveFilename = () => {
    const slug =
      game.playerName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'profile';
    return `imobsters-${slug}-save.json`;
  };

  const handleDownloadSave = async () => {
    setSaveStatus(null);
    try {
      const json = exportSaveJson(game);
      const result = await exportSaveToDevice(buildSaveFilename(), json);
      if (result === 'cancelled') {
        setSaveStatus({ kind: 'err', text: 'Export cancelled.' });
      } else if (result === 'saved') {
        setSaveStatus({ kind: 'ok', text: 'Save exported to device.' });
      } else {
        setSaveStatus({ kind: 'ok', text: 'Save JSON downloaded.' });
      }
    } catch (err) {
      setSaveStatus({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to export save JSON.',
      });
    }
  };

  const handleCopySave = async () => {
    setSaveStatus(null);
    const json = exportSaveJson(game);
    const copied = await copySaveToClipboard(json);
    setSaveStatus(
      copied
        ? { kind: 'ok', text: 'Save JSON copied to clipboard.' }
        : { kind: 'err', text: 'Could not copy to clipboard.' }
    );
  };

  const handleImport = async () => {
    setImportError(null);
    try {
      await importSaveString(importText);
      setImportText('');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import save.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      {/* Layout & Audio */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
        <h2 className="text-base font-bold text-white">Settings &amp; Audio</h2>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-zinc-300">Layout Mode</div>
          <div className="grid grid-cols-3 gap-2">
            {(['auto', 'mobile', 'desktop'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`py-2 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                  viewMode === mode ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setAudioMuted(!audioMuted)}
            className="charcoal-btn rounded-lg py-2 text-xs font-bold text-zinc-100 cursor-pointer"
          >
            SFX: {audioMuted ? 'Muted' : 'Enabled'}
          </button>
          <button
            type="button"
            onClick={() => setMusicEnabled(!musicEnabled)}
            className="charcoal-btn rounded-lg py-2 text-xs font-bold text-zinc-100 cursor-pointer"
          >
            Music: {musicEnabled ? 'Playing' : 'Off'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-zinc-300">Music Track</div>
          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 3] as const).map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setMusicTrack(track)}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  musicTrack === track ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
                }`}
              >
                Track {track}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Save Export / Import */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
        <div className="text-sm font-bold text-white">Offline Save Backup (IndexedDB)</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleDownloadSave()}
            className="charcoal-btn w-full flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs font-bold text-zinc-100 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export Save JSON
          </button>
          <button
            type="button"
            onClick={() => void handleCopySave()}
            className="charcoal-btn w-full flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs font-bold text-zinc-100 cursor-pointer"
          >
            <Copy className="w-4 h-4 text-sky-400" />
            Copy Save JSON
          </button>
        </div>
        {saveStatus && (
          <div
            className={`text-xs font-medium ${
              saveStatus.kind === 'ok' ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {saveStatus.text}
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-zinc-800">
          <label className="block text-xs font-semibold text-zinc-300">
            Import Save JSON
          </label>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Or paste exported save JSON here..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 p-2 font-mono text-xs text-zinc-200 focus:border-red-500 focus:outline-none"
          />
          {importError && <div className="text-xs text-red-400">{importError}</div>}
          <button
            type="button"
            disabled={!importText.trim()}
            onClick={() => void handleImport()}
            className="crimson-btn w-full flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            Load Imported Save
          </button>
        </div>
      </div>

      {/* Developer / Simulation Tools */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-2.5">
        <button
          type="button"
          onClick={() => setDevOpen(!devOpen)}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-300 cursor-pointer"
        >
          <span>Developer / Simulation Tools</span>
          {devOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {devOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => void simulateOneHour()}
              className="charcoal-btn rounded-lg py-2 px-2.5 text-xs font-semibold text-emerald-300 cursor-pointer"
            >
              Simulate +1 Hour
            </button>
            <button
              type="button"
              onClick={() => void simulateRivalEvent()}
              className="charcoal-btn rounded-lg py-2 px-2.5 text-xs font-semibold text-amber-300 cursor-pointer"
            >
              Trigger Rival AI
            </button>
            <button
              type="button"
              onClick={openSplash}
              className="charcoal-btn rounded-lg py-2 px-2.5 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              Replay Intro
            </button>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl border border-red-900/60 bg-black/85 p-4 space-y-2">
        <div className="text-sm font-bold text-red-400">Reset Empire</div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="charcoal-btn w-full flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-red-300 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete Save &amp; Start Over
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                void resetProfile();
              }}
              className="crimson-btn flex-1 rounded-lg py-2 text-xs font-bold text-white cursor-pointer"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="charcoal-btn flex-1 rounded-lg py-2 text-xs font-bold text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
