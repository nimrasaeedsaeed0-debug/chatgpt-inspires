'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ImageIcon, Loader2, Search, Sparkles, Star } from 'lucide-react';
import { FAMILY_ORDER, PROVIDER_LABELS } from '../lib/model-registry';
import { ModelInfo, ModelType } from '../lib/types';

interface ModelSelectorProps {
  models: ModelInfo[];
  selectedModel: ModelType;
  onSelectModel: (model: ModelType) => void;
  loading: boolean;
  error?: string;
  imageMode?: boolean;
  favoriteModels?: ModelType[];
  onToggleFavoriteModel?: (model: ModelType) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models,
  selectedModel,
  onSelectModel,
  loading,
  error,
  imageMode = false,
  favoriteModels = [],
  onToggleFavoriteModel,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const usableModels = imageMode
    ? models.filter((model) => model.capabilities.includes('image'))
    : models.filter((model) => model.capabilities.includes('text'));
  const selected = usableModels.find((model) => model.id === selectedModel);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return usableModels;

    return usableModels.filter((model) =>
      [model.name, model.apiModelId, model.family, PROVIDER_LABELS[model.provider]]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [query, usableModels]);

  const grouped = [
    {
      family: 'Favorites',
      models: filteredModels.filter((model) => favoriteModels.includes(model.id)),
    },
    ...FAMILY_ORDER.map((family) => ({
      family,
      models: filteredModels.filter((model) => model.family === family),
    })),
  ].filter((group) => group.models.length > 0);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex max-w-[160px] items-center gap-1 rounded-full border border-[#484848] bg-[#383838] px-2.5 py-1.5 text-xs text-zinc-200 transition hover:bg-[#424242] sm:max-w-[220px]"
      >
        {imageMode ? <ImageIcon className="h-3.5 w-3.5 shrink-0" /> : <Sparkles className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{selected?.name || (loading ? 'Loading models' : 'Select model')}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
      </button>

      {open && (
        <div className="animate-pop absolute bottom-11 right-0 z-50 flex max-h-[min(520px,70dvh)] w-[min(92vw,420px)] flex-col overflow-hidden rounded-2xl border border-[#454545] bg-[#202020] shadow-2xl">
          <div className="border-b border-[#333333] p-2">
            <div className="flex items-center gap-2 rounded-xl bg-[#2f2f2f] px-3 py-2">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search models"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
                autoFocus
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {loading && (
              <div className="flex items-center gap-2 px-3 py-4 text-sm text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading available models
              </div>
            )}

            {!loading && error && (
              <div className="mb-2 rounded-xl border border-yellow-900/40 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-100">
                {error}
              </div>
            )}

            {!loading && filteredModels.length === 0 && (
              <div className="px-3 py-6 text-center text-sm text-zinc-500">No matching models found.</div>
            )}

            {grouped.map((group) => (
              <div key={group.family} className="mb-3">
                <div className="px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  {group.family}
                </div>
                <div className="space-y-1">
                  {group.models.map((model) => {
                    const active = model.id === selectedModel;

                    return (
                      <button
                        key={model.id}
                        onClick={() => {
                          onSelectModel(model.id);
                          setOpen(false);
                          setQuery('');
                        }}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition ${
                          active ? 'bg-[#383838] text-white' : 'text-zinc-300 hover:bg-[#2f2f2f]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{model.name}</span>
                            {model.capabilities.includes('vision') && (
                              <span className="rounded bg-[#303030] px-1.5 py-0.5 text-[10px] text-zinc-400">
                                vision
                              </span>
                            )}
                            {model.capabilities.includes('image') && (
                              <span className="rounded bg-[#10a37f]/15 px-1.5 py-0.5 text-[10px] text-[#88e0c5]">
                                image
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-zinc-500">
                            {PROVIDER_LABELS[model.provider]} · {model.apiModelId}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {onToggleFavoriteModel && (
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(event) => {
                                event.stopPropagation();
                                onToggleFavoriteModel(model.id);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  onToggleFavoriteModel(model.id);
                                }
                              }}
                              className="rounded-md p-1 text-zinc-500 transition hover:bg-[#444444] hover:text-yellow-200"
                              title={favoriteModels.includes(model.id) ? 'Remove favorite' : 'Favorite model'}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  favoriteModels.includes(model.id)
                                    ? 'fill-yellow-300 text-yellow-300'
                                    : ''
                                }`}
                              />
                            </span>
                          )}
                          {active && <Check className="mt-0.5 h-4 w-4 text-[#10a37f]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
